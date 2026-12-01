import { describe, expect, it } from "vitest";
import { cleanWiki, parseCoords, parseCreatures, parseInfobox } from "../scripts/tibiawiki/import-hunting-places.mjs";
import { recommendedFor } from "../src/lib/tibiawiki";

const PAGE = `{{Infobox Hunt
| name = Amazon Tower
| city = Carlin
| location = North of Carlin, {{Mapper Coords|126.99|123.157|7|3|text=here}}.
| lvlknights = 15
| expstar = 3
| bestloot = [[Witch Hat]]
}}
== Creatures ==
=== Ground Floor ===
{{CreatureList|type=List/Sorted
 |Amazon
}}
=== Third floor ===
{{CreatureList|type=List/Sorted
 |Amazon
 |Valkyrie
}}`;

describe("importador do TibiaWiki", () => {
  it("lê os campos do Infobox Hunt", () => {
    const ib = parseInfobox(PAGE)!;
    expect(ib.fields.name).toBe("Amazon Tower");
    expect(ib.fields.lvlknights).toBe("15");
  });

  it("converte Mapper Coords para x, y, z", () => {
    expect(parseCoords("{{Mapper Coords|126.99|123.157|7|3|text=here}}")).toEqual([{ x: 32355, y: 31645, z: 7 }]);
  });

  it("limpa links e templates do wikitexto", () => {
    expect(cleanWiki("[[Witch Hat]]")).toBe("Witch Hat");
    expect(cleanWiki("North of Carlin, {{Mapper Coords|1.2|3.4|7|3|text=here}}.")).toBe("North of Carlin, here.");
  });

  it("extrai criaturas por andar", () => {
    const ib = parseInfobox(PAGE)!;
    expect(parseCreatures(PAGE, ib.end)).toEqual([
      { section: "Ground Floor", creatures: ["Amazon"] },
      { section: "Third floor", creatures: ["Amazon", "Valkyrie"] },
    ]);
  });
});

describe("recomendações", () => {
  it("só devolve spots com level recomendado até o informado, do maior para o menor", () => {
    const list = recommendedFor("knights", 100, 10);
    expect(list.length).toBeGreaterThan(0);
    for (const p of list) expect(p.level.knights).toBeLessThanOrEqual(100);
    const levels = list.map((p) => p.level.knights ?? 0);
    expect([...levels].sort((a, b) => b - a)).toEqual(levels);
  });
});
