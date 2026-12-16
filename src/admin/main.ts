import '../styles/app.css';
import '../styles/admin.css';
import { adminMe, AuthError, getToken } from '../api/admin';
import { getLang } from '../i18n';
import { showChangeCredentials, showLogin } from './login';
import { showRedeem } from './redeem';
import { showRoster } from './roster';

const root = document.getElementById('app')!;
document.documentElement.lang = getLang();

/** Hash router: #/login, #/change, #/invite/<token>, #/ (roster). */
async function route(): Promise<void> {
  const hash = location.hash.replace(/^#/, '') || '/';
  root.replaceChildren();
  const invite = /^\/invite\/([0-9a-f]{64})$/.exec(hash);
  if (invite) return showRedeem(root, invite[1]);
  if (!getToken()) return showLogin(root);
  try {
    const me = await adminMe();
    if (me.must_change) return showChangeCredentials(root);
    return showRoster(root, me.username);
  } catch (e) {
    if (e instanceof AuthError) return showLogin(root);
    root.textContent = String(e);
  }
}

window.addEventListener('hashchange', () => void route());
void route();
