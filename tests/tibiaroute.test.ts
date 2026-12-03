import { describe, expect, it } from "vitest";
import { decodeInts, decodeRoute, slimPath } from "../scripts/routes/import-tibiaroute.mjs";
import { geoMatch } from "../scripts/routes/geo-match.mjs";

describe("importação do TibiaRoute", () => {
  it("decodifica um marcador (x, y, z)", () => {
    // Início do caminho de Grounds of Undeath: depot de Roshamuul, conferido com o phziin.
    expect(decodeInts("Aaa6lfQ4LlQ=")).toEqual([33214, 32453, 7]);
    expect(decodeInts("AYC0ld45LkY=")).toEqual([33325, 32400, 14]);
  });

  it("decodifica um trecho como ponto inicial + deslocamentos", () => {
    expect(decodeRoute("AbS7leg5LlI8kXXDLA==")).toEqual([
      [33271, 32395],
      [33275, 32395],
      [33275, 32389],
      [33275, 32388],
    ]);
  });

  it("recusa versão desconhecida", () => {
    expect(() => decodeInts("AqY=")).toThrow(/versão/);
  });

  it("converte o trajeto para o formato do phziin, sem marcadores apagados", () => {
    const p = slimPath({
      paths: [{ floor: 8, _routes: "AbS7leg5LlI8kXXDLA==" }],
      markers: [
        { icon: "star", isDeleted: false, _pos: "Aaa6lfQ4LlQ=" },
        { icon: "cross", isDeleted: true, _pos: "AYC0ld45LkY=" },
      ],
    });
    expect(p?.paths[0]).toEqual({ floor: 8, points: [[33271, 32395], [33275, 32395], [33275, 32389], [33275, 32388]] });
    expect(p?.markers).toEqual([{ x: 33214, y: 32453, z: 7, icon: "star" }]);
  });
});

describe("ligação de rota a spot pela posição", () => {
  const places = [
    { title: "Perto", coords: [{ x: 100, y: 100, z: 7 }], creatures: [{ creatures: ["Rotworm"] }] },
    { title: "Longe", coords: [{ x: 500, y: 500, z: 7 }], creatures: [{ creatures: ["Rotworm"] }] },
    { title: "Outro bicho", coords: [{ x: 101, y: 101, z: 7 }], creatures: [{ creatures: ["Dragon"] }] },
  ];
  it("escolhe o spot próximo com criatura em comum", () => {
    expect(geoMatch([[110, 110]], ["Rotworm"], places)?.title).toBe("Perto");
  });
  it("não liga quando nada está perto", () => {
    expect(geoMatch([[300, 300]], ["Rotworm"], places)).toBeNull();
  });
});
