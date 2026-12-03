-- Crédito de rotas importadas de outros sites (com autorização). Só o servidor grava; sem grant para usuários.
alter table public.routes add column source_name text check (char_length(source_name) <= 60);
alter table public.routes add column source_url text check (source_url ~ '^https://');
create index routes_source_name_idx on public.routes (source_name) where source_name is not null;

-- Rotas importadas (source_name, só o servidor grava) também não passam pelo limite diário.
create or replace function public.enforce_route_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_auto or new.source_name is not null then
    return new;
  end if;
  if (select count(*) from public.routes where author_id = new.author_id and not is_auto and source_name is null and created_at > now() - interval '1 day') >= 10 then
    raise exception 'RATE_LIMIT: limite de 10 rotas por dia';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_route_rate_limit() from public, anon, authenticated;
