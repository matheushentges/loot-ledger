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
   criaturas por andar em `data/tibiawiki/hunting-places.json`. Próximo: carregar na tabela `spots` e exibir crédito/link.
1. Pré-processar os PNGs de cada andar (00–15) em tiles; viewer com Leaflet (`CRS.Simple`) e troca de andar.
2. Banco: `routes` (spot, autor, status rascunho/pendente/publicada, vocações, faixa de level, requisitos, supplies, dicas),
   `route_waypoints` (ordem, x, y, z, tipo: andar/escada/corda/buraco, nota), `route_pois` (respawn, NPC, depot, safe spot, lure),
   `route_votes`. RLS: autor edita rascunho; só admin publica.
3. Editor: clicar no mapa para criar waypoints e POIs por andar; setas de direção e marcação de troca de andar.
4. Página da rota: trajeto por andar, requisitos e dicas, POIs e XP/h e lucro/h medianos das hunts importadas no spot.
5. Fila de moderação para o admin e votos/comentários.

## Etapa 7 — Lançamento
1. 🤖 Mobile, SEO, páginas legais (LGPD), anti-abuso.
2. 👤 Beta com amigos/guild, coletar feedback.
3. 👤 Domínio próprio (opcional) e divulgação na comunidade RubinOT.
