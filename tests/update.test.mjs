// 업데이트 확인(electron/update.cjs · settings.cjs) 단위 테스트: 버전 비교, GitHub 응답 해석, 받을 파일 고르기,
// 알림 · 도구 막대 표시 조건, 업데이트 대화상자 문구, 설정 저장, 요청 하나 (헤더에 앱 버전이 없는지).
//   node --test tests/update.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import i18n from '../electron/i18n.cjs';
import settingsModule from '../electron/settings.cjs';
import update from '../electron/update.cjs';

const { createSettings } = settingsModule;
const {
  LATEST_API,
  autoPatch,
  clockOf,
  downloadTarget,
  fetchLatest,
  isNewer,
  isWindowsInstall,
  parseVersion,
  pendingUpdate,
  prefsOf,
  releaseOf,
  skipPatch,
  uiState,
  updateDialog,
} = update;

const T = (lang) => (key, params) => i18n.translate(lang, key, { app: 'Godseon PDF', ...params });
const ko = T('ko');
const en = T('en');

const asset = (name) => ({ name, browser_download_url: `https://github.com/afy0817/GodseonPDF/releases/download/v1.2.0/${name}` });

/** releases/latest 응답 (v1.1.1 의 실제 파일 이름 규칙 그대로, 필요한 필드만) */
const github = {
  tag_name: 'v1.2.0',
  html_url: 'https://github.com/afy0817/GodseonPDF/releases/tag/v1.2.0',
  draft: false,
  prerelease: false,
  published_at: '2026-12-03T06:30:50Z',
  assets: [
    asset('GodseonPDF-1.2.0-linux-amd64.deb'),
    asset('GodseonPDF-1.2.0-linux-arm64.AppImage'),
    asset('GodseonPDF-1.2.0-linux-arm64.deb'),
    asset('GodseonPDF-1.2.0-linux-x86_64.AppImage'),
    asset('GodseonPDF-1.2.0-mac-arm64.dmg'),
    asset('GodseonPDF-1.2.0-mac-x64.dmg'),
    asset('GodseonPDF-1.2.0-windows-portable.zip'),
    asset('GodseonPDF-1.2.0-windows-setup.exe'),
  ],
};
const release = releaseOf(github);
const at = new Date(2026, 11, 3, 9, 5).getTime();
const done = { state: 'done', release, at };
const mac = { platform: 'darwin', arch: 'arm64' };

test('버전: x.y.z 숫자로 비교, 앞의 v 는 무시, 같은 숫자면 프리릴리즈가 낮다', () => {
  assert.deepEqual(parseVersion('v1.2.10'), [1, 2, 10]);
  assert.deepEqual(parseVersion(' 1.2.0 '), [1, 2, 0]);
  assert.deepEqual(parseVersion('1.3.0-beta.1'), [1, 3, 0]);
  assert.equal(parseVersion('1.2'), null);
  assert.equal(parseVersion('latest'), null);
  assert.equal(parseVersion(undefined), null);
  assert.equal(isNewer('1.1.2', '1.1.1'), true);
  assert.equal(isNewer('v1.10.0', '1.9.9'), true, '글자가 아니라 숫자로');
  assert.equal(isNewer('2.0.0', '1.99.99'), true);
  assert.equal(isNewer('1.1.1', '1.1.1'), false);
  assert.equal(isNewer('1.1.0', '1.1.1'), false, '더 낮은 릴리즈 (릴리즈보다 앞선 개발 빌드)');
  assert.equal(isNewer('1.2.0-beta', '1.2.0'), false);
  assert.equal(isNewer('1.2.0', '1.2.0-beta'), true);
  assert.equal(isNewer('1.2.0-beta', '1.1.1'), true, '숫자가 높으면 새 버전');
  assert.equal(isNewer('v1', '1.1.1'), false, '버전이 아님');
});

