-- Esconde o ID do usuário nas leituras públicas: o personagem e as rotas continuam públicos,
-- mas não dá mais para descobrir quais personagens/rotas pertencem à mesma pessoa.
-- Parte 2: revoga o acesso direto (aplicar depois do deploy do código que usa as funções da parte 1).

-- Personagens e sets: nas tabelas, cada um vê só o que é seu; leitura pública só por public_character(_sets).
drop policy "personagens: públicos visíveis" on public.characters;
drop policy "sets: de personagem público visíveis" on public.character_sets;
revoke select on public.characters, public.character_sets from anon;

-- Rotas: author_id deixa de ser legível pela API (a RLS continua usando a coluna normalmente).
-- Atenção: colunas novas em routes precisam de "grant select (coluna)" explícito.
revoke select on public.routes from anon, authenticated;
grant select (id, spot_id, title, vocations, level_min, level_max, requirements, supplies, tips, score, status,
  created_at, updated_at, kind, is_auto, source_name, source_url, character_id)
  on public.routes to anon, authenticated;
