-- Mural de apoiadores (página Sobre): leitura pública; só admin adiciona/edita/remove.
-- Entradas são cadastradas manualmente pelo admin, apenas com permissão do apoiador.
create table public.supporters (
  id bigint generated always as identity primary key,
  character_name text not null check (char_length(trim(character_name)) between 2 and 40),
  world text check (world is null or char_length(trim(world)) between 1 and 30),
  message text check (message is null or char_length(message) <= 140),
  method text not null check (method in ('coins', 'pix')),
  created_at timestamptz not null default now()
);

alter table public.supporters enable row level security;

create policy "apoiadores: leitura pública" on public.supporters
  for select to anon, authenticated using (true);

create policy "apoiadores: admin gerencia" on public.supporters
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));

revoke all on public.supporters from anon, authenticated;
grant select on public.supporters to anon, authenticated;
grant insert (character_name, world, message, method), update (character_name, world, message, method), delete on public.supporters to authenticated;
