# GodseonPDF

맥 · 윈도우 · 우분투에서 쓰는 가벼운 PDF 편집기입니다. 화면은 **한국어 / English** 를 지원합니다.

- **글자 입력** — 페이지 아무 곳이나 눌러 글상자를 만듭니다. 한글, 글자 크기·색·굵게, 나눔고딕/나눔명조. 입력하는 중에도 테두리나 손잡이를 끌어 옮길 수 있습니다.
  저장한 PDF에서도 글자를 검색·복사할 수 있습니다.
- **글꼴 추가** — 컴퓨터에 있는 글꼴 파일(TTF · OTF · TTC)을 추가해 글상자에 쓸 수 있습니다. 윈도우의 바탕·굴림(.ttc), 맥의 Apple SD Gothic Neo,
  우분투의 Noto CJK 처럼 글꼴 모음(TTC)이면 그 안에서 고릅니다. 추가한 글꼴은 저장해 두었다가 다음에도 씁니다.
- **기존 글자 고치기 · 복사** — 선택(V) 도구에서 PDF 본문 글자를 드래그해 ⌘/Ctrl+C 또는 우클릭 › 복사로 복사합니다.
  **글자 고치기**(R) 로 원래 글자를 눌러 그 자리에서 고치거나 지우면, 저장할 때 원래 글자는 실제로 지워지고
  비슷한 글꼴(명조 → 나눔명조, 고딕 → 나눔고딕)·같은 크기·같은 색으로 다시 씁니다.
- **이미지 첨부** — PNG · JPG · GIF · WEBP · BMP (투명 PNG 지원). 끌어서 옮기고 모서리로 크기를 바꿉니다. 파일을 창에 끌어다 놓거나 붙여넣기(⌘/Ctrl+V)도 됩니다.
- **형광펜** — 드래그해서 칠합니다 (Shift: 직선). 색·굵기를 고르고, 지우개로 지웁니다.
- **표** — 행·열 수를 정해 넣고, 칸을 눌러 입력합니다. 칸 너비에 맞춰 자동 줄바꿈되고 행 높이가 늘어납니다. Tab 으로 다음 칸,
  행·열 추가/삭제, 경계선을 끌어 크기 조절, 머리글 행, 가운데 정렬.
- **페이지 삭제** — 왼쪽 페이지 목록의 휴지통 버튼, 또는 여러 장을 고른 뒤(⌘/Ctrl·Shift+클릭) Delete.
- **서명** — 서명 칸에 마우스·펜으로 그리면 여백을 잘라 낸 투명 PNG 로 만들어 오른쪽 **서명 서랍**에 모아 둡니다.
  서랍에서 페이지로 끌어다 놓거나 눌러서 넣고, 다음에 실행해도 그대로 남아 있습니다.
- **이미지로 저장** — 고른 페이지나 전체 페이지를 PNG · JPG 로 내보냅니다 (72 / 150 / 300 dpi). 여러 장이면 ZIP 파일 하나로 묶거나
  폴더에 낱장으로 저장합니다. 넣은 글자·이미지·형광펜·표도 함께 들어갑니다.
- 실행 취소/다시 실행, 확대/축소, 암호 걸린 PDF 열기, 한글 문서(CMap) 표시.
- **문서 전체 글꼴 바꾸기 (실험 기능)** — 모든 글자를 나눔고딕·나눔명조로 다시 씁니다. 결과는 저장 전에 확인하고 실행 취소할 수 있습니다.
- **앱 업데이트** — macOS · Linux 에서는 켤 때 지금 버전과 GitHub 의 최신 릴리즈를 견줍니다. 새 버전이 있으면 화면 오른쪽 아래 알림과 도구 막대 오른쪽 끝의
  **새 버전** 단추로 알려 주고, **받기**(이 컴퓨터용 설치 파일을 브라우저로 — 맞는 파일이 없으면 릴리즈 페이지) · **릴리즈 노트** · **이 버전 건너뛰기** 를 고릅니다.
  앱 안에서 내려받아 설치하지는 않습니다. **도움말 › 켤 때 새 버전 확인** 을 끄면 **도움말 › 업데이트 확인…** 을 누를 때만 묻습니다
  (GitHub 에 요청 하나 — [개인정보처리방침](PRIVACY.md)). Windows(Microsoft Store) 는 Store 가 업데이트를 관리하므로 앱 내 업데이트 확인·알림·메뉴가 숨겨집니다.
