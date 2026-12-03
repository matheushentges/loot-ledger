import { describe, expect, it } from "vitest";
import { ADMIN_LINKS, isAdminPath } from "../src/lib/admin-links";

describe("isAdminPath", () => {
  it("reconhece o hub e todas as ferramentas", () => {
    expect(isAdminPath("/admin")).toBe(true);
    for (const l of ADMIN_LINKS) expect(isAdminPath(l.href)).toBe(true);
    expect(isAdminPath("/admin/usuarios/123")).toBe(true);
  });

  it("não confunde com páginas públicas vizinhas", () => {
    expect(isAdminPath("/rotas")).toBe(false);
    expect(isAdminPath("/streamers")).toBe(false);
    expect(isAdminPath("/sobre")).toBe(false);
    expect(isAdminPath("/administracao")).toBe(false);
  });
});
