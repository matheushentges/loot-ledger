// Criaturas do TibiaWiki (CC-BY-SA; imagens © CipSoft): charm recomendado e perfil elemental dos spots.
import raw from "../../data/tibiawiki/creatures.json";
import { damageEntries, maxHit as creatureMaxHit } from "./charms";
import { CHARM_BY_ELEMENT, ELEMENTS, type Element } from "./elements";
import type { HuntingPlace } from "./tibiawiki";

export { CHARM_BY_ELEMENT, ELEMENT_COLOR, ELEMENT_ICON, ELEMENT_LABEL, ELEMENTS } from "./elements";
export type { Element } from "./elements";

export type Creature = {
  name: string;
  url: string;
  hp: number | null;
  exp: number | null;
  armor: number | null;
  mods: Record<Element, number | null>;
  maxDamage: Record<string, number>;
  bestiaryClass: string | null;
  isBoss: boolean;
  image: string | null;
};

const data = raw as unknown as { fetchedAt: string; creatures: Record<string, Creature> };
export const CREATURES_FETCHED_AT = data.fetchedAt;

/** Nomes de todas as criaturas conhecidas (para sugestões em formulários). */
export function creatureNames(): string[] {
  return Object.values(data.creatures).map((c) => c.name).sort((a, b) => a.localeCompare(b));
}

export function getCreature(name: string): Creature | null {
  return data.creatures[name.toLowerCase()] ?? null;
}

/** Elemento a que a criatura é mais fraca (maior % de dano). Empate: ordem de ELEMENTS. */
export function weakestElement(c: Pick<Creature, "mods">): { element: Element; mod: number } | null {
  let best: { element: Element; mod: number } | null = null;
  for (const e of ELEMENTS) {
    const m = c.mods[e];
    if (m == null) continue;
    if (!best || m > best.mod) best = { element: e, mod: m };
  }
  return best;
}

export function recommendedCharm(c: Pick<Creature, "mods">): { charm: string; element: Element; mod: number } | null {
  const w = weakestElement(c);
  return w ? { charm: CHARM_BY_ELEMENT[w.element], ...w } : null;
}

export type SpotProfile = {
  creatures: Creature[];
  avgMods: Record<Element, number | null>;
  bestElement: { element: Element; mod: number } | null;
  damageTaken: { element: string; max: number }[];
  maxHit: number | null;
  expPerHp: number | null;
  bestiaryClasses: string[];
};

/** Criaturas únicas de um spot (todas as áreas) com os dados do TibiaWiki. */
export function spotCreatures(place: HuntingPlace): Creature[] {
  const seen = new Set<string>();
  const out: Creature[] = [];
  for (const s of place.creatures) {
    for (const n of s.creatures) {
      const key = n.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const c = getCreature(n);
      if (c) out.push(c);
    }
  }
  return out;
}

export function spotProfile(creatures: Creature[]): SpotProfile {
  const regular = creatures.filter((c) => !c.isBoss);
  const base = regular.length ? regular : creatures;
  const avgMods = {} as Record<Element, number | null>;
  for (const e of ELEMENTS) {
    const vals = base.map((c) => c.mods[e]).filter((v): v is number => v != null);
    avgMods[e] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  }
  const bestElement = weakestElement({ mods: avgMods });

  const dmg = new Map<string, number>();
  for (const c of base) for (const [el, v] of damageEntries(c.maxDamage)) dmg.set(el, Math.max(dmg.get(el) ?? 0, v));
  const damageTaken = [...dmg].map(([element, max]) => ({ element, max })).sort((a, b) => b.max - a.max);
  const maxHit = base.reduce<number | null>((m, c) => {
    const total = creatureMaxHit(c);
    return total ? Math.max(m ?? 0, total) : m;
  }, null);

  const withHp = base.filter((c) => c.hp && c.exp != null);
  const expPerHp = withHp.length
    ? Math.round((withHp.reduce((a, c) => a + (c.exp as number) / (c.hp as number), 0) / withHp.length) * 100) / 100
    : null;

  const bestiaryClasses = [...new Set(base.map((c) => c.bestiaryClass).filter((v): v is string => !!v))].sort();
  return { creatures, avgMods, bestElement, damageTaken, maxHit, expPerHp, bestiaryClasses };
}
