# GodseonPDF 개인정보처리방침

시행일: 2026-12-09

GodseonPDF 는 PC 에서 PDF 파일을 열고 고쳐 저장하는 데스크톱 프로그램입니다.

## 다루는 데이터

- 사용자가 직접 연 PDF 파일과, 페이지에 넣으려고 고른 이미지·글꼴 파일만 읽습니다.
- 편집한 결과는 사용자가 저장을 누를 때, 사용자가 고른 위치에만 씁니다. 이미지로 내보낼 때도 사용자가 고른 위치에만 씁니다.
- 직접 그린 **서명**과 추가한 글꼴은 다시 쓰도록 그 PC 의 앱 데이터 폴더(`signatures`, `fonts`)에만 저장합니다.
  서랍에서 지우면 그 파일도 지워집니다.
- 설정(화면 언어, 켤 때 새 버전 확인 여부, 건너뛴 버전)은 그 PC 의 앱 데이터 폴더 `settings.json` 에만 저장합니다.

## 데이터가 오가는 곳

- **GodseonPDF 는 파일 내용 · 사용 기록 · 기기 정보를 네트워크로 보내지 않습니다.** 개발자나 다른 서버로 보내는 것이 없습니다.
- 사용 통계, 광고, 분석 · 추적 도구, 오류 보고 전송을 쓰지 않습니다.
- **업데이트 확인 (macOS · Linux):** 앱을 켤 때 GitHub(`api.github.com`)에 이 저장소의 최신 릴리즈 정보를 한 번 묻습니다
  (**도움말 › 업데이트 확인…** 을 누를 때도). Windows(Microsoft Store · MSIX) 배포본은 업데이트를 Microsoft Store 가 관리하므로 GitHub 으로 요청을 보내지 않습니다. 보내는 것은 그 요청 하나뿐이고 — IP 주소처럼 인터넷 요청에 늘 따라가는 정보는
  GitHub 이 받습니다 — 요청에는 앱 이름(`GodseonPDF`)만 적고 앱 버전 · 파일 · 사용 정보는 넣지 않습니다.
  **도움말 › 켤 때 새 버전 확인** 을 끄면 켤 때는 묻지 않습니다. 새 버전의 **받기** · **릴리즈 노트** 는 누를 때만 기본 브라우저로 GitHub 페이지를 엽니다.
- Electron(Chromium)이 만드는 캐시·설정 파일은 그 PC 의 앱 데이터 폴더에만 남습니다 (윈도우: `%APPDATA%\GodseonPDF`,
  맥: `~/Library/Application Support/GodseonPDF`, 리눅스: `~/.config/GodseonPDF`). 지워도 프로그램은 그대로 동작합니다.

## 바뀌는 경우

이 문서가 바뀌면 이 저장소의 `PRIVACY.md` 를 고치고 시행일을 바꿉니다.

## 문의

[GitHub 저장소의 Issues](https://github.com/afy0817/GodseonPDF/issues) 로 문의하세요.

---

## Privacy Policy (English)

Effective: 2026-12-09

GodseonPDF is a desktop program for opening, editing and saving PDF files on your computer.

- It reads only the PDF files you open and the images and fonts you choose to add, and writes only where you choose when you save or export.
- Signatures you draw and fonts you add are kept only in the app data folder on your computer (`signatures`, `fonts`) so you can reuse them;
  removing one from the app deletes its file. Settings (interface language, whether to check for a new version at start, a skipped version)
  are kept only in `settings.json` in that folder.
- **No file contents, usage data or device information is sent over the network** — nothing goes to the developer or anyone else.
  There is no telemetry, advertising, analytics, tracking or crash reporting.
- **Update check (macOS & Linux):** when the app starts it asks GitHub (`api.github.com`) once for this repository's latest release
  (also when you choose **Help › Check for Updates…**). The Windows (Microsoft Store / MSIX) build does not send update requests to GitHub because Microsoft Store manages updates. That one request is all — GitHub receives what every web request carries,
  such as your IP address — and it carries only the app's name (`GodseonPDF`), no app version, file or usage information.
  Turn off **Help › Check for a New Version at Start** and it doesn't ask at start. A new version's **Download** and **Release Notes**
  open the GitHub page in your default browser only when you click them.
- Electron (Chromium) keeps its cache and settings only in the app data folder on your computer; deleting it does not affect the program.

Questions: [GitHub Issues](https://github.com/afy0817/GodseonPDF/issues).
