# Plano: trocar os ícones genéricos pelos ícones do Tibia

Status: implementado (menu, outfits, marcadores do mapa e indicadores). A página no Figma ficou pendente:
o MCP do Figma (plano Starter) atingiu o limite de chamadas. A prévia visual está em `docs/design/icones-tibia.png`.

## Decisões
- **Escopo:** menu e navegação, marcadores do mapa, indicadores. Os outfits das vocações entram só no item
  "Meus personagens" do menu e nos cards de personagem.
- **Menu:** misto. As seções de conteúdo usam itens do jogo; conta e ações usam os botões da interface do cliente.
- **Mapa:** os 22 marcadores do minimapa do cliente (`Map Marker *.png`, 11×11 px).
- **Votos:** continuam como 👍/👎.
- **Animação:** GIFs animados ficam parados no primeiro quadro e animam no hover/foco. Com "reduzir movimento"
  ligado, nunca animam.
- **Fonte:** TibiaWiki (CC-BY-SA), arte © CipSoft. Os arquivos ficam hospedados no próprio site (webp e PNG), como
  os ícones atuais. O crédito fica nos Termos.

## Mapeamento

### Menu e navegação
| Item | Hoje | Ícone do Tibia (arquivo no TibiaWiki) |
|---|---|---|
| Dashboard | baú desenhado | `Chest.gif` |
| Importar hunt | pergaminho desenhado | `Scroll.gif` |
| Evolução | espada desenhada | `Exercise Sword.gif` (animado) |
| Hunting places | caveira desenhada | `Skull (Item).gif` (animado) |
| Rotas de hunt | mapa desenhado | `Treasure Map.gif` |
| Meus personagens | elmo desenhado | outfit animado da vocação do personagem principal (sem personagem: `Outfit Citizen Male.gif`) |
| Meus dados | — | `ButtonVIP.png` (interface) |
| Moderação (admin) | — | `ButtonQuest.png` (interface) |
| Termos / ajuda | — | `ButtonHelp.png` (interface) |
| Configurações | — | `ButtonOptions.png` (interface) |
| Sair | texto | botão de pedra da interface com seta (glifo próprio no estilo do cliente) |

O logo (`LogoMark`) continua o mesmo.

### Outfits por vocação
| Vocação | Arquivo |
|---|---|
| Knight | `Outfit Knight Male Addon 3.gif` |
| Paladin | `Outfit Hunter Male Addon 3.gif` |
| Sorcerer | `Outfit Mage Male Addon 3.gif` |
| Druid | `Outfit Druid Male Addon 3.gif` |
| Monk | `Outfit Monk Male Addon 3.gif` |

Os GIFs têm 46×46 px com o personagem pequeno no canto: o script recorta a área útil e mantém a animação
(4 quadros). Uso: o item "Meus personagens" do menu, os cards de `/personagens` e a escolha de vocação no onboarding.

### Marcadores do mapa (Leaflet)
| Uso | Hoje | Marcador do minimapa |
|---|---|---|
| Início da rota | ponto colorido | `Flag` |
| Parada numerada | círculo com número | `Blank`, com o número por cima |
| Fim da rota | — | `Cross` |
| Subir escada / escada de mão | círculo | `Green Up` |
| Descer escada | círculo | `Green Down` |
| Corda (subir) | círculo | `Red Up` |
| Buraco (descer) | círculo | `Red Down` |
| Teleporte | círculo | `Red Right` |
| Respawn | círculo vermelho | `Sword` |
| NPC | círculo | `Lips` |
| Depot | círculo | `Bag` |
| Ponto seguro | círculo verde | `Tick` |
| Lure / atenção | círculo amarelo | `Exclamation` |
| Perigo | círculo | `Skull` |
| Reservados para POIs novos | — | `Lock` (acesso/quest), `Money` (loot), `Question` (dúvida), `Shovel` (buraco com pá), `Star`, `Plus` |

Tamanho na tela: 22 px (2× nearest-neighbor, `image-rendering: pixelated`), 33 px para o início e para paradas em
destaque. A legenda do visualizador de rotas e o seletor do editor passam a mostrar os mesmos ícones.

