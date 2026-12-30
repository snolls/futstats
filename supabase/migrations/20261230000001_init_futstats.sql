-- FutStats initial schema (Supabase Postgres)
-- Aligned 1:1 with src/types/futstats.ts

create extension if not exists pgcrypto;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  nickname text,
  phone_bizum text,
  primary_position text not null default 'MED' check (primary_position in ('POR', 'DEF', 'MED', 'DEL')),
  secondary_position text check (secondary_position is null or secondary_position in ('POR', 'DEF', 'MED', 'DEL')),
  skill_level smallint not null default 3 check (skill_level between 1 and 5),
  role text not null default 'player' check (role in ('organizer', 'player')),
  attended_count integer not null default 0 check (attended_count >= 0),
  noshow_count integer not null default 0 check (noshow_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete restrict,
  title text not null check (char_length(trim(title)) > 0),
  format text not null check (format in ('F5', 'F7', 'F11')),
  status text not null default 'open' check (status in ('open', 'closed', 'completed', 'cancelled')),
  scheduled_at timestamptz not null,
  location text not null check (char_length(trim(location)) > 0),
  pitch_name text,
  total_pitch_cost numeric(10, 2) not null default 0 check (total_pitch_cost >= 0),
  bizum_phone text not null,
  max_gk_slots smallint not null default 2 check (max_gk_slots >= 0),
  max_field_slots smallint not null default 12 check (max_field_slots >= 1),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_matches_organizer_id on public.matches (organizer_id);
create index if not exists idx_matches_status_scheduled on public.matches (status, scheduled_at);

-- 3. Match Players (supports registered players and manual guests)
create table if not exists public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  player_id uuid references public.profiles (id) on delete set null,
  is_guest boolean not null default false,
  guest_name text,
  guest_skill_level smallint check (guest_skill_level is null or guest_skill_level between 1 and 5),
  guest_position text check (guest_position is null or guest_position in ('POR', 'DEF', 'MED', 'DEL')),
  role_slot text not null check (role_slot in ('GK', 'FIELD')),
  enrollment_status text not null default 'confirmed' check (enrollment_status in ('confirmed', 'waitlist', 'cancelled')),
  attendance_status text not null default 'pending' check (attendance_status in ('pending', 'attended', 'no_show', 'excused')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'notified', 'paid', 'exempt')),
  team_side text check (team_side is null or team_side in ('A', 'B')),
  amount_due numeric(10, 2) not null default 0 check (amount_due >= 0),
  joined_at timestamptz not null default now(),
  cancelled_at timestamptz,
  notified_at timestamptz,
  paid_at timestamptz,
  constraint chk_match_players_identity check (
    (is_guest = false and player_id is not null)
    or
    (is_guest = true and guest_name is not null and char_length(trim(guest_name)) > 0)
  )
);

-- Foreign key & query indexes
create index if not exists idx_match_players_match_id on public.match_players (match_id);
create index if not exists idx_match_players_player_id on public.match_players (player_id) where player_id is not null;

-- Composite FIFO index for confirmed / waitlist queries and promotion
create index if not exists idx_match_players_fifo
  on public.match_players (match_id, role_slot, enrollment_status, joined_at, id);

-- Partial index for open debts (pending + notified on confirmed enrollments)
create index if not exists idx_match_players_open_debts
  on public.match_players (player_id, match_id, payment_status)
  where enrollment_status = 'confirmed'
    and payment_status in ('pending', 'notified')
    and player_id is not null;

-- Prevent duplicate active enrollment per registered player in the same match
create unique index if not exists uq_match_players_active_registered
  on public.match_players (match_id, player_id)
  where player_id is not null and enrollment_status in ('confirmed', 'waitlist');

-- 4. Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

create or replace function public._trg_matches_recalc_cost()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public._recalculate_match_amounts(new.id);
  return new;
end;
$$;

revoke all on function public._trg_matches_recalc_cost() from public, anon, authenticated;

