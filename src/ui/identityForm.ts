import { isValidPhone } from '../core/phone';
import { canonicalWard, findUnit, listUnits } from '../core/units';
import type { Identity } from '../core/identity';
import { getLang, t } from '../i18n';
import { h } from './dom';
import { bindPhoneInput } from './phoneInput';

export interface IdentityForm { el: HTMLElement; value(): Identity; isValid(): boolean; onChange(fn: () => void): void }

/** Stake select → ward select → name → phone. Both pickers are native selects so phones show a picker, not the keyboard. */
export function createIdentityForm(initial: Identity | null): IdentityForm {
  const lang = getLang();
  const stake = h('select', { id: 'f-stake', name: 'stake', required: true },
    h('option', { value: '' }, t('fieldStakePlaceholder')),
    ...listUnits().map(u => h('option', { value: u.id }, u[lang])));
  const ward = h('select', { id: 'f-ward', name: 'ward', required: true });
  const name = h('input', { id: 'f-name', name: 'name', autocomplete: 'name', placeholder: t('fieldNamePlaceholder'), enterkeyhint: 'next', required: true });
  const phone = h('input', { id: 'f-phone', name: 'tel', placeholder: '010-0000-0000', enterkeyhint: 'done', required: true });
  bindPhoneInput(phone);
  const phoneErr = h('span', { class: 'err', 'aria-live': 'polite' });

  const wardField = h('div', { class: 'field' }, h('label', { for: 'f-ward' }, t('fieldWard')), ward);
  const phoneField = h('div', { class: 'field' }, h('label', { for: 'f-phone' }, t('fieldPhone')), phone, phoneErr);
  // Options carry the official Korean name as value; `keep` preserves a saved ward that is not in the directory.
  const fillWards = (keep = '') => {
    const wards = findUnit(stake.value)?.wards ?? [];
    const kept = keep && canonicalWard(stake.value, keep);
    ward.replaceChildren(
      h('option', { value: '' }, t(stake.value ? 'fieldWardPlaceholder' : 'fieldWardNeedStake')),
      ...wards.map(w => h('option', { value: w.ko }, w[lang])),
      ...(kept && !wards.some(w => w.ko === kept) ? [h('option', { value: kept }, kept)] : []));
    ward.disabled = !stake.value;
    ward.value = kept || '';
  };

  if (initial) {
    stake.value = initial.stakeId;
    name.value = initial.name;
    phone.value = initial.phone;
  }
  fillWards(initial?.ward);

  const listeners: (() => void)[] = [];
  const changed = () => listeners.forEach(fn => fn());
  stake.addEventListener('change', () => { fillWards(); changed(); ward.focus(); });
  ward.addEventListener('change', changed);
  for (const el of [name, phone]) el.addEventListener('input', changed);
  name.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); phone.focus(); } });
  phone.addEventListener('blur', () => {
    const bad = phone.value.trim() !== '' && !isValidPhone(phone.value);
    phoneErr.textContent = bad ? t('phoneInvalid') : '';
    phoneField.classList.toggle('invalid', bad);
  });
  phone.addEventListener('input', () => { if (isValidPhone(phone.value)) { phoneErr.textContent = ''; phoneField.classList.remove('invalid'); } });

  const el = h('div', { class: 'identity' },
    h('div', { class: 'field' }, h('label', { for: 'f-stake' }, t('fieldStake')), stake),
    wardField,
    h('div', { class: 'field' }, h('label', { for: 'f-name' }, t('fieldName')), name),
    phoneField);

  const value = (): Identity => ({ stakeId: stake.value, ward: ward.value, name: name.value, phone: phone.value });
  return {
    el,
    value,
    isValid: () => Boolean(stake.value && ward.value.trim() && name.value.trim()) && isValidPhone(phone.value),
    onChange: fn => listeners.push(fn),
  };
}
