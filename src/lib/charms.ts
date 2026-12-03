// Charms recomendados por criatura (Major = charm points; Minor = minor charm echoes) e runas de ataque por elemento.
// Regras próprias do Loot Ledger, baseadas nos efeitos descritos no TibiaWiki.
import { CHARM_BY_ELEMENT, ELEMENT_LABEL, ELEMENTS, type Element } from "./elements";

export type CharmTier = "major" | "minor";
export type CharmPick = { name: string; tier: CharmTier; icon: string; reason: string };

const ICON: Record<string, string> = {
  Wound: "wound", Enflame: "enflame", Freeze: "freeze", Zap: "zap", Poison: "poison", Curse: "curse",
  "Divine Wrath": "divine-wrath", "Low Blow": "low-blow", Numb: "numb", "Void Inversion": "void-inversion",
  "Vampiric Embrace": "vampiric-embrace",
};
export const charmIcon = (name: string) => `/icons/charms/${ICON[name] ?? "major"}.webp`;
export const TIER_ICON: Record<CharmTier, string> = { major: "/icons/charms/major.webp", minor: "/icons/charms/minor.webp" };

type CreatureLike = { mods: Record<Element, number | null>; maxDamage: Record<string, number> };

/** Normaliza chaves de dano do TibiaWiki (ex.: erro de digitação "phyisical") e remove o que não é dano. */
export function damageEntries(maxDamage: Record<string, number>): [string, number][] {
  const out = new Map<string, number>();
  for (const [k, v] of Object.entries(maxDamage)) {
    const key = k === "phyisical" ? "physical" : k;
    if (key === "summons") continue;
    out.set(key, Math.max(out.get(key) ?? 0, v));
  }
  return [...out];
}

export function maxHit(c: Pick<CreatureLike, "maxDamage">): number {
  return damageEntries(c.maxDamage).reduce((s, [, v]) => s + v, 0);
}

/** Major: charm de dano no elemento mais fraco; se a criatura resiste a tudo, Low Blow (crítico ignora resistência). */
export function majorCharm(c: CreatureLike): CharmPick {
  let best: { element: Element; mod: number } | null = null;
  for (const e of ELEMENTS) {
    const m = c.mods[e];
    if (m != null && (!best || m > best.mod)) best = { element: e, mod: m };
  }
  if (!best || best.mod < 100) {
    return { name: "Low Blow", tier: "major", icon: charmIcon("Low Blow"), reason: "resiste a todos os elementos; o crítico extra não depende de resistência" };
  }
  const name = CHARM_BY_ELEMENT[best.element];
  return { name, tier: "major", icon: charmIcon(name), reason: `recebe ${best.mod}% de dano de ${ELEMENT_LABEL[best.element].toLowerCase()}` };
}

/** Minor: Void Inversion contra quem drena mana; Numb contra quem bate forte; senão Vampiric Embrace. */
export function minorCharm(c: CreatureLike): CharmPick {
  const dmg = new Map(damageEntries(c.maxDamage));
  if ((dmg.get("manadrain") ?? 0) > 0) {
    return { name: "Void Inversion", tier: "minor", icon: charmIcon("Void Inversion"), reason: "a criatura drena mana" };
  }
  const hit = maxHit(c);
  if (hit >= 1000) {
    return { name: "Numb", tier: "minor", icon: charmIcon("Numb"), reason: `dano máximo somado de ${hit.toLocaleString("pt-BR")}: paralisar reduz o risco` };
  }
  return { name: "Vampiric Embrace", tier: "minor", icon: charmIcon("Vampiric Embrace"), reason: "roubo de vida extra para sustentar a hunt" };
}

export type RunePick = { name: string; icon: string; area: boolean };
const RUNES: Partial<Record<Element, RunePick>> = {
  fire: { name: "Great Fireball", icon: "/icons/runes/great-fireball.webp", area: true },
  ice: { name: "Avalanche", icon: "/icons/runes/avalanche.webp", area: true },
  energy: { name: "Thunderstorm", icon: "/icons/runes/thunderstorm.webp", area: true },
  earth: { name: "Stone Shower", icon: "/icons/runes/stone-shower.webp", area: true },
  death: { name: "Sudden Death", icon: "/icons/runes/sudden-death.webp", area: false },
};

/** Runa de ataque do elemento mais fraco do spot (não existe runa de ataque física ou sagrada). */
export function recommendedRune(best: { element: Element; mod: number } | null): RunePick | null {
  if (!best || best.mod <= 100) return null;
  return RUNES[best.element] ?? null;
}

export type AreaRunePick = RunePick & { mod: number | null };
const AREA_ORDER: Element[] = ["fire", "ice", "energy", "earth"];

/**
 * Runa de área padrão quando a fraqueza é física/sagrada ou não está clara: a de área em que as criaturas
 * resistem menos (dano médio mais alto). Sem dados de resistência, Great Fireball.
 */
export function fallbackAreaRune(avgMods: Partial<Record<Element, number | null>>): AreaRunePick {
  let best: AreaRunePick | null = null;
  for (const e of AREA_ORDER) {
    const m = avgMods[e];
    if (m != null && (!best || m > (best.mod ?? -1))) best = { ...(RUNES[e] as RunePick), mod: m };
  }
  return best ?? { ...(RUNES.fire as RunePick), mod: null };
}
