'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, net, protocol, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');
const { translate } = require('./i18n.cjs');
const { createFontStore } = require('./fonts.cjs');
const { createSettings } = require('./settings.cjs');
const { createSignatureStore } = require('./signatures.cjs');
const update = require('./update.cjs');

const APP_NAME = 'Godseon PDF';
const IS_STORE_APP = Boolean(process.windowsStore);
const DATA_DIR_NAME = 'GodseonPDF';
const IS_MAC = process.platform === 'darwin';
const REPO_URL = `https://github.com/${update.REPO}`;
const ABOUT_LINKS = {
  repo: REPO_URL,
  releases: `${REPO_URL}/releases`,
  issues: `${REPO_URL}/issues`,
  privacy: `${REPO_URL}/blob/main/PRIVACY.md`,
};
const DEV_URL = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;
const RENDERER_DIR = path.join(__dirname, '..', 'dist', 'renderer');
const APP_URL = 'app://bundle/index.html';

app.setName(APP_NAME);
if (process.platform === 'win32') app.setAppUserModelId('io.github.afy0817.godseonpdf');
// 기존 사용자 데이터(서명 · 추가 글꼴 · 설정)가 유지되도록 데이터 폴더는 GodseonPDF 로 고정한다
app.setPath('userData', process.env.GODSEON_USER_DATA || path.join(app.getPath('appData'), DATA_DIR_NAME));

// 렌더러는 file:// 대신 전용 app:// 프로토콜로 불러온다 (Worker, fetch, ES 모듈이 안정적으로 동작).
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  },
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

/** @typedef {{ dirty: boolean, title: string, hasDocument: boolean, ready: boolean, allowClose: boolean, closing: boolean, outbox: Array<[string, any]> }} WinState */
/** @type {Map<BrowserWindow, WinState>} */
const windows = new Map();
const pendingPaths = [];
let quitting = false;

// ---------------------------------------------------------------------------
// 설정 / 언어
// ---------------------------------------------------------------------------

/** @type {'ko' | 'en'} */
let lang = 'ko';

const settings = createSettings(() => path.join(app.getPath('userData'), 'settings.json'));

/** 처음 언어: 테스트용 환경 변수 → 저장된 설정 → OS 언어 */
function initialLanguage() {
  const env = process.env.GODSEON_LANG;
  if (env === 'ko' || env === 'en') return env;
  const saved = settings.read().language;
  if (saved === 'ko' || saved === 'en') return saved;
  return /^ko\b/i.test(app.getLocale()) ? 'ko' : 'en';
}

const T = (key, params) => translate(lang, key, { app: APP_NAME, ...params });
const fontStore = createFontStore(app, T);
const signatureStore = createSignatureStore(app, T);

function setLanguage(next) {
  if ((next !== 'ko' && next !== 'en') || next === lang) return;
  lang = next;
  settings.write({ language: next });
  buildMenu();
  for (const win of windows.keys()) send(win, 'app:language', next);
}

// ---------------------------------------------------------------------------
// 업데이트 확인 (1단계): GitHub 릴리즈로 새 버전을 확인하고, 받기 · 릴리즈 노트는 기본 브라우저로 연다 (update.cjs)
//   언제: 켤 때 한 번(도움말 › 켤 때 새 버전 확인, 기본 켬) + 도움말 › 업데이트 확인…
//   새 버전이면: 켤 때 찾은 경우에만 화면 오른쪽 아래 알림, 건너뛰지 않은 동안 도구 막대 '새 버전' 단추 · 도움말 메뉴 항목
//   요청은 메인 프로세스에서 보낸다 (배포판 화면은 CSP connect-src 가 막는다). 켤 때 확인은 창이 몇 개든 한 번이고,
//   결과는 각 창의 outbox 로 보낸다. GODSEON_NO_UPDATE_CHECK=1 이면 켤 때 묻지 않는다 (자동 테스트)
// ---------------------------------------------------------------------------

/** @type {import('./update.cjs').UpdateCheck} */
let updateCheck = { state: 'idle' };
/** @type {Promise<void> | null} */
let updateRunning = null;
/** 켤 때 찾은 새 버전 알림이 떠 있는가 (닫기 · 건너뛰기를 누르면 이번 실행 동안 숨긴다) */
let updateNoticeOpen = false;
let updateDialogOpen = false;

const updatePrefs = () => update.prefsOf(settings.read());

/** 받을 파일을 고르는 데 쓰는 이 컴퓨터 정보 (요청에는 넣지 않는다) */
function updateEnv() {
  return {
    platform: process.platform,
    arch: process.arch,
    appImage: process.env.APPIMAGE,
  };
}

