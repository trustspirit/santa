type Attrs = Record<string, string | number | boolean | undefined | null | EventListener>;

/** Tiny element factory: h('button', { class: 'x', onclick: fn }, 'label'). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, attrs: Attrs = {}, ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export const setText = (el: Element, text: string): void => {
  if (el.textContent !== text) el.textContent = text;
};

export const toggleClass = (el: Element, cls: string, on: boolean): void => {
  el.classList.toggle(cls, on);
};
