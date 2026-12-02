-- Etapa 6.5: rotas de hunt criadas pela comunidade, com moderação do admin.
-- Fluxo: rascunho (draft) -> revisão (pending) -> publicada (published) ou recusada (rejected).
-- O autor nunca publica sozinho; só quem tem profiles.is_admin = true.

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  spot_id bigint references public.spots (id) on delete set null,
  title text not null check (char_length(title) between 3 and 80),
  vocations text[] not null default '{}',
  level_min integer check (level_min between 1 and 5000),
  level_max integer check (level_max between 1 and 5000),
  requirements text check (char_length(requirements) <= 1000),
  supplies text check (char_length(supplies) <= 500),
  tips text check (char_length(tips) <= 2000),
  score integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'pending', 'published', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index routes_spot_idx on public.routes (spot_id) where status = 'published';
create index routes_author_idx on public.routes (author_id);

create table public.route_points (
  route_id uuid not null references public.routes (id) on delete cascade,
  seq integer not null check (seq >= 0),
  x integer not null, y integer not null, z smallint not null check (z between 0 and 15),
  kind text not null default 'walk' check (kind in ('walk', 'stairs_up', 'stairs_down', 'rope', 'hole', 'ladder', 'teleport')),
  note text check (char_length(note) <= 120),
  primary key (route_id, seq)
);

create table public.route_pois (
  id bigint generated always as identity primary key,
  route_id uuid not null references public.routes (id) on delete cascade,
  x integer not null, y integer not null, z smallint not null check (z between 0 and 15),
  type text not null check (type in ('respawn', 'npc', 'depot', 'safe', 'lure', 'danger')),
  label text check (char_length(label) <= 60)
);
create index route_pois_route_idx on public.route_pois (route_id);

create table public.route_votes (
  route_id uuid not null references public.routes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (route_id, user_id)
);
create index route_votes_user_idx on public.route_votes (user_id);

alter table public.routes enable row level security;
alter table public.route_points enable row level security;
alter table public.route_pois enable row level security;
alter table public.route_votes enable row level security;

-- "sou admin?" lendo o próprio perfil (a RLS de profiles já só mostra a linha do próprio usuário)
-- usado inline nas policies abaixo.

-- ROUTES
create policy "rotas: publicadas são públicas" on public.routes
  for select to anon, authenticated using (status = 'published');
create policy "rotas: autor vê as suas" on public.routes
  for select to authenticated using (author_id = (select auth.uid()));
create policy "rotas: admin vê todas" on public.routes
  for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));
create policy "rotas: autor cria rascunho ou envia" on public.routes
  for insert to authenticated with check (author_id = (select auth.uid()) and status in ('draft', 'pending'));
create policy "rotas: autor edita antes de publicar" on public.routes
  for update to authenticated
  using (author_id = (select auth.uid()) and status <> 'published')
  with check (author_id = (select auth.uid()) and status in ('draft', 'pending'));
create policy "rotas: admin modera" on public.routes
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin))
  with check (true);
create policy "rotas: autor ou admin apaga" on public.routes
  for delete to authenticated
  using (author_id = (select auth.uid()) or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));

-- PONTOS e POIs: leitura segue a rota (RLS de routes vale na subconsulta); escrita só do autor antes de publicar
create policy "pontos: leitura" on public.route_points
  for select to anon, authenticated using (exists (select 1 from public.routes r where r.id = route_id));
create policy "pontos: autor edita" on public.route_points
  for all to authenticated
  using (exists (select 1 from public.routes r where r.id = route_id and r.author_id = (select auth.uid()) and r.status <> 'published'))
  with check (exists (select 1 from public.routes r where r.id = route_id and r.author_id = (select auth.uid()) and r.status <> 'published'));

create policy "pois: leitura" on public.route_pois
  for select to anon, authenticated using (exists (select 1 from public.routes r where r.id = route_id));
create policy "pois: autor edita" on public.route_pois
  for all to authenticated
  using (exists (select 1 from public.routes r where r.id = route_id and r.author_id = (select auth.uid()) and r.status <> 'published'))
  with check (exists (select 1 from public.routes r where r.id = route_id and r.author_id = (select auth.uid()) and r.status <> 'published'));

-- VOTOS: cada usuário vê e gerencia só o próprio voto (só em rotas publicadas).
-- O placar público fica em routes.score, atualizado por trigger; quem votou nunca é exposto.
create policy "votos: dono" on public.route_votes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.routes r where r.id = route_id and r.status = 'published'));

create function public.refresh_route_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid := coalesce(new.route_id, old.route_id);
begin
  update public.routes set score = coalesce((select sum(value) from public.route_votes where route_id = rid), 0) where id = rid;
  return null;
end;
$$;
revoke execute on function public.refresh_route_score() from public, anon, authenticated;
create trigger route_votes_score after insert or update or delete on public.route_votes
  for each row execute function public.refresh_route_score();

-- ninguém grava o placar diretamente (só o trigger acima)
revoke insert, update on public.routes from anon, authenticated;
grant insert (author_id, spot_id, title, vocations, level_min, level_max, requirements, supplies, tips, status) on public.routes to authenticated;
grant update (spot_id, title, vocations, level_min, level_max, requirements, supplies, tips, status, updated_at) on public.routes to authenticated;
