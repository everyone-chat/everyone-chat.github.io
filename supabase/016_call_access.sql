-- 016: 음성 통화 권한 — 마스터가 고른 멤버만 통화 가능 (마스터는 항상 가능)
create table if not exists public.call_allowed (
  member_id  uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.call_allowed enable row level security;
revoke all on public.call_allowed from anon;
grant select, insert, delete on public.call_allowed to authenticated;

drop policy if exists "call_allowed_select" on public.call_allowed;
create policy "call_allowed_select" on public.call_allowed
  for select to authenticated using (public.is_member());
drop policy if exists "call_allowed_admin_insert" on public.call_allowed;
create policy "call_allowed_admin_insert" on public.call_allowed
  for insert to authenticated with check (public.is_admin());
drop policy if exists "call_allowed_admin_delete" on public.call_allowed;
create policy "call_allowed_admin_delete" on public.call_allowed
  for delete to authenticated using (public.is_admin());

create or replace function public.can_call(u uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = u and approved and is_admin)
      or exists (select 1 from public.call_allowed a join public.profiles p on p.id = a.member_id
                 where a.member_id = u and p.approved);
$$;
revoke all on function public.can_call(uuid) from public, anon;
grant execute on function public.can_call(uuid) to authenticated;

-- 거는 신호(offer)는 건 사람·받는 사람 둘 다 권한이 있어야 보낼 수 있음
drop policy if exists "call_signals_insert" on public.call_signals;
create policy "call_signals_insert" on public.call_signals
  for insert to authenticated
  with check (
    from_id = auth.uid() and public.is_member() and public.are_friends(auth.uid(), to_id)
    and (kind <> 'offer' or (public.can_call(auth.uid()) and public.can_call(to_id)))
  );

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_allowed') then
    alter publication supabase_realtime add table public.call_allowed;
  end if;
end $$;
