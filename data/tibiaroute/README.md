# Rotas do TibiaRoute

`routes.json` traz as rotas de hunt do [TibiaRoute](https://tibiaroute.com/hunting-places), usadas **com autorização
do dono do site** (concedida ao mantenedor do Loot Ledger em dezembro de 2026). Cada rota publicada no Loot Ledger
mostra a fonte e o link.

- Importação: `node scripts/routes/import-tibiaroute.mjs` (lista as hunts pelo sitemap e lê só as páginas públicas,
  1,5 s entre requisições; o `/api/` bloqueado no robots.txt não é usado). As coordenadas vêm codificadas na página e
  são decodificadas para o mesmo formato do phziin: `route` (circuito na hunt) e `way` (caminho até ela).
- SQL: `node scripts/routes/tibiaroute-to-sql.mjs` gera `supabase/seed/tibiaroute-routes.sql`. Só preenche lacunas:
  rota da hunt nos spots sem rota de outra fonte e "Como chegar" nos spots sem caminho. As três fontes (TibiaDoZero,
  phziin e TibiaRoute) têm quase as mesmas rotas, então o TibiaRoute entra só onde as outras não têm.

Se a autorização for revogada: `delete from public.routes where source_name = 'TibiaRoute';` e apague esta pasta.
Mapa e marcas do Tibia © CipSoft GmbH.
