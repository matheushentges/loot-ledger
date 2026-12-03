// Plano B para ligar uma rota a um spot do TibiaWiki quando o nome e as criaturas não bastam (matchSpot):
// o spot com coordenada mais perto dos pontos da rota (até 60 sqm), com pelo menos uma criatura em comum.

const MAX_DIST = 60;

/** points: [{x, y}] ou [[x, y]]; creatures: nomes da rota. */
export function geoMatch(points, creatures, places) {
  const pts = points.map((p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p)).filter((p) => Number.isFinite(p.x));
  if (!pts.length) return null;
  const mine = new Set(creatures.map((c) => c.toLowerCase()));
  let best = null;
  for (const place of places) {
    if (!place.coords?.length) continue;
    let d = Infinity;
    for (const c of place.coords) for (const p of pts) d = Math.min(d, Math.hypot(c.x - p.x, c.y - p.y));
    if (d > MAX_DIST) continue;
    const theirs = new Set(place.creatures.flatMap((s) => s.creatures.map((c) => c.toLowerCase())));
    const common = [...mine].filter((c) => theirs.has(c)).length;
    if (mine.size && theirs.size && common === 0) continue;
    if (!best || common > best.common || (common === best.common && d < best.d)) best = { place, common, d };
  }
  return best?.place ?? null;
}
