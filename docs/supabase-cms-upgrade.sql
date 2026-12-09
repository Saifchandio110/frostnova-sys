-- FROSTNOVA.SYS CMS upgrade. Run once in Supabase -> SQL Editor (safe to run again).
-- Run docs/supabase-setup.sql FIRST if you have not already. This file only ADDS things:
-- it never deletes or rewrites existing rows, tables, policies or files. The website and admin keep working before and after.

-- 1) Featured artworks and custom video thumbnails
alter table public.artworks add column if not exists featured boolean not null default false;
alter table public.videos   add column if not exists thumb_url text;
alter table public.videos   add column if not exists thumb_path text;

-- 2) Albums and tracks (Music & albums manager)
create table if not exists public.albums (id uuid primary key default gen_random_uuid(), title text not null, release_date text, description text, tags text, bandcamp_url text, embed_url text, cover_url text, cover_path text, featured boolean not null default false, sort int not null default 0, published boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.tracks (id uuid primary key default gen_random_uuid(), album_id uuid not null references public.albums(id) on delete cascade, title text not null, duration text, external_url text, audio_url text, audio_path text, featured boolean not null default false, sort int not null default 0, published boolean not null default true, created_at timestamptz not null default now());
create index if not exists tracks_album_idx on public.tracks (album_id);

-- 3) Activity log (admins only; visitors cannot read or write it)
create table if not exists public.activity_log (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), actor text, action text not null, target text, detail text);

-- 4) Row Level Security: same pattern as the existing tables
alter table public.albums enable row level security;
drop policy if exists "read albums" on public.albums;
create policy "read albums" on public.albums for select using (published or public.is_admin());
drop policy if exists "write albums" on public.albums;
create policy "write albums" on public.albums for all using (public.is_admin()) with check (public.is_admin());
alter table public.tracks enable row level security;
drop policy if exists "read tracks" on public.tracks;
create policy "read tracks" on public.tracks for select using (published or public.is_admin());
drop policy if exists "write tracks" on public.tracks;
create policy "write tracks" on public.tracks for all using (public.is_admin()) with check (public.is_admin());
alter table public.activity_log enable row level security;
drop policy if exists "admin activity" on public.activity_log;
create policy "admin activity" on public.activity_log for all using (public.is_admin()) with check (public.is_admin());

-- 5) Table permissions for the Data API (RLS above still decides who sees what)
grant select on public.albums, public.tracks to anon;
grant select, insert, update, delete on public.albums, public.tracks, public.activity_log to authenticated;

-- 6) Server-side upload limits (the admin page already checks these too). Existing files are not touched.
--    OPTIONAL: skip this block if you prefer no server-side limits.
update storage.buckets set file_size_limit = 15728640, allowed_mime_types = array['image/jpeg','image/png','image/webp'] where id = 'artworks';
update storage.buckets set file_size_limit = 47185920, allowed_mime_types = array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/wave','audio/ogg','audio/mp4','audio/x-m4a','audio/m4a','audio/aac','audio/flac','audio/x-flac'] where id = 'audio';
