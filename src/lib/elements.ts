// Elementos e charms do Tibia (módulo leve, seguro para o navegador).
export const ELEMENTS = ["physical", "earth", "fire", "energy", "ice", "holy", "death"] as const;
export type Element = (typeof ELEMENTS)[number];

export const ELEMENT_LABEL: Record<Element, string> = {
  physical: "Físico", earth: "Terra", fire: "Fogo", energy: "Energia", ice: "Gelo", holy: "Sagrado", death: "Morte",
};
export const ELEMENT_COLOR: Record<Element, string> = {
  physical: "#CBD5E1", earth: "#4ADE80", fire: "#F97316", energy: "#C084FC", ice: "#7DD3FC", holy: "#FDE047", death: "#94A3B8",
};
/** Charm de dano de cada elemento no Tibia. */
export const CHARM_BY_ELEMENT: Record<Element, string> = {
  physical: "Wound", earth: "Poison", fire: "Enflame", energy: "Zap", ice: "Freeze", holy: "Divine Wrath", death: "Curse",
};
/** Ícone oficial de cada elemento (public/icons/elements, baixado do TibiaWiki). */
export const ELEMENT_ICON: Record<Element, string> = Object.fromEntries(
  ELEMENTS.map((e) => [e, `/icons/elements/${e}.webp`]),
) as Record<Element, string>;
