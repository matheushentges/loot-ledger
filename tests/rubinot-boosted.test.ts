import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchBoosted, parseBoosted } from "../src/lib/rubinot-boosted";

describe("parseBoosted", () => {
  it("lê o formato da API do RubinOT", () => {
    const json = { boss: { id: 1, name: "The Fear Feaster", looktype: 2 }, monster: { id: 3, name: "cult  enforcer ", looktype: 4 } };
    expect(parseBoosted(json)).toEqual({ boss: "The Fear Feaster", creature: "cult enforcer" });
  });
  it("descarta N/A, vazio e nomes fora do tamanho", () => {
    expect(parseBoosted({ boss: { name: "N/A" }, monster: { name: "rat" } })).toEqual({ boss: null, creature: "rat" });
    expect(parseBoosted({ boss: { name: "" }, monster: { name: "x".repeat(61) } })).toBeNull();
  });
  it("rejeita entradas inválidas", () => {
    expect(parseBoosted(null)).toBeNull();
    expect(parseBoosted("<html>")).toBeNull();
    expect(parseBoosted({ boss: "Ghazbaran" })).toBeNull();
  });
});

describe("fetchBoosted", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("reconhece a página de desafio do Cloudflare", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<!DOCTYPE html><title>Just a moment...</title>", { status: 403, headers: { "content-type": "text/html", "cf-mitigated": "challenge" } })));
    const r = await fetchBoosted("https://example.test/api/boosted");
    expect(r).toEqual({ ok: false, error: "Bloqueado pelo Cloudflare do RubinOT (HTTP 403)." });
  });
  it("retorna os nomes quando vem JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ boss: { name: "Ghazbaran" }, monster: { name: "dragon" } })));
    expect(await fetchBoosted("https://example.test/api/boosted")).toEqual({ ok: true, pick: { boss: "Ghazbaran", creature: "dragon" } });
  });
});

import { creatureImage } from "../src/lib/creature-image";
describe("creatureImage", () => {
  it("acha bosses fora da base dos spots", () => {
    expect(creatureImage("The Moonlight Aster")).toBe("/creatures/the-moonlight-aster.webp");
    expect(creatureImage("crusader")).toBe("/creatures/crusader.webp");
    expect(creatureImage("não existe")).toBeNull();
  });
});
