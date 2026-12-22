-- CAPEX Tracker schema (Neon Postgres). Sample data only; see db/README in the main README.
-- Users and sessions live in the neon_auth schema (Neon Auth). app_users maps a login email to a role.
create table if not exists app_users (
  id text primary key,
  email text not null unique,
  name text not null,
  role text not null check (role in ('BD','EN','PUR','AC','MGT')),
  brands text[] not null
);
create table if not exists settings (key text primary key, value jsonb not null);
create table if not exists branches (
  code text primary key, name text not null, brand text not null, prov text, layout text, grade text,
  model int, biz text, machine text, stage text not null, created_at text not null, created_by text,
  updated_at text, updated_by text
);
create table if not exists budget_lines (
  branch text not null references branches(code) on delete cascade,
  cat text not null, amount numeric not null default 0,
  primary key (branch, cat)
);
create table if not exists quotes (
  id text primary key, n int not null, branch text not null references branches(code) on delete cascade,
  cat text not null, vendor text not null, amt numeric not null, created_by text not null, at text not null,
  status text not null check (status in ('passed','pending','approved','rejected')),
  reason text, var double precision, tier int not null, budget_at numeric, com_at numeric,
  hist jsonb not null default '[]', po text, po_at text, po_by text, decision jsonb
);
create table if not exists files (
  id bigserial primary key, quote_id text not null references quotes(id) on delete cascade,
  kind text not null check (kind in ('quote','po')),
  name text not null, size int not null, type text, data bytea,
  uploaded_by text, uploaded_at timestamptz not null default now()
);
create index if not exists files_quote_idx on files(quote_id);
create table if not exists nav_rows (
  po text primary key, quote text, branch text, cat text, vendor text, amt numeric not null, date text, flags text[] not null default '{}'
);
create table if not exists nav_uploads (id bigserial primary key, at text not null, by text, file text, rows int, flags int);
create table if not exists budget_reqs (
  id text primary key, branch text not null references branches(code) on delete cascade, cat text not null,
  old numeric not null, new numeric not null, reason text not null, by text not null, at text not null,
  status text not null check (status in ('pending','approved','rejected')), decision jsonb, ack jsonb
);
create table if not exists audit (id bigserial primary key, at text not null, by text, act text not null, ref text, detail text);
create table if not exists notes (id bigserial primary key, to_ text not null, at text not null, text text not null);
