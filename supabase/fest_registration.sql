-- Fest Pass registration for IGNITE IEDC CEM Fest, with a form each event's coordinators can edit.
--
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Running it again is safe: it keeps registrations, forms and access as they are.
--
-- The first main admin is added from the SQL Editor (it answers with a temporary password):
--   select public.fest_staff_add('someone@example.com', '{}', true);
-- After that, everything is done on the site, at the coordinators' private link (src/lib/desk.ts).
--
-- Nobody can read or write these tables directly. Visitors can load the forms and register.
-- Coordinators can only reach the events they were given. No files are kept here: a form that
-- needs one sends students to the coordinator's own Google Drive folder.

/* ── Tables ─────────────────────────────────────────────────── */

create table if not exists public.fest_events (
  slug       text primary key,
  fee        int  not null default 0,
  mates_min  int  not null default 0,   -- team mates besides the student filling in the form
  mates_max  int  not null default 0,
  capacity   int,                       -- null = no limit
  when_full  text not null default 'close' check (when_full in ('close', 'waitlist'))
);
alter table public.fest_events
  add column if not exists open       boolean not null default true,
  add column if not exists cash_ok    boolean not null default false,
  add column if not exists intro      text    not null default '',
  add column if not exists questions  jsonb   not null default '[]',
  add column if not exists version    int     not null default 1,
  add column if not exists updated_at timestamptz,
  add column if not exists updated_by text;

-- Starting values only. After this, coordinators change them.
insert into public.fest_events (slug, fee, mates_min, mates_max, capacity, when_full, cash_ok, open) values
  ('business-ladder',        100, 3, 3, 20,   'waitlist', false, true),
  ('startup-valley',           0, 0, 4, null, 'close',    false, false),
  ('communication-workshop',   0, 0, 0, null, 'close',    false, true),
  ('quiz',                    20, 1, 1, null, 'close',    true,  true),
  ('idea-point',             100, 0, 4, 6,    'close',    false, true)
on conflict (slug) do nothing;

create table if not exists public.fest_settings (
  id      boolean primary key default true check (id),
  upi_id  text not null default ''
);
-- Google API key used only to look inside the coordinators' shared Drive folders. Empty = no checking.
alter table public.fest_settings add column if not exists drive_key text not null default '';
insert into public.fest_settings default values on conflict do nothing;

create table if not exists public.fest_registrations (
  id           uuid primary key default gen_random_uuid(),
  pass_id      text not null unique,
  name         text not null,
  register_no  text not null unique,
  year         int  not null check (year between 1 and 5),
  branch       text not null,
  phone        text not null,
  email        text not null,
  created_at   timestamptz not null default now()
);

create table if not exists public.fest_entries (
  id               uuid primary key default gen_random_uuid(),
  registration_id  uuid not null references public.fest_registrations on delete cascade,
  event            text not null references public.fest_events,
  team_name        text,
  mates            jsonb not null default '[]',
  status           text not null check (status in ('confirmed', 'waitlist')),
  created_at       timestamptz not null default now(),
  unique (registration_id, event)
);
alter table public.fest_entries
  add column if not exists answers    jsonb   not null default '[]',  -- [{id, label, type, value}], as asked at the time
  add column if not exists fee        int     not null default 0,
  add column if not exists cash       boolean not null default false,
  add column if not exists utr        text,
  add column if not exists fee_status text    not null default 'none' check (fee_status in ('none', 'pending', 'utr_entered', 'verified'));

create table if not exists public.fest_staff (
  user_id      uuid primary key references auth.users on delete cascade,
  email        text not null unique,
  is_admin     boolean not null default false,
  must_change  boolean not null default true,   -- still on the temporary password
  created_at   timestamptz not null default now()
);
create table if not exists public.fest_staff_events (
  user_id  uuid not null references public.fest_staff on delete cascade,
  event    text not null references public.fest_events,
  primary key (user_id, event)
);

