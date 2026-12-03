import "server-only";
import type { SupportMethod } from "@/lib/support";
import { createClient } from "@/lib/supabase/server";

export type Supporter = { id: number; character_name: string; world: string | null; message: string | null; method: SupportMethod; created_at: string };

export async function getSupporters(): Promise<Supporter[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("supporters").select("id, character_name, world, message, method, created_at").order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as Supporter[];
}