function updateUi() {
  if (IS_STORE_APP) return { pending: null, notice: false };
  return update.uiState(updateCheck, app.getVersion(), updatePrefs().skipped, updateNoticeOpen, updateEnv());
}

/** 모든 창의 알림 · 도구 막대 단추와 도움말 메뉴를 지금 상태로 */
function broadcastUpdate() {
  if (IS_STORE_APP) return;
  const state = updateUi();
  for (const win of windows.keys()) send(win, 'update:state', state);
  buildMenu();
}

/** GitHub 에 한 번 묻는다. 이미 묻는 중이면 그 결과를 기다린다 */
function checkForUpdate(atStart) {
  if (IS_STORE_APP) return Promise.resolve();
  if (updateRunning) return updateRunning;
  updateCheck = { state: 'checking' };
  buildMenu();
  updateRunning = (async () => {
    try {
      const release = await update.fetchLatest((url, init) => net.fetch(url, init));
      updateCheck = { state: 'done', release, at: Date.now() };
    } catch (err) {
      updateCheck = { state: 'failed', detail: err instanceof Error ? err.message : String(err), at: Date.now() };
    }
    updateRunning = null;
    if (atStart && update.pendingUpdate(updateCheck, app.getVersion(), updatePrefs().skipped)) updateNoticeOpen = true;
    broadcastUpdate();
  })();
  return updateRunning;
}

/** 받기 · 릴리즈 노트: GitHub 주소만 기본 브라우저로 연다 */
function openUpdateLink(kind) {
  const r = update.newerRelease(updateCheck, app.getVersion());
  if (!r) return;
  const url = kind === 'download' ? update.downloadTarget(r, updateEnv()).url : r.page;
  if (update.isGitHubUrl(url)) shell.openExternal(url).catch((err) => console.warn('update:', err));
}

/** 이 버전 건너뛰기 (version) / 건너뛰기 취소 (null) */
function setSkippedUpdate(version) {
  settings.write(update.skipPatch(version));
  if (version) updateNoticeOpen = false;
  broadcastUpdate();
}

function setUpdateAtStart(auto) {
  settings.write(update.autoPatch(auto));
  buildMenu();
}

/** 업데이트 대화상자: 설정 화면이 없는 이 앱에서 GodseonClip 설정 화면의 '앱 업데이트' 칸 역할 */
async function showUpdateDialog(win) {
  if (updateDialogOpen) return;
  updateDialogOpen = true;
  let action;
  try {
    const prefs = updatePrefs();
    const d = update.updateDialog(T, updateCheck, app.getVersion(), prefs.skipped, prefs.auto, updateEnv());
    const opts = {
      type: d.type,
      title: T('update.title'),
      message: d.message,
      detail: d.detail,
      buttons: d.buttons.map((b) => b.label),
      defaultId: d.defaultId,
      cancelId: d.cancelId,
      noLink: true,
      checkboxLabel: d.checkboxLabel,
      checkboxChecked: d.checkboxChecked,
    };
    const parent = win && !win.isDestroyed() ? win : BrowserWindow.getFocusedWindow();
    const { response, checkboxChecked } = parent ? await dialog.showMessageBox(parent, opts) : await dialog.showMessageBox(opts);
    if (checkboxChecked !== prefs.auto) setUpdateAtStart(checkboxChecked);
    action = d.buttons[response]?.action;
    if (action === 'download' || action === 'notes') openUpdateLink(action);
    else if (action === 'skip') setSkippedUpdate(d.version);
    else if (action === 'unskip') setSkippedUpdate(null);
  } finally {
    updateDialogOpen = false;
  }
  if (action === 'retry') await checkUpdateNow(win);
}

/** 도움말 › 업데이트 확인… (= 지금 확인): 묻고 나서 결과를 대화상자로 */
async function checkUpdateNow(win) {
  await checkForUpdate(false);
  await showUpdateDialog(win);
}

// ---------------------------------------------------------------------------
// 파일 경로 처리
// ---------------------------------------------------------------------------

function isPdfPath(p) {
  return typeof p === 'string' && path.isAbsolute(p) && /\.pdf$/i.test(p);
}

function extractPdfPaths(argv, cwd) {
  const result = [];
  for (const raw of argv) {
    if (typeof raw !== 'string' || raw.startsWith('-')) continue;
    let p = raw;
    try {
      if (p.startsWith('file://')) p = fileURLToPath(p);
      p = path.resolve(cwd || process.cwd(), p);
    } catch {
      continue;
    }
    if (/\.pdf$/i.test(p) && fs.existsSync(p) && fs.statSync(p).isFile()) result.push(p);
  }
  return result;
}

