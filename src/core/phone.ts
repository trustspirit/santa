/**
 * Phone input helpers. Display format is for humans; `phoneDigits` is the
 * canonical value used for identity (must match santa_identity_key in SQL).
 */
const KOREA_PREFIX = /^\+82\s*0?/;

const isInternational = (raw: string): boolean => raw.trim().startsWith('+') && !KOREA_PREFIX.test(raw.trim());

/** `+82 10…` → `010…`; other `+` numbers keep the plus; everything else digits only. */
export function phoneDigits(raw: string): string {
  const trimmed = raw.trim();
  if (KOREA_PREFIX.test(trimmed)) return `0${trimmed.replace(KOREA_PREFIX, '').replace(/\D/g, '')}`;
  if (trimmed.startsWith('+')) return `+${trimmed.replace(/\D/g, '')}`;
  return trimmed.replace(/\D/g, '');
}

function formatDomestic(digits: string): string {
  const d = digits.slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length <= 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

export function formatPhone(raw: string): string {
  if (isInternational(raw)) return raw.replace(/[^\d +()-]/g, '');
  return formatDomestic(phoneDigits(raw));
}

export function isValidPhone(raw: string): boolean {
  const d = phoneDigits(raw);
  return /^010\d{8}$/.test(d) || (d.startsWith('+') && /^\+\d{8,15}$/.test(d));
}

const countDigits = (s: string): number => s.replace(/\D/g, '').length;

/** Caret index in `newValue` that sits after the same number of digits as before, skipping a following separator. */
export function caretAfterFormat(oldValue: string, oldCaret: number, newValue: string): number {
  const target = countDigits(oldValue.slice(0, oldCaret));
  if (target === 0) return 0;
  let seen = 0;
  let i = 0;
  while (i < newValue.length && seen < target) {
    if (/\d/.test(newValue[i])) seen++;
    i++;
  }
  while (i < newValue.length && /[-\s]/.test(newValue[i])) i++;
  return i;
}
