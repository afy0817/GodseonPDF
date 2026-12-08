// 업데이트 확인 1단계의 화면 쪽 (2026-11-30): 켤 때 찾은 새 버전 알림(오른쪽 아래)과 도구 막대의 '새 버전' 단추.
// 확인 · 설정 저장 · 링크 열기는 메인 프로세스(electron/main.cjs · update.cjs)가 한다. 여기는 받은 상태를 그리고,
// 누른 단추의 이름만 돌려보낸다 (여는 주소는 메인이 GitHub 것만 고른다).
import { t } from './i18n';
import * as platform from './platform';
import { $ } from './ui';

let state: platform.UpdateState = { pending: null, notice: false };

// 도구 막대는 기본 창(1280)에서도 OS 글꼴 폭(특히 Windows)이나 '새 버전' 단추 유무에 따라 꽉 찰 수 있어 단계별로 자리를 만든다.
// 넘치지 않는 첫 단계를 고른다: 그대로 → 이미지·서명 이름 숨김 → (새 버전 단추 있으면) 단추 글자 숨김(점만) → 도구 이름 숨김 (styles.css).
// 다 안 되면(아이콘이 눌리는 아주 좁은 창) 가장 작은 모양에 원래 배치(눌림 허용)로 둔다.
const FIT_CLASSES = ['fit-labels', 'fit-compact', 'fit-tools'];
const FIT_STEPS_WITH_UPDATE = [[], ['fit-labels'], ['fit-labels', 'fit-compact'], ['fit-labels', 'fit-tools'], ['fit-labels', 'fit-compact', 'fit-tools']];
const FIT_STEPS_PLAIN = [[], ['fit-labels'], ['fit-labels', 'fit-tools']];

/** 묶음(왼쪽 · 가운데 · 오른쪽)마다 단추가 자기 칸 안에 있고, 도구 막대 밖으로 나가지 않는가 */
function fits(bar: HTMLElement): boolean {
  if (bar.scrollWidth > bar.clientWidth + 1) return false;
  for (const group of bar.children) {
    const box = group.getBoundingClientRect();
    for (const el of group.children) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < box.left - 1 || r.right > box.right + 1)) return false;
    }
  }
  return true;
}

function fitToolbar() {
  const bar = $('#toolbar');
  const steps = $('#update-btn').hidden ? FIT_STEPS_PLAIN : FIT_STEPS_WITH_UPDATE;
  bar.classList.remove('fit-strict', ...FIT_CLASSES);
  bar.classList.add('fit-strict');
  for (const step of steps) {
    bar.classList.remove(...FIT_CLASSES);
    bar.classList.add(...step);
    if (fits(bar)) return;
  }
  bar.classList.remove('fit-strict');
}

/** 메인이 보낸 상태를 그린다. 인자 없이 부르면 마지막 상태를 다시 그린다 (언어가 바뀔 때) */
export function renderUpdate(next: platform.UpdateState = state) {
  state = next;
  const p = state.pending;
  const btn = $<HTMLButtonElement>('#update-btn');
  btn.hidden = !p;
  if (p) btn.title = t('update.button.title', { version: p.version });
  if (p) btn.setAttribute('aria-label', btn.title); // 점만 남았을 때도 이름이 있도록
  else btn.removeAttribute('aria-label');
  fitToolbar();

  let notice = document.getElementById('update-notice');
  if (!p || !state.notice) {
    notice?.remove();
    return;
  }
  if (!notice) {
    notice = document.createElement('section');
    notice.id = 'update-notice';
    notice.className = 'update-notice';
    notice.setAttribute('role', 'status');
    $('#app').append(notice);
  }
  notice.setAttribute('aria-label', t('update.noticeTitle', { version: p.version }));
  notice.replaceChildren(...noticeContent(p));
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function noticeContent(p: NonNullable<platform.UpdateState['pending']>): HTMLElement[] {
  const head = document.createElement('div');
  head.className = 'update-notice-head';
  const title = document.createElement('b');
  title.textContent = t('update.noticeTitle', { version: p.version });
  // 닫기: 이번 실행 동안 숨긴다 (다른 창의 알림도 메인이 같이 숨긴다)
  const close = button(t('common.close'), 'update-notice-close', () => {
    renderUpdate({ ...state, notice: false });
    platform.updateAction('dismiss');
  });
  head.append(title, close);

  const when = document.createElement('p');
  when.textContent = p.date ? t('update.noticeDate', { current: p.current, date: p.date }) : t('update.noticeNoDate', { current: p.current });
  const help = document.createElement('p');
  help.className = 'update-notice-help';
  help.textContent = p.file ? t('update.noticeFile', { file: p.file }) : t('update.noticePage');

  const actions = document.createElement('div');
  actions.className = 'update-notice-actions';
  actions.append(
    button(t('update.skip'), 'update-notice-btn', () => {
      renderUpdate({ pending: null, notice: false });
      platform.updateAction('skip');
    }),
    button(t('update.notes'), 'update-notice-btn', () => platform.updateAction('notes')),
    button(t('update.download'), 'update-notice-btn primary', () => platform.updateAction('download')),
  );
  return [head, when, help, actions];
}

export function setupUpdate() {
  $('#update-btn').addEventListener('click', () => platform.updateAction('show'));
  platform.onUpdateState((s) => renderUpdate(s));
  fitToolbar();
  void document.fonts?.ready.then(() => fitToolbar());
  // 창 폭이 바뀌면 다시 맞춘다 (클래스를 바꿔도 도구 막대 크기는 그대로라 되먹임이 없다)
  new ResizeObserver(() => fitToolbar()).observe($('#toolbar'));
}
