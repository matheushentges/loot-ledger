import type { Counted } from "./hunt-parser";
import { getHuntingPlaces } from "./tibiawiki";

/** Mesma regra do seed SQL (supabase/seed/spots_from_tibiawiki.sql). */
export function spotSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export type SpotGuess = { slug: string; name: string; score: number };

/**
 * Sugere o hunting place cujo conjunto de criaturas cobre a maior parte dos abates.
 * Score = abates de criaturas do spot / total de abates. Exige cobertura mínima de 60%.
 */
export function guessSpot(monsters: Counted[], minScore = 0.6): SpotGuess | null {
  const total = monsters.reduce((s, m) => s + m.count, 0);
  if (total === 0) return null;
  let best: SpotGuess | null = null;
  let bestSize = Infinity;
  for (const place of getHuntingPlaces()) {
    const set = new Set(place.creatures.flatMap((c) => c.creatures.map((n) => n.toLowerCase())));
    if (set.size === 0) continue;
    const covered = monsters.reduce((s, m) => s + (set.has(m.name) ? m.count : 0), 0);
    const score = covered / total;
    // Empate: prefere o spot com menos espécies (mais específico).
    if (score > (best?.score ?? 0) || (best && score === best.score && set.size < bestSize)) {
      best = { slug: spotSlug(place.title), name: place.name, score };
      bestSize = set.size;
    }
  }
  return best && best.score >= minScore ? best : null;
}
