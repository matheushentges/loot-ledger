import { describe, expect, it } from "vitest";
import { expForLevel, expFromLevelPercent, levelForExp } from "../src/lib/tibia-exp";

describe("fórmula de experiência do Tibia", () => {
  it("bate com valores conhecidos", () => {
    expect(expForLevel(1)).toBe(0);
    expect(expForLevel(2)).toBe(100);
    expect(expForLevel(8)).toBe(4200);
    expect(expForLevel(100)).toBe(15_694_800);
    expect(expForLevel(400)).toBe(1_050_779_800);
  });

  it("converte XP em level e progresso", () => {
    expect(levelForExp(4200)).toEqual({ level: 8, progress: 0 });
    expect(levelForExp(4199).level).toBe(7);
    const mid = levelForExp(expFromLevelPercent(412, 50));
    expect(mid.level).toBe(412);
    expect(mid.progress).toBeCloseTo(0.5, 2);
  });

  it("é consistente em toda a faixa de levels", () => {
    for (const L of [2, 9, 50, 150, 333, 800, 1500, 3000]) {
      expect(levelForExp(expForLevel(L)).level).toBe(L);
      expect(levelForExp(expForLevel(L + 1) - 1).level).toBe(L);
    }
  });
});
