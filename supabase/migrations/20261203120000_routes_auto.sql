-- Rotas geradas automaticamente pelo Loot Ledger (mapa de caminhada do tibiamaps). Só o servidor marca;
-- não há grant de insert/update dessa coluna para usuários.
alter table public.routes add column is_auto boolean not null default false;
create index routes_is_auto_idx on public.routes (is_auto) where is_auto;

-- Rotas automáticas (só o servidor marca is_auto) não contam no limite diário nem são limitadas.
create or replace function public.enforce_route_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_auto then
    return new;
  end if;
  if (select count(*) from public.routes where author_id = new.author_id and not is_auto and created_at > now() - interval '1 day') >= 10 then
    raise exception 'RATE_LIMIT: limite de 10 rotas por dia';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_route_rate_limit() from public, anon, authenticated;
