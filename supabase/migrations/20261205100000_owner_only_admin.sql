-- Admin exclusivo do dono do site, reconhecido pelo ID do Discord em auth.identities (vem do OAuth; o usuário não edita).
-- O ID fica em private.app_owner, preenchido fora do repositório. Também cria o registro de ações de admin.
-- A coluna profiles.is_admin é removida numa migration seguinte, depois que o código parar de usá-la.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.app_owner (
  only_one boolean primary key default true check (only_one),
  discord_id text not null check (discord_id ~ '^[0-9]{5,25}$')
);
revoke all on private.app_owner from public, anon, authenticated;

create function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.identities i
    join private.app_owner o on o.discord_id = i.provider_id
    where i.provider = 'discord' and i.user_id = (select auth.uid())
  );
$$;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- Autor das rotas importadas (seeds rodam sem usuário logado).
create function private.owner_user_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.user_id from auth.identities i join private.app_owner o on o.discord_id = i.provider_id where i.provider = 'discord' limit 1;
$$;
revoke execute on function private.owner_user_id() from public, anon, authenticated;

-- Políticas passam a usar is_owner()
drop policy "rotas: admin vê todas" on public.routes;
create policy "rotas: admin vê todas" on public.routes
  for select to authenticated using ((select public.is_owner()));

drop policy "rotas: admin modera" on public.routes;
create policy "rotas: admin modera" on public.routes
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy "rotas: autor ou admin apaga" on public.routes;
create policy "rotas: autor ou admin apaga" on public.routes
  for delete to authenticated using (author_id = (select auth.uid()) or (select public.is_owner()));

drop policy "streamers: admin gerencia" on public.streamers;
create policy "streamers: admin gerencia" on public.streamers
  for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy "apoiadores: admin gerencia" on public.supporters;
create policy "apoiadores: admin gerencia" on public.supporters
  for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

-- Perfis só nascem pelo gatilho de cadastro.
revoke insert on public.profiles from anon, authenticated;

-- ============ Registro de ações de admin ============
create table public.admin_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  action text not null,
  table_name text not null,
  row_id text,
  details jsonb not null default '{}'
);
create index admin_audit_at_idx on public.admin_audit (at desc);
alter table public.admin_audit enable row level security;
create policy "registro: só o dono lê" on public.admin_audit for select to authenticated using ((select public.is_owner()));
revoke all on public.admin_audit from anon, authenticated;
grant select on public.admin_audit to authenticated;

create function private.log_admin_action()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  rec jsonb := to_jsonb(coalesce(new, old));
  info jsonb;
begin
  -- Só ações feitas pelo site (SQL de manutenção roda sem usuário e não entra no registro).
  if uid is null then return coalesce(new, old); end if;
  if tg_table_name = 'routes' then
    -- O autor também muda o status (rascunho -> enviada) e apaga as próprias rotas: só conta a moderação do dono.
    if not public.is_owner() then return coalesce(new, old); end if;
    if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
    if tg_op = 'DELETE' and old.author_id = uid then return old; end if;
    info := jsonb_build_object('titulo', rec ->> 'title', 'de', case when tg_op = 'UPDATE' then old.status end, 'para', case when tg_op = 'UPDATE' then new.status end);
  else
    info := jsonb_build_object('nome', coalesce(rec ->> 'name', rec ->> 'character_name'));
    if tg_op = 'UPDATE' then
      info := info || jsonb_build_object('mudou', (
        select coalesce(jsonb_object_agg(n.key, n.value), '{}') from jsonb_each(to_jsonb(new)) n
        where n.value is distinct from to_jsonb(old) -> n.key
      ));
    end if;
  end if;
  insert into public.admin_audit (actor, action, table_name, row_id, details)
  values (uid, lower(tg_op), tg_table_name, rec ->> 'id', info);
  return coalesce(new, old);
end;
$$;
revoke execute on function private.log_admin_action() from public, anon, authenticated;

create trigger log_admin_streamers after insert or update or delete on public.streamers
  for each row execute function private.log_admin_action();
create trigger log_admin_supporters after insert or update or delete on public.supporters
  for each row execute function private.log_admin_action();
create trigger log_admin_routes after update of status or delete on public.routes
  for each row execute function private.log_admin_action();
