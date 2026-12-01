-- FROSTNOVA.SYS admin setup. Run once in Supabase -> SQL Editor (safe to run again).
-- BEFORE running: replace the two email placeholders in the "admins" insert with the real admin emails.
create table if not exists public.admins (email text primary key);
insert into public.admins (email) values ('SARA_EMAIL_HERE'), ('YOUR_EMAIL_HERE') on conflict do nothing;
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

create table if not exists public.artworks (id uuid primary key default gen_random_uuid(), title text not null, credit text, description text, image_url text not null, image_path text, sort int not null default 0, published boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.videos (id uuid primary key default gen_random_uuid(), title text not null, link_url text not null, sort int not null default 0, published boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.links (id uuid primary key default gen_random_uuid(), label text not null, description text, url text, sort int not null default 0, published boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.members (id uuid primary key default gen_random_uuid(), name text not null, role text, image_url text, image_path text, sort int not null default 0, published boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.site_settings (key text primary key, value text);

alter table public.artworks enable row level security;
drop policy if exists "read artworks" on public.artworks;
create policy "read artworks" on public.artworks for select using (published or public.is_admin());
drop policy if exists "write artworks" on public.artworks;
create policy "write artworks" on public.artworks for all using (public.is_admin()) with check (public.is_admin());
alter table public.videos enable row level security;
drop policy if exists "read videos" on public.videos;
create policy "read videos" on public.videos for select using (published or public.is_admin());
drop policy if exists "write videos" on public.videos;
create policy "write videos" on public.videos for all using (public.is_admin()) with check (public.is_admin());
alter table public.links enable row level security;
drop policy if exists "read links" on public.links;
create policy "read links" on public.links for select using (published or public.is_admin());
drop policy if exists "write links" on public.links;
create policy "write links" on public.links for all using (public.is_admin()) with check (public.is_admin());
alter table public.members enable row level security;
drop policy if exists "read members" on public.members;
create policy "read members" on public.members for select using (published or public.is_admin());
drop policy if exists "write members" on public.members;
create policy "write members" on public.members for all using (public.is_admin()) with check (public.is_admin());
alter table public.site_settings enable row level security;
drop policy if exists "read settings" on public.site_settings;
create policy "read settings" on public.site_settings for select using (true);
drop policy if exists "write settings" on public.site_settings;
create policy "write settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('artworks', 'artworks', true) on conflict (id) do nothing;
drop policy if exists "public read artworks files" on storage.objects;
create policy "public read artworks files" on storage.objects for select using (bucket_id = 'artworks');
drop policy if exists "admin add artworks files" on storage.objects;
create policy "admin add artworks files" on storage.objects for insert with check (bucket_id = 'artworks' and public.is_admin());
drop policy if exists "admin change artworks files" on storage.objects;
create policy "admin change artworks files" on storage.objects for update using (bucket_id = 'artworks' and public.is_admin());
drop policy if exists "admin delete artworks files" on storage.objects;
create policy "admin delete artworks files" on storage.objects for delete using (bucket_id = 'artworks' and public.is_admin());
insert into storage.buckets (id, name, public) values ('audio', 'audio', true) on conflict (id) do nothing;
drop policy if exists "public read audio files" on storage.objects;
create policy "public read audio files" on storage.objects for select using (bucket_id = 'audio');
drop policy if exists "admin add audio files" on storage.objects;
create policy "admin add audio files" on storage.objects for insert with check (bucket_id = 'audio' and public.is_admin());
drop policy if exists "admin change audio files" on storage.objects;
create policy "admin change audio files" on storage.objects for update using (bucket_id = 'audio' and public.is_admin());
drop policy if exists "admin delete audio files" on storage.objects;
create policy "admin delete audio files" on storage.objects for delete using (bucket_id = 'audio' and public.is_admin());

-- Table permissions for the Data API (newer Supabase projects do not grant these automatically).
-- Row Level Security above still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on public.artworks, public.videos, public.links, public.members, public.site_settings to anon;
grant select, insert, update, delete on public.artworks, public.videos, public.links, public.members, public.site_settings to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
