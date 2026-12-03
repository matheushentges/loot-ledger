/** Menor level recomendado entre as vocações (para quando o filtro de vocação é "Todas"). */
export function minLevel(card: { levels: Record<string, number | null> }): number | null {
  const v = Object.values(card.levels).filter((x): x is number => x != null);
  return v.length ? Math.min(...v) : null;
}
