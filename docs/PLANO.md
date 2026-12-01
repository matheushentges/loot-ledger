# Plano: Tibia Hunt Intelligence (RubinOT)

## Context
Plataforma web para jogadores de RubinOT analisarem hunts e a evolução do personagem, com guia de builds/hunts recomendadas por level e set. Referência: huntintelligence.com.br (NÃO foi possível acessar: domínio bloqueado na rede da sessão; precisa ser liberado ou o usuário descreve as telas). Decisões do usuário: colar log do Hunt Analyser; dados do char via scraping do site do RubinOT; guia gerado a partir de dados da comunidade; MVP com login Discord + cadastro de char + dashboard + evolução + guia; Vercel Hobby + Supabase Free; Next.js/TS/Tailwind pt-BR; repo público; público gratuito da comunidade.

## Análise do site de referência (parte pública, huntintelligence.com.br)
- SPA Vite + React + Supabase; deploy na Vercel (CSP via vercel.json); tema escuro padrão, cor de marca âmbar (#b45309); fontes Inter, JetBrains Mono, Cinzel.
- Proposta: "cola os analisadores do jogo" -> lucro, XP/h, rateio da party, drops raros, relatórios em PDF. Compatível com RubinOT, Tibia Global e OTServers. Trial de 7 dias sem cartão (há assinatura) + AdSense para não assinantes.
- Rotas públicas (sitemap): /, /highscores, /utilitarios (exercise, stamina, kk-rc, imbuements, charms, ...), /privacidade, /termos. Área logada (dashboard) não visível sem login.
- robots.txt do site DESABILITA ClaudeBot (ai-train=no): não vou fazer crawling automatizado nem logar por automação. Análise da área logada via prints/descrição do usuário.
- Ideias a absorver (originais, sem copiar assets/GIFs/textos): rateio da party, drops raros, PDF, utilitários (stamina, exercise, imbuements, charms), highscores.

## Etapa 0 (nova, pedida pelo usuário): Mockup no Figma ANTES de codar
- Figma conectado (conta Matheus, plano starter "A equipe de Matheus Hentges", team::1709659778261045187). ATENÇÃO: seat atual = "View"; criar/editar arquivos via MCP pode exigir seat Full (grátis no starter, mas precisa ser ativado). Se o create_new_file falhar, pedir upgrade do seat; fallback: mockup como artifact HTML.
- Fluxo: create_new_file (design) "Tibia Hunt Intel - Mockup" -> create_session -> carregar skill figma-use -> use_figma.
- Telas (desktop 1440 + mobile 390): 1) Landing + login Discord; 2) Onboarding/cadastro de personagem; 3) Importar hunt (colar log + prévia do parse); 4) Dashboard de hunts (XP/h, lucro/h, loot, top monstros, comparação); 5) Evolução do personagem (gráficos level/XP); 6) Guia de builds e hunts por vocação/level/set; 7) Detalhe de hunt/spot.
- Design: tema escuro + âmbar (#b45309), Inter/JetBrains Mono, Cinzel só em títulos; componentes reutilizáveis e variáveis de cor. Original, sem copiar assets do site de referência.
- Só após aprovação do mockup seguimos para o scaffold (passos abaixo).

## Pontos em aberto / riscos
- "skill rea": não identificada (React? RAG?). Perguntar.
- Acesso ao site de referência: liberar domínio ou enviar prints. Credenciais só via fluxo seguro (request_credential), nunca no chat.
- Scraping do RubinOT: confirmar ToS/robots.txt, usar cache + rate limit; fallback: edição manual do char.
- Vercel Hobby proíbe uso comercial (ok enquanto gratuito/sem monetização). Supabase Free: 2 projetos ativos, pausa após ~1 semana inativo. Conferir no dashboard quantos projetos já existem; se já houver 2, usar schema separado num projeto existente ou upgrade.
- Guia por dados da comunidade tem cold-start: exibir só com mínimo de N amostras (ex.: 5 hunts/3 usuários) e mostrar "dados insuficientes"; anti-abuso (outliers, hash do log para evitar duplicata, rate limit).
- Repo público: nunca commitar .env; só `.env.example`.

## Arquitetura
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Recharts, pt-BR.
- Supabase: Auth (provider Discord), Postgres com RLS, Edge/Route Handlers para scraping.
- Deploy: Vercel (preview por PR).

## Modelo de dados (Supabase)
- profiles(id=auth.uid, discord_name, avatar)
- characters(id, user_id, name, world, vocation, level, synced_at)
- character_snapshots(id, character_id, level, xp, taken_at) -> evolução
- hunts(id, character_id, user_id, spot_name, started_at, duration_min, xp_gain, raw_xp_h, profit, loot_value, supplies_value, damage_taken, log_hash UNIQUE, raw_log)
- hunt_monsters(hunt_id, monster, killed), hunt_items(hunt_id, item, qty)
- builds/equipment_sets(id, vocation, name, items jsonb, min_level)
- spots(id, name, vocation hint, level_range) + view/materialized view `spot_stats` (agregado por spot x vocação x faixa de level, mediana de xp/h e profit/h, n_amostras)
- RLS: usuário só lê/escreve os próprios chars/hunts; `spot_stats` público agregado.

## Funcionalidades (MVP)
1. Login Discord (Supabase Auth) + onboarding para cadastrar personagem (busca/scraping do RubinOT por nome).
2. Importar hunt: textarea para colar log do Hunt Analyser -> parser (módulo puro e testável `lib/parser/huntAnalyser.ts`) -> prévia -> salvar. Dedupe por `log_hash`.
3. Dashboard de hunts: XP/h, lucro/h, loot, supplies, dano recebido, top monstros, comparação entre sessões e por spot.
4. Evolução do personagem: gráfico level/XP no tempo (snapshots via sync agendado Vercel Cron diário + a cada hunt).
5. Guia de builds/hunts: recomendação por vocação + level + set a partir de `spot_stats`; ranking por xp/h e profit/h; indicador de confiança (n).

## Passos de implementação
1. `git init` local em ~/tibia-hunt-intel (a pedir nome/URL do repo público), README, LICENSE, .gitignore, .env.example.
2. Scaffold Next.js + Tailwind + shadcn; configuração Supabase SSR.
3. Migrations SQL em `supabase/migrations` (schema + RLS) e seed de spots/monstros.
4. Auth Discord (criar app no Discord Developer Portal; redirect para Supabase callback).
5. Parser do log + testes unitários com logs de exemplo (pedir exemplos reais ao usuário).
6. Telas: dashboard, importar, personagem/evolução, guia.
7. Scraper RubinOT (Route Handler + cache + rate limit) após confirmar ToS.
8. Vercel: conectar repo, variáveis de ambiente (Supabase URL/anon key; service role só server).
9. Remoto GitHub: `git remote add origin` e push (usuário cria repo ou fornece owner/nome).

## Verificação
- Testes unitários do parser com logs reais; `npm run lint && npm test && npm run build`.
- Playwright: login (mock), importar log, ver dashboard.
- Checar RLS com dois usuários de teste.
- Preview Vercel funcional e fluxo Discord OAuth ponta a ponta.

## Perguntas restantes (próxima rodada)
- Identidade da "skill rea"; liberar domínio do site de referência ou prints.
- Nome/URL do repo; nome do produto.
- Exemplos reais de log do Hunt Analyser e URL de página de personagem do RubinOT.
- Quantos projetos Supabase/Vercel já existem na conta.
