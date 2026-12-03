-- Sets de equipamento por personagem (vários sets nomeados, um ativo), perfil público opcional do personagem,
-- foto do set nas hunts importadas e "itens mais usados" na comunidade.

-- ============ SETS ============
-- itens: {"head": "Falcon Coif", "armor": "Soulshell", ...}; só os 10 slots do inventário, nomes do TibiaWiki.
create function public.valid_set_items(p jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'object'
     and not exists (
       select 1 from jsonb_each(p) e
       where e.key not in ('head', 'neck', 'backpack', 'armor', 'weapon', 'shield', 'legs', 'feet', 'ring', 'ammo')
          or jsonb_typeof(e.value) <> 'string'
          or char_length(e.value #>> '{}') not between 1 and 80
     );
$$;

create table public.character_sets (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  is_active boolean not null default false,
  items jsonb not null default '{}'::jsonb check (public.valid_set_items(items)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index character_sets_name_key on public.character_sets (character_id, lower(name));
create unique index character_sets_active_key on public.character_sets (character_id) where is_active;
create index character_sets_user_idx on public.character_sets (user_id);

alter table public.character_sets enable row level security;

create policy "sets: dono gerencia" on public.character_sets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.characters c where c.id = character_id and c.user_id = (select auth.uid()))
  );

-- No máximo 10 sets por personagem.
create function public.enforce_set_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.character_sets where character_id = new.character_id) >= 10 then
    raise exception 'RATE_LIMIT: limite de 10 sets por personagem';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_set_limit() from public, anon, authenticated;
create trigger character_sets_limit before insert on public.character_sets
  for each row execute function public.enforce_set_limit();

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger character_sets_touch before update on public.character_sets
  for each row execute function public.touch_updated_at();

-- O texto livre "set equipado" vira o primeiro set (sem itens) de cada personagem.
insert into public.character_sets (character_id, user_id, name, is_active)
select id, user_id, left(trim(equipment_set), 40), true
from public.characters
where coalesce(trim(equipment_set), '') <> '';

-- ============ PERFIL PÚBLICO ============
alter table public.characters add column is_public boolean not null default false;

-- Personagem público: qualquer um vê nome, vocação, level e o set ativo. Objetivo e dono continuam privados
-- (anon só lê estas colunas; a política dá as linhas, o grant dá as colunas).
create policy "personagens: públicos visíveis" on public.characters
  for select to anon, authenticated using (is_public);
revoke select on public.characters from anon;
grant select (id, name, vocation, level, is_public) on public.characters to anon;

create policy "sets: ativo de personagem público visível" on public.character_sets
  for select to anon, authenticated
  using (is_active and exists (select 1 from public.characters c where c.id = character_id and c.is_public));
revoke select on public.character_sets from anon;
grant select (id, character_id, name, is_active, items) on public.character_sets to anon;

-- Rota pode citar o personagem do autor (o set aparece na rota se o personagem for público).
alter table public.routes add column character_id uuid references public.characters (id) on delete set null;
create index routes_character_idx on public.routes (character_id);

create function public.enforce_route_character_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.character_id is not null
     and not exists (select 1 from public.characters c where c.id = new.character_id and c.user_id = new.author_id) then
    raise exception 'personagem de outro usuário';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_route_character_owner() from public, anon, authenticated;
create trigger routes_character_owner before insert or update of character_id on public.routes
  for each row execute function public.enforce_route_character_owner();

-- ============ FOTO DO SET NAS HUNTS ============
alter table public.hunts add column set_items jsonb check (set_items is null or public.valid_set_items(set_items));

-- ============ COMUNIDADE: ITENS MAIS USADOS ============
-- Entre os jogadores com XP/h acima da mediana no spot e vocação, o item mais comum em cada slot
-- (mínimo de 3 jogadores diferentes, para não expor ninguém).
drop function public.community_spot_sets(bigint, text);
create function public.community_spot_items(p_spot_id bigint, p_vocation text)
returns table (slot text, item text, players bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select h.user_id, h.set_items, coalesce(h.xp, h.raw_xp) * 3600.0 / h.duration_seconds as xp_h
    from public.hunts h
    where h.spot_id = p_spot_id
      and h.char_vocation = p_vocation
      and h.duration_seconds >= 900
      and coalesce(h.xp, h.raw_xp) is not null
  ),
  med as (select percentile_cont(0.5) within group (order by xp_h) as m from base),
  used as (
    select e.key as slot, e.value #>> '{}' as item, count(distinct b.user_id) as players
    from base b cross join med cross join lateral jsonb_each(b.set_items) e
    where b.xp_h >= med.m and b.set_items is not null
    group by 1, 2
    having count(distinct b.user_id) >= 3
  )
  select distinct on (u.slot) u.slot, u.item, u.players
  from used u
  order by u.slot, u.players desc, u.item;
$$;
revoke execute on function public.community_spot_items(bigint, text) from public;
grant execute on function public.community_spot_items(bigint, text) to anon, authenticated;
