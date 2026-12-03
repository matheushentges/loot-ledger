import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";

export type Boosted = { day: string; creature: string | null; boss: string | null };

export const BOOSTED_TAG = "boosted";

/** Último boostado cadastrado (público, sem sessão: dá para cachear para todo mundo). O admin invalida pelo tag. */
export async function getBoosted(): Promise<Boosted | null> {
  "use cache";
  cacheTag(BOOSTED_TAG);
  cacheLife({ stale: 300, revalidate: 900, expire: 86_400 });
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
    // Só o "use cache" acima guarda o resultado (e o admin o invalida pelo tag); o fetch em si não vai para o cache de fetch.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const { data } = await supabase.from("boosted_daily").select("day, creature, boss").order("day", { ascending: false }).limit(1).maybeSingle();
  return (data as Boosted | null) ?? null;
}
