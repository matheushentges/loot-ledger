// Fórmula oficial de experiência do Tibia: XP total para atingir o level L.
// exp(L) = 50/3 · (L³ − 6L² + 17L − 12)

export function expForLevel(level: number): number {
  if (level <= 1) return 0;
  const L = Math.floor(level);
  return Math.round((50 / 3) * (L ** 3 - 6 * L ** 2 + 17 * L - 12));
}

/** Level atingido com `exp` de experiência total e o progresso (0–1) até o próximo. */
export function levelForExp(exp: number): { level: number; progress: number } {
  if (exp <= 0) return { level: 1, progress: 0 };
  // estimativa pela raiz cúbica e ajuste fino
  let level = Math.max(1, Math.floor(Math.cbrt((exp * 3) / 50)) + 2);
  while (level > 1 && expForLevel(level) > exp) level--;
  while (expForLevel(level + 1) <= exp) level++;
  const start = expForLevel(level);
  const next = expForLevel(level + 1);
  return { level, progress: next > start ? (exp - start) / (next - start) : 0 };
}

/** XP total a partir de um level e do percentual (0–100) já feito no level. */
export function expFromLevelPercent(level: number, percent = 0): number {
  const start = expForLevel(level);
  const next = expForLevel(level + 1);
  const p = Math.min(Math.max(percent, 0), 99.99) / 100;
  return Math.round(start + (next - start) * p);
}