-- Answers already given, so a phone that lost its signal can ask again without registering twice.
create table if not exists public.fest_requests (
  id          uuid primary key,
  result      jsonb not null,
  created_at  timestamptz not null default now()
);
-- Every registration, entry or form as it was before each change or removal. Nothing is ever really lost.
create table if not exists public.fest_history (
  id          bigint generated always as identity primary key,
  source      text not null,
  action      text not null,
  by_email    text,
  at          timestamptz not null default now(),
  before      jsonb not null
);
alter table public.fest_requests      enable row level security;
alter table public.fest_history       enable row level security;
alter table public.fest_events        enable row level security;
alter table public.fest_settings      enable row level security;
alter table public.fest_registrations enable row level security;
alter table public.fest_entries       enable row level security;
alter table public.fest_staff         enable row level security;
alter table public.fest_staff_events  enable row level security;

create or replace function public.fest_keep_history() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and to_jsonb(new) = to_jsonb(old) then return null; end if;
  insert into public.fest_history (source, action, by_email, before)
  values (tg_table_name, lower(tg_op), (select email from public.fest_staff where user_id = auth.uid()), to_jsonb(old));
  return null;
end;
$$;
create or replace trigger fest_keep after update or delete on public.fest_registrations for each row execute function public.fest_keep_history();
create or replace trigger fest_keep after update or delete on public.fest_entries       for each row execute function public.fest_keep_history();
create or replace trigger fest_keep after update or delete on public.fest_events        for each row execute function public.fest_keep_history();

/* ── Who is asking ──────────────────────────────────────────── */

create or replace function public.fest_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fest_staff where user_id = auth.uid() and is_admin);
$$;

create or replace function public.fest_can_manage(ev text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.fest_is_admin()
      or exists (select 1 from public.fest_staff_events where user_id = auth.uid() and event = ev);
$$;

create or replace function public.fest_me() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('email', s.email, 'admin', s.is_admin, 'must_change', s.must_change,
           'events', (select coalesce(jsonb_agg(e.slug), '[]') from public.fest_events e where public.fest_can_manage(e.slug)))
    from public.fest_staff s where s.user_id = auth.uid();
$$;

create or replace function public.fest_password_set() returns void
language sql security definer set search_path = '' as $$
  update public.fest_staff set must_change = false where user_id = auth.uid();
$$;

/* ── For visitors ───────────────────────────────────────────── */

drop function if exists public.fest_slots();

create or replace function public.fest_forms() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'upi_id', (select upi_id from public.fest_settings),
    'drive_key', (select drive_key from public.fest_settings),
    'events', (select jsonb_object_agg(v.slug, jsonb_build_object(
        'open', v.open, 'fee', v.fee, 'mates_min', v.mates_min, 'mates_max', v.mates_max,
        'capacity', v.capacity, 'when_full', v.when_full, 'cash_ok', v.cash_ok,
        'intro', v.intro, 'questions', v.questions, 'version', v.version,
        'left', case when v.capacity is not null then greatest(0, v.capacity - (
                  select count(*) from public.fest_entries e where e.event = v.slug and e.status = 'confirmed')) end))
      from public.fest_events v));
$$;

