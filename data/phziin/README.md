# Rotas do phziin

`routes.json` traz as rotas de hunt do [phziin](https://www.phziin.com.br/ferramentas/hunting-places), usadas **com
autorização do autor do site** (concedida ao mantenedor do Loot Ledger em dezembro de 2026). Cada rota publicada no
Loot Ledger mostra a fonte e o link.

- Importação: `node scripts/routes/import-phziin.mjs` (lê `hunts.json` do site e baixa os arquivos de rota indicados,
  1,5 s entre requisições). Guarda a rota dentro da hunt (`route`, do `mapPath`) e o caminho até ela (`way`, do
  `wayPath`).
- SQL: `node scripts/routes/phziin-to-sql.mjs` gera `supabase/seed/phziin-routes.sql`:
  - "Como chegar" para todas as hunts (nenhuma outra fonte tem esse caminho);
  - rota da hunt só para as hunts que o TibiaDoZero não tem, para não duplicar (as duas bases têm a mesma origem).

Se a autorização for revogada: `delete from public.routes where source_name = 'phziin';` e apague esta pasta.
Mapa e marcas do Tibia © CipSoft GmbH.
