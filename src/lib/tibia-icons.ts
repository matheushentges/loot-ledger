// Ícones de interface do Tibia (menu, outfits, marcadores do minimapa, indicadores).
// Baixados por scripts/tibiawiki/download-ui-icons.py; arte © CipSoft, via TibiaWiki (CC-BY-SA).
import raw from "../../data/tibiawiki/ui-icons.json";
import type { PoiType, PointKind } from "./routes";

export type TibiaIconKey = keyof typeof raw.icons;
export type TibiaIconData = { src: string; still?: string; w: number; h: number };

const icons = raw.icons as Record<TibiaIconKey, TibiaIconData>;

export function tibiaIcon(key: TibiaIconKey): TibiaIconData {
  return icons[key];
}

export const TIBIA_ICON_KEYS = Object.keys(icons) as TibiaIconKey[];

const OUTFIT: Record<string, TibiaIconKey> = {
  knight: "outfit.knight",
  paladin: "outfit.paladin",
  sorcerer: "outfit.sorcerer",
  druid: "outfit.druid",
  monk: "outfit.monk",
};

/** Outfit da vocação (citizen quando não há vocação ou ela é desconhecida). */
export function outfitFor(vocation: string | null | undefined): TibiaIconKey {
  return (vocation && OUTFIT[vocation]) || "outfit.none";
}

/** Marcador do minimapa de cada tipo de ponto da rota (andar comum não tem marcador). */
export const POINT_MARKER: Record<PointKind, TibiaIconKey | null> = {
  walk: null,
  stairs_up: "marker.green-up",
  ladder: "marker.green-up",
  stairs_down: "marker.green-down",
  rope: "marker.red-up",
  hole: "marker.red-down",
  teleport: "marker.red-right",
};

export const POI_MARKER: Record<PoiType, TibiaIconKey> = {
  respawn: "marker.sword",
  npc: "marker.lips",
  depot: "marker.bag",
  safe: "marker.tick",
  lure: "marker.exclamation",
  danger: "marker.skull",
};

export const START_MARKER: TibiaIconKey = "marker.flag";
export const END_MARKER: TibiaIconKey = "marker.cross";
export const STOP_MARKER: TibiaIconKey = "marker.blank";

/** Moeda que representa um valor em gold: gold, platinum (≥ 100k) ou crystal (≥ 10kk). */
export function coinFor(value: number): TibiaIconKey {
  const v = Math.abs(value);
  if (v >= 10_000_000) return "ind.crystal";
  if (v >= 100_000) return "ind.platinum";
  return "ind.gold";
}
