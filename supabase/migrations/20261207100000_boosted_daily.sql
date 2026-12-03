-- Boss e criatura boostados do RubinOT por "dia de jogo" (o boost troca no server save, às 10:00 de Brasília).
-- Por enquanto o dono cadastra pelo admin; a coleta automática só entra com autorização do RubinOT.
create table public.boosted_daily (
  day date primary key,
  creature text check (creature is null or char_length(creature) between 2 and 60),
  boss text check (boss is null or char_length(boss) between 2 and 60),
  source text not null default 'manual' check (source in ('manual', 'api')),
  updated_at timestamptz not null default now()
);
alter table public.boosted_daily enable row level security;

create policy "boosted: todos leem" on public.boosted_daily for select to anon, authenticated using (true);
create policy "boosted: dono gerencia" on public.boosted_daily
  for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

revoke all on public.boosted_daily from anon, authenticated;
grant select on public.boosted_daily to anon, authenticated;
grant insert, update, delete on public.boosted_daily to authenticated;

create trigger log_admin_boosted after insert or update or delete on public.boosted_daily
  for each row execute function private.log_admin_action();