test('GitHub 응답 → 릴리즈. 초안 · 버전 아닌 태그 · GitHub 밖 주소는 버린다', () => {
  assert.deepEqual([release.version, release.tag, release.page, release.date, release.assets.length], ['1.2.0', 'v1.2.0', github.html_url, '2026-12-03', 8]);
  assert.equal(releaseOf(null), null);
  assert.equal(releaseOf('v1.2.0'), null);
  assert.equal(releaseOf({ message: 'API rate limit exceeded' }), null);
  assert.equal(releaseOf({ ...github, draft: true }), null);
  assert.equal(releaseOf({ ...github, tag_name: 'nightly' }), null);
  assert.equal(releaseOf({ ...github, html_url: 'https://example.com/x' }), null, 'GitHub 페이지만');
  assert.equal(releaseOf({ ...github, html_url: 'http://github.com/x' }), null, 'https 만');
  const odd = releaseOf({
    ...github,
    published_at: undefined,
    assets: [{ name: 'x.dmg', browser_download_url: 'https://evil.example/x.dmg' }, { name: 'y' }, 'z', null],
  });
  assert.deepEqual([odd.date, odd.assets], [null, []], 'GitHub 에서 받는 파일만');
});

test('받기: 이 OS · 아키텍처 · 설치 방식에 맞는 파일, 못 고르면 릴리즈 페이지', () => {
  const file = (env) => downloadTarget(release, env).file;
  assert.equal(file({ platform: 'darwin', arch: 'arm64' }), 'GodseonPDF-1.2.0-mac-arm64.dmg');
  assert.equal(file({ platform: 'darwin', arch: 'x64' }), 'GodseonPDF-1.2.0-mac-x64.dmg');
  const local = 'C:\\Users\\me\\AppData\\Local';
  const installed = { platform: 'win32', arch: 'x64', localAppData: local, execPath: `${local}\\Programs\\GodseonPDF\\GodseonPDF.exe` };
  assert.equal(file(installed), 'GodseonPDF-1.2.0-windows-setup.exe');
  assert.equal(file({ platform: 'win32', arch: 'x64', execPath: 'D:\\Tools\\GodseonPDF-1.1.1-windows-portable\\GodseonPDF.exe', localAppData: local }), null, '휴대용: 사용자가 고른다');
  assert.equal(file({ platform: 'linux', arch: 'x64', appImage: '/home/me/GodseonPDF.AppImage' }), 'GodseonPDF-1.2.0-linux-x86_64.AppImage');
  assert.equal(file({ platform: 'linux', arch: 'arm64', appImage: '/home/me/GodseonPDF.AppImage' }), 'GodseonPDF-1.2.0-linux-arm64.AppImage');
  assert.equal(file({ platform: 'linux', arch: 'x64' }), null, 'deb 로 깐 경우: 사용자가 고른다');
  assert.equal(file({ platform: 'darwin', arch: 'ia32' }), null);
  assert.equal(file({ platform: 'freebsd', arch: 'x64' }), null);
  // 주소: 맞는 파일은 browser_download_url, 아니면 html_url
  assert.equal(downloadTarget(release, mac).url, 'https://github.com/afy0817/GodseonPDF/releases/download/v1.2.0/GodseonPDF-1.2.0-mac-arm64.dmg');
  assert.equal(downloadTarget(release, { platform: 'linux', arch: 'x64' }).url, release.page);
  assert.deepEqual(downloadTarget({ ...release, assets: [] }, mac), { url: release.page, file: null }, '파일이 없는 릴리즈');
});

test('윈도우 설치판 판단: 설치 폴더 아래이거나 제거 프로그램이 옆에 있으면', () => {
  const local = 'C:\\Users\\me\\AppData\\Local';
  const env = (execPath, extra = {}) => ({ execPath, localAppData: local, ...extra });
  assert.equal(isWindowsInstall(env(`${local}\\Programs\\GodseonPDF\\GodseonPDF.exe`)), true);
  assert.equal(isWindowsInstall(env(`${local}\\Programs\\Godseon PDF\\GodseonPDF.exe`)), true, '공백 포함 설치 폴더');
  assert.equal(isWindowsInstall(env('c:\\users\\ME\\appdata\\local\\programs\\godseonpdf\\GodseonPDF.exe')), true, '대소문자 무시');
  assert.equal(isWindowsInstall(env(`${local}\\Programs\\GodseonPDF-old\\GodseonPDF.exe`)), false, '이름이 비슷한 옆 폴더');
  assert.equal(isWindowsInstall(env(`${local}\\Programs\\GodseonPDF`)), false, '폴더 자체');
  assert.equal(isWindowsInstall(env('D:\\Apps\\GodseonPDF\\GodseonPDF.exe')), false);
  assert.equal(isWindowsInstall(env('D:\\Apps\\GodseonPDF\\GodseonPDF.exe', { hasUninstaller: true })), true, '설치 폴더를 바꾼 경우');
  assert.equal(isWindowsInstall({ execPath: `${local}\\Programs\\GodseonPDF\\GodseonPDF.exe` }), false, 'LOCALAPPDATA 를 모름');
});

