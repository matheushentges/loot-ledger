// Suprimentos sugeridos automaticamente para um spot quando a comunidade ainda não informou nenhum.
// Regras próprias: poção certa para o level recomendado de cada vocação + a runa de ataque indicada.

export type SpotLevels = { knights: number | null; paladins: number | null; mages: number | null };

function manaPotion(level: number) {
  if (level >= 130) return "Ultimate Mana Potion";
  if (level >= 80) return "Great Mana Potion";
  if (level >= 50) return "Strong Mana Potion";
  return "Mana Potion";
}

function healthPotion(level: number) {
  if (level >= 200) return "Supreme Health Potion";
  if (level >= 130) return "Ultimate Health Potion";
  if (level >= 80) return "Great Health Potion";
  if (level >= 50) return "Strong Health Potion";
  return "Health Potion";
}

function spiritPotion(level: number) {
  if (level >= 130) return "Ultimate Spirit Potion";
  if (level >= 80) return "Great Spirit Potion";
  return manaPotion(level);
}

/** Uma linha por item, com a vocação entre parênteses (o ícone ignora o parêntese). */
export function autoSupplies(levels: SpotLevels, rune: string | null): string[] {
  const out: string[] = [];
  if (levels.mages != null) out.push(`${manaPotion(levels.mages)} (magos)`);
  if (levels.paladins != null) out.push(`${spiritPotion(levels.paladins)} (paladinos)`);
  if (levels.knights != null) {
    out.push(`${healthPotion(levels.knights)} (knights)`);
    out.push(`${levels.knights >= 50 ? "Strong Mana Potion" : "Mana Potion"} (knights)`);
  }
  if (rune) out.push(`${rune} Rune`);
  return out;
}

/** Mesma sugestão, separada por vocação (abas EK/RP/MS/ED). */
export function autoSupplyGroups(levels: SpotLevels, rune: string | null): { voc: string; items: string[] }[] {
  const r = rune ? [`${rune} Rune`] : [];
  const out: { voc: string; items: string[] }[] = [];
  if (levels.knights != null) out.push({ voc: "EK", items: [healthPotion(levels.knights), levels.knights >= 50 ? "Strong Mana Potion" : "Mana Potion"] });
  if (levels.paladins != null) out.push({ voc: "RP", items: [spiritPotion(levels.paladins), ...r] });
  if (levels.mages != null) {
    out.push({ voc: "MS", items: [manaPotion(levels.mages), ...r] });
    out.push({ voc: "ED", items: [manaPotion(levels.mages), ...r] });
  }
  return out;
}
