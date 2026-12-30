-- FutStats security hardening migration
-- 1. Protect privileged columns on public.profiles (INSERT / SELECT / UPDATE)
-- 2. Revoke anon access on public.v_player_balances
-- 3. Harden rpc_add_guest name length limit (<= 120 chars)
-- 4. Ordered lock (matches -> match_players) in rpc_notify_bizum to prevent deadlocks
-- 5. Enforce enrollment_status = 'confirmed' in rpc_organizer_set_payment and rpc_organizer_record_attendance

-- 1. Profiles column-level privilege hardening
revoke insert on public.profiles from anon, authenticated;
grant insert (id, full_name, nickname, phone_bizum, primary_position, secondary_position, skill_level)
  on public.profiles to authenticated;

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and role = 'player'
    and attended_count = 0
    and noshow_count = 0
  );

-- Ensure phone_bizum is not exposed to anonymous callers (authenticated keeps read access for match coordination)
revoke select on public.profiles from anon;
revoke all on public.matches from anon;
revoke all on public.match_players from anon;

-- 2. Revoke anon access on v_player_balances
revoke all on public.v_player_balances from public, anon;
grant select on public.v_player_balances to authenticated;

-- 3. Harden rpc_add_guest (<= 120 chars)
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
  v_clean_name text := trim(coalesce(p_guest_name, ''));
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_role_slot not in ('GK', 'FIELD') then
    raise exception 'Invalid role_slot: %', p_role_slot;
  end if;

  if char_length(v_clean_name) = 0 then
    raise exception 'Guest name is required';
  end if;

  if char_length(v_clean_name) > 120 then
    raise exception 'Guest name must be 120 characters or fewer';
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
    p_match_id, null, true, v_clean_name, p_guest_skill_level, p_guest_position,
    p_role_slot, v_enrollment, 'pending', 'pending'
  )
  returning * into v_entry;

  perform public._recalculate_match_amounts(p_match_id);

  select * into v_entry from public.match_players where id = v_entry.id;
  return v_entry;
end;
$$;

-- 4. Ordered lock (matches -> match_players) in rpc_notify_bizum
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
  v_match_id uuid;
  v_entry public.match_players;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select m.id into v_match_id
  from public.matches m
  where m.id = p_match_id
  for update;

  if v_match_id is null then
    raise exception 'Match not found';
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

-- 5. Enforce enrollment_status = 'confirmed' in rpc_organizer_set_payment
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
    and mp.enrollment_status = 'confirmed'
  for update;

  if v_entry.id is null then
    raise exception 'Confirmed entry not found';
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

-- 6. Enforce enrollment_status = 'confirmed' in rpc_organizer_record_attendance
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
    and mp.enrollment_status = 'confirmed'
  for update;

  if v_entry.id is null then
    raise exception 'Confirmed entry not found';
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

-- Re-apply strict execute grants after CREATE OR REPLACE
revoke all on function public.rpc_add_guest(uuid, text, text, smallint, text) from public, anon;
revoke all on function public.rpc_notify_bizum(uuid) from public, anon;
revoke all on function public.rpc_organizer_set_payment(uuid, text) from public, anon;
revoke all on function public.rpc_organizer_record_attendance(uuid, text) from public, anon;

grant execute on function public.rpc_add_guest(uuid, text, text, smallint, text) to authenticated;
grant execute on function public.rpc_notify_bizum(uuid) to authenticated;
grant execute on function public.rpc_organizer_set_payment(uuid, text) to authenticated;
grant execute on function public.rpc_organizer_record_attendance(uuid, text) to authenticated;
