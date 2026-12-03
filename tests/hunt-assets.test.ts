import { describe, expect, it } from "vitest";
import { damageIcon, imbuementIcon, itemIcon } from "../src/lib/hunt-assets";
import { getHuntingPlaces } from "../src/lib/tibiawiki";

describe("assets do TibiaWiki", () => {
  it("tem ícone para todos os imbuements recomendados e elementos", () => {
    for (const n of ["Scorch", "Frost", "Electrify", "Venom", "Reap", "Strike", "Vampirism", "Void", "Dragon Hide", "Quara Scale", "Cloud Fabric", "Snake Skin", "Lich Shroud", "Demon Presence"]) {
      expect(imbuementIcon(n)).toMatch(/^\/icons\/imbuements\/.+\.webp$/);
    }
    for (const e of ["physical", "fire", "ice", "energy", "earth", "holy", "death", "lifedrain", "manadrain", "drown"]) {
      expect(damageIcon(e)).toBe(`/icons/elements/${e}.webp`);
    }
  });
  it("tem ícone para todos os itens de queda valiosa", () => {
    const missing = getHuntingPlaces().flatMap((p) => p.bestLoot).filter((l) => !itemIcon(l));
    expect(missing).toEqual([]);
  });
});
