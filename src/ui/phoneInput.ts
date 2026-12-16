import { caretAfterFormat, formatPhone } from '../core/phone';

/** Formats as the user types (010-1234-5678) while keeping the caret after the same digit. */
export function bindPhoneInput(input: HTMLInputElement): void {
  input.type = 'tel';
  input.autocomplete = 'tel';
  input.inputMode = 'tel';
  input.addEventListener('input', () => {
    const old = input.value;
    const caret = input.selectionStart ?? old.length;
    const next = formatPhone(old);
    if (next === old) return;
    input.value = next;
    const pos = caretAfterFormat(old, caret, next);
    if (document.activeElement === input) input.setSelectionRange(pos, pos);
  });
}
