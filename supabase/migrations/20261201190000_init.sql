-- Loot Ledger — schema inicial (Etapa 3)
-- Todas as tabelas com RLS; cada usuário só acessa os próprios dados. `spots` é público para leitura.

-- ============ PERFIS ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  discord_id text,
  username text,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "perfil: dono lê" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "perfil: dono atualiza" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- usuário não pode se promover a admin: só username/avatar são editáveis
revoke update on public.profiles from authenticated, anon;
grant update (username, avatar_url) on public.profiles to authenticated;

-- cria o perfil a partir dos metadados do Discord no primeiro login
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, discord_id, username, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'provider_id',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ SPOTS (hunting places) ============
create table public.spots (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  city text,
  x integer,
  y integer,
  z smallint,
  level_knights integer,
  level_paladins integer,
  level_mages integer,
  exp_stars smallint,
  loot_stars smallint,
  source text not null default 'tibiawiki',
  source_url text,
  source_revision bigint,
  updated_at timestamptz not null default now()
);

alter table public.spots enable row level security;

create policy "spots: leitura pública" on public.spots for select to anon, authenticated using (true);

-- ============ PERSONAGENS ============
create table public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  world text,
  vocation text check (vocation in ('knight', 'paladin', 'sorcerer', 'druid', 'monk')),
  level integer check (level between 1 and 5000),
  equipment_set text check (char_length(equipment_set) <= 80),
  goal text check (goal in ('xp', 'lucro', 'equilibrio')),
  synced_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index characters_user_name_key on public.characters (user_id, lower(name));

alter table public.characters enable row level security;

create policy "personagens: dono gerencia" on public.characters
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.character_snapshots (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.characters (id) on delete cascade,
  level integer not null,
  experience bigint,
  taken_at timestamptz not null default now()
);

create index character_snapshots_character_idx on public.character_snapshots (character_id, taken_at desc);

alter table public.character_snapshots enable row level security;

create policy "snapshots: dono gerencia" on public.character_snapshots
  for all to authenticated
  using (exists (select 1 from public.characters c where c.id = character_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.characters c where c.id = character_id and c.user_id = (select auth.uid())));

-- ============ HUNTS ============
create table public.hunts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  character_id uuid not null references public.characters (id) on delete cascade,
  spot_id bigint references public.spots (id) on delete set null,
  started_at timestamptz,
  duration_seconds integer check (duration_seconds > 0),
  raw_xp bigint,
  xp bigint,
  loot bigint,
  supplies bigint,
  balance bigint,
  damage bigint,
  healing bigint,
  log_hash text not null,
  raw_log text,
  created_at timestamptz not null default now(),
  unique (user_id, log_hash)
);

create index hunts_character_idx on public.hunts (character_id, started_at desc);
create index hunts_spot_idx on public.hunts (spot_id);

alter table public.hunts enable row level security;

create policy "hunts: dono gerencia" on public.hunts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.characters c where c.id = character_id and c.user_id = (select auth.uid()))
  );

create table public.hunt_monsters (
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  monster text not null,
  count integer not null check (count > 0),
  primary key (hunt_id, monster)
);

create table public.hunt_items (
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  item text not null,
  count integer not null check (count > 0),
  primary key (hunt_id, item)
);

alter table public.hunt_monsters enable row level security;
alter table public.hunt_items enable row level security;

create policy "monstros: dono da hunt" on public.hunt_monsters
  for all to authenticated
  using (exists (select 1 from public.hunts h where h.id = hunt_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.hunts h where h.id = hunt_id and h.user_id = (select auth.uid())));

create policy "itens: dono da hunt" on public.hunt_items
  for all to authenticated
  using (exists (select 1 from public.hunts h where h.id = hunt_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.hunts h where h.id = hunt_id and h.user_id = (select auth.uid())));
