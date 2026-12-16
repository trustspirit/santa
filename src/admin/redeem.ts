import { adminRedeemInvite, setToken } from '../api/admin';
import { t } from '../i18n';
import { h } from '../ui/dom';
import { credentialsForm } from './login';
import { go } from './router';
import { adminFrame } from './shell';

export function showRedeem(root: HTMLElement, invite: string): void {
  const content = adminFrame(root, t('adminRedeemTitle'));
  const { form, values, error, submit } = credentialsForm(t('adminCreate'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = values();
    if (!v) return;
    submit.disabled = true;
    try {
      const res = await adminRedeemInvite(invite, v.username, v.password);
      if ('token' in res) { setToken(res.token); history.replaceState(null, '', location.pathname); go('#/'); return; }
      error.textContent = res.error === 'username_taken' ? t('adminUsernameTaken')
        : res.error === 'invite_invalid' ? t('adminRedeemInvalid') : t('adminInvalidCreds');
    } catch {
      error.textContent = t('networkError');
    }
    submit.disabled = false;
  });
  content.append(h('p', { class: 'lede' }, t('adminRedeemHint')), form);
}
