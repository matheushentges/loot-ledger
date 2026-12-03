// Imagem de qualquer criatura ou boss: primeiro a base dos hunting places, depois o índice extra do TibiaWiki
// (scripts/tibiawiki/download-extra-images.mjs), que cobre bosses e criaturas fora dos spots.
import extra from "../../data/tibiawiki/extra-images.json";
import { getCreature } from "./creatures";

const EXTRA = extra as Record<string, string>;

export function creatureImage(name: string): string | null {
  const key = name.trim().toLowerCase();
  return getCreature(key)?.image ?? EXTRA[key] ?? null;
}

/** Nomes da base dos spots + bosses e criaturas do índice extra (para sugestões no admin). */
export function allCreatureNames(base: string[]): string[] {
  const seen = new Set(base.map((n) => n.toLowerCase()));
  const extraNames = Object.keys(EXTRA).filter((n) => !seen.has(n));
  return [...base, ...extraNames].sort((a, b) => a.localeCompare(b));
}
