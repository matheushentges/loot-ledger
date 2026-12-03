// Sets de equipamento: slots do inventário, regras de uso e soma das resistências. Lógica pura (cliente e servidor).

export const SLOTS = ["head", "neck", "backpack", "armor", "weapon", "shield", "legs", "feet", "ring", "ammo"] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABEL: Record<Slot, string> = {
  head: "Capacete",
  neck: "Amuleto",
  backpack: "Mochila",
  armor: "Armadura",
  weapon: "Arma",
  shield: "Escudo / mão secundária",
  legs: "Calça",
  feet: "Bota",
  ring: "Anel",
  ammo: "Munição / trinket",
};

/** Posição no inventário do cliente (grade 3×4), na ordem de leitura. */
export const INVENTORY_LAYOUT: (Slot | null)[] = ["neck", "head", "backpack", "weapon", "armor", "shield", "ring", "legs", "ammo", null, "feet", null];

export const RESIST_ELEMENTS = ["physical", "fire", "ice", "energy", "earth", "holy", "death", "drown", "lifedrain", "manadrain"] as const;
export type ResistElement = (typeof RESIST_ELEMENTS)[number];

/** Item do catálogo (formato compacto de public/data/equipment/<slot>.json). */
export type EquipItem = {
  n: string; // nome
  i: string; // ícone
  l?: number; // level mínimo
  v?: string[]; // vocações (vazio = todas)
  a?: number; // armor
  r?: Partial<Record<ResistElement, number>>; // resistências em %
  im?: number; // imbuement slots
  t?: number; // tier (upgrade class)
  h2?: 1; // duas mãos
  ty?: string; // tipo no TibiaWiki
};

export type SetItems = Partial<Record<Slot, string>>;
export type SetItemsResolved = Partial<Record<Slot, EquipItem>>;

export const MAX_SETS = 10;
export const SET_NAME_MAX = 40;

export function isSlot(v: string): v is Slot {
  return (SLOTS as readonly string[]).includes(v);
}

/** Por que o personagem não pode usar o item (null = pode). */
export function equipBlock(item: EquipItem, vocation: string | null | undefined, level: number | null | undefined): string | null {
  if (item.v?.length && vocation && !item.v.includes(vocation)) return "outra vocação";
  if (item.l && level != null && level < item.l) return `level ${item.l}`;
  return null;
}

/** Soma das resistências do set (os itens somam; arma de duas mãos não tem escudo). */
export function sumResist(items: SetItemsResolved): Partial<Record<ResistElement, number>> {
  const out: Partial<Record<ResistElement, number>> = {};
  for (const slot of SLOTS) {
    const it = items[slot];
    if (!it?.r) continue;
    if (slot === "shield" && items.weapon?.h2) continue;
    for (const [el, v] of Object.entries(it.r) as [ResistElement, number][]) out[el] = (out[el] ?? 0) + v;
  }
  return out;
}

export function totalArmor(items: SetItemsResolved): number {
  return SLOTS.reduce((s, slot) => s + (slot === "shield" && items.weapon?.h2 ? 0 : (items[slot]?.a ?? 0)), 0);
}

/** Valida e limpa o JSON de itens vindo do formulário: só slots conhecidos e nomes do catálogo. */
export function cleanSetItems(raw: unknown, exists: (slot: Slot, name: string) => boolean): SetItems | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: SetItems = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!isSlot(k)) return null;
    if (v == null || v === "") continue;
    if (typeof v !== "string" || v.length > 80 || !exists(k, v)) return null;
    out[k] = v;
  }
  return out;
}

export type ProtectionNote = { element: string; resist: number; max: number };

/**
 * Elementos que mais machucam no spot (sem o físico, que depende de armor) comparados à proteção do set.
 * Retorna os 3 primeiros com a proteção do set; `resist <= 0` é o alerta.
 */
export function protectionNotes(
  damageTaken: { element: string; max: number }[],
  resist: Partial<Record<ResistElement, number>>,
): ProtectionNote[] {
  return damageTaken
    .filter((d) => d.element !== "physical" && (RESIST_ELEMENTS as readonly string[]).includes(d.element))
    .slice(0, 3)
    .map((d) => ({ element: d.element, max: d.max, resist: resist[d.element as ResistElement] ?? 0 }));
}

export const RESIST_LABEL: Record<ResistElement, string> = {
  physical: "Físico", fire: "Fogo", ice: "Gelo", energy: "Energia", earth: "Terra", holy: "Sagrado", death: "Morte",
  drown: "Afogamento", lifedrain: "Life drain", manadrain: "Mana drain",
};

export const resistIcon = (el: string) => `/icons/elements/${el}.webp`;

/** Item básico mostrado apagado no slot vazio (como a silhueta do cliente). */
export const SLOT_GHOST: Record<Slot, string> = {
  head: "/icons/equipment/leather-helmet.webp",
  neck: "/icons/equipment/scarf.webp",
  backpack: "/icons/equipment/backpack.webp",
  armor: "/icons/equipment/leather-armor.webp",
  weapon: "/icons/equipment/sword.webp",
  shield: "/icons/equipment/wooden-shield.webp",
  legs: "/icons/equipment/leather-legs.webp",
  feet: "/icons/equipment/leather-boots.webp",
  ring: "/icons/equipment/wedding-ring.webp",
  ammo: "/icons/equipment/arrow.webp",
};
