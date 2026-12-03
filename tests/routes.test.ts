import { describe, expect, it } from "vitest";
import { floorUrl, floorsUsed, formatLevelRange, mainFloor, fromLatLng, inBounds, MAP_BOUNDS, parseRoutePayload, toLatLng } from "../src/lib/routes";

describe("coordenadas", () => {
  it("converte ida e volta entre jogo e mapa", () => {
    const [lat, lng] = toLatLng(32355, 31645);
    expect([lat, lng]).toEqual([-(31645 - MAP_BOUNDS.yMin), 32355 - MAP_BOUNDS.xMin]);
    expect(fromLatLng(lat - 0.5, lng + 0.5)).toEqual({ x: 32355, y: 31645 });
  });
  it("valida limites do mapa", () => {
    expect(inBounds(32355, 31645, 7)).toBe(true);
    expect(inBounds(31743, 31645, 7)).toBe(false);
    expect(inBounds(32355, 31645, 16)).toBe(false);
    expect(inBounds(32355.5, 31645, 7)).toBe(false);
  });
  it("monta a URL do andar", () => {
    expect(floorUrl(7)).toBe("https://tibiamaps.github.io/tibia-map-data/floor-07-map.png");
    expect(floorUrl(12)).toMatch(/floor-12-map\.png$/);
  });
});

describe("parseRoutePayload", () => {
  const ok = JSON.stringify([
    { x: 32355, y: 31645, z: 7, kind: "walk" },
    { x: 32360, y: 31650, z: 7, kind: "stairs_down", note: "  desce aqui  " },
  ]);
  it("aceita um trajeto válido e limpa textos", () => {
    const r = parseRoutePayload(ok, JSON.stringify([{ x: 32358, y: 31648, z: 8, type: "respawn", label: "Amazons" }]));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.points[1].note).toBe("desce aqui");
      expect(r.value.pois[0].type).toBe("respawn");
    }
  });
  it("recusa entradas inválidas", () => {
    expect(parseRoutePayload("[]", "[]").ok).toBe(false);
    expect(parseRoutePayload("não é json", "[]").ok).toBe(false);
    expect(parseRoutePayload(JSON.stringify([{ x: 1, y: 1, z: 7, kind: "walk" }, { x: 2, y: 2, z: 7, kind: "walk" }]), "[]").ok).toBe(false);
    expect(parseRoutePayload(ok.replace("stairs_down", "voar"), "[]").ok).toBe(false);
    expect(parseRoutePayload(ok, JSON.stringify([{ x: 32358, y: 31648, z: 7, type: "<script>" }])).ok).toBe(false);
  });
});

describe("floorsUsed e mainFloor", () => {
  const P = (x: number, y: number, z: number) => ({ x, y, z });
  it("lista andares com o andar principal primeiro", () => {
    expect(floorsUsed([P(0, 0, 7), P(1, 0, 8), P(0, 0, 7)], [{ z: 9 }])).toEqual([7, 8, 9]);
    // entrada no térreo, circuito longo no andar 8
    const route = [P(0, 0, 7), P(2, 0, 7), P(2, 0, 8), P(30, 0, 8), P(30, 30, 8), P(2, 0, 8), P(2, 0, 7)];
    expect(floorsUsed(route)).toEqual([8, 7]);
  });
  it("andar principal é o de maior trajeto", () => {
    expect(mainFloor([P(0, 0, 7), P(1, 0, 7), P(1, 0, 10), P(40, 0, 10)])).toBe(10);
    expect(mainFloor([P(0, 0, 7)])).toBe(7);
    expect(mainFloor([])).toBeNull();
  });
});

describe("formatLevelRange", () => {
  it("formata faixas de level", () => {
    expect(formatLevelRange(90, null)).toBe("90+");
    expect(formatLevelRange(null, 200)).toBe("até 200");
    expect(formatLevelRange(90, 200)).toBe("90–200");
    expect(formatLevelRange(100, 100)).toBe("100");
    expect(formatLevelRange(null, null)).toBeNull();
  });
});
