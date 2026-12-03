import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POI_TYPES, POINT_KINDS } from "../src/lib/routes";
import { coinFor, outfitFor, POI_MARKER, POINT_MARKER, TIBIA_ICON_KEYS, tibiaIcon } from "../src/lib/tibia-icons";

describe("ícones do Tibia", () => {
  it("todo arquivo do índice existe em public/", () => {
    for (const key of TIBIA_ICON_KEYS) {
      const icon = tibiaIcon(key);
      expect(existsSync(`public${icon.src}`), icon.src).toBe(true);
      if (icon.still) expect(existsSync(`public${icon.still}`), icon.still).toBe(true);
    }
  });

  it("todo tipo de ponto de interesse tem marcador e só o andar comum fica sem", () => {
    for (const t of POI_TYPES) expect(TIBIA_ICON_KEYS).toContain(POI_MARKER[t]);
    for (const k of POINT_KINDS) {
      if (k === "walk") expect(POINT_MARKER[k]).toBeNull();
      else expect(TIBIA_ICON_KEYS).toContain(POINT_MARKER[k]);
    }
  });

  it("outfit por vocação, com citizen como padrão", () => {
    expect(outfitFor("knight")).toBe("outfit.knight");
    expect(outfitFor("monk")).toBe("outfit.monk");
    expect(outfitFor(null)).toBe("outfit.none");
    expect(outfitFor("bardo")).toBe("outfit.none");
  });

  it("moeda pelo valor", () => {
    expect(coinFor(99_999)).toBe("ind.gold");
    expect(coinFor(-250_000)).toBe("ind.platinum");
    expect(coinFor(12_000_000)).toBe("ind.crystal");
  });
});
