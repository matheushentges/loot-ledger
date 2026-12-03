import { describe, expect, it } from "vitest";
import { diffPct, huntXp, median, spotRanking, type HuntLike } from "../src/lib/hunt-stats";

const spotA = { name: "Asura Palace", slug: "asura-palace" };
const spotB = { name: "Roshamuul Bones", slug: "roshamuul-bones" };
const hunt = (id: string, spot: HuntLike["spot"], seconds: number, xp: number, balance: number, started = "2026-12-01T10:00:00Z"): HuntLike => ({
  id,
  spot,
  duration_seconds: seconds,
  xp,
  raw_xp: Math.round(xp / 1.5),
  balance,
  started_at: started,
});

describe("median", () => {
  it("lida com par, ímpar e vazio", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("huntXp", () => {
  it("prefere o XP Gain e cai para o Raw XP", () => {
    expect(huntXp({ xp: 150, raw_xp: 100 })).toBe(150);
    expect(huntXp({ xp: null, raw_xp: 100 })).toBe(100);
    expect(huntXp({ xp: null, raw_xp: null })).toBeNull();
  });
});

describe("spotRanking", () => {
  const hunts = [
    hunt("a1", spotA, 3600, 3_000_000, 200_000, "2026-12-01T10:00:00Z"),
    hunt("a2", spotA, 3600, 5_000_000, 400_000, "2026-12-02T10:00:00Z"),
    hunt("a3", spotA, 1800, 2_000_000, 300_000, "2026-11-30T10:00:00Z"), // 600k/h de lucro: a melhor
    hunt("b1", spotB, 7200, 4_000_000, 100_000),
    hunt("curta", spotB, 600, 9_000_000, 9_000_000), // menos de 15 min: fora
    hunt("sem-spot", null, 3600, 1, 1),
  ];

  it("agrupa por spot com medianas, horas e melhor sessão", () => {
    const [a, b] = spotRanking(hunts);
    expect(a.slug).toBe("asura-palace");
    expect(a.hunts).toBe(3);
    expect(a.seconds).toBe(9000);
    expect(a.medianXpH).toBe(4_000_000);
    expect(a.medianProfitH).toBe(400_000);
    expect(a.best).toEqual({ id: "a3", profitH: 600_000 });
    expect(a.lastAt).toBe("2026-12-02T10:00:00Z");
    expect(b.hunts).toBe(1);
    expect(b.medianProfitH).toBe(50_000);
  });

  it("ordena por XP/h ou por horas", () => {
    expect(spotRanking(hunts, "xp").map((r) => r.slug)).toEqual(["asura-palace", "roshamuul-bones"]);
    expect(spotRanking(hunts, "horas").map((r) => r.slug)).toEqual(["asura-palace", "roshamuul-bones"]);
    expect(spotRanking([hunt("x", spotB, 7200, 1, 1), hunt("y", spotA, 3600, 1, 1)], "horas")[0].slug).toBe("roshamuul-bones");
  });

  it("ignora spot não detectado e sessões curtas", () => {
    expect(spotRanking([hunt("c", spotA, 899, 1, 1), hunt("d", null, 3600, 1, 1)])).toEqual([]);
  });
});

describe("diffPct", () => {
  it("calcula a variação e evita divisão por zero", () => {
    expect(diffPct(100, 150)).toBe(50);
    expect(diffPct(-100, -50)).toBe(50);
    expect(diffPct(0, 10)).toBeNull();
    expect(diffPct(null, 10)).toBeNull();
  });
});
