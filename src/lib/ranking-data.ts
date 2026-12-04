import "server-only";
import { toRanking, type MonthlyRanking } from "@/lib/ranking";
import { createClient } from "@/lib/supabase/server";

/** Pódio de XP e de profit do mês ("2026-12"): soma das hunts, sem expor hunts individuais. */
export async function getMonthlyRanking(month: string): Promise<MonthlyRanking> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("monthly_ranking", { p_month: `${month}-01` });
  if (error) throw new Error(`monthly_ranking: ${error.message}`);
  return toRanking((data ?? []) as Record<string, unknown>[]);
}
