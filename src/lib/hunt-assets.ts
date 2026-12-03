// Ícones (imbuements, elementos, itens) baixados do TibiaWiki (ver data/tibiawiki/README.md).
import raw from "../../data/tibiawiki/assets.json";
import supplyRaw from "../../data/tibiawiki/supplies.json";

type Asset = { path: string; width: number; height: number; source: string | null };
type Manifest = {
  imbuements: Record<string, Asset>;
  elements: Record<string, Asset>;
  items: Record<string, Asset>;
};

const assets = raw as unknown as Manifest;

export function imbuementIcon(name: string): string | null {
  return assets.imbuements[name]?.path ?? null;
}

/** Ícone de um tipo de dano (inclui drown, lifedrain e manadrain, além dos 7 elementos). */
export function damageIcon(element: string): string | null {
  return assets.elements[element]?.path ?? null;
}

const itemsLower = new Map(Object.entries(assets.items).map(([k, v]) => [k.toLowerCase(), v.path]));

/** Ícone de um item pelo nome (aceita qualquer caixa: o Hunt Analyser escreve tudo em minúsculas). */
export function itemIcon(name: string): string | null {
  return assets.items[name]?.path ?? itemsLower.get(name.trim().toLowerCase()) ?? null;
}

const supplies = new Map(Object.entries(supplyRaw as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));

/** Ícone de um suprimento escrito à mão ("Great Mana Potion", "Trinket: Moon Mirror", "Avalanche"). */
export function supplyIcon(line: string): string | null {
  const name = line.replace(/^\s*\d+\s*x?\s*/i, "").replace(/^trinket:\s*/i, "").replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();
  return supplies.get(name) ?? supplies.get(`${name} rune`) ?? itemIcon(line.trim());
}
