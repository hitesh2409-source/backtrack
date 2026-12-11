-- BackTrack: run this once in Supabase > SQL Editor.
-- Safe to run again on a project that already has the old tables: nothing is dropped, only added or tightened.

-- ============ 1. Reports and claims ============
create table if not exists reports (
  id bigint primary key,
  type text not null check (type in ('lost','found')),
  title text not null,
  description text,
  category text,
  place text,
  event_date date,
  verify_question text,
  photo_url text,          -- small resized photo (data URL). For production, use Supabase Storage instead.
  photo_sig jsonb,         -- colour fingerprint used for photo similarity
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);
-- who posted the report (filled automatically from the logged-in user)
alter table reports add column if not exists owner_id uuid references auth.users(id) on delete set null default auth.uid();

create table if not exists claims (
  id bigint generated always as identity primary key,
  report_id bigint not null references reports(id) on delete cascade,
  answer text not null,    -- the claimant's answer to the verification question
  created_at timestamptz not null default now()
);
alter table claims add column if not exists claimant_id uuid references auth.users(id) on delete set null default auth.uid();

-- ============ 1b. Private contact details (never readable through the public API) ============
-- Name and contact are kept apart from the public reports table. No policy and no grant exist for this table,
-- so nobody can read it directly. The only way to see a contact is the reveal_contact() function below,
-- which needs a signed-in person and logs every request in "claims".
create table if not exists report_contacts (
  report_id bigint primary key references reports(id) on delete cascade,
  reporter_name text,
  contact text not null
);
-- move contacts out of the old public columns (only runs once, on a project that still has them)
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='reports' and column_name='contact') then
    insert into public.report_contacts (report_id, reporter_name, contact)
    select id, reporter_name, contact from public.reports
    on conflict (report_id) do nothing;
    alter table public.reports drop column contact;
    alter table public.reports drop column reporter_name;
  end if;
end $$;

-- ============ 2. Profiles: one row per person who has logged in ============
-- Passwords/OTP codes are handled by Supabase Auth (auth.users). This table holds the app-side details.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  last_login timestamptz
);

-- ============ 3. Notifications: one row per person per alert ============
create table if not exists notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  report_id bigint references reports(id) on delete cascade,
  title text not null,
  body text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

