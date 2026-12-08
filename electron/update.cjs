'use strict';

// 업데이트 확인 1단계 (2026-11-30, GodseonClip v1.2.1 과 같은 방식): GitHub 릴리즈로 새 버전이 있는지 보고,
// 받기 · 릴리즈 노트는 기본 브라우저로 연다. 앱 안에서 내려받아 설치하는 것(2단계)은 하지 않는다.
// 여기는 Electron 없이 도는 부분이다 (tests/update.test.mjs): 버전 비교, GitHub 응답 해석, 받을 파일 고르기,
// 알림 · 도구 막대 표시 조건, 업데이트 대화상자 문구, 설정 값, 요청 하나. 메뉴 · 창 · 링크 열기는 main.cjs.
const path = require('node:path');

const APP = 'GodseonPDF';
const REPO = 'afy0817/GodseonPDF';
const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const TIMEOUT_MS = 15_000;
/** GitHub 에 보내는 User-Agent: 앱 이름만 (버전 · OS 는 넣지 않는다) */
const USER_AGENT = APP;

/** 받기 · 릴리즈 노트로 여는 주소는 GitHub 것만 */
const isGitHubUrl = (url) => typeof url === 'string' && url.startsWith('https://github.com/');

/** "v1.2.3" · "1.2.3" · "1.2.3-beta.1" → [1, 2, 3]. x.y.z 가 아니면 null */
function parseVersion(s) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(String(s ?? '').trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

const isPre = (s) => /^v?\d+\.\d+\.\d+-/.test(String(s ?? '').trim());

/** latest 가 current 보다 높은 x.y.z 인가. 숫자가 같으면 프리릴리즈(-beta 등)가 정식보다 낮다 */
function isNewer(latest, current) {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return !isPre(latest) && isPre(current);
}

/**
 * GitHub `releases/latest` 응답 → 릴리즈. 초안 · x.y.z 가 아닌 태그 · GitHub 밖 페이지는 null.
 * 파일은 browser_download_url 이 https://github.com/ 인 것만 남긴다.
 * @returns {{ version: string, tag: string, page: string, date: string | null, assets: Array<{ name: string, url: string }> } | null}
 */
function releaseOf(json) {
  if (!json || typeof json !== 'object') return null;
  const tag = typeof json.tag_name === 'string' ? json.tag_name.trim() : '';
  const page = json.html_url;
  if (!parseVersion(tag) || !isGitHubUrl(page) || json.draft === true) return null;
  const assets = Array.isArray(json.assets)
    ? json.assets.flatMap((a) =>
        a && typeof a === 'object' && typeof a.name === 'string' && isGitHubUrl(a.browser_download_url)
          ? [{ name: a.name, url: a.browser_download_url }]
          : [],
      )
    : [];
  const published = typeof json.published_at === 'string' ? json.published_at.slice(0, 10) : '';
  return { version: tag.replace(/^v/, ''), tag, page, date: /^\d{4}-\d{2}-\d{2}$/.test(published) ? published : null, assets };
}

/**
 * 윈도우 설치판인가: Inno Setup 이 까는 곳(%LOCALAPPDATA%\Programs\GodseonPDF 또는 Godseon PDF) 아래이거나,
 * 실행 파일 옆에 제거 프로그램(unins000.exe — 설치할 때 폴더를 바꿔도 생긴다)이 있으면. 아니면 휴대용(zip 을 푼 폴더).
 */
function isWindowsInstall({ execPath, localAppData, hasUninstaller }) {
  if (hasUninstaller) return true;
  if (!execPath || !localAppData) return false;
  const resolvedExe = path.win32.resolve(execPath).toLowerCase();
  for (const folder of [APP, 'Godseon PDF']) {
    const dir = path.win32.resolve(localAppData, 'Programs', folder).toLowerCase();
    const rel = path.win32.relative(dir, resolvedExe);
    if (rel && !rel.startsWith('..') && !path.win32.isAbsolute(rel)) return true;
  }
  return false;
}

/** 이 OS · 아키텍처 · 설치 방식에 맞는 릴리즈 파일 이름의 끝 (.github/workflows/build.yml 이 올리는 이름). 못 고르면 null */
function assetEnding(env) {
  const { platform, arch } = env;
  if (platform === 'darwin') return arch === 'arm64' ? '-mac-arm64.dmg' : arch === 'x64' ? '-mac-x64.dmg' : null;
  if (platform === 'win32') return isWindowsInstall(env) ? '-windows-setup.exe' : null;
  // AppImage 는 x86_64 · arm64 로 적는다 (deb 는 amd64 · arm64). deb 로 깐 경우는 사용자가 고른다
  if (platform === 'linux' && env.appImage) return arch === 'arm64' ? '-linux-arm64.AppImage' : arch === 'x64' ? '-linux-x86_64.AppImage' : null;
  return null;
}

/**
 * 받기가 여는 것: 맞는 릴리즈 파일의 browser_download_url, 못 고르면 릴리즈 페이지(html_url).
 * @param {{ platform: string, arch: string, execPath?: string, localAppData?: string, appImage?: string, hasUninstaller?: boolean }} env
 * @returns {{ url: string, file: string | null }}
 */
function downloadTarget(release, env) {
  const ending = assetEnding(env);
  const asset = ending ? release.assets.find((a) => a.name.startsWith(`${APP}-`) && a.name.endsWith(ending)) : undefined;
  return asset ? { url: asset.url, file: asset.name } : { url: release.page, file: null };
}

/**
 * 이번 실행의 확인 결과
 * @typedef {{ state: 'idle' } | { state: 'checking' } | { state: 'done', release: ReturnType<typeof releaseOf>, at: number } | { state: 'failed', detail: string, at: number }} UpdateCheck
 */

/** 확인한 릴리즈가 지금보다 새 버전이면 그 릴리즈 (건너뛴 버전이어도) */
function newerRelease(check, current) {
  return check.state === 'done' && check.release && isNewer(check.release.version, current) ? check.release : null;
}

/** 도구 막대 표시 · 알림 · 도움말 메뉴 항목: 새 버전이고, 사용자가 건너뛴 버전이 아닐 때 */
function pendingUpdate(check, current, skipped) {
  const r = newerRelease(check, current);
  return r && r.version !== skipped ? r : null;
}

/** 화면(렌더러)에 보내는 상태: 도구 막대 '새 버전' 단추와, 켤 때 찾았고 아직 닫지 않은 알림 */
function uiState(check, current, skipped, noticeOpen, env) {
  const r = pendingUpdate(check, current, skipped);
  if (!r) return { pending: null, notice: false };
  return { pending: { version: r.version, date: r.date, current, file: downloadTarget(r, env).file }, notice: !!noticeOpen };
}

/** "14:05" (그 컴퓨터 시각) */
function clockOf(at) {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * 업데이트 대화상자 (도움말 › 업데이트 확인… · 도구 막대 '새 버전' 단추). 설정 화면이 없는 이 앱에서
 * GodseonClip 설정 화면의 '앱 업데이트' 칸 역할: 상태 + 받기 · 릴리즈 노트 · 건너뛰기 / 취소 + '켤 때 새 버전 확인' 체크.
 * buttons 의 action: download · notes · skip · unskip · retry · close
 * @param {(key: string, params?: Record<string, string>) => string} T 메인 프로세스 문구 (electron/i18n.cjs)
 */
function updateDialog(T, check, current, skipped, auto, env) {
  const box = { checkboxLabel: T('update.auto'), checkboxChecked: !!auto };
  const help = T('update.autoHelp');
  const close = { label: T('update.close'), action: 'close' };
  const r = newerRelease(check, current);
  if (r) {
    const isSkipped = r.version === skipped;
    const target = downloadTarget(r, env);
    const when = r.date ? T('update.publishedOn', { current, date: r.date }) : T('update.published', { current });
    return {
      ...box,
      type: 'info',
      message: T('update.available', { version: r.version }),
      detail: [isSkipped ? `${when} · ${T('update.skippedNote')}` : when, target.file ? T('update.downloadFile', { file: target.file }) : T('update.downloadPage'), help].join('\n\n'),
      buttons: [
        { label: T('update.download'), action: 'download' },
        { label: T('update.notes'), action: 'notes' },
        isSkipped ? { label: T('update.unskip'), action: 'unskip' } : { label: T('update.skip'), action: 'skip' },
        close,
      ],
      defaultId: 0,
      cancelId: 3,
      version: r.version,
    };
  }
  if (check.state === 'done') {
    return {
      ...box,
      type: 'info',
      message: T('update.latest', { current }),
      detail: [T('update.checkedAt', { time: clockOf(check.at) }), help].join('\n\n'),
      buttons: [{ label: T('update.ok'), action: 'close' }],
      defaultId: 0,
      cancelId: 0,
    };
  }
  if (check.state === 'failed') {
    return {
      ...box,
      type: 'warning',
      message: T('update.failedTitle'),
      detail: [T('update.failed', { detail: check.detail }), T('update.current', { current }), help].join('\n\n'),
      buttons: [{ label: T('update.retry'), action: 'retry' }, close],
      defaultId: 0,
      cancelId: 1,
    };
  }
  // 아직 확인 전 (켤 때 확인이 꺼졌거나, 확인하는 중)
  const menu = `${T('menu.help')} › ${T('menu.checkUpdate')}`;
  return {
    ...box,
    type: 'info',
    message: T('update.current', { current }),
    detail: [check.state === 'checking' || auto ? T('update.checking') : T('update.notChecked', { menu }), help].join('\n\n'),
    buttons: [close],
    defaultId: 0,
    cancelId: 0,
  };
}

// ---------------------------------------------------------------------------
// 설정 (settings.json): updateCheck — 끈 것만 false 로 저장 (없으면 켬), skippedUpdate — 건너뛴 버전
// ---------------------------------------------------------------------------

function prefsOf(settings) {
  const skipped = typeof settings?.skippedUpdate === 'string' ? settings.skippedUpdate.trim() : '';
  return { auto: settings?.updateCheck !== false, skipped: skipped || null };
}

/** 켤 때 확인을 켜면 키를 지운다 (기본값) */
const autoPatch = (auto) => ({ updateCheck: auto ? undefined : false });

/** 건너뛴 버전. null · 빈 문자열이면 지운다 (건너뛰기 취소) */
const skipPatch = (version) => ({ skippedUpdate: (typeof version === 'string' && version.trim()) || undefined });

// ---------------------------------------------------------------------------
// 요청: GitHub `releases/latest` 를 한 번. 헤더는 Accept · User-Agent(앱 이름) · Accept-Language(*)뿐, 인증 · 앱 버전 · 파일 · 사용 정보 없음.
// Accept-Language 를 직접 적지 않으면 Electron net.fetch 가 화면 언어(예: ko)를 붙인다 — 그것도 보내지 않으려고 '*' 로 둔다.
// ---------------------------------------------------------------------------

/** 실패 이유를 짧게: 'timeout', 'HTTP 403', 'ERR_INTERNET_DISCONNECTED' … */
function failReason(err, timedOut) {
  if (timedOut || (err && err.name === 'AbortError')) return 'timeout';
  if (err instanceof SyntaxError) return 'bad response';
  const msg = err instanceof Error ? err.message : String(err);
  const net = /net::(ERR_[A-Z0-9_]+)/.exec(msg);
  if (net) return net[1];
  const code = err && err.cause && typeof err.cause.code === 'string' ? err.cause.code : '';
  const line = msg.split('\n')[0].trim().slice(0, 80) || 'error';
  return code && !line.includes(code) ? `${line} (${code})` : line;
}

/**
 * releases/latest 를 묻는다. 릴리즈가 하나도 없으면(404) null (= 새 버전 없음), 그 밖의 실패는 짧은 이유로 throw.
 * @param {(url: string, init: RequestInit) => Promise<Response>} fetchImpl 메인 프로세스는 Electron net.fetch
 */
async function fetchLatest(fetchImpl, { url = LATEST_API, timeoutMs = TIMEOUT_MS } = {}) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json', 'Accept-Language': '*', 'User-Agent': USER_AGENT },
      cache: 'no-store',
      credentials: 'omit',
      signal: abort.signal,
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return releaseOf(await res.json());
  } catch (err) {
    throw new Error(failReason(err, abort.signal.aborted));
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  APP,
  REPO,
  LATEST_API,
  USER_AGENT,
  isGitHubUrl,
  parseVersion,
  isNewer,
  releaseOf,
  isWindowsInstall,
  downloadTarget,
  newerRelease,
  pendingUpdate,
  uiState,
  clockOf,
  updateDialog,
  prefsOf,
  autoPatch,
  skipPatch,
  failReason,
  fetchLatest,
};
