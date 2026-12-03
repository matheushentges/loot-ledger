import raw from "../../data/tibiawiki/hunting-places.json";

export type Vocation = "knights" | "paladins" | "mages";

export type HuntingPlace = {
  title: string;
  url: string;
  revisionId: number | null;
  name: string;
  city: string | null;
  location: string | null;
  coords: { x: number; y: number; z: number }[];
  vocation: string | null;
  level: Record<Vocation, number | null>;
  skill: Record<Vocation, number | null>;
  defense: Record<Vocation, number | null>;
  exp: { label: string | null; stars: number | null };
  loot: { label: string | null; stars: number | null };
  bestLoot: string[];
  creatures: { section: string; creatures: string[] }[];
  /** Arquivos de mapa do Infobox Hunt (map, map2..map4). */
  maps?: string[];
};

type Dataset = { source: string; license: string; fetchedAt: string; count: number; items: HuntingPlace[] };

const dataset = raw as unknown as Dataset;

export const TIBIAWIKI_SOURCE = dataset.source;
export const TIBIAWIKI_FETCHED_AT = dataset.fetchedAt;

export function getHuntingPlaces(): HuntingPlace[] {
  return dataset.items;
}

/** Spots cujo level recomendado para a vocação fica até `level`, do mais alto para o mais baixo. */
export function recommendedFor(vocation: Vocation, level: number, limit = 24): HuntingPlace[] {
  return dataset.items
    .filter((p) => p.level[vocation] != null && (p.level[vocation] as number) <= level)
    .sort((a, b) => (b.level[vocation] ?? 0) - (a.level[vocation] ?? 0) || (b.exp.stars ?? 0) - (a.exp.stars ?? 0))
    .slice(0, limit);
}
