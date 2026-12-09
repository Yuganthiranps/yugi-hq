-- Yugi HQ database schema for Supabase.
-- Run once in Supabase Dashboard → SQL Editor → New query → Run.
-- Auth comes from Clerk (Supabase third-party auth). auth.jwt()->>'sub' is the Clerk user ID.

-- Every task, meeting, assignment, idea, contact, transaction, subscription and goal is one row.
create table if not exists public.items (
  user_id    text        not null default (auth.jwt()->>'sub'),
  id         text        not null,
  kind       text        not null check (kind in ('task','meeting','assign','idea','contact','person','txn','sub','goal','skill')),
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists items_user_kind on public.items (user_id, kind);

-- Per-user settings: social handles, budgets, weekly focus, cash for runway.
create table if not exists public.settings (
  user_id    text        primary key default (auth.jwt()->>'sub'),
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Row Level Security: each signed-in user can only touch their own rows.
alter table public.items    enable row level security;
alter table public.settings enable row level security;

drop policy if exists "own items select" on public.items;
drop policy if exists "own items insert" on public.items;
drop policy if exists "own items update" on public.items;
drop policy if exists "own items delete" on public.items;
create policy "own items select" on public.items for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);
create policy "own items insert" on public.items for insert to authenticated
  with check ((select auth.jwt()->>'sub') = user_id);
create policy "own items update" on public.items for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);
create policy "own items delete" on public.items for delete to authenticated
  using ((select auth.jwt()->>'sub') = user_id);

drop policy if exists "own settings select" on public.settings;
drop policy if exists "own settings insert" on public.settings;
drop policy if exists "own settings update" on public.settings;
create policy "own settings select" on public.settings for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);
create policy "own settings insert" on public.settings for insert to authenticated
  with check ((select auth.jwt()->>'sub') = user_id);
create policy "own settings update" on public.settings for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);

-- Handy read-only view for analysing money in SQL or a BI tool (respects RLS).
create or replace view public.transactions
with (security_invoker = true) as
select
  user_id,
  id,
  (data->>'date')::date        as date,
  data->>'type'                as type,      -- 'in' | 'out'
  (data->>'amt')::numeric      as amount,
  data->>'title'               as title,
  data->>'cat'                 as category,
  data->>'acct'                as account,   -- 'Personal' | 'Startup'
  data->>'method'              as method
from public.items
where kind = 'txn';

-- ============================================================
-- QR contact card: visitors scan /c/<token>, see your card, and add themselves to your Contacts.
-- (Supabase's advisor flags these two functions as callable without login; that is intended.
--  They only read an active card and insert one contact, and need the secret token.)
-- ============================================================
create table if not exists public.contact_links (
  token      text        primary key check (token ~ '^[A-Za-z0-9_-]{16,64}$'),
  user_id    text        not null default (auth.jwt()->>'sub'),
  card       jsonb       not null default '{}'::jsonb,
  active     boolean     not null default true,
  created_at timestamptz not null default now()
);
create index if not exists contact_links_user on public.contact_links (user_id);
alter table public.contact_links enable row level security;
create policy "own links select" on public.contact_links for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);
create policy "own links insert" on public.contact_links for insert to authenticated
  with check ((select auth.jwt()->>'sub') = user_id);
create policy "own links update" on public.contact_links for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);

create or replace function public.get_contact_card(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select l.card from public.contact_links l where l.token = p_token and l.active limit 1;
$$;

create or replace function public.submit_contact(p_token text, p jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_user text;
  v_name text := left(btrim(coalesce(p->>'name','')), 80);
  v_recent int;
begin
  select l.user_id into v_user from public.contact_links l where l.token = p_token and l.active;
  if v_user is null then raise exception 'link_inactive'; end if;
  if v_name = '' then raise exception 'name_required'; end if;
  select count(*) into v_recent from public.items i
   where i.user_id = v_user and i.kind = 'person' and i.data->>'via' = 'qr'
     and i.updated_at > now() - interval '1 hour';
  if v_recent >= 40 then raise exception 'rate_limited'; end if;
  insert into public.items (user_id, id, kind, data)
  values (v_user, 'qr' || substr(md5(random()::text || clock_timestamp()::text), 1, 10), 'person',
    jsonb_build_object(
      'title', v_name,
      'extra', left(btrim(coalesce(p->>'company','')), 80),
      'role',  left(btrim(coalesce(p->>'role','')), 60),
      'tag',   case when p->>'tag' in ('Co-founder','Founder friend','Mentor','Investor','Advisor','Customer','Talent/Hire','Other') then p->>'tag' else 'Founder friend' end,
      'phone', left(btrim(coalesce(p->>'phone','')), 30),
      'email', left(btrim(coalesce(p->>'email','')), 120),
      'li',    left(btrim(coalesce(p->>'linkedin','')), 200),
      'met',   left(coalesce(nullif(btrim(p->>'met'),''), 'Scanned your QR'), 80),
      'note',  left(btrim(coalesce(p->>'note','')), 600),
      'fu',    to_char((now() at time zone 'Asia/Kolkata')::date + 2, 'YYYY-MM-DD'),
      'last',  '', 'via', 'qr', 'ts', (extract(epoch from now()) * 1000)::bigint
    ) || jsonb_build_object('id', 'pending', 'kind', 'person'));
  update public.items set data = jsonb_set(data, '{id}', to_jsonb(id))
   where user_id = v_user and data->>'id' = 'pending';
  return true;
end;
$$;
revoke all on function public.get_contact_card(text) from public;
revoke all on function public.submit_contact(text, jsonb) from public;
grant execute on function public.get_contact_card(text) to anon, authenticated;
grant execute on function public.submit_contact(text, jsonb) to anon, authenticated;

-- ============================================================
-- Claude QR agent: hourly message budget per QR link (max 120 messages/hour).
-- ============================================================
create table if not exists public.agent_usage (
  token text not null, hour timestamptz not null, n int not null default 0, primary key (token, hour)
);
alter table public.agent_usage enable row level security;
create or replace function public.use_agent_quota(p_token text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_n int; v_on boolean;
begin
  select coalesce((l.card->>'agent_on')::boolean, true) into v_on from public.contact_links l where l.token = p_token and l.active;
  if v_on is null or v_on = false then return false; end if;
  insert into public.agent_usage (token, hour, n) values (p_token, date_trunc('hour', now()), 1)
  on conflict (token, hour) do update set n = public.agent_usage.n + 1 returning n into v_n;
  delete from public.agent_usage where hour < now() - interval '2 days';
  return v_n <= 120;
end; $$;
revoke all on function public.use_agent_quota(text) from public;
grant execute on function public.use_agent_quota(text) to anon, authenticated;