test('도구 막대 표시 · 알림: 새 버전이고 건너뛰지 않았을 때, 알림은 켤 때 찾았고 닫지 않은 동안만', () => {
  assert.equal(pendingUpdate(done, '1.1.1', null), release);
  assert.equal(pendingUpdate(done, '1.1.1', '1.2.0'), null, '건너뜀');
  assert.equal(pendingUpdate(done, '1.1.1', '1.1.2'), release, '예전에 건너뛴 버전은 더 새 버전을 막지 않는다');
  assert.equal(pendingUpdate(done, '1.2.0', null), null, '최신');
  assert.equal(pendingUpdate(done, '1.3.0', null), null, '릴리즈보다 앞선 빌드');
  assert.equal(pendingUpdate({ state: 'done', release: null, at }, '1.1.1', null), null, '릴리즈 없음 (404)');
  assert.equal(pendingUpdate({ state: 'checking' }, '1.1.1', null), null);
  assert.equal(pendingUpdate({ state: 'failed', detail: 'HTTP 403', at }, '1.1.1', null), null);
  assert.equal(pendingUpdate({ state: 'idle' }, '1.1.1', null), null);

  assert.deepEqual(uiState(done, '1.1.1', null, true, mac), {
    pending: { version: '1.2.0', date: '2026-12-03', current: '1.1.1', file: 'GodseonPDF-1.2.0-mac-arm64.dmg' },
    notice: true,
  });
  assert.equal(uiState(done, '1.1.1', null, false, mac).notice, false, '닫았거나 지금 확인으로 찾음: 단추만');
  assert.equal(uiState(done, '1.1.1', null, false, { platform: 'linux', arch: 'x64' }).pending.file, null);
  assert.deepEqual(uiState(done, '1.1.1', '1.2.0', true, mac), { pending: null, notice: false }, '건너뛴 버전: 아무것도 없음');
  assert.deepEqual(uiState({ state: 'failed', detail: 'timeout', at }, '1.1.1', null, true, mac), { pending: null, notice: false }, '실패는 알림 없음');
});

