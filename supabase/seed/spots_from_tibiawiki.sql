-- Carrega/atualiza public.spots a partir do JSON público do repositório (dados do TibiaWiki, CC-BY-SA).
-- Requer a extensão pg_net (migration enable_pg_net). Rode em duas etapas no SQL Editor do Supabase:

-- 1) Dispara o download (assíncrono) e anota o request_id retornado:
select net.http_get(
  'https://raw.githubusercontent.com/matheushentges/loot-ledger/main/data/tibiawiki/hunting-places.json',
  timeout_milliseconds => 20000
) as request_id;

-- 2) Alguns segundos depois, troque :request_id pelo valor acima e rode o upsert:
with src as (
  select jsonb_array_elements(content::jsonb -> 'items') as i
  from net._http_response
  where id = :request_id and status_code = 200
)
insert into public.spots (slug, name, city, x, y, z, level_knights, level_paladins, level_mages,
                          exp_stars, loot_stars, source, source_url, source_revision, updated_at)
select
  trim(both '-' from lower(regexp_replace(i ->> 'title', '[^a-zA-Z0-9]+', '-', 'g'))),
  i ->> 'name',
  i ->> 'city',
  (i -> 'coords' -> 0 ->> 'x')::int,
  (i -> 'coords' -> 0 ->> 'y')::int,
  (i -> 'coords' -> 0 ->> 'z')::smallint,
  (i -> 'level' ->> 'knights')::int,
  (i -> 'level' ->> 'paladins')::int,
  (i -> 'level' ->> 'mages')::int,
  (i -> 'exp' ->> 'stars')::smallint,
  (i -> 'loot' ->> 'stars')::smallint,
  'tibiawiki',
  i ->> 'url',
  (i ->> 'revisionId')::bigint,
  now()
from src
on conflict (slug) do update set
  name = excluded.name, city = excluded.city, x = excluded.x, y = excluded.y, z = excluded.z,
  level_knights = excluded.level_knights, level_paladins = excluded.level_paladins, level_mages = excluded.level_mages,
  exp_stars = excluded.exp_stars, loot_stars = excluded.loot_stars, source_url = excluded.source_url,
  source_revision = excluded.source_revision, updated_at = now();
