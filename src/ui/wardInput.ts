import { searchWards, type Lang } from '../core/units';
import { h } from './dom';

/** Combobox: free text with up to 5 ward suggestions from the selected stake. */
export function bindWardInput(field: HTMLElement, input: HTMLInputElement, getUnitId: () => string, getLang: () => Lang): { refresh(): void } {
  const id = `wards-${Math.random().toString(36).slice(2, 8)}`;
  const list = h('ul', { class: 'listbox', role: 'listbox', id, hidden: true });
  field.append(list);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', id);
  input.setAttribute('aria-expanded', 'false');
  input.autocomplete = 'off';
  let active = -1;

  const close = () => { list.hidden = true; field.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); active = -1; };
  const choose = (value: string) => { input.value = value; close(); input.dispatchEvent(new Event('change', { bubbles: true })); };

  const refresh = () => {
    const unit = getUnitId();
    const lang = getLang();
    const q = input.value;
    const hits = unit ? searchWards(unit, q, lang, 5) : [];
    const exact = hits.length === 1 && hits[0][lang] === q.trim();
    if (!hits.length || exact || document.activeElement !== input) return close();
    list.replaceChildren(...hits.map((w, i) => {
      const label = w[lang];
      const at = q.trim() ? label.toLowerCase().indexOf(q.trim().toLowerCase()) : -1;
      const li = h('li', { role: 'option', id: `${id}-${i}`, 'aria-selected': 'false' });
      if (at >= 0) li.append(label.slice(0, at), h('mark', {}, label.slice(at, at + q.trim().length)), label.slice(at + q.trim().length));
      else li.append(label);
      li.addEventListener('pointerdown', e => { e.preventDefault(); choose(label); });
      return li;
    }));
    list.hidden = false;
    field.classList.add('open');
    input.setAttribute('aria-expanded', 'true');
    // keep suggestions above the on-screen keyboard
    setTimeout(() => list.scrollIntoView({ block: 'nearest' }), 50);
  };

  input.addEventListener('input', refresh);
  input.addEventListener('focus', refresh);
  input.addEventListener('blur', () => setTimeout(close, 100));
  input.addEventListener('keydown', e => {
    const items = [...list.children] as HTMLElement[];
    if (list.hidden || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
      input.setAttribute('aria-activedescendant', items[active].id);
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      choose(items[active].textContent ?? '');
    } else if (e.key === 'Escape') { e.stopPropagation(); close(); }
  });
  return { refresh };
}
