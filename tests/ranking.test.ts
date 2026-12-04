import { describe, expect, it } from "vitest";
import { currentMonth, monthEndLabel, monthLabel, parseMonth, shiftMonth, toRanking } from "../src/lib/ranking";

const NOW = new Date("2027-03-15T12:00:00Z");

describe("currentMonth", () => {
  it("usa o fuso de Brasília na virada do mês", () => {
    // 01/04 01:00 UTC ainda é 31/03 22:00 em Brasília.
    expect(currentMonth(new Date("2027-04-01T01:00:00Z"))).toBe("2027-03");
    expect(currentMonth(new Date("2027-04-01T03:30:00Z"))).toBe("2027-04");
  });
});

describe("parseMonth", () => {
  it("aceita um mês válido no passado", () => {
    expect(parseMonth("2027-01", NOW)).toBe("2027-01");
  });
  it("cai no mês vigente com valor inválido, futuro ou antes do início", () => {
    expect(parseMonth(undefined, NOW)).toBe("2027-03");
    expect(parseMonth("2027-13", NOW)).toBe("2027-03");
    expect(parseMonth("abc", NOW)).toBe("2027-03");
    expect(parseMonth(["2027-01"], NOW)).toBe("2027-03");
    expect(parseMonth("2027-04", NOW)).toBe("2027-03");
    expect(parseMonth("2026-11", NOW)).toBe("2027-03");
  });
});

describe("shiftMonth", () => {
  it("atravessa a virada do ano", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2027-05", -1)).toBe("2027-04");
  });
});

describe("rótulos", () => {
  it("formata o mês e o último dia", () => {
    expect(monthLabel("2026-12")).toBe("dezembro de 2026");
    expect(monthEndLabel("2027-02")).toBe("28/02");
    expect(monthEndLabel("2028-02")).toBe("29/02");
  });
});

describe("toRanking", () => {
  it("separa XP e profit, ordena pela posição e ignora lixo", () => {
    const r = toRanking([
      { metric: "xp", position: 2, character_id: null, name: "B", vocation: "knight", world: "Antica", total: "500" },
      { metric: "xp", position: 1, character_id: "c1", name: "A", vocation: null, world: null, total: 900 },
      { metric: "profit", position: 1, character_id: null, name: "C", vocation: "druid", world: null, total: 10 },
      { metric: "outro", position: 1, name: "X", total: 1 },
      { metric: "xp", position: 4, name: "Y", total: 1 },
    ]);
    expect(r.xp.map((e) => [e.position, e.name, e.total, e.characterId])).toEqual([
      [1, "A", 900, "c1"],
      [2, "B", 500, null],
    ]);
    expect(r.profit).toHaveLength(1);
  });
});