test('업데이트 대화상자 (한국어): 새 버전 · 건너뛴 버전 · 최신 · 실패 · 꺼짐', () => {
  assert.equal(clockOf(at), '09:05');
  const labels = (d) => d.buttons.map((b) => b.label);
  const actions = (d) => d.buttons.map((b) => b.action);

  const fresh = updateDialog(ko, done, '1.1.1', null, true, mac);
  assert.equal(fresh.message, '새 버전 Godseon PDF 1.2.0');
  assert.deepEqual(fresh.detail.split('\n\n'), [
    '지금 쓰는 버전 1.1.1 · 2026-12-03 공개',
    '받기를 누르면 이 컴퓨터용 설치 파일(GodseonPDF-1.2.0-mac-arm64.dmg)을 기본 브라우저로 내려받습니다. 받은 파일로 설치해도 서명 서랍 · 추가한 글꼴 · 설정은 그대로입니다.',
    '켤 때 새 버전 확인: 앱을 켤 때 GitHub에 최신 릴리즈 정보를 한 번 묻습니다. 앱 버전 · 파일 · 사용 정보는 보내지 않습니다.',
  ]);
  assert.deepEqual(labels(fresh), ['받기', '릴리즈 노트', '이 버전 건너뛰기', '닫기']);
  assert.deepEqual(actions(fresh), ['download', 'notes', 'skip', 'close']);
  assert.deepEqual([fresh.defaultId, fresh.cancelId, fresh.version], [0, 3, '1.2.0']);
  assert.deepEqual([fresh.checkboxLabel, fresh.checkboxChecked], ['켤 때 새 버전 확인', true]);

  const page = updateDialog(ko, done, '1.1.1', null, false, { platform: 'linux', arch: 'x64' });
  assert.match(page.detail, /받기를 누르면 릴리즈 페이지를 기본 브라우저로 엽니다/);
  assert.equal(page.checkboxChecked, false);

  const skipped = updateDialog(ko, done, '1.1.1', '1.2.0', true, mac);
  assert.equal(skipped.detail.split('\n\n')[0], '지금 쓰는 버전 1.1.1 · 2026-12-03 공개 · 건너뛴 버전이라 알림을 띄우지 않습니다');
  assert.deepEqual(actions(skipped), ['download', 'notes', 'unskip', 'close']);
  assert.equal(labels(skipped)[2], '건너뛰기 취소');

  const noDate = updateDialog(ko, { ...done, release: { ...release, date: null } }, '1.1.1', null, true, mac);
  assert.equal(noDate.detail.split('\n\n')[0], '지금 쓰는 버전 1.1.1');

  const latest = updateDialog(ko, done, '1.2.0', null, true, mac);
  assert.deepEqual([latest.type, latest.message, latest.detail.split('\n\n')[0]], ['info', 'Godseon PDF 1.2.0 — 최신 버전입니다', '09:05에 GitHub 릴리즈에서 확인']);
  assert.deepEqual([labels(latest), actions(latest)], [['확인'], ['close']]);
  assert.equal(updateDialog(ko, { state: 'done', release: null, at }, '1.1.1', null, true, mac).message, 'Godseon PDF 1.1.1 — 최신 버전입니다', '릴리즈 없음: 새 버전 없음');

  const failed = updateDialog(ko, { state: 'failed', detail: 'HTTP 403', at }, '1.1.1', null, true, mac);
  assert.deepEqual([failed.type, failed.message], ['warning', '새 버전을 확인하지 못했습니다']);
  assert.deepEqual(failed.detail.split('\n\n').slice(0, 2), ['확인하지 못했습니다 (HTTP 403) — 인터넷 연결을 확인하고 다시 시도하세요.', '지금 쓰는 버전: Godseon PDF 1.1.1']);
  assert.deepEqual([actions(failed), failed.defaultId, failed.cancelId], [['retry', 'close'], 0, 1]);

  const off = updateDialog(ko, { state: 'idle' }, '1.1.1', null, false, mac);
  assert.equal(off.detail.split('\n\n')[0], '켤 때 확인이 꺼져 있습니다 — 도움말 › 업데이트 확인…을 누르면 확인합니다.');
  assert.equal(updateDialog(ko, { state: 'checking' }, '1.1.1', null, false, mac).detail.split('\n\n')[0], '새 버전을 확인하는 중…');
});

test('업데이트 대화상자 (English): 한글이 섞이지 않는다', () => {
  const fresh = updateDialog(en, done, '1.1.1', null, true, mac);
  assert.equal(fresh.message, 'New version Godseon PDF 1.2.0');
  assert.equal(fresh.detail.split('\n\n')[0], 'You have 1.1.1 · released 2026-12-03');
  assert.deepEqual(
    fresh.buttons.map((b) => b.label),
    ['Download', 'Release Notes', 'Skip This Version', 'Close'],
  );
  assert.equal(updateDialog(en, { state: 'idle' }, '1.1.1', null, false, mac).detail.split('\n\n')[0], 'Checking at start is off — choose Help › Check for Updates… to check.');
  const states = [done, { state: 'done', release: null, at }, { state: 'failed', detail: 'timeout', at }, { state: 'idle' }, { state: 'checking' }];
  for (const check of states) {
    for (const skipped of [null, '1.2.0']) {
      for (const env of [mac, { platform: 'linux', arch: 'x64' }]) {
        const d = updateDialog(en, check, '1.1.1', skipped, false, env);
        const text = [d.message, d.detail, d.checkboxLabel, ...d.buttons.map((b) => b.label)].join('\n');
        assert.ok(!/[가-힣]/.test(text), `${check.state}: ${text}`);
      }
    }
  }
  for (const key of ['menu.checkUpdate', 'menu.checkingUpdate', 'menu.updateAtStart', 'menu.updateAvailable', 'update.title']) {
    assert.ok(!/[가-힣]/.test(en(key, { version: '1.2.0' })), key);
  }
});

