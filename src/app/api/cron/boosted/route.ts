import { timingSafeEqual } from "node:crypto";
import { syncBoosted } from "@/lib/boosted-sync";

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Chamado pelo pg_cron do Supabase às 10:01, 10:06 e 10:16 de Brasília. */
export async function POST(request: Request) {
  if (!authorized(request.headers.get("authorization"))) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const result = await syncBoosted();
  if (!result.ok) console.error("[cron/boosted]", result.error);
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