/** Checks answers against the event's own questions and returns them with the question text. */
create or replace function public.fest_read_answers(ev public.fest_events, given jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  q     jsonb;
  v     jsonb;
  t     text;
  kind  text;
  good  boolean;
  out_  jsonb := '[]';
begin
  for q in select * from jsonb_array_elements(ev.questions) loop
    v := given -> (q->>'id');
    kind := q->>'type';
    if v is null or v in ('null', '[]') or (jsonb_typeof(v) = 'string' and trim(v #>> '{}') = '') then
      if (q->>'required')::boolean then raise exception 'answers:%', ev.slug; end if;
      continue;
    end if;
    if kind = 'many' then
      good := jsonb_typeof(v) = 'array' and v <@ (q->'options') and jsonb_array_length(v) <= jsonb_array_length(q->'options');
    elsif jsonb_typeof(v) <> 'string' then
      good := false;
    else
      t := trim(v #>> '{}');
      v := to_jsonb(t);
      good := case kind
        when 'short'  then length(t) <= 300
        when 'long'   then length(t) <= 3000
        when 'number' then t ~ '^-?[0-9]{1,15}([.][0-9]{1,6})?$'
        when 'date'   then t ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        when 'one'    then (q->'options') ? t
        when 'list'   then (q->'options') ? t
        when 'drive'  then t = 'yes'   -- the student says the file is in the folder
        else false end;
    end if;
    if not good then raise exception 'answers:%', ev.slug; end if;
    out_ := out_ || jsonb_build_object('id', q->>'id', 'label', q->>'label', 'type', kind, 'value', v);
  end loop;
  return out_;
end;
$$;

/** A new Fest Pass, or more events on one the student already has (send pass_id with register_no). */
create or replace function public.register_fest(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me      uuid;
  pass    text := nullif(upper(trim(coalesce(payload->>'pass_id', ''))), '');
  who     text;
  adding  boolean := pass is not null;
  item    jsonb;
  mate    jsonb;
  ev      public.fest_events;
  n       int;
  taken   int;
  state   text;
  cash    boolean;
  total   int := 0;
  online  int := 0;
  ref     text := nullif(upper(regexp_replace(coalesce(payload->>'utr', ''), '\s', '', 'g')), '');
  results jsonb := '[]';
  req     uuid := case when payload->>'request' ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then (payload->>'request')::uuid end;
  answer  jsonb;
begin
  if (now() at time zone 'Asia/Kolkata')::date > date '2027-01-12' then raise exception 'closed'; end if;
  if jsonb_typeof(coalesce(payload->'entries', '[]')) <> 'array'
  or (ref is not null and ref !~ '^[A-Z0-9]{8,24}$') then raise exception 'invalid'; end if;

  -- One registration at a time, so two teams can never take the last place.
  perform pg_advisory_xact_lock(20270113);

  -- The same request again: give the same answer.
  select result into answer from public.fest_requests where id = req;
  if found then return answer; end if;

  if adding then
    select id, name into me, who from public.fest_registrations
     where pass_id = pass and register_no = upper(trim(coalesce(payload->>'register_no', '')));
    if not found then raise exception 'no_pass'; end if;
    if jsonb_array_length(coalesce(payload->'entries', '[]')) = 0 then raise exception 'invalid'; end if;
  else
    if length(trim(coalesce(payload->>'name', '')))        not between 2 and 80
    or length(trim(coalesce(payload->>'register_no', ''))) not between 3 and 30
    or length(trim(coalesce(payload->>'branch', '')))      not between 2 and 60
    or coalesce(payload->>'phone', '') !~ '^[6-9][0-9]{9}$'
    or coalesce(payload->>'email', '') !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or length(payload->>'email') > 120
    or coalesce(payload->>'year', '') !~ '^[1-5]$'
    then raise exception 'invalid'; end if;

    pass := 'IG27-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    who := trim(payload->>'name');
    begin
      insert into public.fest_registrations (pass_id, name, register_no, year, branch, phone, email)
      values (pass, who, upper(trim(payload->>'register_no')), (payload->>'year')::int,
              trim(payload->>'branch'), payload->>'phone', lower(trim(payload->>'email')))
      returning id into me;
    exception when unique_violation then raise exception 'already_registered';
    end;
  end if;

  for item in select * from jsonb_array_elements(coalesce(payload->'entries', '[]')) loop
    select * into ev from public.fest_events where slug = item->>'event';
    if not found then raise exception 'invalid'; end if;
    if not ev.open then raise exception 'not_open:%', ev.slug; end if;

    if jsonb_typeof(coalesce(item->'mates', '[]')) <> 'array' then raise exception 'invalid'; end if;
    n := jsonb_array_length(coalesce(item->'mates', '[]'));
    if n not between ev.mates_min and ev.mates_max then raise exception 'team_size:%', ev.slug; end if;
    for mate in select * from jsonb_array_elements(coalesce(item->'mates', '[]')) loop
      if length(trim(coalesce(mate->>'name', ''))) not between 2 and 80
      or length(trim(coalesce(mate->>'register_no', ''))) not between 3 and 30 then raise exception 'invalid'; end if;
    end loop;

    state := 'confirmed';
    if ev.capacity is not null then
      select count(*) into taken from public.fest_entries where event = ev.slug and status = 'confirmed';
      if taken >= ev.capacity then
        if ev.when_full = 'close' then raise exception 'full:%', ev.slug; end if;
        state := 'waitlist';
      end if;
    end if;

    -- Nobody pays for a waitlist place.
    cash := ev.cash_ok and ev.fee > 0 and coalesce((item->>'cash')::boolean, false);
    if state = 'confirmed' then
      total := total + ev.fee;
      if not cash then online := online + ev.fee; end if;
    end if;

    begin
      insert into public.fest_entries (registration_id, event, team_name, mates, status, answers, fee, cash, utr, fee_status)
      values (me, ev.slug, nullif(left(trim(coalesce(item->>'team_name', '')), 60), ''),
              (select coalesce(jsonb_agg(jsonb_build_object('name', trim(m->>'name'), 'register_no', upper(trim(m->>'register_no')))), '[]')
                 from jsonb_array_elements(coalesce(item->'mates', '[]')) m),
              state,
              public.fest_read_answers(ev, coalesce(item->'answers', '{}')),
              case when state = 'confirmed' then ev.fee else 0 end,
              cash,
              case when state = 'confirmed' and ev.fee > 0 and not cash then ref end,
              case when state = 'waitlist' or ev.fee = 0 then 'none' when ref is not null and not cash then 'utr_entered' else 'pending' end);
    exception when unique_violation then raise exception 'already_in:%', ev.slug;
    end;
    results := results || jsonb_build_object('event', ev.slug, 'status', state);
  end loop;

  answer := jsonb_build_object('pass_id', pass, 'name', who, 'entries', results, 'fee_total', total, 'online', online, 'paid', ref is not null and online > 0);
  if req is not null then insert into public.fest_requests (id, result) values (req, answer); end if;
  return answer;
end;
$$;

/* ── For coordinators ─────────────────────────────────────────── */

/** Saves an event's form. `base` is the version being edited, so two people can't silently overwrite each other. */
create or replace function public.fest_save_form(ev text, form jsonb, base int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  now_at  int;
  q       jsonb;
  o       text;
  opts    jsonb;
  clean   jsonb := '[]';
  ids     text[] := '{}';
  cap     int;
begin
  if not public.fest_can_manage(ev) then raise exception 'not_allowed'; end if;
  select version into now_at from public.fest_events where slug = ev for update;
  if not found then raise exception 'invalid'; end if;
  if now_at <> base then raise exception 'conflict'; end if;

  if coalesce(jsonb_typeof(form->'questions'), '') <> 'array' or jsonb_array_length(form->'questions') > 40 then raise exception 'invalid'; end if;
  for q in select * from jsonb_array_elements(form->'questions') loop
    if coalesce(q->>'id', '') !~ '^[a-z0-9]{6,20}$' or q->>'id' = any(ids)
    or coalesce(q->>'type', '') not in ('short', 'long', 'number', 'date', 'one', 'many', 'list', 'drive')
    or length(trim(coalesce(q->>'label', ''))) not between 1 and 300
    or length(coalesce(q->>'help', '')) > 500 then raise exception 'invalid'; end if;
    if q->>'type' = 'drive' and (length(coalesce(q->>'link', '')) > 400
      or coalesce(q->>'link', '') !~ '^https://(drive[.]google[.]com|docs[.]google[.]com/forms|forms[.]gle)/[^[:space:]"<>]+$') then raise exception 'invalid'; end if;
    ids := ids || (q->>'id');
    opts := '[]';
    if q->>'type' in ('one', 'many', 'list') then
      if coalesce(jsonb_typeof(q->'options'), '') <> 'array' then raise exception 'invalid'; end if;
      for o in select trim(x) from jsonb_array_elements_text(q->'options') x loop
        if length(o) not between 1 and 200 or opts ? o then raise exception 'invalid'; end if;
        opts := opts || to_jsonb(o);
      end loop;
      if jsonb_array_length(opts) not between 1 and 60 then raise exception 'invalid'; end if;
    end if;
    clean := clean || jsonb_strip_nulls(jsonb_build_object(
      'id', q->>'id', 'type', q->>'type', 'label', trim(q->>'label'), 'help', trim(coalesce(q->>'help', '')),
      'required', coalesce((q->>'required')::boolean, false),
      'options', case when jsonb_array_length(opts) > 0 then opts end,
      'link', case when q->>'type' = 'drive' then q->>'link' end));
  end loop;

  cap := (form->>'capacity')::int;
  if (form->>'fee')::int not between 0 and 5000
  or (form->>'mates_min')::int < 0 or (form->>'mates_max')::int < (form->>'mates_min')::int or (form->>'mates_max')::int > 14
  or (cap is not null and cap not between 1 and 5000)
  or form->>'when_full' not in ('close', 'waitlist')
  or length(coalesce(form->>'intro', '')) > 1000 then raise exception 'invalid'; end if;

  update public.fest_events set
    open = (form->>'open')::boolean, fee = (form->>'fee')::int,
    mates_min = (form->>'mates_min')::int, mates_max = (form->>'mates_max')::int,
    capacity = cap, when_full = form->>'when_full', cash_ok = coalesce((form->>'cash_ok')::boolean, false),
    intro = trim(coalesce(form->>'intro', '')), questions = clean, version = now_at + 1, updated_at = now(),
    updated_by = (select email from public.fest_staff where user_id = auth.uid())
  where slug = ev;
  return now_at + 1;
end;
$$;

create or replace function public.fest_responses(ev text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.fest_can_manage(ev) then raise exception 'not_allowed'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id, 'at', e.created_at, 'status', e.status, 'team_name', e.team_name, 'mates', e.mates, 'answers', e.answers,
            'fee', e.fee, 'cash', e.cash, 'utr', e.utr, 'fee_status', e.fee_status,
            'pass_id', r.pass_id, 'name', r.name, 'register_no', r.register_no, 'year', r.year, 'branch', r.branch, 'phone', r.phone, 'email', r.email
          ) order by e.created_at), '[]')
     from public.fest_entries e join public.fest_registrations r on r.id = e.registration_id where e.event = ev);
end;
$$;

/** change: {"status": "confirmed" | "waitlist"} or {"paid": true | false} */
create or replace function public.fest_update_entry(entry uuid, change jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  e  public.fest_entries;
  f  int;
begin
  select * into e from public.fest_entries where id = entry for update;
  if not found or not public.fest_can_manage(e.event) then raise exception 'not_allowed'; end if;
  if change ? 'status' then
    if change->>'status' not in ('confirmed', 'waitlist') then raise exception 'invalid'; end if;
    select fee into f from public.fest_events where slug = e.event;
    -- A team let in from the waitlist now owes the fee.
    update public.fest_entries set status = change->>'status',
      fee = case when change->>'status' = 'confirmed' and fee = 0 then f else fee end,
      fee_status = case when change->>'status' = 'confirmed' and fee_status = 'none' and f > 0 then 'pending' else fee_status end
    where id = entry;
  end if;
  if change ? 'paid' then
    update public.fest_entries set fee_status = case when (change->>'paid')::boolean then 'verified' when utr is not null then 'utr_entered' else 'pending' end
    where id = entry and fee > 0;
  end if;
end;
$$;

create or replace function public.fest_remove_entry(entry uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ev text;
begin
  select event into ev from public.fest_entries where id = entry;
  if ev is null or not public.fest_can_manage(ev) then raise exception 'not_allowed'; end if;
  delete from public.fest_entries where id = entry;
end;
$$;

/* ── For main admins ────────────────────────────────────────── */

create or replace function public.fest_everyone() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
            'pass_id', r.pass_id, 'name', r.name, 'register_no', r.register_no, 'year', r.year, 'branch', r.branch, 'phone', r.phone, 'email', r.email, 'at', r.created_at,
            'events', (select coalesce(jsonb_agg(jsonb_build_object('event', e.event, 'status', e.status, 'fee', e.fee, 'fee_status', e.fee_status)), '[]') from public.fest_entries e where e.registration_id = r.id)
          ) order by r.created_at), '[]') from public.fest_registrations r);
end;
$$;

/** Entries that were removed and can be put back. */
create or replace function public.fest_removed() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'at', h.at, 'by', h.by_email, 'event', h.before->>'event',
                   'name', r.name, 'register_no', r.register_no) order by h.at desc), '[]')
     from public.fest_history h join public.fest_registrations r on r.id = (h.before->>'registration_id')::uuid
    where h.source = 'fest_entries' and h.action = 'delete'
      and not exists (select 1 from public.fest_entries e where e.registration_id = r.id and e.event = h.before->>'event')
      and not exists (select 1 from public.fest_history n where n.source = 'fest_entries' and n.action = 'delete' and n.id > h.id
                         and n.before->>'registration_id' = h.before->>'registration_id' and n.before->>'event' = h.before->>'event'));
