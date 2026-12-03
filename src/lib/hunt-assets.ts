// Ícones (imbuements, elementos, itens) e mapas das hunts baixados do TibiaWiki (ver data/tibiawiki/README.md).
import raw from "../../data/tibiawiki/assets.json";
import type { HuntingPlace } from "./tibiawiki";

type Asset = { path: string; width: number; height: number; source: string | null };
type Manifest = {
  imbuements: Record<string, Asset>;
  elements: Record<string, Asset>;
  items: Record<string, Asset>;
  maps: Record<string, Asset>;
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

export type HuntMap = Asset & { file: string; route: boolean };

/** Mapas do TibiaWiki da hunt; os que mostram rota vêm primeiro. */
export function huntMaps(place: Pick<HuntingPlace, "maps">): HuntMap[] {
  const out: HuntMap[] = [];
  for (const file of place.maps ?? []) {
    const a = assets.maps[file];
    if (a) out.push({ ...a, file, route: /route|rota/i.test(file) });
  }
  return out.sort((a, b) => Number(b.route) - Number(a.route));
}