- **앱 정보** — 도구 막대 오른쪽 끝의 정보(`i`) 버튼 또는 **도움말 › Godseon PDF 정보** (macOS 앱 메뉴 포함)에서 현재 버전, 개발자, 카피라이트, MIT 라이선스, 개인정보 보호 안내, 사용 오픈소스 구성 요소와 GitHub 저장소 · 릴리즈 노트 · 버그 제보 · 개인정보 처리방침 링크를 확인합니다.

## 설치

macOS · Ubuntu 는 [Releases](https://github.com/afy0817/GodseonPDF/releases) 에서, Windows 는 **[Microsoft Store](https://apps.microsoft.com/detail/9N8J61P23ZDC)** 에서 설치합니다.

| OS | 파일 / 설치처 |
| --- | --- |
| macOS | `GodseonPDF-<버전>-mac-arm64.dmg` (Apple 실리콘) / `-mac-x64.dmg` (인텔) |
| Windows | **[Microsoft Store](https://apps.microsoft.com/detail/9N8J61P23ZDC)** (MSIX — Microsoft 인증·서명) |
| Ubuntu | `GodseonPDF-<버전>-linux-*.deb` (권장) / `.AppImage` |

- **macOS**: 처음 열 때 "확인되지 않은 개발자" 라고 나오면 **시스템 설정 › 개인정보 보호 및 보안** 에서 **그래도 열기** 를 누릅니다
  (Apple 공증 전이라 처음 한 번만 허용이 필요합니다. 릴리즈 빌드는 고정 자체 서명 인증서로 서명되어 업데이트 후에도 폴더 접근 권한이 유지됩니다).
- **Windows**: [Microsoft Store](https://apps.microsoft.com/detail/9N8J61P23ZDC) 에서 설치합니다 (MSIX 패키지, Microsoft 인증·서명 및 자동 업데이트 적용). PDF 의 '연결 프로그램' 목록에 자동 등록됩니다.
- **Ubuntu**: `sudo apt install ./GodseonPDF-*.deb`. AppImage 는 Ubuntu 24.04 이상에서 보안 설정(AppArmor) 때문에 바로 실행되지 않을 수 있어 deb 를 권합니다.

## 사용법

| 하고 싶은 것 | 방법 |
| --- | --- |
| 열기 | **열기** 버튼, ⌘/Ctrl+O, 또는 PDF 를 창에 끌어다 놓기 |
| 글자 넣기 | **텍스트**(T) → 페이지 클릭 → 입력 → Esc 로 끝내기. 입력하는 중에도 점선 테두리나 왼쪽 위 손잡이를 끌면 옮겨지고, 놓으면 이어서 입력합니다. 글상자를 다시 누르면 고칩니다 |
| 글꼴 추가 | 텍스트 옵션의 글꼴 목록 › **글꼴 추가…** → TTF·OTF·TTC 파일 선택 (윈도우 `C:\Windows\Fonts`, 맥 `/System/Library/Fonts`·`~/Library/Fonts`, 우분투 `/usr/share/fonts`). 목록에서 지우려면 옆의 휴지통 |
| 원래 글자 고치기 | **글자 고치기**(R) → 마우스를 올리면 고칠 수 있는 글줄이 점선으로 보임 → 눌러서 고치기. 글자를 다 지우면 원래 글자 지우기. **원래대로** 로 되돌리기 |
| 이미지 넣기 | **이미지**(I), 이미지 파일을 페이지에 끌어다 놓기, 또는 붙여넣기 |
| 서명 | **서명**(S) 으로 오른쪽 서랍 열기 → **새 서명 만들기** → 그리기 (색·굵기, 되돌리기 ⌘/Ctrl+Z) → **저장하고 넣기**(지금 보는 페이지에) 또는 **서랍에 저장**. 서랍의 서명은 페이지로 끌어다 놓거나 눌러서 넣고, 모서리로 크기 조절. 휴지통으로 서랍에서 지우기 (알림의 실행 취소로 되살리기) |
| 형광펜 | **형광펜**(H) → 드래그. Shift 를 누르면 직선. **지우개**(E) 로 문질러 지우기 |
| 표 넣기 | **표**(G) → 옵션 막대에서 행·열 수 → 페이지 클릭 → 첫 칸부터 입력, Tab/Shift+Tab 으로 이동 (마지막 칸에서 Tab: 행 추가) |
| 표 고치기 | 표를 누르면 옵션 막대에 행·열 추가/삭제, 정렬, 머리글 행. 선을 끌면 크기 조절, 왼쪽 위 손잡이로 이동 |
| 글자 복사 | **선택**(V) → PDF 본문 글자를 드래그해 ⌘/Ctrl+C 또는 우클릭 › 복사 (입력 중인 글상자·표 칸에서도 우클릭 편집 메뉴 지원) |
| 옮기기·지우기 | **선택**(V) → 주석 클릭·끌어서 이동, 방향키(Shift: 10pt), Delete 로 삭제 |
| 페이지 삭제 | 페이지 목록의 휴지통, 또는 **페이지 삭제** 버튼 (선택한 페이지, 없으면 현재 페이지) |
| 저장 | **저장**(⌘/Ctrl+S) 은 원래 파일에 덮어쓰기, **다른 이름으로 저장**(⌘/Ctrl+Shift+S) |
| 이미지로 저장 | 페이지 목록에서 페이지를 고르고(⌘/Ctrl·Shift+클릭) **이미지로 저장** 버튼 또는 **파일 › 이미지로 내보내기…**(⌘/Ctrl+Shift+E). 고른 페이지·현재 페이지·전체·직접 지정(예: `1-3, 5, 8-`) 중에서 고르고, 형식(PNG/JPG)·해상도·저장 방법(ZIP 하나 / 폴더에 낱장)을 정합니다. 파일 이름은 `문서이름_p01.png` 처럼 페이지 번호가 붙습니다 |
| 확대/축소 | ⌘/Ctrl + `=` / `-`, ⌘/Ctrl+0(실제 크기), ⌘/Ctrl+9(폭 맞춤), ⌘/Ctrl+휠·트랙패드 확대 |
| 언어 | 도구 막대 오른쪽 끝 언어 버튼, 또는 **보기 › Language / 언어**. 처음에는 OS 언어를 따릅니다 |
| 앱 정보 | 도구 막대 오른쪽 끝 정보(`i`) 버튼, 또는 **도움말 › Godseon PDF 정보** (macOS 는 앱 메뉴에서도 열 수 있음). 버전 · 라이선스 · 개인정보 보호 안내와 GitHub 링크를 확인합니다 |
| 업데이트 | macOS · Linux: **도움말 › 업데이트 확인…** → 최신 버전인지, 새 버전이면 **받기** · **릴리즈 노트** · **이 버전 건너뛰기**(취소도 여기서). 켤 때 알림은 **닫기** 를 누르면 이번 실행 동안 숨고, 건너뛴 버전은 더 새 버전이 나올 때까지 알리지 않습니다. 켤 때 확인은 **도움말 › 켤 때 새 버전 확인** (또는 업데이트 대화상자의 체크). Windows(Microsoft Store) 는 Store 가 업데이트를 관리해 앱 내 업데이트 메뉴가 숨겨집니다 |

### 저장 방식과 주의할 점

- 넣은 글자·이미지·형광펜·표는 **PDF 페이지 내용에 직접** 들어갑니다. 다른 PDF 프로그램에서도 똑같이 보이고, 글자는 검색·복사됩니다.
- 앱을 켜 둔 동안에는 몇 번을 저장해도 계속 고칠 수 있습니다 (저장할 때마다 처음 연 원본에 편집 내용을 다시 넣습니다).
  하지만 **저장한 파일을 다시 열면** 넣었던 것들은 일반 PDF 내용이 되어 이 앱에서 옮기거나 고칠 수 없습니다. 원본이 필요하면 **다른 이름으로 저장** 하세요.
- **기존 글자 고치기**: PDF 는 글자를 '이 위치에 이 글자를 찍어라' 는 조각으로 저장하고 글꼴도 쓰인 글자만 들어 있어서,
  고친 글줄만 지우고 비슷한 글꼴로 다시 씁니다. 원래 글자를 확실히 지울 수 없는 곳(폭 정보가 없는 글꼴 등)은 배경색으로 덮기만 하며,
  저장할 때 몇 곳인지 알려 줍니다 — 그런 곳은 검색·복사하면 원래 글자가 나올 수 있습니다. 글줄이 길어져도 뒤 글자가 밀리지는 않습니다.
  스캔한 PDF 는 글자가 그림이라 고칠 수 없습니다.
- **문서 전체 글꼴 바꾸기**는 실험 기능입니다. 원래 글꼴과 모양이 달라지고 문서에 따라 글자가 깨질 수 있습니다.
  원래 PDF 에서 굵게 보이도록 덧칠만 한 글자는 보통 굵기로 바뀝니다 (필요하면 그 글줄을 눌러 굵게).
- 추가한 글꼴은 쓰인 글자만 PDF 에 들어갑니다. 굵은 글꼴 파일이 따로 없는 글꼴의 **굵게**는 흉내 낸 굵기(글자 외곽선을 같이 칠함)입니다.
  글꼴 라이선스가 문서에 넣는 것(임베딩)을 막고 있으면 추가할 때 알려 줍니다. 오래된 맥 글꼴처럼 화면 엔진이 거부하는 부분이 있는 파일은 추가할 때 그 부분을 손질합니다.
- 글꼴은 나눔고딕·나눔명조와 보조 글꼴(Noto Sans KR 파생: ㈜ ① ✓ 같은 기호, 가나 등)을 씁니다. 이모지처럼 어느 글꼴에도 없는 문자는 PDF 에 나오지 않으며, 저장할 때 알려 줍니다.
- 암호로 열어야 하는 PDF 는 저장한 파일도 같은 암호로 보호됩니다. 인쇄·복사 제한 같은 보안 설정만 있는 PDF 는 저장하면 제한이 풀립니다.
- 디지털 서명이 들어 있는 PDF 는 고쳐서 저장하면 그 서명이 더 이상 유효하지 않습니다.
- **서명** 기능은 손글씨 서명을 그림(PNG)으로 넣는 것으로, 공동인증서 같은 전자서명(디지털 서명)이 아닙니다.
  같은 서명을 여러 곳에 넣어도 PDF 에는 그림이 한 번만 들어갑니다. 서명 서랍은 앱 데이터 폴더의 `signatures` 에 저장됩니다.
- **이미지로 저장**은 저장할 때와 같은 결과(편집 내용 포함, 지운 페이지 제외)를 그립니다. 열린 PDF 파일은 바꾸지 않습니다.
  저장할 곳을 먼저 고른 뒤 한 장씩 그려 바로 쓰므로 큰 문서도 메모리를 많이 쓰지 않고, 진행 중에 **취소** 할 수 있습니다
  (취소하거나 실패하면 쓰다 만 파일은 지웁니다). 아주 큰 페이지(도면·포스터 등)는 한 장이 6천만 픽셀을 넘지 않도록 줄여서 그립니다.

## 개발

Node.js 22.12 이상(24 권장)이 필요합니다.

```bash
pnpm install
pnpm run dev         # 개발 모드 (Vite 개발 서버 + Electron)
pnpm start           # 배포용으로 빌드해서 실행
pnpm run typecheck
pnpm run test:unit   # 원래 글자 지우기(내용 스트림 편집)·ZIP 작성·페이지 범위·업데이트 확인 단위 테스트 — poppler 의 pdftotext, python3 필요
pnpm run test:e2e    # 실제 앱을 띄워 편집·저장을 끝까지 검사 (pnpm run build 후, poppler 의 pdftoppm·pdftotext 필요)
```

macOS 의 개발 모드는 이름·아이콘을 Godseon PDF 로 바꾼 Electron 사본(`node_modules/.cache/godseon-dev`)으로 실행해서 메뉴 막대·Dock 에 "Electron" 대신 Godseon PDF 가 보입니다.

배포 파일:

```bash
pnpm run dist:mac    # release/GodseonPDF-<버전>-mac-<arch>.dmg (기본 ad-hoc, MACOS_SIGNING_IDENTITY 설정 시 해당 인증서 서명)
pnpm run dist:linux  # release/*.AppImage, *.deb (x64, arm64)
pnpm run dist:win    # release/win-unpacked → MSIX 패키징:
                     #   node scripts/pack-msix.mjs → dist/GodseonPDF-<버전>-x64.msix
```

릴리스: 버전 태그를 push 하면 GitHub Actions(`.github/workflows/build.yml`)가 세 OS 를 빌드해 Release 를 만듭니다.
`v1.2.0-beta` 처럼 `-` 가 붙은 태그는 프리릴리즈로 올라가, 앱의 업데이트 확인(GitHub `releases/latest`)에 잡히지 않습니다.

```bash
git tag v1.0.0
git push origin v1.0.0
```

### 윈도우 배포 (Microsoft Store · MSIX)

Windows 는 **[Microsoft Store](https://apps.microsoft.com/detail/9N8J61P23ZDC)** (Product ID `9N8J61P23ZDC`)를 통해 MSIX 패키지로만 배포하며, Microsoft 인증·서명 및 자동 업데이트가 적용됩니다.

1. GitHub Actions(`.github/workflows/build.yml`)는 `v*` 태그마다 `release/win-unpacked` + `packaging/windows/AppxManifest.xml` + `packaging/windows/assets/` 로 `GodseonPDF-<버전>-x64.msix` 를 만들어 워크플로 아티팩트(`msix-windows`)에 보관합니다.
2. 정식 태그 push 마다 저장소 Secrets(`MSSTORE_TENANT_ID`, `MSSTORE_CLIENT_ID`, `MSSTORE_CLIENT_SECRET`)와 Variables(`MSSTORE_PRODUCT_ID`, 선택 오버라이드: `MSSTORE_IDENTITY_NAME`, `MSSTORE_PUBLISHER`, `MSSTORE_PUBLISHER_DISPLAY_NAME`, `MSSTORE_SELLER_ID`)를 사용해 `msstore-cli` 로 Partner Center 에 자동 제출합니다.
3. Microsoft Store(MSIX) 실행 시 `process.windowsStore` 를 자동 감지해 앱 내 GitHub 업데이트 확인·알림·메뉴를 숨깁니다(업데이트는 Store 가 관리).

### macOS 코드 서명

릴리즈 워크플로(`.github/workflows/build.yml`)는 저장소 Secrets(`MACOS_CERTIFICATE`, `MACOS_CERTIFICATE_PASSWORD`, `MACOS_SIGNING_IDENTITY`)가 모두 있으면
임시 키체인에 인증서를 임포트해 `scripts/after-pack.cjs` 로 서명하고, 없으면 ad-hoc(`-`) 서명으로 폴백합니다 (Apple 공증 없음).
고정 자체 서명 인증서를 사용하면 앱의 `designated requirement` 가 매 빌드 바뀌는 `cdhash` 대신 인증서 지문(`certificate leaf`)에 묶여
업데이트 후에도 Documents · Desktop · Downloads 등 폴더 접근 권한이 초기화되지 않습니다.

### 구조

```
electron/main.cjs      창·메뉴·파일 열기/저장·저장 안 한 변경 확인·언어 설정 (app:// 프로토콜로 화면을 띄움)
electron/update.cjs    업데이트 확인: 버전 비교, GitHub 응답 해석, 받을 파일 고르기, 대화상자 문구, 요청 (요청·링크 열기는 메인 프로세스)
electron/settings.cjs  설정 파일 (settings.json: 언어, 켤 때 새 버전 확인, 건너뛴 버전)
electron/i18n.cjs      메뉴·대화상자 문구 (한국어/English)
electron/preload.cjs   화면에 노출하는 최소 API
src/main.ts            화면 진입점: 열기·저장·명령·끌어다 놓기
src/lib/i18n.ts        화면 문구 (한국어/English)
src/lib/viewer.ts      pdf.js 페이지·텍스트 선택 레이어 그리기, 배율, 보이는 페이지만 그리기
src/lib/overlay.ts     글상자·이미지·형광펜·표·덮개를 페이지 위에 그리기
src/lib/interactions.ts / editor.ts   마우스 조작, 편집 상태, 실행 취소
src/lib/table.ts / textLayout.ts      표 배치, 글자 폭 측정·줄바꿈 (화면과 저장이 같은 계산)
src/lib/userFonts.ts   사용자가 추가한 글꼴 (화면 표시·저장)
electron/fonts.cjs     추가한 글꼴 저장, TTC 나누기, 화면 엔진용 손질
src/lib/textRuns.ts    PDF 에 원래 있던 글줄 찾기, 배경·글자색 읽기 (기존 글자 고치기)
src/lib/contentEdit.ts 내용 스트림에서 원래 글자 그리기 명령을 찾아 지우기
src/lib/convert.ts     문서 전체 글꼴 바꾸기
src/lib/exporter.ts    pdf-lib 로 원본 PDF 에 편집 내용을 넣어 저장
src/lib/imageExport.ts / exportDialog.ts / zip.ts   이미지로 내보내기 (페이지 그리기, 대화상자, 압축 없는 ZIP 작성)
src/lib/signaturePad.ts / signatures.ts             서명 그리기(여백 자르기·투명 PNG), 서명 서랍(끌어다 놓기)
src/lib/update.ts      켤 때 새 버전 알림, 도구 막대 '새 버전' 단추
src/lib/about.ts       앱 정보 모달 (버전·개발자·라이선스·개인정보·오픈소스 스택·GitHub 링크)
electron/signatures.cjs  서명 서랍 저장 (앱 데이터 폴더)
packaging/windows/     MSIX 매니페스트(AppxManifest.xml) 및 타일 자산
scripts/pack-msix.mjs  MSIX 스테이징 · MakeAppx 패키징 스크립트
```

## 라이선스

[MIT](LICENSE). 들어 있는 오픈 소스 구성 요소:
[Electron](https://www.electronjs.org) (MIT, Chromium 라이선스는 배포 파일의 `LICENSES.chromium.html`),
[pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0), [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) (MIT),
[@cantoo/fontkit](https://github.com/cantoo-scribe/fontkit) (MIT), [Lucide](https://lucide.dev) 아이콘 (ISC),
나눔고딕·나눔명조 (SIL OFL 1.1, `public/fonts/NanumGothic-OFL.txt`, `NanumMyeongjo-OFL.txt`),
Noto Sans KR 파생 보조 글꼴 (SIL OFL 1.1, `public/fonts/GodseonFallback-OFL.txt`).

---

## English

GodseonPDF is a lightweight PDF editor for macOS, Windows and Ubuntu. The interface is available in **Korean and English**
(follows the OS language; switch with the language button at the right end of the toolbar or **View › Language**).

- **Text** anywhere on a page (Korean supported; size, color, bold, sans/serif). Saved text stays searchable.
- **Add your own fonts** (TTF, OTF, TTC — pick one font from a collection such as Windows' Batang/Gulim, macOS' Apple SD Gothic Neo or Ubuntu's Noto CJK). Added fonts are kept for next time.
- **Select, copy & edit existing text**: drag across PDF text with the Select tool (V) to copy (⌘/Ctrl+C or right-click › Copy).
  With **Edit text** (R), click a line that is already in the PDF to change or delete it. When saving, the original glyphs are removed
  and the line is rewritten in a similar font, size and color. Where the original can't be removed safely, it is covered instead (you are told how many places).
- **Images** (PNG/JPG/GIF/WEBP/BMP, transparency): move, resize, drag & drop, paste.
- **Highlighter** (Shift for straight lines) with colors, width and an eraser.
- **Tables**: choose rows/columns, type into cells (auto wrap, Tab to the next cell, Tab on the last cell adds a row),
  add/delete rows and columns, drag borders to resize, header row, center alignment.
- **Delete pages** from the page list. Undo/redo, zoom, password-protected PDFs.
- **Signatures**: draw your signature with a mouse or pen; it is trimmed to a transparent PNG and kept in the **Signatures** drawer on the right,
  from where you drag it onto pages or click to place it. Saved signatures stay for next time (this is a handwritten image, not a digital certificate signature).
- **Save pages as images**: export the selected pages, the current page, all pages or a custom range (e.g. `1-3, 5, 8-`) as PNG or JPG
  at 72/150/300 dpi — as one ZIP file or as separate files in a folder (**File › Export as Images…**, ⌘/Ctrl+Shift+E). Your edits are included.
- **Change all fonts (experimental)**: rewrite every line in Nanum Gothic / Nanum Myeongjo; check the result and undo before saving.
- **App updates**: on macOS and Linux, at start the app compares its version with the latest GitHub release. A new version shows a notice at the bottom right
  and a **New version** button at the right end of the toolbar, with **Download** (this computer's installer in your browser — or the release page),
  **Release notes** and **Skip this version**. It does not install updates itself. **Help › Check for Updates…** checks now;
  turn off **Help › Check for a New Version at Start** to check only when you ask. On Windows (Microsoft Store), updates are managed by the Store and the in-app update UI is hidden.
- **About**: click the info (`i`) button at the right end of the toolbar or choose **Help › About Godseon PDF** (also in the macOS app menu) to view version, developer, copyright, MIT license, local privacy notice, open-source stack, and links to GitHub repository, release notes, issues, and privacy policy.

Edits are written into the page content when you save, so they look the same in every PDF viewer. While the app stays open you can keep
editing and re-saving; once a saved file is reopened, earlier edits are regular PDF content. Download from
[Releases](https://github.com/afy0817/GodseonPDF/releases) (macOS · Ubuntu) or the **[Microsoft Store](https://apps.microsoft.com/detail/9N8J61P23ZDC)** (Windows). On macOS, use **System Settings › Privacy & Security › Open Anyway** on first launch (release builds are signed with a persistent self-signed certificate without Apple notarization so folder permissions survive updates);
on Windows, install from the **[Microsoft Store](https://apps.microsoft.com/detail/9N8J61P23ZDC)** (MSIX, certified and signed by Microsoft; updates are managed by the Store so the in-app GitHub update check is hidden). No file or usage information is sent over the network; on macOS and Linux, at start the
app only asks GitHub whether a new version exists (you can turn this off in the Help menu) — see the [privacy policy](PRIVACY.md).
