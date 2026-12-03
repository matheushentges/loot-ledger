import { describe, expect, it } from "vitest";
import { parseMaxDamage, templateFields, toCreature } from "../scripts/tibiawiki/import-creatures.mjs";
import { getCreature, recommendedCharm, spotCreatures, spotProfile, weakestElement, type Creature } from "../src/lib/creatures";
import { getHuntingPlaces } from "../src/lib/tibiawiki";

const WIKI = `{{Infobox Creature|List={{{1|}}}
| name = Dragon Lord
| hp = 1900
| exp = 2,100
| armor = 34
| abilities = {{Ability List |{{Melee|0-230}} }}
| maxdmg = {{Max Damage|physical=230|fire=440}}
| bestiaryclass = Dragon
| isboss = no
| physicalDmgMod = 100%
| earthDmgMod = 20%
| fireDmgMod = 0%
| deathDmgMod = 100%
| energyDmgMod = 80%
| holyDmgMod = 100%
| iceDmgMod = 110%
}}`;

describe("importador de criaturas", () => {
  it("lê o Infobox Creature", () => {
    expect(templateFields(WIKI, "Infobox Creature")!.name).toBe("Dragon Lord");
    const c = toCreature("Dragon Lord", WIKI)!;
    expect(c.hp).toBe(1900);
    expect(c.exp).toBe(2100);
    expect(c.mods.ice).toBe(110);
    expect(c.mods.fire).toBe(0);
    expect(c.isBoss).toBe(false);
  });
  it("lê o dano máximo por elemento", () => {
    expect(parseMaxDamage("{{Max Damage|physical=230|fire=1,440}}")).toEqual({ physical: 230, fire: 1440 });
  });
});

const mk = (mods: Partial<Creature["mods"]>, extra: Partial<Creature> = {}): Creature => ({
  name: "X", url: "", hp: 100, exp: 50, armor: 0, maxDamage: {}, bestiaryClass: null, isBoss: false, image: null,
  mods: { physical: 100, earth: 100, fire: 100, energy: 100, ice: 100, holy: 100, death: 100, ...mods },
  ...extra,
});

describe("charm recomendado", () => {
  it("usa a maior fraqueza", () => {
    expect(recommendedCharm(getCreature("Dragon Lord")!)).toEqual({ charm: "Freeze", element: "ice", mod: 110 });
    expect(recommendedCharm(mk({ death: 120 }))?.charm).toBe("Curse");
    expect(recommendedCharm(mk({ holy: 130, death: 125 }))?.charm).toBe("Divine Wrath");
  });
  it("desempata pela ordem dos elementos", () => {
    expect(weakestElement(mk({ physical: 105, death: 105 }))?.element).toBe("physical");
  });
});

describe("perfil do spot", () => {
  it("calcula fraqueza média, dano recebido e XP por HP", () => {
    const p = spotProfile([
      mk({ ice: 120 }, { maxDamage: { fire: 300 }, hp: 100, exp: 100, bestiaryClass: "Dragon" }),
      mk({ ice: 100 }, { maxDamage: { fire: 500, physical: 100 }, hp: 200, exp: 100, bestiaryClass: "Dragon" }),
    ]);
    expect(p.bestElement).toEqual({ element: "ice", mod: 110 });
    expect(p.damageTaken[0]).toEqual({ element: "fire", max: 500 });
    expect(p.maxHit).toBe(600);
    expect(p.expPerHp).toBe(0.75);
    expect(p.bestiaryClasses).toEqual(["Dragon"]);
  });
  it("monta as criaturas de um spot real", () => {
    const amazon = getHuntingPlaces().find((h) => h.name === "Amazon Tower")!;
    expect(spotCreatures(amazon).map((c) => c.name).sort()).toEqual(["Amazon", "Valkyrie", "Witch"]);
  });
});
