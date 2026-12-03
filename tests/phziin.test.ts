import { describe, expect, it } from "vitest";
import { toPoints } from "../scripts/routes/phziin-to-sql.mjs";

type P = { x: number; y: number; z: number; kind: string; note: string | null };

describe("importação do phziin", () => {
  it("junta os trechos por andar e marca escadas e teleportes", () => {
    const pts: P[] = toPoints({
      paths: [
        { floor: 7, points: [[0, 0], [5, 0]] },
        { floor: 8, points: [[5, 0], [10, 0]] },
        { floor: 8, points: [[40, 40], [45, 40]] },
      ],
      markers: [],
    });
    expect(pts.map((p) => p.kind)).toEqual(["walk", "stairs_down", "walk", "teleport", "walk", "walk"]);
    expect(pts.map((p) => p.z)).toEqual([7, 7, 8, 8, 8, 8]);
  });
  it("marcadores viram notas; escadas não", () => {
    const pts: P[] = toPoints({
      paths: [{ floor: 10, points: [[0, 0], [10, 0], [20, 0]] }],
      markers: [
        { x: 0, y: 0, z: 10, icon: "star" },
        { x: 19, y: 1, z: 10, icon: "crossmark" },
        { x: 10, y: 0, z: 10, icon: "down" },
      ],
    });
    expect(pts.map((p) => p.note)).toEqual(["Início", null, "Parada"]);
  });
});
