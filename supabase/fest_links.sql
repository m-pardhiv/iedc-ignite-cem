-- The Google Form behind each Register button for IGNITE IEDC CEM Fest.
--
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run. Running it again is safe.
--
-- Give someone the admin page, or a new temporary password (it answers with the password):
--   select public.fest_add_admin('someone@example.com');
-- Take it away:
--   delete from public.fest_staff where email = 'someone@example.com';
--
-- Visitors can only read the links. Only an admin can change one. Registrations live in Google Forms, never here.

/* ── Take out the earlier built-in registration, but never if it holds any ── */

do $$
declare n bigint := 0;
begin
  if to_regclass('public.fest_registrations') is not null then
    execute 'select count(*) from public.fest_registrations' into n;
  end if;
  if n > 0 then raise exception 'fest_registrations holds % registrations. Download them first. Nothing was changed.', n; end if;
end $$;

drop view if exists public.fest_people, public.fest_teams;
drop function if exists public.register_fest(jsonb), public.fest_forms(), public.fest_read_answers, public.fest_save_form,
  public.fest_responses, public.fest_update_entry, public.fest_remove_entry, public.fest_everyone, public.fest_removed,
  public.fest_restore, public.fest_save_settings, public.fest_can_manage,
  public.fest_staff_list, public.fest_staff_add, public.fest_staff_reset, public.fest_staff_remove;
drop table if exists public.fest_entries, public.fest_registrations, public.fest_requests, public.fest_history,
                     public.fest_staff_events, public.fest_settings, public.fest_events;
drop function if exists public.fest_keep_history;

/* ── Tables ─────────────────────────────────────────────────── */

create table if not exists public.fest_form_links (
  event       text primary key,
  url         text not null default '',   -- empty = no Register button yet
  updated_at  timestamptz,
  updated_by  text
);
insert into public.fest_form_links (event) values
  ('business-ladder'), ('startup-valley'), ('communication-workshop'), ('quiz'), ('idea-point')
on conflict do nothing;

create table if not exists public.fest_staff (
  user_id      uuid primary key references auth.users on delete cascade,
  email        text not null unique,
  is_admin     boolean not null default false,
  must_change  boolean not null default true,   -- still on the temporary password
  created_at   timestamptz not null default now()
);
alter table public.fest_form_links enable row level security;
alter table public.fest_staff      enable row level security;

/* ── For visitors ───────────────────────────────────────────── */

create or replace function public.fest_links() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(event, url), '{}') from public.fest_form_links;
$$;

/* ── For admins ─────────────────────────────────────────────── */

create or replace function public.fest_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fest_staff where user_id = auth.uid() and is_admin);
$$;

create or replace function public.fest_me() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('email', email, 'must_change', must_change)
    from public.fest_staff where user_id = auth.uid() and is_admin;
$$;

create or replace function public.fest_password_set() returns void
language sql security definer set search_path = '' as $$
  update public.fest_staff set must_change = false where user_id = auth.uid();
$$;

/** Sets an event's form, or clears it with an empty link. Google Forms only, so the button can never lead anywhere else. */
create or replace function public.fest_save_link(ev text, link text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  link := trim(coalesce(link, ''));
  if link <> '' and (length(link) > 2000
     or link !~ '^https://(forms[.]gle/[A-Za-z0-9_-]+|docs[.]google[.]com/(a/[A-Za-z0-9.-]+/)?forms/(u/[0-9]+/)?d/(e/)?[A-Za-z0-9_-]+/viewform)([?#][^[:space:]"<>]*)?$')
  then raise exception 'bad_link'; end if;
  update public.fest_form_links set url = link, updated_at = now(),
    updated_by = (select email from public.fest_staff where user_id = auth.uid()) where event = ev;
  if not found then raise exception 'invalid'; end if;
end;
$$;

/* ── Only from the SQL Editor ───────────────────────────────── */

/** Sets a fresh temporary password on a login and signs it out everywhere. */
create or replace function public.fest_new_password(who uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  letters  text := 'abcdefghjkmnpqrstuvwxyz23456789';   -- none that look alike
  bytes    bytea := extensions.gen_random_bytes(12);
  pw       text := '';
begin
  for i in 0..11 loop
    pw := pw || substr(letters, 1 + get_byte(bytes, i) % 31, 1) || case when i in (3, 7) then '-' else '' end;
  end loop;
  update auth.users set encrypted_password = extensions.crypt(pw, extensions.gen_salt('bf', 10)),
    email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = who;
  delete from auth.sessions where user_id = who;
  return pw;
end;
$$;

create or replace function public.fest_add_admin(mail text) returns text
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  mail := lower(trim(mail));
  if mail !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(mail) > 120 then raise exception 'invalid'; end if;
  select id into who from auth.users where lower(email) = mail and not is_sso_user;
  if who is null then
    who := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                            created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', who, 'authenticated', 'authenticated', mail, '', now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (who::text, who, jsonb_build_object('sub', who::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());
  end if;
  insert into public.fest_staff (user_id, email, is_admin) values (who, mail, true)
    on conflict (user_id) do update set is_admin = true, must_change = true;
  return public.fest_new_password(who);
end;
$$;

/* ── Locks. Supabase opens new tables and functions to visitors by default, so close everything first. ── */

revoke all on public.fest_form_links, public.fest_staff from public, anon, authenticated;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.proname like 'fest\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname = 'fest_links' then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname in ('fest_me', 'fest_password_set', 'fest_save_link') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
