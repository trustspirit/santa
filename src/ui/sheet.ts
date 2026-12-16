import { h } from './dom';

export interface SheetHandle { close(): void; panel: HTMLElement; setContent(content: HTMLElement): void }

let openCount = 0;
/** Open sheets, newest last: a back press closes only the top one. */
const stack: Array<() => void> = [];

/**
 * Bottom sheet. Mobile rules:
 * - follows window.visualViewport so the sheet (and its CTA) sits on top of the on-screen keyboard
 * - focused inputs are scrolled into view inside the sheet
 * - back button / swipe-down / scrim tap / Escape close it (history entry pushed on open)
 */
export function openSheet(content: HTMLElement, opts: { onClose?: () => void; label?: string } = {}): SheetHandle {
  const body = h('div', { class: 'sheet-body' }, content);
  const grab = h('div', { class: 'grab', 'aria-hidden': 'true' });
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.label ?? '' }, grab, body);
  const scrim = h('div', { class: 'scrim' });
  const layer = h('div', { class: 'sheet-layer' }, scrim, panel);
  const previousFocus = document.activeElement as HTMLElement | null;

  document.body.append(layer);
  document.documentElement.classList.add('sheet-open');
  openCount++;
  requestAnimationFrame(() => layer.classList.add('in'));

  // keyboard-aware positioning
  const vv = window.visualViewport;
  const fit = () => {
    if (!vv) return;
    const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    panel.style.setProperty('--kb', `${keyboard}px`);
    panel.style.setProperty('--vvh', `${vv.height}px`);
  };
  fit();
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  const onFocusIn = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    if (!el.matches('input, select, textarea')) return;
    setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
  };
  panel.addEventListener('focusin', onFocusIn);

  let closed = false;
  let closing = false;
  const teardown = () => {
    if (closed) return;
    closed = true;
    closing = true;
    const at = stack.lastIndexOf(onPop);
    if (at >= 0) stack.splice(at, 1);
    vv?.removeEventListener('resize', fit);
    vv?.removeEventListener('scroll', fit);
    window.removeEventListener('popstate', onPop);
    document.removeEventListener('keydown', onKey);
    layer.classList.remove('in');
    const done = () => {
      layer.remove();
      if (--openCount === 0) document.documentElement.classList.remove('sheet-open');
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
    else setTimeout(done, 220);
    previousFocus?.focus?.({ preventScroll: true });
    opts.onClose?.();
  };

  // back button closes the sheet instead of leaving the page
  history.pushState({ sheet: true }, '');
  const onPop = () => { if (stack[stack.length - 1] === onPop) teardown(); };
  stack.push(onPop);
  window.addEventListener('popstate', onPop);
  const close = () => {
    if (closing) return;
    closing = true; // popstate is async: guard against a second back() before it lands
    history.back(); // triggers onPop → teardown
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') trapFocus(panel, e);
  };
  document.addEventListener('keydown', onKey);
  scrim.addEventListener('click', close);
  enableDragToClose(panel, grab, body, close);

  setTimeout(() => (panel.querySelector<HTMLElement>('[autofocus]') ?? panel).focus({ preventScroll: true }), 50);
  panel.tabIndex = -1;

  return {
    close,
    panel,
    setContent(next) {
      body.replaceChildren(next);
      body.scrollTop = 0;
    },
  };
}

function trapFocus(panel: HTMLElement, e: KeyboardEvent): void {
  const items = [...panel.querySelectorAll<HTMLElement>('button, input, select, a[href], [tabindex="0"]')].filter(el => !el.hasAttribute('disabled') && el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
  else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
}

/** Drag down from the handle (or from the top of scrolled-to-top content) to dismiss. */
function enableDragToClose(panel: HTMLElement, grab: HTMLElement, body: HTMLElement, close: () => void): void {
  let startY = 0, startT = 0, dy = 0, dragging = false;
  const start = (e: TouchEvent) => {
    const fromGrab = e.target === grab;
    if (!fromGrab && (body.scrollTop > 0 || (e.target as Element).closest('input, select, textarea, [role="listbox"]'))) return;
    dragging = true; startY = e.touches[0].clientY; startT = performance.now(); dy = 0;
    panel.style.transition = 'none';
  };
  const move = (e: TouchEvent) => {
    if (!dragging) return;
    dy = Math.max(0, e.touches[0].clientY - startY);
    if (dy > 0) panel.style.transform = `translateY(${dy}px)`;
  };
  const end = () => {
    if (!dragging) return;
    dragging = false;
    panel.style.transition = '';
    const velocity = dy / Math.max(1, performance.now() - startT);
    if (dy > panel.offsetHeight * 0.3 || velocity > 0.5) close();
    else panel.style.transform = '';
  };
  panel.addEventListener('touchstart', start, { passive: true });
  panel.addEventListener('touchmove', move, { passive: true });
  panel.addEventListener('touchend', end);
}
