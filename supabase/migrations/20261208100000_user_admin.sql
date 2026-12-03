-- Painel de usuários do dono: lista quem se cadastrou (com e-mail e último login de auth.users) e permite bloquear acessos.
-- Tudo passa por funções security definer que exigem public.is_owner(); o app não usa a secret key para isso.

-- ============ BLOQUEIO ============
-- Fora do grant update (username, avatar_url): o usuário não consegue se desbloquear.
alter table public.profiles add column blocked_at timestamptz;

create function public.is_blocked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.blocked_at is not null from public.profiles p where p.id = (select auth.uid())), false);
$$;
revoke execute on function public.is_blocked() from public, anon;
grant execute on function public.is_blocked() to authenticated;

-- Usuário bloqueado não grava nada, mesmo chamando a API direto com o JWT. Leitura pública continua igual à de visitante.
do $$
declare
  t text;
  op text;
begin
  foreach t in array array[
    'characters', 'character_sets', 'character_snapshots', 'hunts', 'hunt_items', 'hunt_monsters',
    'routes', 'route_points', 'route_pois', 'route_votes', 'route_favorites', 'spot_favorites'
  ] loop
    foreach op in array array['insert', 'update', 'delete'] loop
      if op = 'insert' then
        execute format('create policy %I on public.%I as restrictive for insert to authenticated with check (not (select public.is_blocked()))',
          'bloqueado: não grava (' || op || ')', t);
      else
        execute format('create policy %I on public.%I as restrictive for %s to authenticated using (not (select public.is_blocked()))',
          'bloqueado: não grava (' || op || ')', t, op);
      end if;
    end loop;
  end loop;
end;
$$;

create policy "bloqueado: não grava (update)" on public.profiles as restrictive
  for update to authenticated using (not (select public.is_blocked()));

-- ============ FUNÇÕES DO DONO ============
create function public.admin_list_users()
returns table (
  id uuid,
  username text,
  avatar_url text,
  email text,
  discord_id text,
  blocked_at timestamptz,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  characters_count integer,
  hunts_count integer,
  is_owner boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    p.username,
    p.avatar_url,
    u.email::text,
    p.discord_id,
    p.blocked_at,
    p.created_at,
    u.last_sign_in_at,
    (select count(*)::integer from public.characters c where c.user_id = p.id),
    (select count(*)::integer from public.hunts h where h.user_id = p.id),
    p.id is not distinct from private.owner_user_id()
  from public.profiles p
  join auth.users u on u.id = p.id
  order by p.created_at desc;
end;
$$;

create function public.admin_set_blocked(target uuid, blocked boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uname text;
begin
  if not public.is_owner() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  if target = (select auth.uid()) or target is not distinct from private.owner_user_id() then
    raise exception 'o dono do site não pode ser bloqueado' using errcode = '22023';
  end if;

  update public.profiles p
     set blocked_at = case when blocked then coalesce(p.blocked_at, now()) else null end
   where p.id = target
  returning p.username into uname;

  if not found then
    raise exception 'usuário não encontrado' using errcode = 'P0002';
  end if;

  insert into public.admin_audit (actor, action, table_name, row_id, details)
  values ((select auth.uid()), case when blocked then 'block' else 'unblock' end, 'profiles', target::text, jsonb_build_object('nome', uname));
end;
$$;

revoke execute on function public.admin_list_users(), public.admin_set_blocked(uuid, boolean) from public, anon;
grant execute on function public.admin_list_users(), public.admin_set_blocked(uuid, boolean) to authenticated;
