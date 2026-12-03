# Roadmap — Loot Ledger

Legenda: 👤 = ação do Matheus · 🤖 = ação do Claude · ✅ = feito

## Etapa 0 — Fundação (concluída)
- ✅ Plano e decisões de produto (`docs/PLANO.md`)
- ✅ Mockup no Figma (8 telas, paleta azul/amarelo, marca Loot Ledger)
- ✅ Repositório GitHub + Supabase `hunt-inteligence` (sa-east-1, Free)

## Etapa 1 — Desbloqueios (👤, antes de codar as features)
1. 👤 Aprovar o mockup (ou listar ajustes finais).
2. 👤 Enviar 2–3 logs reais do Hunt Analyser (pode anonimizar) — base do parser e dos testes.
3. 👤 Enviar a URL de uma página de personagem do RubinOT — base do scraper.
4. 👤 Criar app no Discord Developer Portal e colar Client ID/Secret no painel do Supabase
   (Authentication → Providers → Discord). O secret nunca passa pelo chat; o Claude informa a Redirect URL.
5. 👤 (Opcional) Sprites oficiais em `public/sprites/` e renomear o repo para `loot-ledger`.

## Etapa 2 — Scaffold (🤖) · Marco M1: site no ar na Vercel
1. ✅ Next.js (App Router) + TypeScript + Tailwind + Tailwind v4, tokens do Figma, shell (sidebar/tab bar).
2. ✅ Páginas vazias: landing, onboarding, dashboard, importar, evolução, guia, termos/privacidade.
3. ✅ Lint, typecheck e testes (Vitest) + GitHub Actions.
4. ✅ Projeto na Vercel ligado ao repo; env vars do Supabase (URL + publishable key).

## Etapa 3 — Login e banco (🤖) · Marco M2: entrar com Discord
1. ✅ Supabase Auth com Discord, callback, proxy protegendo rotas; cadastro manual de personagem.
2. ✅ Migrations: profiles, characters, character_snapshots, hunts, hunt_monsters, hunt_items, spots + RLS; 444 spots carregados do TibiaWiki.
3. ✅ Revisão com os advisors de segurança do Supabase.

## Etapa 4 — Importar hunt + Dashboard (🤖) · Marco M3: MVP utilizável
1. ✅ Parser do Hunt Analyser (módulo puro + testes). ⚠️ Testado com exemplos no formato padrão do Tibia; falta validar com logs reais do RubinOT.
2. ✅ Tela de importação com prévia ao vivo, validação, dedupe por hash e detecção automática do spot pelos monstros.
3. ✅ Dashboard: KPIs, XP/h por sessão, top monstros, últimas hunts.

## Etapa 5 — Personagem e evolução (🤖)
O site do RubinOT bloqueia acesso automatizado (desafio do Cloudflare em todas as páginas; `robots.txt` proíbe
`/api/` e `/webservices/`). Por isso não há scraper: a evolução é estimada sem depender do site deles.
1. ✅ Fórmula oficial de XP do Tibia (`src/lib/tibia-exp.ts`) com testes.
2. ✅ Linha do tempo: snapshot do level informado + XP das hunts importadas → level estimado, % e level ups.
3. ✅ Tela de evolução: level atual, XP 30d, média/dia, dias até o próximo level, gráfico, marcos e XP por semana.
4. ✅ Correção manual do level (gera novo snapshot).
5. 👤 Pedir à staff do RubinOT um acesso oficial (API/webservice) para sincronizar level automaticamente.

## Etapa 6 — Guia de hunts e builds (🤖) · Marco M4: beta fechado
1. ✅ Funções agregadas no banco (`community_spot_stats`, `community_spot_sets`): medianas de XP/h e lucro/h por
   spot × vocação × faixa de level, só com ≥ 3 jogadores e ≥ 5 hunts; nunca expõem dados individuais.
2. ✅ Guia com filtros (vocação, level, objetivo), padrão = personagem do usuário; comunidade primeiro, depois TibiaWiki;
   selo de confiança Baixa/Média/Alta. Monk usa o menor level recomendado entre as vocações.
3. ✅ Página de cada spot (`/guia/[slug]`): dados do TibiaWiki, medianas por vocação e sets mais usados por quem
   vai bem (≥ 3 jogadores acima da mediana).
4. ℹ️ O ranking da comunidade só aparece quando houver hunts suficientes de jogadores diferentes.

