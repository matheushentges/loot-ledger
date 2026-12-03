import { describe, expect, it } from "vitest";
import { recommendImbuements } from "../src/lib/imbuements";

describe("recommendImbuements", () => {
  it("sugere dano na fraqueza e proteção contra o dano recebido", () => {
    const list = recommendImbuements({
      bestElement: { element: "ice", mod: 115 },
      damageTaken: [{ element: "fire", max: 900 }, { element: "physical", max: 500 }, { element: "death", max: 300 }],
    });
    const names = list.map((i) => i.name);
    expect(names[0]).toBe("Frost");
    expect(names).toContain("Strike");
    expect(names).toContain("Dragon Hide");
    expect(names).toContain("Lich Shroud");
    expect(names).not.toContain("physical");
  });

  it("não inventa imbuement de dano quando não há fraqueza ou o elemento não tem um", () => {
    const neutro = recommendImbuements({ bestElement: { element: "fire", mod: 100 }, damageTaken: [] }).map((i) => i.name);
    expect(neutro).toEqual(["Strike", "Vampirism", "Void"]);
    const sagrado = recommendImbuements({ bestElement: { element: "holy", mod: 120 }, damageTaken: [] }).map((i) => i.name);
    expect(sagrado[0]).toBe("Strike");
  });
});
