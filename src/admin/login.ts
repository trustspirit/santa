import { adminChangeCredentials, adminLogin, setToken } from '../api/admin';
import { t } from '../i18n';
import { h } from '../ui/dom';
import { go } from './router';
import { adminFrame, field } from './shell';

export function showLogin(root: HTMLElement): void {
  const content = adminFrame(root, t('adminTitle'));
  const user = h('input', { autocomplete: 'username', autocapitalize: 'none', enterkeyhint: 'next' });
  const pass = h('input', { type: 'password', autocomplete: 'current-password', enterkeyhint: 'go' });
  const error = h('p', { class: 'form-error', role: 'alert' });
  const submit = h('button', { class: 'cta', type: 'submit' }, t('adminLogin'));
  const form = h('form', { class: 'admin-form', novalidate: true },
    field('a-user', t('adminUsername'), user), field('a-pass', t('adminPassword'), pass), error, submit);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    submit.disabled = true;
    error.textContent = '';
    try {
      const res = await adminLogin(user.value.trim(), pass.value);
      if ('token' in res) { setToken(res.token); go(res.must_change ? '#/change' : '#/'); return; }
      error.textContent = res.error === 'locked' ? t('adminLocked') : t('adminLoginFailed');
    } catch {
      error.textContent = t('networkError');
    }
    submit.disabled = false;
  });
  content.append(form);
  user.focus();
}

/** Forced on the seeded account's first login; also reused by invite redemption UI. */
export function showChangeCredentials(root: HTMLElement): void {
  const content = adminFrame(root, t('adminChangeTitle'));
  const { form, values, error, submit } = credentialsForm(t('adminSave'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = values();
    if (!v) return;
    submit.disabled = true;
    try {
      const res = await adminChangeCredentials(v.username, v.password);
      if ('ok' in res) { go('#/'); return; }
      error.textContent = res.error === 'username_taken' ? t('adminUsernameTaken') : t('adminInvalidCreds');
    } catch {
      error.textContent = t('networkError');
    }
    submit.disabled = false;
  });
  content.append(h('p', { class: 'lede' }, t('adminChangeHint')), form);
}

export function credentialsForm(cta: string) {
  const user = h('input', { autocomplete: 'username', autocapitalize: 'none', enterkeyhint: 'next' });
  const pass = h('input', { type: 'password', autocomplete: 'new-password', enterkeyhint: 'next' });
  const pass2 = h('input', { type: 'password', autocomplete: 'new-password', enterkeyhint: 'done' });
  const error = h('p', { class: 'form-error', role: 'alert' });
  const submit = h('button', { class: 'cta', type: 'submit' }, cta);
  const form = h('form', { class: 'admin-form', novalidate: true },
    field('c-user', t('adminUsername'), user), field('c-pass', t('adminPassword'), pass), field('c-pass2', t('adminPasswordAgain'), pass2), error, submit);
  const values = () => {
    error.textContent = '';
    if (!/^[A-Za-z0-9._-]{3,32}$/.test(user.value.trim()) || pass.value.length < 8) { error.textContent = t('adminInvalidCreds'); return null; }
    if (pass.value !== pass2.value) { error.textContent = t('adminPasswordMismatch'); return null; }
    return { username: user.value.trim(), password: pass.value };
  };
  return { form, values, error, submit };
}
