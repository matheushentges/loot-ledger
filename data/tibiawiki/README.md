# Dados do TibiaWiki

`hunting-places.json` é gerado por `scripts/tibiawiki/import-hunting-places.mjs` a partir da
categoria [Hunting Places](https://tibia.fandom.com/wiki/Category:Hunting_Places) do
[TibiaWiki](https://tibia.fandom.com), usando a API oficial do MediaWiki.

## Licença e créditos
- O conteúdo do TibiaWiki é licenciado sob **CC-BY-SA 3.0** ([licenciamento do Fandom](https://www.fandom.com/licensing)).
- Este conjunto de dados é uma adaptação e é distribuído sob a **mesma licença (CC-BY-SA 3.0)**.
- Créditos: editores do TibiaWiki. Cada registro traz `url` e `revisionId` da página de origem;
  o app deve exibir o link para a página original junto aos dados.
- Tibia e seus elementos são marcas e propriedade da CipSoft GmbH.

A licença CC-BY-SA vale apenas para os dados desta pasta, não para o código do app.

## Atualizar
```bash
node scripts/tibiawiki/import-hunting-places.mjs
```
O script espera 1,5 s entre requisições e busca até 50 páginas por chamada.
