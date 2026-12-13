-- FROSTNOVA.SYS Account settings upgrade. Run once in Supabase -> SQL Editor (safe to run again).
-- WHY: until now admin rights were matched by the login EMAIL. If the admin changes their email, they would lose all admin
-- rights. This ties admin rights to the permanent account id instead, so email changes are safe. It also removes the
-- "someone registers with the admin's email" risk for linked admins.
-- It only adds a column and replaces one function. No rows, tables, policies or files are deleted.

alter table public.admins add column if not exists user_id uuid;

-- Link each admin row to its Supabase Auth account (matched by email, once).
update public.admins a set user_id = u.id from auth.users u where a.user_id is null and lower(u.email) = lower(a.email);

-- Linked rows are matched by account id. Rows not linked yet still work by email until that person signs in once after this upgrade.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where
    (a.user_id is not null and a.user_id = auth.uid())
    or (a.user_id is null and lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
$$;

-- Called by the admin page at sign-in: links the signed-in admin to their account id. Returns true if linked.
create or replace function public.link_my_admin() returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  update public.admins set user_id = auth.uid() where user_id is null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''));
  return exists (select 1 from public.admins where user_id = auth.uid());
end $$;

revoke all on function public.link_my_admin() from public, anon;
grant execute on function public.link_my_admin() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- The user manager (Edge Function admin-users) reads and writes the admins table with Supabase's service role.
-- Newer projects do not grant that automatically, which shows as "permission denied for table admins".
grant usage on schema public to service_role;
grant all on table public.admins to service_role;
