import { isValidPhone } from '../core/phone';
import { listUnits } from '../core/units';
import type { Identity } from '../core/identity';
import { getLang, t } from '../i18n';
import { h } from './dom';
import { bindPhoneInput } from './phoneInput';
import { bindWardInput } from './wardInput';

export interface IdentityForm { el: HTMLElement; value(): Identity; isValid(): boolean; onChange(fn: () => void): void }

/** Stake select → ward combobox → name → phone, all autofill-friendly, "Next" moves forward. */
export function createIdentityForm(initial: Identity | null): IdentityForm {
  const lang = getLang();
  const stake = h('select', { id: 'f-stake', name: 'stake', required: true },
    h('option', { value: '' }, t('fieldStakePlaceholder')),
    ...listUnits().map(u => h('option', { value: u.id }, u[lang])));
  const ward = h('input', { id: 'f-ward', name: 'ward', placeholder: t('fieldWardPlaceholder'), enterkeyhint: 'next', required: true });
  const name = h('input', { id: 'f-name', name: 'name', autocomplete: 'name', placeholder: t('fieldNamePlaceholder'), enterkeyhint: 'next', required: true });
  const phone = h('input', { id: 'f-phone', name: 'tel', placeholder: '010-0000-0000', enterkeyhint: 'done', required: true });
  bindPhoneInput(phone);
  const phoneErr = h('span', { class: 'err', 'aria-live': 'polite' });

  const wardField = h('div', { class: 'field' }, h('label', { for: 'f-ward' }, t('fieldWard')), ward);
  const phoneField = h('div', { class: 'field' }, h('label', { for: 'f-phone' }, t('fieldPhone')), phone, phoneErr);
  const ac = bindWardInput(wardField, ward, () => stake.value, getLang);

  if (initial) {
    stake.value = initial.stakeId;
    ward.value = initial.ward;
    name.value = initial.name;
    phone.value = initial.phone;
  }

  const listeners: (() => void)[] = [];
  const changed = () => listeners.forEach(fn => fn());
  stake.addEventListener('change', () => { ward.value = ''; changed(); ward.focus(); ac.refresh(); });
  for (const el of [ward, name, phone]) el.addEventListener('input', changed);
  ward.addEventListener('change', () => { changed(); name.focus(); });
  ward.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); name.focus(); } });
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
