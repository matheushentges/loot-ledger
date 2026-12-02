-- Etapa 7: exclusão de conta pelo próprio usuário (LGPD) e limites contra abuso.

-- Apaga o usuário logado de auth.users; o cascade remove perfil, personagens, snapshots, hunts,
-- monstros, itens, rotas, pontos e votos. Só afeta a própria conta (auth.uid()).
-- O aviso 0029 do linter do Supabase para esta função é esperado: usuários logados precisam chamá-la.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Limites por usuário (mensagem começa com RATE_LIMIT para o app reconhecer).
create function public.enforce_hunt_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.hunts where user_id = new.user_id and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'RATE_LIMIT: limite de 60 hunts por hora';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_hunt_rate_limit() from public, anon, authenticated;
create trigger hunts_rate_limit before insert on public.hunts
  for each row execute function public.enforce_hunt_rate_limit();

create function public.enforce_route_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.routes where author_id = new.author_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'RATE_LIMIT: limite de 10 rotas por dia';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_route_rate_limit() from public, anon, authenticated;
create trigger routes_rate_limit before insert on public.routes
  for each row execute function public.enforce_route_rate_limit();