async function readPdf(filePath) {
  const data = await fsp.readFile(filePath);
  const head = data.subarray(0, 1024).toString('latin1');
  if (!head.includes('%PDF')) throw new Error(T('err.notPdf'));
  return { path: filePath, name: path.basename(filePath), data };
}

async function writeFileSafely(target, data) {
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const dir = path.dirname(target);
  const tmp = path.join(dir, `.${path.basename(target)}.${process.pid}-${Date.now()}.tmp`);
  try {
    let mode;
    try {
      mode = (await fsp.stat(target)).mode;
    } catch {
      /* 새 파일 */
    }
    await fsp.writeFile(tmp, buf, mode ? { mode } : undefined);
    await fsp.rename(tmp, target);
  } catch (err) {
    await fsp.rm(tmp, { force: true }).catch(() => {});
    // 임시 파일을 만들 수 없는 폴더(권한, 클라우드 동기화 폴더 등)에서는 직접 덮어쓴다.
    try {
      await fsp.writeFile(target, buf);
    } catch (err2) {
      if (err2 && (err2.code === 'EBUSY' || err2.code === 'EPERM' || err2.code === 'EACCES')) {
        throw new Error(T('err.cannotWrite'));
      }
      throw err2 || err;
    }
  }
}

/** 파일 이름에 쓸 수 없는 문자(윈도우 기준)를 바꾼다 */
function safeFileName(name) {
  return String(name).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '_').trim() || 'export';
}

// 이미지로 내보내기 중인 작업 (id → 상태). 취소·실패·종료 때 쓰다 만 파일을 지운다.
const exportSessions = new Map();
const exportedPaths = new Set();

async function discardExport(s) {
  try {
    if (s.mode === 'file') {
      await s.handle.close().catch(() => {});
      await fsp.rm(s.tmp ?? s.target, { force: true });
    } else {
      // 우리가 쓴 파일만 지우고, 폴더는 비어 있을 때만 지운다
      for (const f of s.files) await fsp.rm(path.join(s.dir, f), { force: true });
      await fsp.rmdir(s.dir).catch(() => {});
    }
  } catch {
    /* 지우지 못해도 그대로 둔다 */
  }
}

function discardExportsSync() {
  for (const s of exportSessions.values()) {
    try {
      if (s.mode === 'file') {
        fs.closeSync(s.handle.fd);
        fs.rmSync(s.tmp ?? s.target, { force: true });
      } else {
        for (const f of s.files) fs.rmSync(path.join(s.dir, f), { force: true });
        fs.rmdirSync(s.dir);
      }
    } catch {
      /* 무시 */
    }
  }
  exportSessions.clear();
}

// ---------------------------------------------------------------------------
// 창 관리
// ---------------------------------------------------------------------------

function stateOf(win) {
  return win ? windows.get(win) : undefined;
}

function send(win, channel, payload) {
  const st = stateOf(win);
  if (!st) return;
  if (st.ready) win.webContents.send(channel, payload);
  else st.outbox.push([channel, payload]);
}

function windowIcon() {
  if (process.platform === 'linux') {
    const p = path.join(RENDERER_DIR, 'icon.png');
    return fs.existsSync(p) ? p : undefined;
  }
  if (process.platform === 'win32' && !app.isPackaged) {
    const p = path.join(__dirname, '..', 'build', 'icon.ico');
    return fs.existsSync(p) ? p : undefined;
  }
  return undefined;
}