test('설정 저장: 처음은 켬, 끔 · 건너뛰기를 저장, 기본으로 돌리면 키가 사라지고 다른 설정은 그대로', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'godseon-update-'));
  const file = path.join(dir, 'nested', 'settings.json');
  const store = createSettings(() => file);
  const disk = () => JSON.parse(fs.readFileSync(file, 'utf8'));

  assert.deepEqual(prefsOf(store.read()), { auto: true, skipped: null }, '파일이 없을 때');
  assert.equal(store.write({ language: 'en' }), true);
  store.write(autoPatch(false));
  store.write(skipPatch(' 1.2.0 '));
  assert.deepEqual(disk(), { language: 'en', updateCheck: false, skippedUpdate: '1.2.0' });
  assert.deepEqual(prefsOf(store.read()), { auto: false, skipped: '1.2.0' });

  store.write(autoPatch(true));
  store.write(skipPatch(null));
  assert.deepEqual(disk(), { language: 'en' }, '기본값은 파일에 남기지 않는다');
  assert.deepEqual(prefsOf(store.read()), { auto: true, skipped: null });
  store.write(skipPatch('  '));
  assert.deepEqual(disk(), { language: 'en' }, '빈 버전은 건너뛰기가 아님');

  for (const broken of ['{oops', 'null', '[1, 2]', '"text"']) {
    fs.writeFileSync(file, broken);
    assert.deepEqual(store.read(), {}, broken);
  }
  store.write(autoPatch(false));
  assert.deepEqual(disk(), { updateCheck: false }, '깨진 파일은 새로 쓴다');
  assert.deepEqual(prefsOf({ skippedUpdate: '  ', updateCheck: 'no' }), { auto: true, skipped: null }, 'false 만 끔');
});

test('요청: Accept · User-Agent(앱 이름만) · Accept-Language(*), 404 는 릴리즈 없음, 그 밖의 실패는 짧은 이유', async () => {
  const calls = [];
  const reply = (status, body) => async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  };
  assert.deepEqual(await fetchLatest(reply(200, github)), release);
  assert.equal(calls[0].url, LATEST_API);
  assert.equal(LATEST_API, 'https://api.github.com/repos/afy0817/GodseonPDF/releases/latest');
  assert.deepEqual(calls[0].init.headers, { Accept: 'application/vnd.github+json', 'Accept-Language': '*', 'User-Agent': 'GodseonPDF' });
  assert.equal(calls[0].init.method, 'GET');
  assert.equal(await fetchLatest(reply(404, { message: 'Not Found' })), null);
  assert.equal(await fetchLatest(reply(200, { message: 'odd' })), null, '알 수 없는 응답: 새 버전 없음');
  await assert.rejects(fetchLatest(reply(403, { message: 'API rate limit exceeded' })), { message: 'HTTP 403' });
  await assert.rejects(fetchLatest(reply(500, {})), { message: 'HTTP 500' });
  await assert.rejects(fetchLatest(async () => new Response('<html>', { status: 200 })), { message: 'bad response' });
  await assert.rejects(
    fetchLatest(async () => {
      throw new Error('net::ERR_INTERNET_DISCONNECTED');
    }),
    { message: 'ERR_INTERNET_DISCONNECTED' },
  );
  await assert.rejects(
    fetchLatest(async () => {
      throw new TypeError('fetch failed', { cause: Object.assign(new Error('getaddrinfo ENOTFOUND api.github.com'), { code: 'ENOTFOUND' }) });
    }),
    { message: 'fetch failed (ENOTFOUND)' },
  );
  const hang = (_url, init) =>
    new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
  await assert.rejects(fetchLatest(hang, { timeoutMs: 30 }), { message: 'timeout' });
});

test('요청이 실제로 보내는 것: 경로 하나, 앱 버전 · 쿼리 · 본문 없음 (로컬 서버)', async () => {
  const version = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  let seen;
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen = { method: req.method, url: req.url, headers: req.headers, body };
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(github));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/repos/afy0817/GodseonPDF/releases/latest`;
    const r = await fetchLatest(fetch, { url });
    assert.equal(r.version, '1.2.0');
    assert.deepEqual([seen.method, seen.url, seen.body], ['GET', '/repos/afy0817/GodseonPDF/releases/latest', '']);
    assert.equal(seen.headers['user-agent'], 'GodseonPDF');
    assert.equal(seen.headers.accept, 'application/vnd.github+json');
    assert.equal(seen.headers['accept-language'], '*', '화면 언어도 보내지 않는다');
    assert.ok(!('authorization' in seen.headers) && !('cookie' in seen.headers));
    assert.ok(!Object.values(seen.headers).some((v) => String(v).includes(version)), JSON.stringify(seen.headers));
  } finally {
    server.close();
  }
});
