-- =========================================================
-- 15차: 1:1 음성 통화 신호 + 마스터 전용 멤버 메모
-- 여러 번 실행해도 안전함
-- =========================================================

-- 1) 음성 통화 신호 (전화 걸기·받기·끊기). 통화 소리는 서버를 거치지 않고 두 기기끼리 직접 연결
create table if not exists public.call_signals (
  id         bigint generated always as identity primary key,
  call_id    uuid not null,
  from_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  to_id      uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('offer', 'answer', 'decline', 'busy', 'cancel', 'hangup')),
  payload    jsonb,
  created_at timestamptz not null default now()
);
create index if not exists call_signals_to_idx on public.call_signals (to_id, created_at desc);
alter table public.call_signals enable row level security;
revoke all on public.call_signals from anon;
grant select, insert on public.call_signals to authenticated;

-- 내가 보내거나 받은 신호만 보임, 친구에게만 보낼 수 있음
drop policy if exists "call_signals_select" on public.call_signals;
create policy "call_signals_select" on public.call_signals
  for select to authenticated using (to_id = auth.uid() or from_id = auth.uid());
drop policy if exists "call_signals_insert" on public.call_signals;
create policy "call_signals_insert" on public.call_signals
  for insert to authenticated
  with check (from_id = auth.uid() and public.is_member() and public.are_friends(auth.uid(), to_id));

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_signals') then
    alter publication supabase_realtime add table public.call_signals;
  end if;
end $$;

-- 신호는 잠깐만 필요: 새 신호가 들어올 때 1시간 지난 것은 지움
create or replace function public.prune_call_signals()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from public.call_signals where created_at < now() - interval '1 hour';
  return null;
end;
$$;
drop trigger if exists call_signals_prune on public.call_signals;
create trigger call_signals_prune
  after insert on public.call_signals
  for each statement execute function public.prune_call_signals();

-- 2) 마스터 전용 멤버 메모 (마스터만 읽고 씀, 당사자를 포함해 다른 사람은 볼 수 없음)
create table if not exists public.member_notes (
  target_id  uuid primary key references public.profiles (id) on delete cascade,
  note       text not null default '' check (char_length(note) <= 1000),
  updated_at timestamptz not null default now()
);
alter table public.member_notes enable row level security;
revoke all on public.member_notes from anon;
grant select, insert, update, delete on public.member_notes to authenticated;
drop policy if exists "member_notes_admin" on public.member_notes;
create policy "member_notes_admin" on public.member_notes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
