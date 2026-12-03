-- Favoritos: hunting places (spots) e rotas publicadas, por usuário. Só o próprio usuário vê e mexe nos seus.

create table public.spot_favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  spot_id bigint not null references public.spots (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, spot_id)
);

create table public.route_favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  route_id uuid not null references public.routes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, route_id)
);
create index route_favorites_route_idx on public.route_favorites (route_id);
create index spot_favorites_spot_idx on public.spot_favorites (spot_id);

alter table public.spot_favorites enable row level security;
alter table public.route_favorites enable row level security;

create policy "favoritos: dono" on public.spot_favorites
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "favoritos: dono" on public.route_favorites
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.routes r where r.id = route_id and r.status = 'published'));

revoke all on public.spot_favorites, public.route_favorites from anon;
grant select, insert, delete on public.spot_favorites, public.route_favorites to authenticated;

-- Limite de 100 favoritos de cada tipo (mesmo padrão "RATE_LIMIT:" das outras tabelas).
create function private.enforce_favorites_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  total int;
begin
  if tg_table_name = 'spot_favorites' then
    select count(*) into total from public.spot_favorites where user_id = new.user_id;
  else
    select count(*) into total from public.route_favorites where user_id = new.user_id;
  end if;
  if total >= 100 then
    raise exception 'RATE_LIMIT: limite de 100 favoritos';
  end if;
  return new;
end;
$$;
revoke execute on function private.enforce_favorites_limit() from public, anon, authenticated;

create trigger spot_favorites_limit before insert on public.spot_favorites
  for each row execute function private.enforce_favorites_limit();
create trigger route_favorites_limit before insert on public.route_favorites
  for each row execute function private.enforce_favorites_limit();
