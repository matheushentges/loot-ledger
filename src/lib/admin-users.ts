// Regras puras do painel de usuários (testáveis sem servidor).

export type AdminUser = {
  id: string;
  username: string | null;
  avatar_url: string | null;
  email: string | null;
  discord_id: string | null;
  blocked_at: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  characters_count: number;
  hunts_count: number;
  is_owner: boolean;
};

export type AdminSummary = { total: number; newLast7d: number; activeLast7d: number; blocked: number };

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function summarizeUsers(users: AdminUser[], now: Date = new Date()): AdminSummary {
  const since = now.getTime() - WEEK_MS;
  const after = (iso: string | null) => iso != null && Date.parse(iso) >= since;
  return {
    total: users.length,
    newLast7d: users.filter((u) => after(u.created_at)).length,
    activeLast7d: users.filter((u) => after(u.last_sign_in_at)).length,
    blocked: users.filter((u) => u.blocked_at != null).length,
  };
}

/** Busca por nome do Discord, e-mail ou Discord ID (sem diferenciar maiúsculas/acentos). */
export function filterUsers(users: AdminUser[], query: string): AdminUser[] {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return users;
  return users.filter((u) => [u.username, u.email, u.discord_id].some((f) => f != null && norm(f).includes(q)));
}