function unsavedDialog(win, name) {
  return dialog.showMessageBox(win, {
    type: 'warning',
    buttons: [T('dlg.save'), T('dlg.discard'), T('dlg.cancel')],
    defaultId: 0,
    cancelId: 2,
    noLink: true,
    message: T('dlg.unsavedMessage', { name }),
    detail: T('dlg.unsavedDetail'),
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 760,
    minHeight: 480,
    title: APP_NAME,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1d1f23' : '#eef0f3',
    titleBarStyle: IS_MAC ? 'hiddenInset' : 'default',
    // 맥: 창 버튼을 맨 위 제목 줄(38px) 가운데 높이에 둔다
    trafficLightPosition: IS_MAC ? { x: 14, y: 12 } : undefined,
    autoHideMenuBar: !IS_MAC,
    icon: windowIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  windows.set(win, { dirty: false, title: APP_NAME, hasDocument: false, ready: false, allowClose: false, closing: false, outbox: [] });
  // 새 버전이 있으면 새 창에도 도구 막대 단추(와 아직 닫지 않은 켤 때 알림)를 보인다
  const updateState = updateUi();
  if (updateState.pending) send(win, 'update:state', updateState);

  win.once('ready-to-show', () => win.show());
  // 페이지 <title> 대신 항상 앱 이름 (문서를 열면 '문서 이름 — GodseonPDF')
  win.on('page-title-updated', (event) => event.preventDefault());

  win.on('close', (event) => {
    const st = stateOf(win);
    if (!st || st.allowClose || !st.dirty) return;
    event.preventDefault();
    if (st.closing) return;
    st.closing = true;
    unsavedDialog(win, st.title).then(({ response }) => {
      st.closing = false;
      if (response === 0) {
        win.webContents.send('app:save-and-close');
      } else if (response === 1) {
        st.allowClose = true;
        win.close();
      } else {
        quitting = false;
      }
    });
  });

  win.on('closed', () => {
    windows.delete(win);
    if (quitting) setImmediate(() => app.quit());
  });

  if (DEV_URL) win.loadURL(DEV_URL);
  else win.loadURL(APP_URL);
  return win;
}

/** 경로의 PDF를 연다: 문서가 없는 창이 있으면 그 창에, 없으면 새 창에. */
async function openPath(filePath) {
  let file;
  try {
    file = await readPdf(filePath);
  } catch (err) {
    dialog.showErrorBox(T('err.cannotOpen'), `${filePath}\n\n${err.message}`);
    return;
  }
  let target = [...windows.entries()].find(([, st]) => !st.hasDocument)?.[0];
  if (!target) target = createWindow();
  stateOf(target).hasDocument = true;
  send(target, 'pdf:opened', file);
  if (target.isMinimized()) target.restore();
  target.focus();
  app.addRecentDocument(filePath);
}

function sendCommand(command, win) {
  const target = win || BrowserWindow.getFocusedWindow() || [...windows.keys()][0];
  if (!target) {
    if (command === 'open' || command === 'showAbout') send(createWindow(), 'menu:command', command);
    return;
  }
  send(target, 'menu:command', command);
}

// ---------------------------------------------------------------------------
// 메뉴
// ---------------------------------------------------------------------------

function buildMenu() {
  const cmd = (command) => (_item, win) => sendCommand(command, win);
  /** @type {Electron.MenuItemConstructorOptions[]} */
  const template = [];
  if (IS_MAC) {
    template.push({
      label: APP_NAME,
      submenu: [
        { label: T('menu.about'), click: cmd('showAbout') },
        { type: 'separator' },
        { role: 'services', label: T('menu.services') },
        { type: 'separator' },
        { role: 'hide', label: T('menu.hide') },
        { role: 'hideOthers', label: T('menu.hideOthers') },
        { role: 'unhide', label: T('menu.unhide') },
        { type: 'separator' },
        { role: 'quit', label: T('menu.quitApp') },
      ],
    });
  }
  template.push(
    {
      label: T('menu.file'),
      submenu: [
        { label: T('menu.newWindow'), accelerator: 'CmdOrCtrl+N', click: () => createWindow() },
        { label: T('menu.open'), accelerator: 'CmdOrCtrl+O', click: cmd('open') },
        { type: 'separator' },
        { label: T('menu.save'), accelerator: 'CmdOrCtrl+S', click: cmd('save') },
        { label: T('menu.saveAs'), accelerator: 'CmdOrCtrl+Shift+S', click: cmd('saveAs') },
        { label: T('menu.exportImages'), accelerator: 'CmdOrCtrl+Shift+E', click: cmd('exportImages') },
        { type: 'separator' },
        { role: 'close', label: T('menu.close') },
        ...(IS_MAC ? [] : [{ type: 'separator' }, { role: 'quit', label: T('menu.quit') }]),
      ],
    },
    {
      label: T('menu.edit'),
      submenu: [
        { label: T('menu.undo'), accelerator: 'CmdOrCtrl+Z', click: cmd('undo') },
        { label: T('menu.redo'), accelerator: IS_MAC ? 'Shift+Cmd+Z' : 'Ctrl+Y', click: cmd('redo') },
        ...(IS_MAC ? [] : [{ label: T('menu.redo'), accelerator: 'Ctrl+Shift+Z', visible: false, click: cmd('redo') }]),
        { type: 'separator' },
        { role: 'cut', label: T('menu.cut') },
        { role: 'copy', label: T('menu.copy') },
        { role: 'paste', label: T('menu.paste') },
        { role: 'selectAll', label: T('menu.selectAll') },
      ],
    },
    {
      label: T('menu.view'),
      submenu: [
        { label: T('menu.zoomIn'), accelerator: 'CmdOrCtrl+=', click: cmd('zoomIn') },
        { label: T('menu.zoomIn'), accelerator: 'CmdOrCtrl+Plus', visible: false, acceleratorWorksWhenHidden: true, click: cmd('zoomIn') },
        { label: T('menu.zoomIn'), accelerator: 'CmdOrCtrl+numadd', visible: false, acceleratorWorksWhenHidden: true, click: cmd('zoomIn') },
        { label: T('menu.zoomOut'), accelerator: 'CmdOrCtrl+-', click: cmd('zoomOut') },
        { label: T('menu.zoomOut'), accelerator: 'CmdOrCtrl+numsub', visible: false, acceleratorWorksWhenHidden: true, click: cmd('zoomOut') },
        { label: T('menu.actualSize'), accelerator: 'CmdOrCtrl+0', click: cmd('zoomReset') },
        { label: T('menu.fitWidth'), accelerator: 'CmdOrCtrl+9', click: cmd('zoomFit') },
        { type: 'separator' },
        { label: T('menu.sidebar'), click: cmd('toggleSidebar') },
        {
          label: T('menu.language'),
          submenu: [
            { label: '한국어', type: 'radio', checked: lang === 'ko', click: () => setLanguage('ko') },
            { label: 'English', type: 'radio', checked: lang === 'en', click: () => setLanguage('en') },
          ],
        },
        { type: 'separator' },
        { role: 'togglefullscreen', label: T('menu.fullscreen') },
        ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'reload' }, { role: 'toggleDevTools', label: T('menu.devtools') }]),
      ],
    },
    {
      label: T('menu.tools'),
      submenu: [
        { label: T('menu.select'), click: cmd('tool:select') },
        { label: T('menu.text'), click: cmd('tool:text') },
        { label: T('menu.editText'), click: cmd('tool:edit') },
        { label: T('menu.highlight'), click: cmd('tool:highlight') },
        { label: T('menu.eraser'), click: cmd('tool:eraser') },
        { label: T('menu.table'), click: cmd('tool:table') },
        { type: 'separator' },
        { label: T('menu.insertImage'), click: cmd('insertImage') },
        { label: T('menu.signatures'), click: cmd('toggleSignatures') },
        { label: T('menu.newSignature'), click: cmd('newSignature') },
        { label: T('menu.convertFonts'), click: cmd('convertFonts') },
        { label: T('menu.deletePages'), click: cmd('deletePages') },
      ],
    },
  );
  if (IS_MAC) template.push({ role: 'windowMenu', label: T('menu.window') });
  const prefs = updatePrefs();
  const pending = update.pendingUpdate(updateCheck, app.getVersion(), prefs.skipped);
  const checking = updateCheck.state === 'checking';
  template.push({
    role: 'help',
    label: T('menu.help'),
    submenu: [
      { label: T('menu.about'), click: cmd('showAbout') },
      ...(IS_STORE_APP
        ? []
        : [
            { type: 'separator' },
            ...(pending ? [{ label: T('menu.updateAvailable', { version: pending.version }), click: (_item, win) => void showUpdateDialog(win) }] : []),
            { label: T(checking ? 'menu.checkingUpdate' : 'menu.checkUpdate'), enabled: !checking, click: (_item, win) => void checkUpdateNow(win) },
            { label: T('menu.updateAtStart'), type: 'checkbox', checked: prefs.auto, click: (item) => setUpdateAtStart(item.checked) },
          ]),
    ],
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  app.setAboutPanelOptions({
    applicationName: APP_NAME,
    applicationVersion: app.getVersion(),
    copyright: T('about.credits'),
  });
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------

function registerIpc() {
  const winOf = (event) => BrowserWindow.fromWebContents(event.sender);

  ipcMain.handle('pdf:open-dialog', async (event) => {
    const win = winOf(event);
    const result = await dialog.showOpenDialog(win, {
      title: T('dlg.openTitle'),
      properties: ['openFile'],
      filters: [{ name: T('dlg.pdfFilter'), extensions: ['pdf'] }],
    });
    if (result.canceled || !result.filePaths[0]) return null;
    const file = await readPdf(result.filePaths[0]);
    app.addRecentDocument(file.path);
    return file;
  });

  ipcMain.handle('pdf:open-path', async (_event, filePath) => {
    if (!isPdfPath(filePath)) throw new Error(T('err.pdfOnly'));
    const file = await readPdf(filePath);
    app.addRecentDocument(file.path);
    return file;
  });

  ipcMain.handle('pdf:save', async (_event, { path: filePath, data }) => {
    if (!isPdfPath(filePath)) throw new Error(T('err.badPath'));
    if (!(data instanceof Uint8Array)) throw new Error(T('err.badData'));
    await writeFileSafely(filePath, data);
    return { path: filePath, name: path.basename(filePath) };
  });

  ipcMain.handle('pdf:save-as', async (event, { data, suggestedName, defaultDir }) => {
    if (!(data instanceof Uint8Array)) throw new Error(T('err.badData'));
    const win = winOf(event);
    const name = typeof suggestedName === 'string' && suggestedName ? suggestedName : T('dlg.defaultName');
    const dir = typeof defaultDir === 'string' && path.isAbsolute(defaultDir) ? defaultDir : app.getPath('documents');
    const result = await dialog.showSaveDialog(win, {
      title: T('dlg.saveAsTitle'),
      defaultPath: path.join(dir, name),
      filters: [{ name: T('dlg.pdfFilter'), extensions: ['pdf'] }],
      properties: ['createDirectory', 'showOverwriteConfirmation'],
    });
    if (result.canceled || !result.filePath) return null;
    let filePath = result.filePath;
    if (!/\.pdf$/i.test(filePath)) filePath += '.pdf';
    await writeFileSafely(filePath, data);
    app.addRecentDocument(filePath);
    return { path: filePath, name: path.basename(filePath) };
  });

  ipcMain.handle('dialog:confirm-unsaved', async (event, docName) => {
    const { response } = await unsavedDialog(winOf(event), docName);
    return ['save', 'discard', 'cancel'][response];
  });

  ipcMain.on('doc:state', (event, s) => {
    const win = winOf(event);
    const st = stateOf(win);
    if (!st || !s) return;
    st.dirty = !!s.dirty;
    st.hasDocument = !!s.hasDocument;
    st.title = typeof s.title === 'string' ? s.title : APP_NAME;
    win.setTitle(s.hasDocument ? `${st.dirty && !IS_MAC ? '● ' : ''}${st.title} — ${APP_NAME}` : APP_NAME);
    if (IS_MAC) {
      win.setDocumentEdited(st.dirty);
      win.setRepresentedFilename(typeof s.path === 'string' ? s.path : '');
    }
  });

  // 이미지로 내보내기 — 렌더러가 한 장씩 보내면 바로 디스크에 쓴다 (큰 문서도 메모리를 적게 쓰도록)
  //   file  : ZIP 하나 또는 이미지 한 장. 같은 폴더의 임시 파일에 이어 쓰고, 다 쓰면 이름을 바꾼다.
  //   folder: 고른 폴더 안에 '문서이름_images' 폴더를 새로 만들어 낱장으로 쓴다 (있으면 번호를 붙인다).
  // GODSEON_TEST_SAVE_DIR: 자동 테스트용 — 대화상자 없이 그 폴더에 저장
  const testDir = process.env.GODSEON_TEST_SAVE_DIR;
  const FILTERS = {
    zip: [{ name: 'ZIP', extensions: ['zip'] }],
    png: [{ name: 'PNG', extensions: ['png'] }],
    jpg: [{ name: 'JPEG', extensions: ['jpg', 'jpeg'] }],
  };
  const startDir = (defaultDir) => (typeof defaultDir === 'string' && path.isAbsolute(defaultDir) ? defaultDir : app.getPath('documents'));

  ipcMain.handle('export:begin', async (event, { mode, name, kind, defaultDir }) => {
    const base = safeFileName(path.basename(String(name || 'export')));
    const id = crypto.randomUUID();
    let session;
    if (mode === 'folder') {
      let parent = testDir;
      if (!parent) {
        const r = await dialog.showOpenDialog(winOf(event), {
          title: T('dlg.chooseFolder'),
          buttonLabel: T('dlg.chooseFolderButton'),
          defaultPath: startDir(defaultDir),
          properties: ['openDirectory', 'createDirectory'],
        });
        if (r.canceled || !r.filePaths[0]) return null;
        parent = r.filePaths[0];
      }
      let dir = path.join(parent, base);
      for (let n = 2; fs.existsSync(dir); n++) dir = path.join(parent, `${base} (${n})`);
      try {
        await fsp.mkdir(dir, { recursive: true });
      } catch {
        throw new Error(T('err.cannotWrite'));
      }
      session = { mode: 'folder', dir, files: [] };
    } else {
      const filters = FILTERS[kind] || [];
      let target;
      if (testDir) target = path.join(testDir, base);
      else {
        const r = await dialog.showSaveDialog(winOf(event), {
          title: T('dlg.exportTitle'),
          defaultPath: path.join(startDir(defaultDir), base),
          filters,
          properties: ['createDirectory', 'showOverwriteConfirmation'],
        });
        if (r.canceled || !r.filePath) return null;
        target = r.filePath;
        const ext = filters[0]?.extensions ?? [];
        if (ext.length && !ext.some((e) => target.toLowerCase().endsWith(`.${e}`))) target += `.${ext[0]}`;
      }
      // 임시 파일을 만들 수 없는 폴더(권한, 클라우드 동기화 폴더 등)에서는 바로 쓴다
      let tmp = path.join(path.dirname(target), `.${path.basename(target)}.${process.pid}-${Date.now()}.part`);
      let handle;
      try {
        handle = await fsp.open(tmp, 'w');
      } catch {
        tmp = null;
        try {
          handle = await fsp.open(target, 'w');
        } catch {
          throw new Error(T('err.cannotWrite'));
        }
      }
      session = { mode: 'file', target, tmp, handle };
    }
    exportSessions.set(id, session);
    // 창이 닫히면 쓰다 만 파일을 지운다
    event.sender.once('destroyed', () => {
      if (exportSessions.get(id) === session) {
        exportSessions.delete(id);
        discardExport(session);
      }
    });
    const out = session.mode === 'folder' ? session.dir : session.target;
    return { id, path: out, name: path.basename(out) };
  });

  ipcMain.handle('export:write', async (_event, { id, name, chunks }) => {
    const s = exportSessions.get(id);
    if (!s || !Array.isArray(chunks) || !chunks.every((c) => c instanceof Uint8Array)) throw new Error(T('err.badData'));
    const bufs = chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength));
    try {
      if (s.mode === 'folder') {
        const file = safeFileName(path.basename(String(name)));
        await fsp.writeFile(path.join(s.dir, file), Buffer.concat(bufs));
        s.files.push(file);
      } else {
        for (const buf of bufs) {
          for (let off = 0; off < buf.length; ) off += (await s.handle.write(buf, off, buf.length - off, null)).bytesWritten;
        }
      }
    } catch {
      throw new Error(T('err.cannotWrite'));
    }
  });

  ipcMain.handle('export:finish', async (_event, id) => {
    const s = exportSessions.get(id);
    if (!s) throw new Error(T('err.badData'));
    exportSessions.delete(id);
    let out = s.dir;
    if (s.mode === 'file') {
      out = s.target;
      try {
        await s.handle.close();
        if (s.tmp) {
          try {
            await fsp.rename(s.tmp, s.target);
          } catch {
            // 대상 파일이 다른 프로그램에 열려 있으면(윈도우) 이름 바꾸기가 안 되므로 복사해 덮어쓴다
            await fsp.copyFile(s.tmp, s.target);
            await fsp.rm(s.tmp, { force: true });
          }
        }
      } catch {
        await discardExport(s);
        throw new Error(T('err.cannotWrite'));
      }
    }
    exportedPaths.add(out);
    return { path: out, name: path.basename(out) };
  });

  ipcMain.handle('export:abort', async (_event, id) => {
    const s = exportSessions.get(id);
    if (!s) return;
    exportSessions.delete(id);
    await discardExport(s);
  });

  // 방금 내보낸 결과만 탐색기·Finder 로 보여 준다
  ipcMain.handle('export:reveal', async (_event, p) => {
    if (typeof p !== 'string' || !exportedPaths.has(p)) return;
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) await shell.openPath(p);
    else shell.showItemInFolder(p);
  });

  // 사용자가 추가한 글꼴
  ipcMain.handle('fonts:list', () => fontStore.list());
  ipcMain.handle('fonts:normalize', (_event, data) => fontStore.normalize(data));
  ipcMain.handle('fonts:save', (_event, payload) => fontStore.save(payload));
  ipcMain.handle('fonts:remove', (_event, id) => fontStore.remove(id));

  // 서명 서랍
  ipcMain.handle('signatures:list', () => signatureStore.list());
  ipcMain.handle('signatures:save', (_event, payload) => signatureStore.save(payload ?? {}));
  ipcMain.handle('signatures:remove', (_event, id) => signatureStore.remove(String(id)));

  ipcMain.on('app:get-language', (event) => {
    event.returnValue = lang;
  });

  ipcMain.on('app:set-language', (_event, next) => setLanguage(next));

  ipcMain.on('app:get-version', (event) => {
    event.returnValue = app.getVersion();
  });

  ipcMain.on('about:open-link', (_event, kind) => {
    const url = typeof kind === 'string' && Object.hasOwn(ABOUT_LINKS, kind) ? ABOUT_LINKS[kind] : null;
    if (update.isGitHubUrl(url)) shell.openExternal(url).catch((err) => console.warn('about:', err));
  });

  // 업데이트 알림 · 도구 막대 '새 버전' 단추. 화면은 동작 이름만 보내고, 여는 주소는 메인이 고른다 (GitHub 만)
  ipcMain.on('update:action', (event, action) => {
    if (IS_STORE_APP) return;
    if (action === 'download' || action === 'notes') openUpdateLink(action);
    else if (action === 'show') void showUpdateDialog(winOf(event));
    else if (action === 'dismiss') {
      updateNoticeOpen = false;
      broadcastUpdate();
    } else if (action === 'skip') {
      const r = update.pendingUpdate(updateCheck, app.getVersion(), updatePrefs().skipped);
      if (r) setSkippedUpdate(r.version);
    }
  });

  ipcMain.on('renderer:ready', (event) => {
    const st = stateOf(winOf(event));
    if (!st) return;
    st.ready = true;
    const queued = st.outbox.splice(0);
    for (const [channel, payload] of queued) event.sender.send(channel, payload);
  });

  ipcMain.on('window:close-confirmed', (event) => {
    const win = winOf(event);
    const st = stateOf(win);
    if (!st) return;
    st.allowClose = true;
    win.close();
  });
}

