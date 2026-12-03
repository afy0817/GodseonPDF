// electron-builder afterPack 훅.
// macOS: MACOS_SIGNING_IDENTITY 또는 APPLE_SIGNING_IDENTITY 가 있으면 해당 인증서로 서명하고,
// 없으면 임시(ad-hoc, '-') 서명으로 폴백한다. 고정 인증서 서명은 designated requirement 를
// cdhash 가 아닌 certificate leaf 에 묶어 업데이트 후에도 macOS TCC 폴더 접근 권한이 유지되게 한다.
'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  const identity = (process.env.MACOS_SIGNING_IDENTITY || process.env.APPLE_SIGNING_IDENTITY || '').trim() || '-';
  const keychain = (process.env.MACOS_SIGNING_KEYCHAIN || '').trim();

  const signArgs = ['--force', '--deep'];
  if (identity !== '-' && keychain) signArgs.push('--keychain', keychain);
  signArgs.push('--sign', identity, app);
  execFileSync('codesign', signArgs, { stdio: 'inherit' });

  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });

  const inspect = spawnSync('codesign', ['-dv', '-r', '-', app], { encoding: 'utf8' });
  if (inspect.error) throw inspect.error;
  const detail = `${inspect.stdout || ''}${inspect.stderr || ''}`;
  if (inspect.status !== 0) {
    throw new Error(`codesign -dv -r - failed (${inspect.status}): ${detail.trim()}`);
  }
  const designated = detail.split(/\r?\n/).find((line) => line.includes('designated =>')) || '';
  if (identity !== '-' && (!designated || /\bcdhash\b/.test(designated))) {
    throw new Error(`Expected fixed certificate designated requirement, got: ${designated || detail.trim()}`);
  }

  console.log(`  • signed (${identity === '-' ? 'ad-hoc' : 'certificate'})  ${path.basename(app)}  ${designated.trim()}`);
};
