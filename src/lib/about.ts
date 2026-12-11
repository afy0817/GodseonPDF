import { applyI18n, type Key } from './i18n';
import { getAppVersion, openAboutLink, type AboutLinkKind } from './platform';
import { icon, setModalCommands } from './ui';

const GITHUB_ICON_SVG =
  '<svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>' +
  '</svg>';

const ABOUT_LINK_ITEMS: Array<{ kind: AboutLinkKind; key: Key; github?: boolean }> = [
  { kind: 'repo', key: 'about.repo', github: true },
  { kind: 'releases', key: 'about.releases' },
  { kind: 'issues', key: 'about.issues' },
  { kind: 'privacy', key: 'about.privacyLink' },
];

let closeActive: (() => void) | null = null;

function setAboutButtonActive(active: boolean) {
  const btn = document.getElementById('about-btn');
  if (!btn) return;
  btn.classList.toggle('active', active);
  btn.setAttribute('aria-pressed', String(active));
}

export function openAboutModal() {
  if (closeActive) {
    closeActive();
    return;
  }

  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const version = getAppVersion();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop about-backdrop';

  const modal = document.createElement('section');
  modal.className = 'about-modal';
  modal.tabIndex = -1;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'about-modal-title');

  const head = document.createElement('div');
  head.className = 'about-head';

  const headTop = document.createElement('div');
  headTop.className = 'about-head-top';

  const titleRow = document.createElement('div');
  titleRow.className = 'about-title-row';

  const appIcon = document.createElement('img');
  appIcon.className = 'about-icon';
  appIcon.src = './icon.png';
  appIcon.alt = '';
  appIcon.width = 24;
  appIcon.height = 24;

  const heading = document.createElement('h2');
  heading.id = 'about-modal-title';
  heading.dataset.i18n = 'about.title';

  titleRow.append(appIcon, heading);

  if (version) {
    const verBadge = document.createElement('span');
    verBadge.className = 'about-badge-ver';
    verBadge.textContent = version.startsWith('v') ? version : `v${version}`;
    titleRow.append(verBadge);
  }

  const licBadge = document.createElement('span');
  licBadge.className = 'about-badge-lic';
  licBadge.dataset.i18n = 'about.licenseName';
  titleRow.append(licBadge);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn about-close';
  closeBtn.dataset.i18nTitle = 'common.close';
  closeBtn.dataset.i18nAria = 'common.close';
  closeBtn.append(icon('X', 16));

  headTop.append(titleRow, closeBtn);

  const subtitle = document.createElement('p');
  subtitle.className = 'about-subtitle';
  subtitle.dataset.i18n = 'about.subtitle';

  head.append(headTop, subtitle);

  const divider1 = document.createElement('hr');
  divider1.className = 'about-divider';

  const dl = document.createElement('dl');
  dl.className = 'about-dl';

  const addRow = (dtKey: Key, content: Node | Node[]) => {
    const dt = document.createElement('dt');
    dt.dataset.i18n = dtKey;
    const dd = document.createElement('dd');
    if (Array.isArray(content)) dd.append(...content);
    else dd.append(content);
    dl.append(dt, dd);
  };

  const devStrong = document.createElement('strong');
  devStrong.dataset.i18n = 'about.developerName';
  const devHandle = document.createElement('span');
  devHandle.className = 'about-handle';
  devHandle.textContent = ' (@afy0817)';
  addRow('about.developer', [devStrong, devHandle]);

  const copyrightSpan = document.createElement('span');
  copyrightSpan.dataset.i18n = 'about.copyrightText';
  addRow('about.copyright', copyrightSpan);

  const licenseSpan = document.createElement('span');
  licenseSpan.dataset.i18n = 'about.licenseName';
  addRow('about.license', licenseSpan);

  const privacySpan = document.createElement('span');
  privacySpan.dataset.i18n = 'about.privacyText';
  addRow('about.privacy', privacySpan);

  const divider2 = document.createElement('hr');
  divider2.className = 'about-divider';

  const foot = document.createElement('div');
  foot.className = 'about-foot';

  const stack = document.createElement('div');
  stack.className = 'about-stack';
  for (const label of ['Electron', 'TypeScript', 'pdf.js (Apache-2.0)', 'pdf-lib (MIT)', 'Lucide (ISC)']) {
    const chip = document.createElement('span');
    chip.textContent = label;
    stack.append(chip);
  }
  const fontsChip = document.createElement('span');
  fontsChip.dataset.i18n = 'about.fontsStack';
  stack.append(fontsChip);

  const links = document.createElement('div');
  links.className = 'about-links';
  for (const item of ABOUT_LINK_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.dataset.aboutLink = item.kind;
    if (item.github) btn.insertAdjacentHTML('beforeend', GITHUB_ICON_SVG);
    const label = document.createElement('span');
    label.dataset.i18n = item.key;
    btn.append(label);
    btn.addEventListener('click', () => openAboutLink(item.kind));
    links.append(btn);
  }

  foot.append(stack, links);
  modal.append(head, divider1, dl, divider2, foot);
  backdrop.append(modal);
  applyI18n(backdrop);

  const close = () => {
    if (!closeActive) return;
    closeActive = null;
    window.removeEventListener('keydown', onKeyDown, true);
    setModalCommands(null);
    setAboutButtonActive(false);
    backdrop.remove();
    if (prevFocus?.isConnected) prevFocus.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  closeActive = close;
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) close();
  });
  window.addEventListener('keydown', onKeyDown, true);
  setModalCommands({ showAbout: close, escape: close });
  setAboutButtonActive(true);

  document.body.append(backdrop);
  modal.focus();
}
