import { describe, expect, it } from "vitest";
import { damageEntries, majorCharm, maxHit, minorCharm, recommendedRune } from "../src/lib/charms";
import { getCreature } from "../src/lib/creatures";

const base = { physical: 100, earth: 100, fire: 100, energy: 100, ice: 100, holy: 100, death: 100 };

describe("charms", () => {
  it("Major usa a maior fraqueza (Dragon Lord -> Freeze)", () => {
    expect(majorCharm(getCreature("Dragon Lord")!).name).toBe("Freeze");
    expect(majorCharm({ mods: { ...base, holy: 120 }, maxDamage: {} }).name).toBe("Divine Wrath");
  });
  it("Major cai em Low Blow quando resiste a tudo", () => {
    const all90 = Object.fromEntries(Object.keys(base).map((k) => [k, 90])) as typeof base;
    expect(majorCharm({ mods: all90, maxDamage: {} }).name).toBe("Low Blow");
  });
  it("Minor: Void Inversion contra dreno de mana, Numb contra dano alto, senão Vampiric Embrace", () => {
    expect(minorCharm({ mods: base, maxDamage: { physical: 100, manadrain: 50 } }).name).toBe("Void Inversion");
    expect(minorCharm({ mods: base, maxDamage: { physical: 600, fire: 500 } }).name).toBe("Numb");
    expect(minorCharm({ mods: base, maxDamage: { physical: 80 } }).name).toBe("Vampiric Embrace");
  });
  it("normaliza o dano do TibiaWiki", () => {
    expect(damageEntries({ phyisical: 100, physical: 50, summons: 3 })).toEqual([["physical", 100]]);
    expect(maxHit({ maxDamage: { physical: 230, fire: 440, summons: 2 } })).toBe(670);
  });
  it("runa pelo elemento mais fraco do spot", () => {
    expect(recommendedRune({ element: "ice", mod: 110 })?.name).toBe("Avalanche");
    expect(recommendedRune({ element: "death", mod: 120 })?.area).toBe(false);
    expect(recommendedRune({ element: "holy", mod: 130 })).toBeNull();
    expect(recommendedRune({ element: "fire", mod: 100 })).toBeNull();
  });
});
