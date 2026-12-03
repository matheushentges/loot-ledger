import { describe, expect, it } from "vitest";
import { filterUsers, summarizeUsers, type AdminUser } from "../src/lib/admin-users";

const base: AdminUser = {
  id: "1",
  username: "Knight Errante",
  avatar_url: null,
  email: "knight@example.com",
  discord_id: "111",
  blocked_at: null,
  created_at: "2026-11-01T00:00:00Z",
  last_sign_in_at: null,
  characters_count: 0,
  hunts_count: 0,
  is_owner: false,
};

const users: AdminUser[] = [
  base,
  {
    ...base,
    id: "2",
    username: "Druida Sônia",
    email: "sonia@example.com",
    discord_id: "222",
    created_at: "2026-12-01T00:00:00Z",
    last_sign_in_at: "2026-12-02T10:00:00Z",
  },
  { ...base, id: "3", username: null, email: null, discord_id: "333", blocked_at: "2026-12-02T00:00:00Z", last_sign_in_at: "2026-11-20T00:00:00Z" },
];

describe("summarizeUsers", () => {
  it("conta total, novos e ativos nos últimos 7 dias e bloqueados", () => {
    expect(summarizeUsers(users, new Date("2026-12-03T12:00:00Z"))).toEqual({ total: 3, newLast7d: 1, activeLast7d: 1, blocked: 1 });
  });

  it("lida com lista vazia", () => {
    expect(summarizeUsers([], new Date())).toEqual({ total: 0, newLast7d: 0, activeLast7d: 0, blocked: 0 });
  });
});

describe("filterUsers", () => {
  it("retorna todos com busca vazia", () => {
    expect(filterUsers(users, "  ")).toHaveLength(3);
  });

  it("busca por nome ignorando maiúsculas e acentos", () => {
    expect(filterUsers(users, "SONIA").map((u) => u.id)).toEqual(["2"]);
  });

  it("busca por e-mail e por Discord ID, ignorando campos nulos", () => {
    expect(filterUsers(users, "knight@").map((u) => u.id)).toEqual(["1"]);
    expect(filterUsers(users, "333").map((u) => u.id)).toEqual(["3"]);
  });
});
