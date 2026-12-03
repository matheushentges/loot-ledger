// Imbuements recomendados para um spot, a partir da fraqueza média das criaturas e do dano recebido.
import type { Element } from "./elements";

/** Quantos itens costumam levar o imbuement (padrão mais comum nas hunts: Vampirism e Void 2x, o resto 1x). */
export type Imbuement = { name: string; count: number; effect: string; slot: "arma" | "armadura" | "elmo" | "qualquer"; reason: string };

/** Imbuement de dano elemental na arma (não existe para físico nem sagrado). */
const DAMAGE: Partial<Record<Element, string>> = { fire: "Scorch", ice: "Frost", energy: "Electrify", earth: "Venom", death: "Reap" };
/** Imbuement de proteção elemental na armadura. */
const PROTECTION: Partial<Record<Element, string>> = {
  fire: "Dragon Hide", ice: "Quara Scale", energy: "Cloud Fabric", earth: "Snake Skin", death: "Lich Shroud", holy: "Demon Presence",
};
const LABEL: Record<Element, string> = {
  physical: "físico", earth: "terra", fire: "fogo", energy: "energia", ice: "gelo", holy: "sagrado", death: "morte",
};

type ProfileLike = {
  bestElement: { element: Element; mod: number } | null;
  damageTaken: { element: string; max: number }[];
};

export function recommendImbuements(profile: ProfileLike): Imbuement[] {
  const out: Imbuement[] = [];
  const best = profile.bestElement;
  if (best && best.mod > 100 && DAMAGE[best.element]) {
    out.push({
      name: DAMAGE[best.element]!,
      count: 1,
      effect: `dano de ${LABEL[best.element]}`,
      slot: "arma",
      reason: `criaturas recebem ${best.mod}% de dano de ${LABEL[best.element]} (média)`,
    });
  }
  out.push({ name: "Strike", count: 1, effect: "chance de crítico", slot: "arma", reason: "aumenta o dano em qualquer hunt" });
  out.push({ name: "Vampirism", count: 2, effect: "roubo de vida", slot: "qualquer", reason: "sustentação de vida" });
  out.push({ name: "Void", count: 2, effect: "roubo de mana", slot: "qualquer", reason: "economia de mana potions" });

  const elemental = profile.damageTaken.filter((d) => d.element !== "physical" && PROTECTION[d.element as Element]);
  for (const d of elemental.slice(0, 2)) {
    const el = d.element as Element;
    out.push({
      name: PROTECTION[el]!,
      count: 1,
      effect: `proteção contra ${LABEL[el]}`,
      slot: "armadura",
      reason: `dano máximo de ${LABEL[el]} no spot: ${d.max.toLocaleString("pt-BR")}`,
    });
  }
  return out;
}
