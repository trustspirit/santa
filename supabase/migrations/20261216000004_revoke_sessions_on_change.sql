-- Changing credentials signs out every other session of that admin.
create or replace function public.admin_change_credentials(p_token text, p_username text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.admins := public.santa_admin(p_token, true);
begin
  if not public.santa_valid_creds(p_username, p_password) then return jsonb_build_object('error', 'invalid'); end if;
  if exists (select 1 from public.admins where username = p_username and id <> v.id) then
    return jsonb_build_object('error', 'username_taken');
  end if;
  update public.admins set username = p_username, pw_hash = extensions.crypt(p_password, extensions.gen_salt('bf')),
    must_change_credentials = false where id = v.id;
  delete from public.admin_sessions
  where admin_id = v.id and token_hash <> public.santa_sha(p_token);
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.admin_change_credentials(text, text, text) from public;
grant execute on function public.admin_change_credentials(text, text, text) to anon, authenticated;
