import { describe, expect, it } from "vitest";
import { fallbackAreaRune } from "../src/lib/charms";
import { supplyIcon } from "../src/lib/hunt-assets";
import { autoSupplies } from "../src/lib/supplies";

describe("autoSupplies", () => {
  it("escolhe a poção pelo level de cada vocação", () => {
    expect(autoSupplies({ knights: 250, paladins: 150, mages: 100 }, "Avalanche")).toEqual([
      "Great Mana Potion (magos)",
      "Ultimate Spirit Potion (paladinos)",
      "Supreme Health Potion (knights)",
      "Strong Mana Potion (knights)",
      "Avalanche Rune",
    ]);
  });
  it("level baixo usa as poções básicas e pula vocação sem level", () => {
    expect(autoSupplies({ knights: 20, paladins: null, mages: 30 }, null)).toEqual([
      "Mana Potion (magos)",
      "Health Potion (knights)",
      "Mana Potion (knights)",
    ]);
  });
  it("toda linha sugerida tem ícone", () => {
    for (const l of autoSupplies({ knights: 60, paladins: 90, mages: 140 }, "Great Fireball")) expect(supplyIcon(l)).not.toBeNull();
  });
});

describe("fallbackAreaRune", () => {
  it("pega a runa de área com menos resistência", () => {
    expect(fallbackAreaRune({ fire: 80, ice: 100, energy: 90, earth: 70, physical: 100 }).name).toBe("Avalanche");
  });
  it("sem dados, Great Fireball", () => {
    expect(fallbackAreaRune({}).name).toBe("Great Fireball");
  });
});

describe("supplyIcon", () => {
  it("reconhece trinket, runa sem a palavra Rune e quantidade", () => {
    expect(supplyIcon("Trinket: Moon Mirror")).toBe("/icons/supplies/moon-mirror.webp");
    expect(supplyIcon("Avalanche")).toBe("/icons/supplies/avalanche-rune.webp");
    expect(supplyIcon("100x Great Mana Potion")).toBe("/icons/supplies/great-mana-potion.webp");
  });
});

import { autoSupplyGroups } from "../src/lib/supplies";
import { splitRouteSupplies } from "../src/lib/spot-kits";

describe("autoSupplyGroups", () => {
  it("separa por vocação", () => {
    expect(autoSupplyGroups({ knights: 250, paladins: 150, mages: 100 }, "Avalanche")).toEqual([
      { voc: "EK", items: ["Supreme Health Potion", "Strong Mana Potion"] },
      { voc: "RP", items: ["Ultimate Spirit Potion", "Avalanche Rune"] },
      { voc: "MS", items: ["Great Mana Potion", "Avalanche Rune"] },
      { voc: "ED", items: ["Great Mana Potion", "Avalanche Rune"] },
    ]);
  });
});

describe("splitRouteSupplies", () => {
  it("tira os trinkets da lista", () => {
    expect(splitRouteSupplies("Great Mana Potion\nTrinket: Moon Mirror, Avalanche Rune")).toEqual({
      supplies: ["Great Mana Potion", "Avalanche Rune"],
      trinkets: ["Moon Mirror"],
    });
  });
});
