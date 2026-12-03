// Filtro e ordenação da Comunidade (sem dependências de servidor: roda no navegador e nos testes).

export type CommunityCharacter = {
  id: string;
  name: string;
  vocation: string | null;
  level: number | null;
  world: string | null;
  /** null quando o dono não compartilha estatísticas ou tem menos de 3 hunts de 15+ min. */
  hunts: number | null;
  hours: number | null;
  median_xp_h: number | null;
  median_profit_h: number | null;
};

export type CommunitySort = "xp" | "lucro" | "level";

export type CommunityFilter = {
  q?: string;
  vocation?: string;
  levelMin?: number | null;
  levelMax?: number | null;
  world?: string;
  sort: CommunitySort;
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const KEY: Record<CommunitySort, (c: CommunityCharacter) => number | null> = {
  xp: (c) => c.median_xp_h,
  lucro: (c) => c.median_profit_h,
  level: (c) => c.level,
};

/** Filtra e ordena (maior primeiro); quem não tem o valor da ordenação vai para o fim, por level e nome. */
export function filterCommunity(list: CommunityCharacter[], f: CommunityFilter): CommunityCharacter[] {
  const q = norm(f.q ?? "");
  const out = list.filter((c) => {
    if (q && !norm(c.name).includes(q)) return false;
    if (f.vocation && c.vocation !== f.vocation) return false;
    if (f.world && c.world !== f.world) return false;
    if (f.levelMin && (c.level ?? 0) < f.levelMin) return false;
    if (f.levelMax && (c.level ?? Infinity) > f.levelMax) return false;
    return true;
  });
  const key = KEY[f.sort];
  return out.sort((a, b) => {
    const ka = key(a), kb = key(b);
    if (ka == null || kb == null) {
      if (ka != null) return -1;
      if (kb != null) return 1;
    } else if (ka !== kb) return kb - ka;
    return (b.level ?? 0) - (a.level ?? 0) || a.name.localeCompare(b.name);
  });
}

/** Mundos presentes na lista, em ordem alfabética (para o filtro). */
export function worldsOf(list: CommunityCharacter[]): string[] {
  return [...new Set(list.map((c) => c.world?.trim()).filter((w): w is string => Boolean(w)))].sort((a, b) => a.localeCompare(b));
}
