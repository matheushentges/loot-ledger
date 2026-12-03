// Kit de cada spot (requisitos, imbuements, suprimentos por vocação, trinket e queda valiosa), gerado por
// scripts/routes/build-spot-kits.mjs. Só no servidor.
import kitsRaw from "../../data/spot-kits.json";
import iconsRaw from "../../data/tibiawiki/kit-icons.json";
import { itemIcon, supplyIcon } from "./hunt-assets";

export type SpotKit = {
  requirements: string[];
  imbues: { name: string; count: number }[];
  supplies: { voc: string; items: string[] }[];
  trinkets: string[];
  valuable: { name: string; rate: string | null; price: number | null; chance: number | null }[];
};

const kits = kitsRaw as unknown as Record<string, SpotKit>;
const icons = iconsRaw as Record<string, string>;

export function spotKit(slug: string): SpotKit | null {
  return kits[slug] ?? null;
}

/** Ícone de qualquer item do kit (suprimento, trinket ou loot). */
export function kitIcon(name: string): string | null {
  return icons[name] ?? supplyIcon(name) ?? itemIcon(name) ?? (name.endsWith("s") ? supplyIcon(name.slice(0, -1)) : null);
}

/** Separa as linhas de suprimentos escritas na rota em suprimentos e trinkets ("Trinket: X"). */
export function splitRouteSupplies(text: string): { supplies: string[]; trinkets: string[] } {
  const lines = text.split(/\n|,/).map((l) => l.trim()).filter(Boolean);
  const isTrinket = (l: string) => /^trinket:/i.test(l);
  return {
    supplies: lines.filter((l) => !isTrinket(l)),
    trinkets: lines.filter(isTrinket).map((l) => l.replace(/^trinket:\s*/i, "")),
  };
}
