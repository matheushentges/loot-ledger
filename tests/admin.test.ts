import { describe, expect, it } from "vitest";
import { isRecentLogin, RECENT_LOGIN_MS } from "../src/lib/admin-rules";

describe("isRecentLogin", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  it("aceita login de menos de 24 h", () => {
    expect(isRecentLogin("2026-12-05T01:00:00Z", now)).toBe(true);
  });
  it("recusa login antigo, ausente ou inválido", () => {
    expect(isRecentLogin(new Date(now - RECENT_LOGIN_MS - 1000).toISOString(), now)).toBe(false);
    expect(isRecentLogin(null, now)).toBe(false);
    expect(isRecentLogin("ontem", now)).toBe(false);
  });
  it("recusa data no futuro", () => {
    expect(isRecentLogin("2026-12-06T12:00:00Z", now)).toBe(false);
  });
});
