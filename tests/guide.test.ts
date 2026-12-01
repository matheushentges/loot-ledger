import { describe, expect, it } from "vitest";
import { confidence, parseFilters, rankSpots, recommendedLevel, type SpotStat } from "../src/lib/guide";
import type { HuntingPlace } from "../src/lib/tibiawiki";

function place(title: string, level: [number | null, number | null, number | null], exp = 3, loot = 3): HuntingPlace {
  return {
    title, url: "", revisionId: null, name: title, city: null, location: null, coords: [], vocation: null,
    level: { knights: level[0], paladins: level[1], mages: level[2] },
    skill: { knights: null, paladins: null, mages: null },
    defense: { knights: null, paladins: null, mages: null },
    exp: { label: null, stars: exp }, loot: { label: null, stars: loot }, bestLoot: [], creatures: [],
  };
}

const stat = (xp: number, profit: number, players = 5): SpotStat => ({ hunts: 10, players, median_xp_h: xp, median_profit_h: profit });

describe("recommendedLevel", () => {
  const p = place("X", [200, 150, 120]);
  it("mapeia vocações e usa o menor level para monk", () => {
    expect(recommendedLevel(p, "knight")).toBe(200);
    expect(recommendedLevel(p, "paladin")).toBe(150);
    expect(recommendedLevel(p, "druid")).toBe(120);
    expect(recommendedLevel(p, "sorcerer")).toBe(120);
    expect(recommendedLevel(p, "monk")).toBe(120);
    expect(recommendedLevel(place("Y", [null, null, null]), "monk")).toBeNull();
  });
});

describe("confidence", () => {
  it("segue as faixas combinadas", () => {
    expect(confidence(2)).toBeNull();
    expect(confidence(3)).toBe("Baixa");
    expect(confidence(5)).toBe("Média");
    expect(confidence(10)).toBe("Alta");
  });
});

describe("rankSpots", () => {
  const places = [
    place("Alto Demais", [500, 500, 500], 5, 5),
    place("Baixo Demais", [10, 10, 10], 5, 5),
    place("Bom XP", [250, 250, 250], 5, 1),
    place("Bom Loot", [250, 250, 250], 1, 5),
    place("Comunidade A", [300, 300, 300], 1, 1),
    place("Comunidade B", [280, 280, 280], 1, 1),
  ];
  const statsBySlug = new Map([
    ["comunidade-a", stat(2_000_000, 100_000)],
    ["comunidade-b", stat(1_000_000, 500_000)],
  ]);

  it("filtra por faixa de level e põe dados da comunidade primeiro", () => {
    const r = rankSpots({ vocation: "knight", level: 300, goal: "xp", places, statsBySlug });
    expect(r.map((x) => x.place.name)).toEqual(["Comunidade A", "Comunidade B", "Bom XP", "Bom Loot"]);
    expect(r[0].confidence).toBe("Média");
  });

  it("muda a ordem conforme o objetivo", () => {
    const r = rankSpots({ vocation: "knight", level: 300, goal: "lucro", places, statsBySlug });
    expect(r.map((x) => x.place.name)).toEqual(["Comunidade B", "Comunidade A", "Bom Loot", "Bom XP"]);
  });
});

describe("parseFilters", () => {
  const def = { vocation: "knight" as const, level: 150, goal: "xp" as const };
  it("lê a URL e cai no padrão quando inválido", () => {
    expect(parseFilters({ vocacao: "druid", level: "420", objetivo: "lucro" }, def)).toEqual({ vocation: "druid", level: 420, goal: "lucro" });
    expect(parseFilters({ vocacao: "hacker", level: "-1", objetivo: "x" }, def)).toEqual(def);
    expect(parseFilters({ level: ["200", "300"] }, def).level).toBe(200);
  });
});
