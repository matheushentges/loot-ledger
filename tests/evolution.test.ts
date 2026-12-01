import { describe, expect, it } from "vitest";
import { buildEvolution } from "../src/lib/evolution";
import { expForLevel } from "../src/lib/tibia-exp";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const day = (n: number) => new Date(NOW - n * 86_400_000).toISOString();

describe("buildEvolution", () => {
  it("parte do snapshot e soma o XP das hunts posteriores", () => {
    const gap = expForLevel(101) - expForLevel(100);
    const ev = buildEvolution(
      [{ taken_at: day(10), level: 100, experience: null }],
      [
        { started_at: day(5), duration_seconds: 3600, xp: Math.round(gap * 0.6), raw_xp: null },
        { started_at: day(2), duration_seconds: 3600, xp: Math.round(gap * 0.6), raw_xp: null },
      ],
      NOW,
    );
    expect(ev.current?.level).toBe(101);
    expect(ev.levelUps).toEqual([{ level: 101, t: Date.parse(day(2)) + 3_600_000 }]);
    expect(ev.points).toHaveLength(3);
    expect(ev.xp30d).toBe(2 * Math.round(gap * 0.6));
    expect(ev.daysToNext).toBeGreaterThan(0);
  });

  it("um snapshot mais novo corrige a estimativa", () => {
    const ev = buildEvolution(
      [
        { taken_at: day(10), level: 100, experience: null },
        { taken_at: day(1), level: 150, experience: null },
      ],
      [{ started_at: day(5), duration_seconds: 60, xp: 1000, raw_xp: null }],
      NOW,
    );
    expect(ev.current?.level).toBe(150);
  });

  it("ignora hunts anteriores ao primeiro snapshot e devolve vazio sem snapshot", () => {
    expect(buildEvolution([], [{ started_at: day(1), duration_seconds: 60, xp: 10, raw_xp: null }], NOW).current).toBeNull();
  });

  it("agrupa XP por semana", () => {
    const ev = buildEvolution([{ taken_at: day(60), level: 50, experience: null }], [{ started_at: day(0.5), duration_seconds: 60, xp: 500, raw_xp: null }], NOW);
    expect(ev.weekly).toHaveLength(8);
    expect(ev.weekly.at(-1)!.xp).toBe(500);
  });
});
