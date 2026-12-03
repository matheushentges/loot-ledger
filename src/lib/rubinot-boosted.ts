/** Boss e criatura boostados vindos da API do RubinOT (uso autorizado pela equipe do RubinOT). */
export type BoostedPick = { boss: string | null; creature: string | null };

export const BOOSTED_SOURCE_DEFAULT = "https://rubinot.com.br/api/boosted";
export const BOOSTED_USER_AGENT = "LootLedger/1.0 (+https://loot-ledger-mu.vercel.app)";

function cleanName(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const name = v.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 60 || /^n\/?a$/i.test(name)) return null;
  return name;
}

const nameOf = (v: unknown) => (v && typeof v === "object" ? cleanName((v as { name?: unknown }).name) : null);

/** Lê `{ boss: { name }, monster: { name } }`. Retorna null se não houver nenhum dos dois. */
export function parseBoosted(json: unknown): BoostedPick | null {
  if (!json || typeof json !== "object") return null;
  const o = json as { boss?: unknown; monster?: unknown; creature?: unknown };
  const boss = nameOf(o.boss);
  const creature = nameOf(o.monster ?? o.creature);
  return boss || creature ? { boss, creature } : null;
}

export type FetchBoostedResult = { ok: true; pick: BoostedPick } | { ok: false; error: string };

/** Busca os boostados do dia. Não tenta contornar bloqueios: se vier HTML (Cloudflare), devolve o erro. */
export async function fetchBoosted(url = process.env.BOOSTED_SOURCE_URL || BOOSTED_SOURCE_DEFAULT): Promise<FetchBoostedResult> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": BOOSTED_USER_AGENT, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return { ok: false, error: "Não foi possível conectar ao RubinOT." };
  }
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) {
    const blocked = res.headers.get("cf-mitigated") === "challenge" || res.status === 403;
    return { ok: false, error: blocked ? `Bloqueado pelo Cloudflare do RubinOT (HTTP ${res.status}).` : `Resposta inesperada do RubinOT (HTTP ${res.status}).` };
  }
  if (!res.ok) return { ok: false, error: `RubinOT respondeu HTTP ${res.status}.` };
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, error: "JSON inválido do RubinOT." };
  }
  const pick = parseBoosted(json);
  return pick ? { ok: true, pick } : { ok: false, error: "O RubinOT não informou boss nem criatura." };
}
