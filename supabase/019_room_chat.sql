-- 019: 마이룸 채팅 — 같은 방(주인 + 수락한 친구)끼리 대화
create table if not exists public.room_messages (
  id         bigint generated always as identity primary key,
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  sender_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists room_messages_owner_idx on public.room_messages (owner_id, created_at desc);
alter table public.room_messages enable row level security;
revoke all on public.room_messages from anon;
grant select, insert, delete on public.room_messages to authenticated;

drop policy if exists "room_messages_select" on public.room_messages;
create policy "room_messages_select" on public.room_messages
  for select to authenticated
  using (public.is_member() and public.in_room(owner_id));
drop policy if exists "room_messages_insert" on public.room_messages;
create policy "room_messages_insert" on public.room_messages
  for insert to authenticated
  with check (sender_id = auth.uid() and public.is_member() and public.in_room(owner_id));
drop policy if exists "room_messages_delete" on public.room_messages;
create policy "room_messages_delete" on public.room_messages
  for delete to authenticated
  using (sender_id = auth.uid() or owner_id = auth.uid());

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'room_messages') then
    alter publication supabase_realtime add table public.room_messages;
  end if;
end $$;
