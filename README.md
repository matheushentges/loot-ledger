# Loot Ledger

Plataforma web (pt-BR) para jogadores de RubinOT: análise de hunts a partir do Hunt Analyser do jogo,
evolução do personagem e guia de hunts/builds por vocação, level e set.

**Status:** scaffold pronto (Etapa 2). Próximo: login com Discord e banco (Etapa 3).

![Loot Ledger](public/brand/logo-mark.svg)

## Stack planejada
Next.js (App Router) + TypeScript + Tailwind · Supabase (Auth com Discord, Postgres + RLS) · Vercel.

## Desenvolvimento
```bash
npm install
cp .env.example .env.local   # preencha com os valores do Supabase
npm run dev                  # http://localhost:3000
npm run lint && npm run typecheck && npm test
```

## Documentos
- [`docs/PLANO.md`](docs/PLANO.md): plano de implementação
- Mockup: https://www.figma.com/design/SSsvL7zY9v1vWW2CqLuEta

## Aviso
Projeto da comunidade, não afiliado à CipSoft nem ao RubinOT. Tibia é marca da CipSoft GmbH.
