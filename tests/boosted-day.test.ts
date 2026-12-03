import { describe, expect, it } from "vitest";
import { gameDay } from "../src/lib/boosted-day";

describe("gameDay", () => {
  it("troca às 10:00 de Brasília (13:00 UTC)", () => {
    expect(gameDay(new Date("2026-12-03T12:59:59Z"))).toBe("2026-12-02");
    expect(gameDay(new Date("2026-12-03T13:00:00Z"))).toBe("2026-12-03");
  });
  it("à noite em Brasília (já é outro dia em UTC) continua o mesmo dia de jogo", () => {
    expect(gameDay(new Date("2026-12-04T02:30:00Z"))).toBe("2026-12-03");
  });
});
