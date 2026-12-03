import { describe, expect, it } from "vitest";
import { filterCommunity, worldsOf, type CommunityCharacter } from "../src/lib/community-filter";

const c = (o: Partial<CommunityCharacter> & { name: string }): CommunityCharacter => ({
  id: o.name, vocation: null, level: null, world: null, hunts: null, hours: null, median_xp_h: null, median_profit_h: null, ...o,
});
const list = [
  c({ name: "Álvaro", vocation: "knight", level: 300, world: "Ravendawn", median_xp_h: 2_000_000, median_profit_h: 50_000 }),
  c({ name: "Bia", vocation: "druid", level: 500, world: "Aurera", median_xp_h: 3_000_000, median_profit_h: -10_000 }),
  c({ name: "Caio", vocation: "knight", level: 800, world: "Ravendawn" }),
  c({ name: "Duda", vocation: "paladin", level: 150, world: null, median_xp_h: 900_000, median_profit_h: 120_000 }),
];
const names = (l: CommunityCharacter[]) => l.map((x) => x.name);

describe("filterCommunity", () => {
  it("ordena por XP/h e deixa quem não compartilha no fim", () => {
    expect(names(filterCommunity(list, { sort: "xp" }))).toEqual(["Bia", "Álvaro", "Duda", "Caio"]);
  });
  it("ordena por lucro/h (negativo antes de sem dados) e por level", () => {
    expect(names(filterCommunity(list, { sort: "lucro" }))).toEqual(["Duda", "Álvaro", "Bia", "Caio"]);
    expect(names(filterCommunity(list, { sort: "level" }))).toEqual(["Caio", "Bia", "Álvaro", "Duda"]);
  });
  it("filtra por nome sem acento, vocação, mundo e faixa de level", () => {
    expect(names(filterCommunity(list, { sort: "xp", q: "alva" }))).toEqual(["Álvaro"]);
    expect(names(filterCommunity(list, { sort: "level", vocation: "knight" }))).toEqual(["Caio", "Álvaro"]);
    expect(names(filterCommunity(list, { sort: "level", world: "Ravendawn", levelMax: 500 }))).toEqual(["Álvaro"]);
    expect(names(filterCommunity(list, { sort: "level", levelMin: 400 }))).toEqual(["Caio", "Bia"]);
  });
  it("lista os mundos presentes", () => {
    expect(worldsOf(list)).toEqual(["Aurera", "Ravendawn"]);
  });
});