## Etapa 6.5 — Rotas de hunt (🤖) · conteúdo próprio, sem copiar outros sites
Decisões: rotas criadas pela comunidade com curadoria do admin; mapa base do
[tibia-map-data](https://github.com/tibiamaps/tibia-map-data) (README libera uso em outros projetos; creditar tibiamaps.io;
imagens do mapa © CipSoft). 👤 Confirmar se o mapa do RubinOT é igual ao do Tibia global.
0. ✅ Importador do TibiaWiki (`scripts/tibiawiki/import-hunting-places.mjs`) via API oficial, licença CC-BY-SA:
   444 hunting places com cidade, coordenadas (288), level/skill por vocação, nota de XP/loot, melhores loots e
   criaturas por andar em `data/tibiawiki/hunting-places.json`, carregados na tabela `spots`.
1. ✅ Mapa com Leaflet (`CRS.Simple`) sobrepondo o PNG inteiro de cada andar (2560×2048, 1 px = 1 sqm), sem tiles;
   troca de andar e créditos tibiamaps.io / CipSoft.
2. ✅ Banco: `routes`, `route_points`, `route_pois`, `route_votes` com RLS (autor edita antes de publicar e nunca
   publica; só admin publica; placar por trigger; quem votou não é exposto). Testado com usuários falsos.
3. ✅ Editor: clicar no mapa para criar o trajeto e os pontos de interesse por andar, com tipos de troca de andar.
4. ✅ Página da rota: trajeto por andar, requisitos, supplies, dicas, POIs, votos e medianas da comunidade do spot.
5. ✅ Fila de moderação para o admin; rotas listadas na página de cada spot.
6. Próximo: comentários nas rotas.

## Etapa 8 — Hunting Places 2.0 (🤖)
Referência de UX: phziin.com.br (que credita TibiaWiki + TibiaMaps). Nada copiado: mesmas fontes abertas, cálculos próprios.
1. ✅ Importador de criaturas do TibiaWiki (1094): HP, XP, efetividade por elemento, dano máximo, bestiário e imagens
   (hospedadas no site em `public/creatures`, pois o Fandom bloqueia hotlink).
2. ✅ Charm recomendado (maior fraqueza → Wound/Enflame/Poison/Freeze/Zap/Curse/Divine Wrath) e perfil elemental do spot.
3. ✅ Tela `/hunts`: busca por hunt ou criatura, level, cidade, vocação, elemento, "só com rota", ordenação e paginação;
   cards com criaturas e XP/h/lucro/h da comunidade (ou estrelas do TibiaWiki).
4. ✅ Página do spot: criaturas e charms, perfil do spot, mapa da rota mais votada; rotas com tipo "Rota da hunt" ou
   "Como chegar".
5. ✅ Página do spot no formato rota + criaturas + recomendações: nível, XP/h e lucro/h no topo; "Como chegar aqui";
   charms Major (rosa) e Minor (roxo) por criatura; runa de ataque; imbuements; fraquezas; queda valiosa.
6. ✅ Ícones oficiais de imbuements, elementos (fraquezas, resistências e dano recebido) e itens da queda valiosa.
7. ✅ Rotas automáticas (`scripts/routes/generate-auto-routes.py`): circuito pela área andável do mapa de caminhada do
   tibiamaps em volta da coordenada do TibiaWiki; 59 spots (só fora do térreo, onde a coordenada costuma ser a própria
   hunt). Marcadas como "automática", ficam atrás das rotas da comunidade.
8. ✅ Guia e Hunting places unificados em `/hunts` (abas "Todas as hunts" e "Recomendadas para mim"; `/guia` redireciona).
   Rotas animadas (traços no sentido do trajeto + marcador percorrendo o caminho; setas fixas com "reduzir movimento"),
   mapa abre no andar principal da hunt enquadrando o circuito; trajeto e paradas numeradas separados.
9. ✅ 133 rotas do TibiaDoZero importadas com autorização (crédito e link em cada rota; `data/tibiadozero/README.md`).
10. ✅ Rotas do phziin com autorização: 135 caminhos "Como chegar" e 13 rotas de hunt que faltavam (`data/phziin/README.md`).
11. 👤 Definir a regra do filtro "Double Forks" (mecânica de druid do RubinOT) para implementar.

## Etapa 7 — Lançamento
1. ✅ Menu da conta no celular (rotas, personagens, meus dados, moderação, sair).
2. ✅ LGPD: termos e política de privacidade completos (controlador Matheus Hentges, contato via issues do GitHub);
   página "Meus dados" com exportação em JSON e exclusão da conta pelo próprio usuário.
3. ✅ Anti-abuso: limites no banco (60 hunts/hora, 10 rotas/dia) e recusa de sessões > 24h ou XP/h > 100M.
4. ✅ SEO: robots.txt, sitemap.xml (páginas públicas + 444 spots) e metadados Open Graph.
5. 👤 Beta com amigos/guild, coletar feedback e logs reais do Hunt Analyser do RubinOT.
6. 👤 Domínio próprio (opcional; atualizar `NEXT_PUBLIC_SITE_URL` e as URLs do Supabase/Discord) e divulgação.
