import { describe, expect, it } from "vitest";
import { formatCompact, formatDuration, normalizeForHash, parseHuntLog, perHour } from "../src/lib/hunt-parser";

// Exemplo montado no formato padrão do Hunt Analyser do Tibia.
// TODO: substituir/ampliar com logs reais do RubinOT assim que disponíveis.
const SAMPLE = `Session data: From 2025-11-28, 21:04:12 to 2025-11-28, 23:18:40
Session: 02:14h
Raw XP Gain: 4,120,000
XP Gain: 4,325,000
Raw XP/h: 1,840,000
XP/h: 1,931,000
Loot: 1,512,400
Supplies: 534,400
Balance: 978,000
Damage: 3,240,100
Damage/h: 1,447,000
Healing: 2,118,000
Healing/h: 946,000
Killed Monsters:
  1420x dragon lord
  1180x frost dragon
Looted Items:
  12x a dragon ham
  3x a royal helmet
  1x an assassin star`;

describe("parseHuntLog", () => {
  it("lê o Hunt Analyser completo", () => {
    const r = parseHuntLog(SAMPLE);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.hunt.startLocal).toBe("2025-11-28T21:04:12");
    expect(r.hunt.durationSeconds).toBe(2 * 3600 + 14 * 60 + 28);
    expect(r.hunt.rawXp).toBe(4_120_000);
    expect(r.hunt.xp).toBe(4_325_000);
    expect(r.hunt.loot).toBe(1_512_400);
    expect(r.hunt.balance).toBe(978_000);
    expect(r.hunt.monsters).toEqual([
      { name: "dragon lord", count: 1420 },
      { name: "frost dragon", count: 1180 },
    ]);
    expect(r.hunt.items[0]).toEqual({ name: "dragon ham", count: 12 });
    expect(r.hunt.items.find((i) => i.name === "assassin star")?.count).toBe(1);
    expect(r.warnings).toEqual([]);
  });

  it("aceita balance negativo e separador com ponto", () => {
    const r = parseHuntLog("Session: 01:00h\nRaw XP Gain: 1.000.000\nLoot: 100.000\nSupplies: 250.000\nBalance: -150.000");
    expect(r.ok && r.hunt.balance).toBe(-150_000);
    expect(r.ok && r.hunt.rawXp).toBe(1_000_000);
    expect(r.ok && r.hunt.durationSeconds).toBe(3600);
  });

  it("calcula balance quando falta a linha", () => {
    const r = parseHuntLog("Session: 00:30h\nLoot: 300,000\nSupplies: 100,000");
    expect(r.ok && r.hunt.balance).toBe(200_000);
    expect(r.ok && r.warnings.some((w) => w.includes("Balance"))).toBe(true);
  });

  it("recusa texto vazio, sem duração ou formato desconhecido", () => {
    expect(parseHuntLog("").ok).toBe(false);
    expect(parseHuntLog("Raw XP Gain: 10").ok).toBe(false);
    expect(parseHuntLog("Session: 01:00h\nqualquer coisa").ok).toBe(false);
  });

  it("recusa sessões maiores que 24h e XP/h absurdo", () => {
    const longa = parseHuntLog("Session: 25:00h\nRaw XP Gain: 1,000");
    expect(longa.ok).toBe(false);
    if (!longa.ok) expect(longa.error).toMatch(/24h/);
    const absurdo = parseHuntLog("Session: 01:00h\nRaw XP Gain: 500,000,000");
    expect(absurdo.ok).toBe(false);
    if (!absurdo.ok) expect(absurdo.error).toMatch(/100M/);
  });

  it("identifica o Party Hunt Analyser e explica", () => {
    const r = parseHuntLog("Session data: From 2025-11-28, 21:04:12 to 2025-11-28, 22:04:12\nSession: 01:00h\nLoot Type: Market\nLoot: 10");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Party/);
  });

  it("soma monstros repetidos e ignora artigos", () => {
    const r = parseHuntLog("Session: 01:00h\nRaw XP Gain: 10\nKilled Monsters:\n  2x a dragon\n  3x dragon");
    expect(r.ok && r.hunt.monsters).toEqual([{ name: "dragon", count: 5 }]);
  });
});

describe("utilitários", () => {
  it("normaliza para hash ignorando espaços e CRLF", () => {
    expect(normalizeForHash("a  \r\n\r\n  b")).toBe(normalizeForHash("a\nb"));
  });
  it("calcula por hora e formata", () => {
    expect(perHour(1_000_000, 1800)).toBe(2_000_000);
    expect(formatCompact(1_840_000)).toBe("1.84M");
    expect(formatCompact(438_000)).toBe("438k");
    expect(formatCompact(-150_000)).toBe("-150k");
    expect(formatDuration(8068)).toBe("2h 14m");
  });
});
