import { describe, expect, it } from "vitest";
import { extractHunt, toRecord } from "../scripts/routes/import-tibiadozero.mjs";
import { matchSpot, toPoints } from "../scripts/routes/tibiadozero-to-sql.mjs";
import { getHuntingPlaces } from "../src/lib/tibiawiki";

describe("importação do TibiaDoZero", () => {
  it("extrai a hunt do payload pelo slug", () => {
    const hunt = { name: "Teste", slug: "Teste-EK", vocations: ["EK"], level: 100, creatures: [{ name: "Demon" }], route: { waypoints: [{ x: 1, y: 2, floor: 7, type: "marker", label: "Start" }] } };
    const payload = `1:["x",{"name":"Outra","slug":"Outra"}]\n2:{"data":${JSON.stringify(hunt)}}`;
    const r = toRecord(extractHunt(payload, "Teste-EK"));
    expect(r.creatures).toEqual(["Demon"]);
    expect(r.waypoints).toEqual([{ x: 1, y: 2, z: 7, type: "marker", label: "Start" }]);
    expect(extractHunt(payload, "Nao-Existe")).toBeNull();
  });
  it("troca de andar vira escada", () => {
    const pts = toPoints([
      { x: 1, y: 1, z: 7, type: "path" },
      { x: 2, y: 1, z: 8, type: "path", label: "Start" },
      { x: 3, y: 1, z: 7, type: "path" },
    ]);
    expect(pts.map((p: { kind: string }) => p.kind)).toEqual(["stairs_down", "stairs_up", "walk"]);
    expect(pts[1].note).toBe("Início");
    expect(toPoints([{ x: 1, y: 1, z: 7, type: "marker" }])[0].note).toBe("Parada");
  });
  it("liga a hunt ao spot pelo nome ou pelas criaturas", () => {
    const places = getHuntingPlaces();
    expect(matchSpot({ name: "Abandoned Sewers", creatures: [], center: null }, places)?.title).toBe("Abandoned Sewers");
    expect(matchSpot({ name: "Esgoto", creatures: ["Demon", "Grim Reaper", "Metal Gargoyle"], center: { x: 33392, y: 32086, z: 10 } }, places)?.title).toBe("Abandoned Sewers");
    expect(matchSpot({ name: "Nada", creatures: ["Rat"], center: null }, places)).toBeNull();
  });
});
