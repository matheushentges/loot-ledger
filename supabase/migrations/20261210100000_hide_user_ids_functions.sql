-- Esconde o ID do usuário nas leituras públicas: o personagem e as rotas continuam públicos,
-- mas não dá mais para descobrir quais personagens/rotas pertencem à mesma pessoa.
-- Parte 1 (só adiciona): funções de leitura sem IDs de usuário. A parte 2 revoga o acesso direto.

create function public.public_character(p_id uuid)
returns table (id uuid, name text, vocation text, level integer, world text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.vocation, c.level, c.world from public.characters c where c.id = p_id and c.is_public;
$$;

create function public.public_character_sets(p_id uuid)
returns table (id uuid, character_id uuid, name text, is_active boolean, items jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.character_id, s.name, s.is_active, s.items
  from public.character_sets s
  join public.characters c on c.id = s.character_id and c.is_public
  where s.character_id = p_id
  order by s.is_active desc, s.name;
$$;

create function public.my_routes()
returns setof public.routes
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from public.routes r where r.author_id = (select auth.uid());
$$;

create function public.route_is_mine(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.routes r where r.id = p_id and r.author_id = (select auth.uid()));
$$;

revoke execute on function public.my_routes() from public, anon;
grant execute on function public.my_routes() to authenticated;
-- route_is_mine responde false para visitante (sem sessão); a página da rota é pública.
revoke execute on function public.route_is_mine(uuid), public.public_character(uuid), public.public_character_sets(uuid) from public;
grant execute on function public.route_is_mine(uuid), public.public_character(uuid), public.public_character_sets(uuid) to anon, authenticated;
