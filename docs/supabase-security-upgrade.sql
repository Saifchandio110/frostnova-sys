-- FROSTNOVA.SYS security upgrade. Run ONCE in Supabase -> SQL Editor, AFTER the earlier SQL files. Safe to run again.
-- It (1) adds an owner role that nobody can remove or demote, and (2) stops visitors from listing your storage buckets
-- while every public image and audio link keeps working. It deletes no data and no files.
--
-- >>> BEFORE YOU RUN: change OWNER_EMAIL_HERE below (one place) to the owner's login email. <<<
--     If it is not changed, the script stops with an error and changes nothing.

-- ---------------------------------------------------------------- 1) owner role
alter table public.admins add column if not exists role text not null default 'admin';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'admins_role_check') then
    alter table public.admins add constraint admins_role_check check (role in ('owner', 'admin'));
  end if;
end $$;

update public.admins set role = 'owner' where lower(email) = lower('OWNER_EMAIL_HERE');   -- <<< EDIT THIS EMAIL

do $$ begin
  if not exists (select 1 from public.admins where role = 'owner') then
    raise exception 'No owner was set. Edit OWNER_EMAIL_HERE to an email that is listed in the admins table, then run this script again.';
  end if;
end $$;

-- Database-level guard (works even if some other code is wrong): an owner row cannot be deleted, demoted or re-assigned.
create or replace function public.protect_owner() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'owner' then raise exception 'The owner admin cannot be removed.'; end if;
    return old;
  end if;
  if old.role = 'owner' then
    if new.role is distinct from old.role then raise exception 'The owner role cannot be changed.'; end if;
    if old.user_id is not null and new.user_id is distinct from old.user_id then raise exception 'The owner account cannot be re-assigned.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_owner on public.admins;
create trigger protect_owner before update or delete on public.admins for each row execute function public.protect_owner();

-- ---------------------------------------------------------------- 2) storage: no public listing
-- Public image/audio links (/storage/v1/object/public/...) do NOT use these policies, so they keep working.
-- Removing the public SELECT policies stops visitors from listing or browsing the buckets; only admins may list.
drop policy if exists "public read artworks files" on storage.objects;
drop policy if exists "public read audio files" on storage.objects;
drop policy if exists "admin read media files" on storage.objects;
create policy "admin read media files" on storage.objects for select using (bucket_id in ('artworks', 'audio') and public.is_admin());
update storage.buckets set public = true where id in ('artworks', 'audio');

-- Check the result (shows the admins and their roles):
select email, role, user_id is not null as linked from public.admins order by role, email;