end;
$$;

create or replace function public.fest_restore(which bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  insert into public.fest_entries
  select (jsonb_populate_record(null::public.fest_entries, before)).* from public.fest_history
   where id = which and source = 'fest_entries' and action = 'delete';
  if not found then raise exception 'invalid'; end if;
end;
$$;

create or replace function public.fest_save_settings(upi text, key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  if trim(upi) <> '' and trim(upi) !~ '^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,32}$' then raise exception 'bad_upi'; end if;
  if trim(key) <> '' and trim(key) !~ '^[A-Za-z0-9._-]{30,120}$' then raise exception 'bad_key'; end if;
  update public.fest_settings set upi_id = trim(upi), drive_key = trim(key) where id;
end;
$$;

create or replace function public.fest_staff_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('user_id', s.user_id, 'email', s.email, 'admin', s.is_admin, 'waiting', s.must_change,
            'events', (select coalesce(jsonb_agg(e.event), '[]') from public.fest_staff_events e where e.user_id = s.user_id)) order by s.is_admin desc, s.email), '[]')
     from public.fest_staff s);
end;
$$;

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

/** Adds someone, or changes what they can reach. Answers with a temporary password when they are new. */
create or replace function public.fest_staff_add(mail text, evs text[], make_admin boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who  uuid;
  pw   text;
begin
  -- session_user is postgres only in the dashboard's SQL Editor. That is how the first admin gets in.
  if not public.fest_is_admin() and session_user <> 'postgres' then raise exception 'not_allowed'; end if;
  mail := lower(trim(mail));
  if mail !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(mail) > 120 then raise exception 'invalid'; end if;

  select user_id into who from public.fest_staff where email = mail;
  if who is null then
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
    pw := public.fest_new_password(who);
    insert into public.fest_staff (user_id, email, is_admin) values (who, mail, make_admin);
  else
    if who = auth.uid() and not make_admin then raise exception 'self'; end if;
    update public.fest_staff set is_admin = make_admin where user_id = who;
  end if;
  delete from public.fest_staff_events where user_id = who;
  insert into public.fest_staff_events select who, slug from public.fest_events where slug = any(evs);
  return jsonb_build_object('email', mail, 'password', pw);
end;
$$;

create or replace function public.fest_staff_reset(who uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() or not exists (select 1 from public.fest_staff where user_id = who) then raise exception 'not_allowed'; end if;
  if who = auth.uid() then raise exception 'self'; end if;
  update public.fest_staff set must_change = true where user_id = who;
  return public.fest_new_password(who);
end;
$$;

create or replace function public.fest_staff_remove(who uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.fest_is_admin() then raise exception 'not_allowed'; end if;
  if who = auth.uid() then raise exception 'self'; end if;
  delete from public.fest_staff where user_id = who;
end;
$$;

/* ── Lists for the dashboard's Table Editor ─────────────────── */

drop view if exists public.fest_people;
drop view if exists public.fest_teams;
alter table public.fest_registrations drop column if exists fee_total, drop column if exists quiz_cash, drop column if exists utr, drop column if exists fee_status;

create view public.fest_people with (security_invoker = true) as
  select r.pass_id, r.name, r.register_no, r.year, r.branch, r.phone, r.email,
         (select string_agg(e.event || case e.status when 'waitlist' then ' (waitlist)' else '' end, ', ' order by e.event)
            from public.fest_entries e where e.registration_id = r.id) as events, r.created_at
    from public.fest_registrations r;

create view public.fest_teams with (security_invoker = true) as
  select e.event, e.status, e.team_name, r.name as leader, r.register_no, r.phone, r.pass_id,
         (select string_agg((m->>'name') || ' (' || (m->>'register_no') || ')', ', ') from jsonb_array_elements(e.mates) m) as team_mates,
         e.answers, e.fee, e.cash, e.utr, e.fee_status, e.created_at
    from public.fest_entries e join public.fest_registrations r on r.id = e.registration_id;

/* ── Locks. Supabase opens new tables and functions to visitors by default, so close everything first. ── */

revoke all on public.fest_events, public.fest_settings, public.fest_registrations, public.fest_entries, public.fest_staff,
              public.fest_staff_events, public.fest_requests, public.fest_history, public.fest_people, public.fest_teams from public, anon, authenticated;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p
            where p.pronamespace = 'public'::regnamespace and (p.proname like 'fest\_%' or p.proname = 'register_fest') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('fest_forms', 'register_fest') then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname not in ('fest_new_password', 'fest_read_answers', 'fest_keep_history') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
