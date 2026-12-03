-- Comunidade: diretório de personagens públicos com XP/h e lucro/h medianos (opcionais) e todos os sets.
-- As duas funções abaixo são SECURITY DEFINER e executáveis por anon/authenticated de propósito (a Comunidade é
-- pública); os avisos 0028/0029 do linter do Supabase para elas são esperados, como nas funções do Guia.
-- Elas nunca devolvem user_id nem dados de uma hunt individual, só medianas com >= 3 hunts (>= 2 por spot).

-- ============ OPÇÃO DE ESTATÍSTICAS ============
alter table public.characters add column show_stats boolean not null default false;
alter table public.characters add constraint characters_stats_need_public check (not show_stats or is_public);

-- Mundo também é público (filtro da Comunidade). user_id, goal e equipment_set continuam privados.
grant select (id, name, vocation, level, is_public, world, show_stats) on public.characters to anon;

-- ============ TODOS OS SETS DE PERSONAGENS PÚBLICOS ============
drop policy "sets: ativo de personagem público visível" on public.character_sets;
create policy "sets: de personagem público visíveis" on public.character_sets
  for select to anon, authenticated
  using (exists (select 1 from public.characters c where c.id = character_id and c.is_public));

-- ============ LISTA DA COMUNIDADE ============
create function public.community_characters()
returns table (
  id uuid, name text, vocation text, level integer, world text,
  hunts bigint, hours numeric, median_xp_h bigint, median_profit_h bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with stats as (
    select h.character_id,
           count(*) as hunts,
           round(sum(h.duration_seconds) / 3600.0, 1) as hours,
           round(percentile_cont(0.5) within group (order by coalesce(h.xp, h.raw_xp) * 3600.0 / h.duration_seconds))::bigint as xp_h,
           round(percentile_cont(0.5) within group (order by coalesce(h.balance, 0) * 3600.0 / h.duration_seconds))::bigint as profit_h
    from public.hunts h
    join public.characters c on c.id = h.character_id and c.is_public and c.show_stats
    where h.duration_seconds >= 900 and coalesce(h.xp, h.raw_xp) is not null
    group by h.character_id
    having count(*) >= 3
  )
  select c.id, c.name, c.vocation, c.level, c.world, s.hunts, s.hours, s.xp_h, s.profit_h
  from public.characters c
  left join stats s on s.character_id = c.id
  where c.is_public;
$$;

-- ============ PERFIL: GERAL + POR SPOT ============
create function public.character_public_stats(p_id uuid)
returns table (
  spot_id bigint, spot_name text, spot_slug text,
  hunts bigint, hours numeric, median_xp_h bigint, median_profit_h bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select h.spot_id,
           h.duration_seconds,
           coalesce(h.xp, h.raw_xp) * 3600.0 / h.duration_seconds as xp_h,
           coalesce(h.balance, 0) * 3600.0 / h.duration_seconds as profit_h
    from public.hunts h
    join public.characters c on c.id = h.character_id and c.is_public and c.show_stats
    where h.character_id = p_id and h.duration_seconds >= 900 and coalesce(h.xp, h.raw_xp) is not null
  ),
  overall as (
    select null::bigint as spot_id, null::text as spot_name, null::text as spot_slug,
           count(*) as hunts, round(sum(duration_seconds) / 3600.0, 1) as hours,
           round(percentile_cont(0.5) within group (order by xp_h))::bigint as median_xp_h,
           round(percentile_cont(0.5) within group (order by profit_h))::bigint as median_profit_h
    from base
    having count(*) >= 3
  ),
  per_spot as (
    select b.spot_id, s.name, s.slug,
           count(*), round(sum(b.duration_seconds) / 3600.0, 1),
           round(percentile_cont(0.5) within group (order by b.xp_h))::bigint,
           round(percentile_cont(0.5) within group (order by b.profit_h))::bigint
    from base b
    join public.spots s on s.id = b.spot_id
    group by b.spot_id, s.name, s.slug
    having count(*) >= 2
  )
  select * from overall
  union all
  select * from per_spot where exists (select 1 from overall);
$$;

revoke execute on function public.community_characters() from public;
revoke execute on function public.character_public_stats(uuid) from public;
grant execute on function public.community_characters() to anon, authenticated;
grant execute on function public.character_public_stats(uuid) to anon, authenticated;
