-- Permissões mínimas nas tabelas do schema public (defesa em profundidade; a RLS continua sendo a regra principal).
-- O Supabase concede tudo a anon/authenticated por padrão; TRUNCATE nem passa pela RLS.
-- Esta migration só REVOGA: nenhuma permissão nova é concedida.

do $$
declare
  t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r', 'p') loop
    -- Ninguém pelo site precisa disso.
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
    -- Visitante (sem login) nunca grava.
    execute format('revoke insert, update, delete on public.%I from anon', t);
  end loop;
end;
$$;

-- Visitante só lê o que tem política de leitura pública; o resto (hunts, perfis, votos, favoritos, registro) é só para quem está logado.
revoke select on public.admin_audit, public.profiles, public.hunts, public.hunt_items, public.hunt_monsters,
  public.character_snapshots, public.route_votes, public.route_favorites, public.spot_favorites
  from anon;

-- Dados de referência e catálogo: escrita só pelo dono/servidor (já barrado pela RLS; aqui também pela permissão).
revoke insert, update, delete on public.spots from authenticated;

-- Tabelas criadas daqui em diante (pelo postgres, como nas migrations) já nascem sem essas permissões.
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke insert, update, delete on tables from anon;