### Indicadores
| Onde | Hoje | Ícone |
|---|---|---|
| XP (cards, spot, criaturas) | texto "xp" | `Experience Icon.gif` |
| Lucro / gold | texto | `Gold Coin.gif`; `Platinum Coin.gif` e `Crystal Coin.gif` para valores grandes (≥ 100k e ≥ 10kk) |
| HP das criaturas | ♥ | `Health Icon.gif` |
| Mana (supplies) | — | `Mana Icon.gif` |
| Notas de XP/loot e dificuldade (★) | ★ em texto | estrelas recortadas de `Bestiary Level *.gif` (cheia e vazia) |
| Passo concluído no onboarding | ✓ | marcador `Tick` |
| Votos de rotas | 👍/👎 | sem mudança |

## Implementação (após aprovação)
1. **Download**: estender `scripts/tibiawiki/download-hunt-assets.mjs` com os grupos `ui` (menu e
   interface), `markers` (22 marcadores), `outfits` (5 vocações + citizen) e `indicators`. GIFs animados são
   salvos em dois arquivos: `*.webp` animado (`sharp(..., { animated: true })`) e `*-still.webp` com o primeiro
   quadro. Recorte automático (`trim`) em todos os itens e outfits: no TibiaWiki o desenho ocupa só parte do quadro de 32 px (as moedas, por exemplo, ficariam minúsculas). As estrelas são recortadas da faixa do bestiário. Tudo
   registrado em `data/tibiawiki/assets.json`.
2. **Componente `<TibiaIcon>`** (`src/components/tibia-icon.tsx`): recebe o nome lógico (`"nav.dashboard"`,
   `"marker.flag"`, `"ind.xp"`…), mostra o quadro parado e troca para o animado em `:hover`/`:focus-visible` do
   elemento pai (CSS, sem JS); `prefers-reduced-motion` mantém o quadro parado. Usa `image-rendering: pixelated`,
   `alt` vazio quando o texto ao lado já diz o que é.
3. **Mapeamento** em `src/lib/tibia-icons.ts`: tabelas para o menu, as vocações (`outfitFor(vocation)`), os tipos
   de ponto e POI (`markerFor(kind)`) e os indicadores, com testes em `tests/tibia-icons.test.ts` (todo tipo de
   ponto e POI tem marcador; todo arquivo referenciado existe em `public/`).
4. **Menu**: `nav-items.ts` troca `sprite` por `icon`; `nav-links.tsx` e o menu do usuário usam `<TibiaIcon>`;
   "Meus personagens" recebe a vocação do personagem principal (a leitura de sessão continua dentro do
   `<Suspense>`). Remover de `pixel-art.tsx` os sprites que ficarem sem uso, mantendo o `LogoMark`.
5. **Mapa**: em `tibia-map.tsx`, trocar `circleMarker` por `L.marker` com `L.divIcon` contendo o marcador; paradas
   numeradas com o número sobre o `Blank`; atualizar a legenda (`route-viewer.tsx`) e o seletor do editor
   (`route-editor.tsx`).
6. **Indicadores**: `Stars` em `components/ui.tsx` e `hunt-finder.tsx` com as estrelas do bestiário;
   `CreatureRow` com `Health Icon`/`Experience Icon`; cards de hunt com moeda; onboarding com `Tick`.
7. **Créditos**: linha nos Termos sobre os ícones (TibiaWiki CC-BY-SA, arte © CipSoft).
8. **Verificação**: lint, typecheck, testes, build; Playwright com screenshots do menu (desktop e celular), da
   página de um spot, de uma rota e do dashboard; conferir o peso dos novos arquivos (< 150 KB no total);
   commit, push e deploy.

## Figma
Quando o limite do MCP do Figma liberar (ou com upgrade do plano), criar no arquivo do mockup a página
"Ícones do Tibia" com:
- a biblioteca de ícones (menu, interface, outfits, 22 marcadores, indicadores), cada um como componente;
- as telas atualizadas: menu (desktop e celular), página do spot, rota no mapa e dashboard.
A prévia `docs/design/icones-tibia.png` já mostra essa organização.
