// electron-builder afterSign 훅 (윈도우).
// 실행 파일의 PE 버전 리소스에 FileDescription · Comments · ProductName 을 채우고,
// electron-builder(resedit)가 ProductVersion 문자열을 4자리(1.2.0.0)로 쓰는 문제는
// SignPath 서명 요청의 숫자 버전(1.2.0) 확인과 어긋나므로 shortVersionWindows 가 있으면 3자리로 맞춘다.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const FILE_DESCRIPTION = 'Godseon PDF — PDF 편집기 (PDF Editor)';
const FILE_COMMENTS = '글자 입력, 이미지 첨부, 형광펜, 표, 서명, 페이지 삭제를 지원하는 크로스플랫폼 PDF 편집기 (PDF Editor)';

exports.default = async function afterSign(context) {
  if (context.electronPlatformName !== 'win32') return;
  const { appInfo } = context.packager;
  const version = appInfo.shortVersionWindows;
  const ResEdit = require('resedit');
  const exe = path.join(context.appOutDir, `${appInfo.productFilename}.exe`);
  const executable = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(executable);
  const [vi] = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  if (!vi) return;
  const values = {
    ProductName: appInfo.productName,
    FileDescription: FILE_DESCRIPTION,
    Comments: FILE_COMMENTS,
    OriginalFilename: path.basename(exe),
    ...(version ? { ProductVersion: version } : {}),
  };
  for (const lang of vi.getAllLanguagesForStringValues()) vi.setStringValues(lang, values);
  vi.outputToResourceEntries(res.entries);
  res.outputResource(executable);
  fs.writeFileSync(exe, Buffer.from(executable.generate()));
  console.log(`  • PE metadata  ${path.basename(exe)}  ProductName=${appInfo.productName}${version ? `  ProductVersion=${version}` : ''}`);
};
