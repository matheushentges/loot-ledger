# Rotas do TibiaDoZero

`hunts.json` traz as hunts e rotas do [TibiaDoZero](https://tibiadozero.com.br/hunts), usadas **com autorização do
autor do site** (pedido feito por e-mail pelo mantenedor do Loot Ledger em dezembro de 2026). Cada rota publicada no
Loot Ledger mostra a fonte e o link da página original.

- Importação: `node scripts/routes/import-tibiadozero.mjs` (lê o sitemap e a página de cada hunt, 1,5 s entre
  requisições).
- SQL: `node scripts/routes/tibiadozero-to-sql.mjs` gera `supabase/seed/tibiadozero-routes.sql` (apaga e recria as
  rotas com `source_name = 'TibiaDoZero'` e remove as rotas automáticas dos spots que ganharam rota).
- Hunts que só têm o ponto inicial (sem trajeto) não viram rota.

Se a autorização for revogada, rode `delete from public.routes where source_name = 'TibiaDoZero';` e apague esta pasta.
Mapa e marcas do Tibia © CipSoft GmbH.
