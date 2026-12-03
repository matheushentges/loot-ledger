import { describe, expect, it } from "vitest";
import { safeNext } from "../src/lib/safe-next";

const SITE = "https://loot-ledger-mu.vercel.app";

describe("safeNext", () => {
  it("mantém caminhos internos com query e hash", () => {
    expect(safeNext("/rotas/abc?aba=mapa#trajeto")).toBe("/rotas/abc?aba=mapa#trajeto");
    expect(safeNext("/hunts?modo=recomendadas")).toBe("/hunts?modo=recomendadas");
  });

  it("usa o fallback sem next ou com URL absoluta", () => {
    expect(safeNext(null)).toBe("/dashboard");
    expect(safeNext("")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext("evil.com", "/")).toBe("/");
  });

  it("bloqueia os desvios conhecidos de open redirect", () => {
    const bs = String.fromCharCode(92);
    for (const attack of ["//evil.com", `/${bs}evil.com`, `/${bs}/evil.com`, "/\t/evil.com", "/\n/evil.com", "/\r/evil.com", "/ /evil.com"]) {
      const target = safeNext(attack);
      expect(target, JSON.stringify(attack)).toBe("/dashboard");
      expect(new URL(target, SITE).origin).toBe(SITE);
    }
  });

  it("o resultado sempre fica no próprio site", () => {
    for (const ok of ["/%09/evil.com", "/@evil.com", "/..//evil.com", "/a/../../evil.com"]) {
      expect(new URL(safeNext(ok), SITE).origin, ok).toBe(SITE);
    }
  });
});
