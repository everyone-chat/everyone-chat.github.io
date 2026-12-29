-- 018: 방 초대 — 내가 친구를 내 방에 초대하고, 친구가 수락하면 같은 방에서 함께 돌아다님
create table if not exists public.room_invites (
  owner_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (owner_id, member_id),
  check (owner_id <> member_id)
);
alter table public.room_invites enable row level security;
revoke all on public.room_invites from anon;
grant select, insert, update, delete on public.room_invites to authenticated;

-- 볼 수 있는 사람: 방 주인, 초대받은 사람, 그리고 같은 방에 들어와 있는 다른 사람(누가 함께 있는지 보려고)
create or replace function public.in_room(o uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select o = auth.uid() or exists (
    select 1 from public.room_invites where owner_id = o and member_id = auth.uid() and status = 'accepted'
  );
$$;
revoke all on function public.in_room(uuid) from public, anon;
grant execute on function public.in_room(uuid) to authenticated;

drop policy if exists "room_invites_select" on public.room_invites;
create policy "room_invites_select" on public.room_invites
  for select to authenticated
  using (public.is_member() and (owner_id = auth.uid() or member_id = auth.uid() or public.in_room(owner_id)));
drop policy if exists "room_invites_insert" on public.room_invites;
create policy "room_invites_insert" on public.room_invites
  for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending' and public.is_member() and public.are_friends(auth.uid(), member_id));
drop policy if exists "room_invites_accept" on public.room_invites;
create policy "room_invites_accept" on public.room_invites
  for update to authenticated
  using (member_id = auth.uid())
  with check (member_id = auth.uid() and status = 'accepted');
drop policy if exists "room_invites_delete" on public.room_invites;
create policy "room_invites_delete" on public.room_invites
  for delete to authenticated
  using (owner_id = auth.uid() or member_id = auth.uid());

-- 방: 주인 + 수락한 사람이 보고, 함께 꾸밀 수 있음
drop policy if exists "rooms_read_own" on public.rooms;
create policy "rooms_read_own" on public.rooms
  for select to authenticated
  using (public.is_member() and public.in_room(user_id));
drop policy if exists "rooms_update_own" on public.rooms;
create policy "rooms_update_own" on public.rooms
  for update to authenticated
  using (public.is_member() and public.in_room(user_id))
  with check (public.in_room(user_id));

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'room_invites') then
    alter publication supabase_realtime add table public.room_invites;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'rooms') then
    alter publication supabase_realtime add table public.rooms;
  end if;
end $$;

-- 친구를 끊으면 서로의 방 초대도 같이 없어짐
create or replace function public.drop_room_invites_on_unfriend()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from public.room_invites
  where (owner_id = old.user_a and member_id = old.user_b) or (owner_id = old.user_b and member_id = old.user_a);
  return old;
end;
$$;
drop trigger if exists friendships_drop_room_invites on public.friendships;
create trigger friendships_drop_room_invites
  after delete on public.friendships
  for each row execute function public.drop_room_invites_on_unfriend();
