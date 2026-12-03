-- Tipo da rota: circuito dentro da hunt ou caminho até ela ("Como chegar").
alter table public.routes add column kind text not null default 'hunt' check (kind in ('hunt', 'acesso'));
grant insert (kind) on public.routes to authenticated;
grant update (kind) on public.routes to authenticated;
