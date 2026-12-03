// Regras puras do acesso de admin (testáveis sem servidor).

/** Ações de admin exigem login pelo Discord feito nas últimas 24 h. */
export const RECENT_LOGIN_MS = 24 * 60 * 60 * 1000;

export function isRecentLogin(lastSignInAt: string | null | undefined, now = Date.now()): boolean {
  if (!lastSignInAt) return false;
  const t = Date.parse(lastSignInAt);
  return Number.isFinite(t) && now - t <= RECENT_LOGIN_MS && t <= now + 60_000;
}
