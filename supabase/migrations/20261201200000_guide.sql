-- Etapa 6: dados da comunidade para o Guia.
-- As funções agregam hunts de todos os jogadores, mas só devolvem números com >= 3 jogadores distintos
-- e >= 5 hunts no recorte. Nunca expõem user_id nem dados de uma hunt individual.
-- São SECURITY DEFINER e executáveis por anon/authenticated de propósito (o Guia é público); os avisos
-- 0028/0029 do linter do Supabase para estas duas funções são esperados.

-- foto do personagem no momento da importação (para recortar por vocação/level)
alter table public.hunts add column char_vocation text, add column char_level integer;

update public.hunts h
set char_vocation = c.vocation, char_level = c.level
from public.characters c
where c.id = h.character_id and h.char_vocation is null;

create index hunts_spot_vocation_idx on public.hunts (spot_id, char_vocation);

create function public.community_spot_stats(p_vocation text, p_level integer, p_band integer default 50)
returns table (spot_id bigint, hunts bigint, players bigint, median_xp_h bigint, median_profit_h bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    h.spot_id,
    count(*) as hunts,
    count(distinct h.user_id) as players,
    round(percentile_cont(0.5) within group (order by coalesce(h.xp, h.raw_xp) * 3600.0 / h.duration_seconds))::bigint,
    round(percentile_cont(0.5) within group (order by coalesce(h.balance, 0) * 3600.0 / h.duration_seconds))::bigint
  from public.hunts h
  where h.spot_id is not null
    and h.duration_seconds >= 900
    and coalesce(h.xp, h.raw_xp) is not null
    and h.char_vocation = p_vocation
    and h.char_level between p_level - greatest(p_band, 0) and p_level + greatest(p_band, 0)
  group by h.spot_id
  having count(distinct h.user_id) >= 3 and count(*) >= 5;
$$;

create function public.community_spot_sets(p_spot_id bigint, p_vocation text)
returns table (set_name text, players bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select h.user_id,
           lower(trim(c.equipment_set)) as set_name,
           coalesce(h.xp, h.raw_xp) * 3600.0 / h.duration_seconds as xp_h
    from public.hunts h
    join public.characters c on c.id = h.character_id
    where h.spot_id = p_spot_id
      and h.char_vocation = p_vocation
      and h.duration_seconds >= 900
      and coalesce(h.xp, h.raw_xp) is not null
  ),
  med as (select percentile_cont(0.5) within group (order by xp_h) as m from base)
  select b.set_name, count(distinct b.user_id) as players
  from base b, med
  where b.xp_h >= med.m and b.set_name is not null and b.set_name <> ''
  group by b.set_name
  having count(distinct b.user_id) >= 3
  order by players desc, b.set_name
  limit 5;
$$;

revoke execute on function public.community_spot_stats(text, integer, integer) from public;
revoke execute on function public.community_spot_sets(bigint, text) from public;
grant execute on function public.community_spot_stats(text, integer, integer) to anon, authenticated;
grant execute on function public.community_spot_sets(bigint, text) to anon, authenticated;
