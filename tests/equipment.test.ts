import { describe, expect, it } from "vitest";
import { cleanSetItems, equipBlock, protectionNotes, sumResist, totalArmor, type EquipItem } from "../src/lib/equipment";
import { parseResist, parseVocations } from "../scripts/tibiawiki/import-equipment.mjs";

const helmet: EquipItem = { n: "Helmet", i: "/h.webp", a: 8, r: { fire: 6, physical: 2 } };
const bow: EquipItem = { n: "Bow", i: "/b.webp", h2: 1, v: ["paladin"], l: 100 };
const shield: EquipItem = { n: "Shield", i: "/s.webp", a: 5, r: { fire: 4 } };

describe("sets de equipamento", () => {
  it("soma resistências e ignora escudo com arma de duas mãos", () => {
    expect(sumResist({ head: helmet, shield })).toEqual({ fire: 10, physical: 2 });
    expect(sumResist({ head: helmet, shield, weapon: bow })).toEqual({ fire: 6, physical: 2 });
    expect(totalArmor({ head: helmet, shield })).toBe(13);
    expect(totalArmor({ head: helmet, shield, weapon: bow })).toBe(8);
  });

  it("bloqueia item de outra vocação ou acima do level", () => {
    expect(equipBlock(bow, "knight", 200)).toBe("outra vocação");
    expect(equipBlock(bow, "paladin", 50)).toBe("level 100");
    expect(equipBlock(bow, "paladin", 100)).toBeNull();
    expect(equipBlock(helmet, "knight", 1)).toBeNull();
  });

  it("valida os itens do formulário", () => {
    const exists = (_slot: string, name: string) => name === "Helmet";
    expect(cleanSetItems({ head: "Helmet", legs: "" }, exists)).toEqual({ head: "Helmet" });
    expect(cleanSetItems({ head: "Nada" }, exists)).toBeNull();
    expect(cleanSetItems({ hat: "Helmet" }, exists)).toBeNull();
    expect(cleanSetItems(["Helmet"], exists)).toBeNull();
  });

  it("compara o dano do spot com a proteção do set", () => {
    const notes = protectionNotes(
      [
        { element: "physical", max: 900 },
        { element: "fire", max: 500 },
        { element: "death", max: 400 },
        { element: "ice", max: 300 },
        { element: "earth", max: 100 },
      ],
      { fire: 10 },
    );
    expect(notes).toEqual([
      { element: "fire", max: 500, resist: 10 },
      { element: "death", max: 400, resist: 0 },
      { element: "ice", max: 300, resist: 0 },
    ]);
  });
});

describe("importação do TibiaWiki", () => {
  it("lê resistências do infobox", () => {
    expect(parseResist("physical +3%, fire +10%")).toEqual({ physical: 3, fire: 10 });
    expect(parseResist("energy -5%, life drain +2%")).toEqual({ energy: -5, lifedrain: 2 });
  });

  it("lê vocações", () => {
    expect(parseVocations("knights and paladins")).toEqual(["knight", "paladin"]);
    expect(parseVocations("")).toEqual([]);
  });
});
