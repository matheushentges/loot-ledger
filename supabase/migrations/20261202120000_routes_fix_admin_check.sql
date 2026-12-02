-- Correção: no Postgres os WITH CHECK de políticas permissivas de UPDATE são combinados com OU.
-- A política do admin tinha "with check (true)", o que deixava o autor publicar a própria rota.
-- Agora o WITH CHECK também exige ser admin.
drop policy "rotas: admin modera" on public.routes;
create policy "rotas: admin modera" on public.routes
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));
