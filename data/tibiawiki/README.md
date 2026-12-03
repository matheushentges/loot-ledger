# Dados do TibiaWiki

Gerados a partir do [TibiaWiki](https://tibia.fandom.com) pela API oficial do MediaWiki:

- `hunting-places.json`: categoria [Hunting Places](https://tibia.fandom.com/wiki/Category:Hunting_Places)
  (`scripts/tibiawiki/import-hunting-places.mjs`).
- `creatures.json`: criaturas citadas nos hunting places, com HP, XP, efetividade por elemento, dano máximo e classe
  do bestiário (`scripts/tibiawiki/import-creatures.mjs`).
- `public/creatures/*.webp`: imagens das criaturas, baixadas dos endereços oficiais informados pela API
  (`scripts/tibiawiki/download-creature-images.mjs`). Elas ficam hospedadas no próprio site porque o Fandom não
  permite exibir as imagens diretamente em outros sites.
- `public/icons/charms` e `public/icons/runes`: ícones oficiais de charms (Major/Minor) e runas de ataque
  (`scripts/tibiawiki/download-icons.mjs`).
- `public/icons/{imbuements,elements,items}`: ícones de imbuements, elementos e itens de queda valiosa, convertidos para
  webp; índice em `assets.json`
  (`scripts/tibiawiki/download-hunt-assets.mjs`).
- `equipment.json` e `public/icons/equipment`: itens dos 10 espaços do inventário (level, vocação, armor, resistências,
  imbuement slots) com os ícones oficiais (`scripts/tibiawiki/import-equipment.mjs`). O catálogo do seletor de itens,
  `public/data/equipment/<slot>.json`, sai dele (`scripts/tibiawiki/equipment-catalog.mjs`).

## Licença e créditos
- O conteúdo do TibiaWiki é licenciado sob **CC-BY-SA 3.0** ([licenciamento do Fandom](https://www.fandom.com/licensing)).
- Estes conjuntos de dados são adaptações e são distribuídos sob a **mesma licença (CC-BY-SA 3.0)**.
- Créditos: editores do TibiaWiki. Os registros trazem `url` da página de origem; o app exibe o link junto aos dados.
- As imagens das criaturas e dos itens são **arte do Tibia © CipSoft GmbH**. Tibia e seus elementos são marcas e propriedade da CipSoft.

A licença CC-BY-SA vale apenas para os dados desta pasta, não para o código do app.

## Atualizar
```bash
node scripts/tibiawiki/import-hunting-places.mjs
node scripts/tibiawiki/import-creatures.mjs
node scripts/tibiawiki/download-creature-images.mjs
NODE_USE_ENV_PROXY=1 node scripts/tibiawiki/import-equipment.mjs
node scripts/tibiawiki/equipment-catalog.mjs
node scripts/tibiawiki/download-icons.mjs
node scripts/tibiawiki/download-hunt-assets.mjs
```
Os scripts esperam entre requisições (1,5 s na API, 0,25 s nas imagens) e buscam até 50 páginas por chamada.
