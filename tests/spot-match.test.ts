import { describe, expect, it } from "vitest";
import { guessSpot, spotSlug } from "../src/lib/spot-match";

describe("spotSlug", () => {
  it("segue a mesma regra do seed SQL", () => {
    expect(spotSlug("Ab'Dendriel Elf Cave")).toBe("ab-dendriel-elf-cave");
    expect(spotSlug("Amazon Tower")).toBe("amazon-tower");
  });
});

describe("guessSpot", () => {
  it("detecta o spot quando os monstros batem com as criaturas do TibiaWiki", () => {
    const g = guessSpot([
      { name: "amazon", count: 120 },
      { name: "valkyrie", count: 40 },
      { name: "witch", count: 10 },
    ]);
    expect(g?.name).toBe("Amazon Tower");
    expect(g!.score).toBeGreaterThanOrEqual(0.6);
  });

  it("não chuta quando a cobertura é baixa ou não há monstros", () => {
    expect(guessSpot([])).toBeNull();
    expect(guessSpot([{ name: "monstro inexistente xyz", count: 100 }])).toBeNull();
  });
});