// ---------------------------------------------------------------------------
// 앱 생명주기
// ---------------------------------------------------------------------------

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // macOS: Finder에서 "다음으로 열기" / Dock 에 드롭
  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    if (app.isReady()) openPath(filePath);
    else pendingPaths.push(filePath);
  });

  // Windows / Linux: 이미 실행 중일 때 파일을 더블클릭하면 두 번째 인스턴스의 인자로 들어온다.
  app.on('second-instance', (_event, argv, cwd) => {
    const files = extractPdfPaths(argv.slice(1), cwd);
    if (files.length) {
      files.forEach(openPath);
      return;
    }
    const win = BrowserWindow.getFocusedWindow() || [...windows.keys()][0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    } else {
      createWindow();
    }
  });

  app.on('before-quit', () => {
    quitting = true;
  });

  app.on('will-quit', discardExportsSync);

  app.on('window-all-closed', () => {
    if (!IS_MAC) app.quit();
  });

  app.on('activate', () => {
    if (windows.size === 0) createWindow();
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-navigate', (e) => e.preventDefault());
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('context-menu', (_e, params) => {
      /** @type {Electron.MenuItemConstructorOptions[]} */
      const items = [];
      if (params.isEditable) {
        items.push(
          { role: 'cut', label: T('menu.cut'), enabled: params.editFlags.canCut },
          { role: 'copy', label: T('menu.copy'), enabled: params.editFlags.canCopy },
          { role: 'paste', label: T('menu.paste'), enabled: params.editFlags.canPaste },
          { type: 'separator' },
          { role: 'selectAll', label: T('menu.selectAll'), enabled: params.editFlags.canSelectAll },
        );
      } else if (params.selectionText) {
        items.push({ role: 'copy', label: T('menu.copy') });
      }
      if (items.length) Menu.buildFromTemplate(items).popup({ window: BrowserWindow.fromWebContents(contents) ?? undefined });
    });
  });

  app.whenReady().then(() => {
    protocol.handle('app', async (request) => {
      const url = new URL(request.url);
      if (url.host !== 'bundle') return new Response('Not found', { status: 404 });
      let rel = decodeURIComponent(url.pathname);
      if (!rel || rel === '/') rel = '/index.html';
      const filePath = path.normalize(path.join(RENDERER_DIR, rel));
      if (!filePath.startsWith(RENDERER_DIR + path.sep)) return new Response('Forbidden', { status: 403 });
      try {
        const data = await fsp.readFile(filePath);
        const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        return new Response(data, { headers: { 'content-type': type } });
      } catch {
        return new Response('Not found', { status: 404 });
      }
    });

    lang = initialLanguage();
    buildMenu();
    registerIpc();

    // 개발 모드(macOS)에서도 Dock 에 GodseonPDF 아이콘이 보이도록
    if (IS_MAC && !app.isPackaged && app.dock) {
      const icon = path.join(__dirname, '..', 'build', 'icon.png');
      if (fs.existsSync(icon)) app.dock.setIcon(icon);
    }

    const initial = [...pendingPaths.splice(0), ...extractPdfPaths(process.argv.slice(1))];
    if (initial.length) initial.forEach(openPath);
    else createWindow();

    if (!IS_STORE_APP && process.env.GODSEON_NO_UPDATE_CHECK !== '1' && updatePrefs().auto) void checkForUpdate(true);
  });
}
