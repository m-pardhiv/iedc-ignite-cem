-- Events, their photos, the big banner on the home page, and the galleries.
--
-- Needs fest_links.sql first (that one makes the admin list).
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run. Running it again is safe, it never removes anything.
--
-- Visitors read it all through site_content(). Only an admin can change it, on the admin page.

/* ── Who may change things ──────────────────────────────────── */

create or replace function public.site_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fest_staff where user_id = auth.uid() and is_admin);
$$;

/* ── Tables ─────────────────────────────────────────────────── */

create table if not exists public.site_events (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 90),
  title        text not null check (trim(title) <> '' and length(title) <= 140),
  date         date not null,
  time         text not null default '' check (length(time) <= 80),
  category     text not null default '' check (length(category) <= 80),
  guest        text not null default '' check (length(guest) <= 200),
  description  text not null check (length(description) <= 5000),
  highlights   text[] not null default '{}',
  link         text not null default '' check (link = '' or link ~* '^https?://[^[:space:]"<>]+$'),
  banner       text not null check (banner <> ''),
  photos       jsonb not null default '[]' check (jsonb_typeof(photos) = 'array'),   -- [{ src, caption }], in order
  hidden       boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   text
);

create table if not exists public.site_pieces (
  name         text primary key check (name in ('home_banner', 'home_gallery', 'fest_gallery')),
  value        jsonb not null,
  updated_at   timestamptz not null default now(),
  updated_by   text
);

create or replace function public.site_stamp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select email from public.fest_staff where user_id = auth.uid());
  return new;
end;
$$;
create or replace trigger site_stamp before insert or update on public.site_events for each row execute function public.site_stamp();
create or replace trigger site_stamp before insert or update on public.site_pieces for each row execute function public.site_stamp();

/* ── For visitors ───────────────────────────────────────────── */

create or replace function public.site_content() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', slug, 'title', title, 'date', date, 'time', time, 'category', category, 'guest', guest,
        'description', description, 'highlights', highlights, 'link', link, 'banner', banner, 'photos', photos
      ) order by date desc, created_at desc) from public.site_events where not hidden), '[]'),
    'pieces', coalesce((select jsonb_object_agg(name, value) from public.site_pieces), '{}'));
$$;

/* ── Locks. Supabase opens new tables and functions to visitors by default, so close everything first. ── */

alter table public.site_events enable row level security;
alter table public.site_pieces enable row level security;
revoke all on public.site_events, public.site_pieces from public, anon, authenticated;
grant select, insert, update, delete on public.site_events, public.site_pieces to authenticated;

drop policy if exists "admins only" on public.site_events;
drop policy if exists "admins only" on public.site_pieces;
create policy "admins only" on public.site_events for all to authenticated using ((select public.site_is_admin())) with check ((select public.site_is_admin()));
create policy "admins only" on public.site_pieces for all to authenticated using ((select public.site_is_admin())) with check ((select public.site_is_admin()));

revoke all on function public.site_is_admin(), public.site_stamp(), public.site_content() from public, anon, authenticated;
grant execute on function public.site_is_admin() to authenticated;
grant execute on function public.site_content() to anon, authenticated;

/* ── Photo storage. Anyone can see a photo, only an admin can add or remove one. ── */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-photos', 'site-photos', true, 5242880, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "site photos: admins look"   on storage.objects;
drop policy if exists "site photos: admins add"    on storage.objects;
drop policy if exists "site photos: admins remove" on storage.objects;
create policy "site photos: admins look"   on storage.objects for select to authenticated using (bucket_id = 'site-photos' and (select public.site_is_admin()));
create policy "site photos: admins add"    on storage.objects for insert to authenticated with check (bucket_id = 'site-photos' and (select public.site_is_admin()));
create policy "site photos: admins remove" on storage.objects for delete to authenticated using (bucket_id = 'site-photos' and (select public.site_is_admin()));

notify pgrst, 'reload schema';
