-- BackTrack: run this once in Supabase > SQL Editor

create table reports (
  id bigint primary key,
  type text not null check (type in ('lost','found')),
  title text not null,
  description text,
  category text,
  place text,
  event_date date,
  reporter_name text,
  contact text not null,
  verify_question text,
  photo_url text,          -- small resized photo (data URL). For production, use Supabase Storage instead.
  photo_sig jsonb,         -- colour fingerprint used for photo similarity
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);

create table claims (
  id bigint generated always as identity primary key,
  report_id bigint not null references reports(id) on delete cascade,
  answer text not null,    -- the claimant's answer to the verification question
  created_at timestamptz not null default now()
);

alter table reports enable row level security;
alter table claims enable row level security;

-- Prototype policies: anyone with the anon key can use the app.
-- Before real use, add Supabase Auth and tighten these (and hide contact until a claim is approved).
create policy "read reports"   on reports for select using (true);
create policy "add reports"    on reports for insert with check (true);
create policy "update reports" on reports for update using (true);
create policy "delete reports" on reports for delete using (true);
create policy "add claims"     on claims  for insert with check (true);

-- Required since Oct 2026: new tables must be granted to the API roles explicitly
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.reports to anon, authenticated;
grant insert on table public.claims to anon, authenticated;
grant usage, select on sequence public.claims_id_seq to anon, authenticated;
