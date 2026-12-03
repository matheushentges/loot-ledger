// Ícones (imbuements, elementos, itens) baixados do TibiaWiki (ver data/tibiawiki/README.md).
import raw from "../../data/tibiawiki/assets.json";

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

export function itemIcon(name: string): string | null {
  return assets.items[name]?.path ?? null;
}
