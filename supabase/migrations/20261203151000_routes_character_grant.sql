-- O autor pode ligar a rota a um personagem seu (o trigger confere o dono).
grant insert (character_id) on public.routes to authenticated;
grant update (character_id) on public.routes to authenticated;
