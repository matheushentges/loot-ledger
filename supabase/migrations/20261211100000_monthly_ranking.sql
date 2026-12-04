-- Ranking mensal: top 3 de XP e de profit do mês (fuso de Brasília), somando as hunts de cada personagem.
-- Todo personagem participa por padrão; o dono pode sair marcando "Ocultar do ranking mensal".
-- A função é SECURITY DEFINER e executável por anon/authenticated de propósito (o ranking é público); os avisos
-- 0028/0029 do linter do Supabase para ela são esperados, como nas funções da Comunidade.
-- Ela nunca devolve user_id nem dados de uma hunt individual, só o total do mês. O ID do personagem só vem
-- quando o perfil é público (para o link); de personagem privado vêm só nome, vocação e mundo.

alter table public.characters add column hide_from_ranking boolean not null default false;

create function public.monthly_ranking(p_month date)
returns table (metric text, "position" integer, character_id uuid, name text, vocation text, world text, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select date_trunc('month', p_month)::timestamp at time zone 'America/Sao_Paulo' as start_at,
           (date_trunc('month', p_month) + interval '1 month')::timestamp at time zone 'America/Sao_Paulo' as end_at
  ),
  totals as (
    select h.character_id,
           sum(coalesce(h.xp, h.raw_xp, 0))::bigint as xp,
           sum(coalesce(h.balance, 0))::bigint as profit
    from public.hunts h
    cross join bounds b
    join public.characters c on c.id = h.character_id and not c.hide_from_ranking
    where coalesce(h.started_at, h.created_at) >= b.start_at
      and coalesce(h.started_at, h.created_at) < b.end_at
    group by h.character_id
  ),
  ranked as (
    select 'xp'::text as metric, row_number() over (order by t.xp desc, c.name) as pos, t.character_id, t.xp as total
    from totals t join public.characters c on c.id = t.character_id
    where t.xp > 0
    union all
    select 'profit'::text, row_number() over (order by t.profit desc, c.name), t.character_id, t.profit
    from totals t join public.characters c on c.id = t.character_id
    where t.profit > 0
  )
  select r.metric, r.pos::integer, case when c.is_public then c.id end, c.name, c.vocation, c.world, r.total
  from ranked r
  join public.characters c on c.id = r.character_id
  where r.pos <= 3
  order by r.metric, r.pos;
$$;

revoke execute on function public.monthly_ranking(date) from public;
grant execute on function public.monthly_ranking(date) to anon, authenticated;
