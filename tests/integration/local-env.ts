import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';

// Default JWT secret of the local Supabase CLI stack (not used in production).
const LOCAL_JWT_SECRET = 'super-secret-jwt-token-with-at-least-32-characters-long';

const b64url = (s: string | Buffer) => Buffer.from(s).toString('base64url');
function sign(role: string): string {
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: 'supabase-demo', role, exp: 1983812996 }));
  return `${head}.${body}.${createHmac('sha256', LOCAL_JWT_SECRET).update(`${head}.${body}`).digest('base64url')}`;
}

/** URL of the local Supabase stack and locally signed anon/service keys. */
export function localSupabase(): { url: string; anonKey: string; serviceKey: string } {
  const out = execSync('supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const url = /API_URL="?([^"\n]+)/.exec(out)?.[1];
  if (!url) throw new Error('local supabase is not running');
  return { url, anonKey: sign('anon'), serviceKey: sign('service_role') };
}
