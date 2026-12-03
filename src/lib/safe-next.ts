const BASE = "https://loot-ledger.invalid";

/**
 * Aceita só caminhos internos ("/algo"), para evitar open redirect via ?next=.
 * Recusa caracteres de controle, espaços e "\" (o parser de URL remove TAB/quebra de linha e
 * trata "\" como "/", o que transformaria "/\t/evil.com" em "//evil.com") e confere a origem final.
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\u0000- \u007f\\]/.test(next)) return fallback;
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return fallback;
    const path = `${url.pathname}${url.search}${url.hash}`;
    // A normalização pode gerar "//" ("/..//evil.com" -> "//evil.com"): o resultado também precisa ser seguro.
    return path.startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}