drop trigger if exists trg_matches_cost_recalc on public.matches;
create trigger trg_matches_cost_recalc
  after update of total_pitch_cost on public.matches
  for each row
  when (old.total_pitch_cost is distinct from new.total_pitch_cost)
  execute function public._trg_matches_recalc_cost();

-- 5. Internal helper: recalculate amounts due in integer cents (FIFO remainder to latest)
create or replace function public._recalculate_match_amounts(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total_cents integer;
  v_count integer;
  v_base_cents integer;
  v_rem_cents integer;
begin
  select round(greatest(m.total_pitch_cost, 0) * 100)::integer
    into v_total_cents
  from public.matches m
  where m.id = p_match_id;

  if v_total_cents is null then
    return;
  end if;

  -- Reset non-billable rows
  update public.match_players mp
     set amount_due = 0
   where mp.match_id = p_match_id
     and (mp.enrollment_status <> 'confirmed' or mp.payment_status = 'exempt');

  select count(*)::integer
    into v_count
  from public.match_players mp
  where mp.match_id = p_match_id
    and mp.enrollment_status = 'confirmed'
    and mp.payment_status <> 'exempt';

  if v_count = 0 then
    return;
  end if;

  v_base_cents := v_total_cents / v_count;
  v_rem_cents := v_total_cents - (v_base_cents * v_count);

  -- Assign extra 1 cent to the latest enrollments (joined_at ASC, id ASC)
  with ranked as (
    select mp.id,
           row_number() over (order by mp.joined_at asc, mp.id asc) as rn
    from public.match_players mp
    where mp.match_id = p_match_id
      and mp.enrollment_status = 'confirmed'
      and mp.payment_status <> 'exempt'
  )
  update public.match_players mp
     set amount_due = (
       v_base_cents + case when r.rn > (v_count - v_rem_cents) then 1 else 0 end
     )::numeric / 100.0
    from ranked r
   where mp.id = r.id;
end;
$$;

revoke all on function public._recalculate_match_amounts(uuid) from public, anon, authenticated;

-- 6. Player Balances View (security_invoker = true)
create or replace view public.v_player_balances
with (security_invoker = true) as
select
  p.id as player_id,
  p.full_name,
  count(mp.id)::integer as open_debts_count,
  coalesce(sum(mp.amount_due) filter (where mp.payment_status = 'pending'), 0)::numeric(10, 2) as pending_amount,
  coalesce(sum(mp.amount_due) filter (where mp.payment_status = 'notified'), 0)::numeric(10, 2) as notified_amount,
  coalesce(sum(mp.amount_due), 0)::numeric(10, 2) as total_owed
from public.profiles p
left join public.match_players mp
  on mp.player_id = p.id
 and mp.enrollment_status = 'confirmed'
 and mp.payment_status in ('pending', 'notified')
group by p.id, p.full_name;

-- 7. Row Level Security
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Prevent users from modifying role, attended_count, noshow_count, or system columns directly
revoke update on public.profiles from anon, authenticated;
grant update (full_name, nickname, phone_bizum, primary_position, secondary_position, skill_level)
  on public.profiles to authenticated;

-- Matches policies
drop policy if exists "matches_select_authenticated" on public.matches;
create policy "matches_select_authenticated"
  on public.matches for select
  to authenticated
  using (true);

drop policy if exists "matches_insert_organizer" on public.matches;
create policy "matches_insert_organizer"
  on public.matches for insert
  to authenticated
  with check ((select auth.uid()) = organizer_id);

drop policy if exists "matches_update_organizer" on public.matches;
create policy "matches_update_organizer"
  on public.matches for update
  to authenticated
  using ((select auth.uid()) = organizer_id)
  with check ((select auth.uid()) = organizer_id);

drop policy if exists "matches_delete_organizer" on public.matches;
create policy "matches_delete_organizer"
  on public.matches for delete
  to authenticated
  using ((select auth.uid()) = organizer_id);

-- Match Players: read-only for authenticated. All writes go through SECURITY DEFINER RPCs.
drop policy if exists "match_players_select_authenticated" on public.match_players;
create policy "match_players_select_authenticated"
  on public.match_players for select
  to authenticated
  using (true);

revoke insert, update, delete on public.match_players from anon, authenticated;

-- 8. Transactional RPCs (SECURITY DEFINER, search_path = '', FOR UPDATE locking)

create or replace function public.rpc_join_match(
  p_match_id uuid,
  p_role_slot text default 'FIELD'
)
returns public.match_players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
  v_existing public.match_players;
  v_confirmed_count integer;
  v_max_slots integer;
  v_enrollment text;
  v_entry public.match_players;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_role_slot not in ('GK', 'FIELD') then
    raise exception 'Invalid role_slot: %', p_role_slot;
  end if;

  select * into v_match
  from public.matches m
  where m.id = p_match_id
  for update;

  if v_match.id is null then
    raise exception 'Match not found';
  end if;

  if v_match.status <> 'open' then
    raise exception 'Match is not open for enrollment';
  end if;

  select * into v_existing
  from public.match_players mp
  where mp.match_id = p_match_id
    and mp.player_id = v_uid
    and mp.enrollment_status in ('confirmed', 'waitlist')
  for update;

  if v_existing.id is not null then
    return v_existing;
  end if;

  select count(*)::integer
    into v_confirmed_count
  from public.match_players mp
  where mp.match_id = p_match_id
    and mp.role_slot = p_role_slot
    and mp.enrollment_status = 'confirmed';

  v_max_slots := case when p_role_slot = 'GK' then v_match.max_gk_slots else v_match.max_field_slots end;
  v_enrollment := case when v_confirmed_count < v_max_slots then 'confirmed' else 'waitlist' end;

  insert into public.match_players (
    match_id, player_id, is_guest, role_slot, enrollment_status, attendance_status, payment_status
  )
  values (
    p_match_id, v_uid, false, p_role_slot, v_enrollment, 'pending', 'pending'
  )
  returning * into v_entry;

  perform public._recalculate_match_amounts(p_match_id);

  select * into v_entry from public.match_players where id = v_entry.id;
  return v_entry;
end;
$$;

create or replace function public.rpc_leave_match(
  p_match_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
  v_entry public.match_players;
  v_promoted public.match_players;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_match
  from public.matches m
  where m.id = p_match_id
  for update;

  if v_match.id is null then
    raise exception 'Match not found';
  end if;

  if v_match.status <> 'open' then
    raise exception 'Match is not open';
  end if;

  select * into v_entry
  from public.match_players mp
  where mp.match_id = p_match_id
    and mp.player_id = v_uid
    and mp.enrollment_status in ('confirmed', 'waitlist')
  for update;

  if v_entry.id is null then
    raise exception 'Enrollment not found';
  end if;

  update public.match_players
     set enrollment_status = 'cancelled',
         attendance_status = 'excused',
         team_side = null,
         amount_due = 0,
         cancelled_at = now()
   where id = v_entry.id;

  -- FIFO promotion if a confirmed spot opened
  if v_entry.enrollment_status = 'confirmed' then
    select * into v_promoted
    from public.match_players mp
    where mp.match_id = p_match_id
      and mp.role_slot = v_entry.role_slot
      and mp.enrollment_status = 'waitlist'
    order by mp.joined_at asc, mp.id asc
    limit 1
    for update;

    if v_promoted.id is not null then
      update public.match_players
         set enrollment_status = 'confirmed',
             team_side = v_entry.team_side
       where id = v_promoted.id
      returning * into v_promoted;
    end if;
  end if;

  perform public._recalculate_match_amounts(p_match_id);

  return jsonb_build_object(
    'cancelled_id', v_entry.id,
    'promoted_id', v_promoted.id,
    'promoted_player_id', v_promoted.player_id,
    'promoted_guest_name', v_promoted.guest_name
  );
end;
$$;

create or replace function public.rpc_add_guest(
  p_match_id uuid,
  p_guest_name text,
  p_role_slot text default 'FIELD',
  p_guest_skill_level smallint default 3,
  p_guest_position text default null
)
returns public.match_players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
  v_confirmed_count integer;
  v_max_slots integer;
  v_enrollment text;
  v_entry public.match_players;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_role_slot not in ('GK', 'FIELD') then
    raise exception 'Invalid role_slot: %', p_role_slot;
  end if;

  if p_guest_name is null or char_length(trim(p_guest_name)) = 0 then
    raise exception 'Guest name is required';
  end if;

  select * into v_match
  from public.matches m
  where m.id = p_match_id
  for update;

  if v_match.id is null then
    raise exception 'Match not found';
  end if;

  if v_match.status <> 'open' then
    raise exception 'Match is not open for adding guests';
  end if;

  if v_match.organizer_id <> v_uid then
    raise exception 'Only the match organizer can add guests';
  end if;

  select count(*)::integer
    into v_confirmed_count
  from public.match_players mp
  where mp.match_id = p_match_id
    and mp.role_slot = p_role_slot
    and mp.enrollment_status = 'confirmed';

  v_max_slots := case when p_role_slot = 'GK' then v_match.max_gk_slots else v_match.max_field_slots end;
  v_enrollment := case when v_confirmed_count < v_max_slots then 'confirmed' else 'waitlist' end;

  insert into public.match_players (
    match_id, player_id, is_guest, guest_name, guest_skill_level, guest_position,
    role_slot, enrollment_status, attendance_status, payment_status
  )
  values (
    p_match_id, null, true, trim(p_guest_name), p_guest_skill_level, p_guest_position,
    p_role_slot, v_enrollment, 'pending', 'pending'
  )
  returning * into v_entry;

  perform public._recalculate_match_amounts(p_match_id);

  select * into v_entry from public.match_players where id = v_entry.id;
  return v_entry;
end;
$$;

create or replace function public.rpc_notify_bizum(
  p_match_id uuid
)
returns public.match_players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_entry public.match_players;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_entry
  from public.match_players mp
  where mp.match_id = p_match_id
    and mp.player_id = v_uid
    and mp.enrollment_status = 'confirmed'
  for update;

  if v_entry.id is null then
    raise exception 'Active confirmed enrollment not found';
  end if;

  if v_entry.payment_status <> 'pending' then
    return v_entry;
  end if;

  update public.match_players
     set payment_status = 'notified',
         notified_at = now()
   where id = v_entry.id
  returning * into v_entry;

  return v_entry;
end;
$$;

create or replace function public.rpc_organizer_set_payment(
  p_entry_id uuid,
  p_payment_status text
)
returns public.match_players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match_id uuid;
  v_organizer_id uuid;
  v_entry public.match_players;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_payment_status not in ('pending', 'notified', 'paid', 'exempt') then
    raise exception 'Invalid payment_status: %', p_payment_status;
  end if;

  -- Read match_id without lock, then lock matches first and match_players second to prevent deadlocks
  select mp.match_id into v_match_id
  from public.match_players mp
  where mp.id = p_entry_id;

  if v_match_id is null then
    raise exception 'Entry not found';
  end if;

  select m.organizer_id into v_organizer_id
  from public.matches m
  where m.id = v_match_id
  for update;

  if v_organizer_id <> v_uid then
    raise exception 'Only the match organizer can update payment status';
  end if;

  select mp.* into v_entry
  from public.match_players mp
  where mp.id = p_entry_id
  for update;

  if v_entry.id is null then
    raise exception 'Entry not found';
  end if;

  update public.match_players
     set payment_status = p_payment_status,
         paid_at = case when p_payment_status = 'paid' then now() else null end,
         notified_at = case when p_payment_status = 'notified' then coalesce(notified_at, now()) else notified_at end
   where id = p_entry_id
  returning * into v_entry;

  perform public._recalculate_match_amounts(v_entry.match_id);

  select * into v_entry from public.match_players where id = p_entry_id;
  return v_entry;
end;
$$;

create or replace function public.rpc_organizer_record_attendance(
  p_entry_id uuid,
  p_attendance_status text
)
returns public.match_players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match_id uuid;
  v_organizer_id uuid;
  v_entry public.match_players;
  v_prev_status text;
  v_att_delta integer := 0;
  v_noshow_delta integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_attendance_status not in ('pending', 'attended', 'no_show', 'excused') then
    raise exception 'Invalid attendance_status: %', p_attendance_status;
  end if;

  -- Read match_id without lock, then lock matches first and match_players second to prevent deadlocks
  select mp.match_id into v_match_id
  from public.match_players mp
  where mp.id = p_entry_id;

  if v_match_id is null then
    raise exception 'Entry not found';
  end if;

  select m.organizer_id into v_organizer_id
  from public.matches m
  where m.id = v_match_id
  for update;

  if v_organizer_id <> v_uid then
    raise exception 'Only the match organizer can record attendance';
  end if;

  select mp.* into v_entry
  from public.match_players mp
  where mp.id = p_entry_id
  for update;

  if v_entry.id is null then
    raise exception 'Entry not found';
  end if;

  v_prev_status := v_entry.attendance_status;

  if v_prev_status = 'attended' then v_att_delta := v_att_delta - 1; end if;
  if v_prev_status = 'no_show' then v_noshow_delta := v_noshow_delta - 1; end if;
  if p_attendance_status = 'attended' then v_att_delta := v_att_delta + 1; end if;
  if p_attendance_status = 'no_show' then v_noshow_delta := v_noshow_delta + 1; end if;

  -- Note: no_show intentionally retains amount_due (fee stays payable).
  update public.match_players
     set attendance_status = p_attendance_status
   where id = p_entry_id
  returning * into v_entry;

  if v_entry.player_id is not null and (v_att_delta <> 0 or v_noshow_delta <> 0) then
    update public.profiles p
       set attended_count = greatest(0, p.attended_count + v_att_delta),
           noshow_count = greatest(0, p.noshow_count + v_noshow_delta)
     where p.id = v_entry.player_id;
  end if;

  return v_entry;
end;
$$;

create or replace function public.rpc_organizer_set_teams(
  p_match_id uuid,
  p_assignments jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_organizer_id uuid;
  v_entry_id text;
  v_side text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if jsonb_typeof(p_assignments) <> 'object' then
    raise exception 'p_assignments must be a JSON object mapping entry_id to team_side';
  end if;

  select m.organizer_id into v_organizer_id
  from public.matches m
  where m.id = p_match_id
  for update;

  if v_organizer_id is null then
    raise exception 'Match not found';
  end if;

  if v_organizer_id <> v_uid then
    raise exception 'Only the match organizer can assign teams';
  end if;

  for v_entry_id, v_side in
    select key, value
    from jsonb_each_text(p_assignments)
  loop
    if v_side not in ('A', 'B') then
      raise exception 'Invalid team_side: %', v_side;
    end if;

    update public.match_players mp
       set team_side = v_side
     where mp.id = v_entry_id::uuid
       and mp.match_id = p_match_id
       and mp.enrollment_status = 'confirmed';
  end loop;
end;
$$;

revoke all on function public.rpc_join_match(uuid, text) from public, anon;
revoke all on function public.rpc_leave_match(uuid) from public, anon;
revoke all on function public.rpc_add_guest(uuid, text, text, smallint, text) from public, anon;
revoke all on function public.rpc_notify_bizum(uuid) from public, anon;
revoke all on function public.rpc_organizer_set_payment(uuid, text) from public, anon;
revoke all on function public.rpc_organizer_record_attendance(uuid, text) from public, anon;
revoke all on function public.rpc_organizer_set_teams(uuid, jsonb) from public, anon;

grant execute on function public.rpc_join_match(uuid, text) to authenticated;
grant execute on function public.rpc_leave_match(uuid) to authenticated;
grant execute on function public.rpc_add_guest(uuid, text, text, smallint, text) to authenticated;
grant execute on function public.rpc_notify_bizum(uuid) to authenticated;
grant execute on function public.rpc_organizer_set_payment(uuid, text) to authenticated;
grant execute on function public.rpc_organizer_record_attendance(uuid, text) to authenticated;
grant execute on function public.rpc_organizer_set_teams(uuid, jsonb) to authenticated;