-- ============ 4. Automatic behaviour (triggers) ============
-- 4a. When someone signs up (email or phone), create their profile row.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, phone)
  values (new.id, new.email, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- people who signed up before this script ran
insert into public.profiles (id, email, phone)
select id, email, phone from auth.users
on conflict (id) do nothing;

-- 4b. When a LOST report is posted, create an alert for every other registered person.
create or replace function public.notify_new_lost()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.type = 'lost' then
    insert into public.notifications (user_id, report_id, title, body)
    select p.id, new.id,
           'Lost: ' || new.title,
           'Reported at ' || coalesce(new.place, 'campus') || '. Have you seen it?'
    from public.profiles p
    where p.id is distinct from new.owner_id;
  end if;
  return new;
end $$;

drop trigger if exists on_lost_report on public.reports;
create trigger on_lost_report
  after insert on public.reports
  for each row execute function public.notify_new_lost();

-- 4c. Posting a report: one call saves the public report and its private contact together.
-- The owner is always the logged-in person (or empty for a guest), so it cannot be faked from the browser.
create or replace function public.post_report(
  p_id bigint, p_type text, p_title text, p_description text, p_category text, p_place text,
  p_event_date date, p_verify_question text, p_photo_url text, p_photo_sig jsonb,
  p_reporter_name text, p_contact text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(trim(p_title),'') = '' or coalesce(trim(p_contact),'') = '' then
    raise exception 'missing_fields';
  end if;
  insert into public.reports (id, type, title, description, category, place, event_date, verify_question, photo_url, photo_sig, owner_id)
  values (p_id, p_type, left(p_title,120), left(p_description,1000), left(p_category,60), left(p_place,80),
          p_event_date, left(p_verify_question,200), p_photo_url, p_photo_sig, auth.uid());
  insert into public.report_contacts (report_id, reporter_name, contact)
  values (p_id, left(p_reporter_name,80), left(p_contact,120));
end $$;

-- 4d. Seeing a contact: signed-in people only, on open reports, at most 10 requests per hour, every request is logged.
create or replace function public.reveal_contact(p_report_id bigint, p_answer text)
returns table (r_name text, r_contact text)
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'sign_in_required'; end if;
  if (select count(*) from public.claims where claimant_id = uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many';
  end if;
  if not exists (select 1 from public.reports where id = p_report_id and status = 'open') then
    raise exception 'not_found';
  end if;
  insert into public.claims (report_id, answer, claimant_id)
  values (p_report_id, left(coalesce(p_answer,''),500), uid);
  return query select c.reporter_name, c.contact from public.report_contacts c where c.report_id = p_report_id;
end $$;

revoke execute on function public.post_report(bigint,text,text,text,text,text,date,text,text,jsonb,text,text) from public;
grant  execute on function public.post_report(bigint,text,text,text,text,text,date,text,text,jsonb,text,text) to anon, authenticated;
revoke execute on function public.reveal_contact(bigint,text) from public, anon;
grant  execute on function public.reveal_contact(bigint,text) to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.notify_new_lost() from public, anon, authenticated;

-- ============ 5. Row level security: guests and logged-in people can both use the app ============
-- Logging in is optional. Guests can browse, post and claim. Logging in adds alerts and ownership of your reports.
alter table reports enable row level security;
alter table claims enable row level security;
alter table profiles enable row level security;
alter table notifications enable row level security;
alter table report_contacts enable row level security;   -- no policies on purpose: only reveal_contact() can read it

drop policy if exists "read reports" on reports;
drop policy if exists "add reports" on reports;
drop policy if exists "update reports" on reports;
drop policy if exists "delete reports" on reports;
drop policy if exists "add claims" on claims;
drop policy if exists "read own profile" on profiles;
drop policy if exists "add own profile" on profiles;
drop policy if exists "update own profile" on profiles;
drop policy if exists "read own notifications" on notifications;
drop policy if exists "update own notifications" on notifications;

create policy "read reports"   on reports for select to anon, authenticated using (true);
-- posting now goes through post_report() (section 4c), so there is no direct insert policy on reports
-- prototype rule: a report with an owner can only be changed by its owner; guest reports (no owner) stay editable by anyone, like before
create policy "update reports" on reports for update to anon, authenticated using (owner_id is null or owner_id = auth.uid()) with check (owner_id is null or owner_id = auth.uid());
create policy "delete reports" on reports for delete to anon, authenticated using (owner_id is null or owner_id = auth.uid());

-- claims are written only by reveal_contact(), so there is no direct insert policy on claims

create policy "read own profile"   on profiles for select to authenticated using (id = auth.uid());
create policy "add own profile"    on profiles for insert to authenticated with check (id = auth.uid());
create policy "update own profile" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "read own notifications"   on notifications for select to authenticated using (user_id = auth.uid());
create policy "update own notifications" on notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ 6. Grants (required since Oct 2026: API roles need explicit access) ============
-- Guests (anon) can use reports and claims. Profiles and notifications are for logged-in people only.
grant usage on schema public to anon, authenticated;
-- reports: everyone can read; only the status column can be changed (so ownership cannot be taken over); no direct insert
revoke all on table public.reports from anon, authenticated;
grant select, delete on table public.reports to anon, authenticated;
grant update (status) on table public.reports to anon, authenticated;
-- claims and report_contacts: no direct access at all
revoke all on table public.claims from anon, authenticated;
revoke all on sequence public.claims_id_seq from anon, authenticated;
revoke all on table public.report_contacts from anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select on table public.notifications to authenticated;
grant update (read) on table public.notifications to authenticated;

-- ============ 7. Live updates (Realtime) so alerts arrive without refreshing ============
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reports') then
    alter publication supabase_realtime add table public.reports;
  end if;
end $$;
