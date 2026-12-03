import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, PageHeader } from "@/components/ui";
import { CREATURES_FETCHED_AT } from "@/lib/creatures";
import { VOCATIONS } from "@/lib/guide";
import { buildHuntCards } from "@/lib/hunt-cards";
import { createClient } from "@/lib/supabase/server";
import { HuntFinder, type CommunityByVocation } from "./hunt-finder";

export const metadata: Metadata = {
  title: "Hunting places",
  description: "Todos os hunting places do Tibia com criaturas, fraquezas, level recomendado, rotas e XP/h real da comunidade.",
};

async function Finder() {
  const supabase = await createClient();
  const [statsByVoc, routes, spots] = await Promise.all([
    Promise.all(VOCATIONS.map((v) => supabase.rpc("community_spot_stats", { p_vocation: v, p_level: 2500, p_band: 5000 }))),
    supabase.from("routes").select("spot_id").eq("status", "published").not("spot_id", "is", null),
    supabase.from("spots").select("id, slug"),
  ]);
  const slugById = new Map((spots.data ?? []).map((s) => [s.id as number, s.slug as string]));

  const community: CommunityByVocation = {};
  VOCATIONS.forEach((v, i) => {
    for (const r of (statsByVoc[i].data ?? []) as { spot_id: number; median_xp_h: number; median_profit_h: number; players: number }[]) {
      const slug = slugById.get(r.spot_id);
      if (!slug) continue;
      (community[slug] ??= {})[v] = { xp: Number(r.median_xp_h), profit: Number(r.median_profit_h), players: Number(r.players) };
    }
  });
  const routeCounts: Record<string, number> = {};
  for (const r of routes.data ?? []) {
    const slug = slugById.get(r.spot_id as number);
    if (slug) routeCounts[slug] = (routeCounts[slug] ?? 0) + 1;
  }

  return <HuntFinder cards={buildHuntCards()} community={community} routeCounts={routeCounts} />;
}

export default function HuntsPage() {
  const fetched = new Date(CREATURES_FETCHED_AT).toLocaleDateString("pt-BR");
  return (
    <>
      <PageHeader
        title="Hunting places"
        subtitle="Todas as hunts com criaturas, fraquezas e level recomendado. XP/h e lucro/h reais da comunidade quando houver hunts suficientes."
        actions={<ButtonLink href="/guia">Recomendadas para mim</ButtonLink>}
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <Finder />
      </Suspense>
      <p className="mt-6 text-xs text-faint">
        Dados das hunts e criaturas: <a className="underline" href="https://tibia.fandom.com" target="_blank" rel="noopener noreferrer">TibiaWiki</a>, CC-BY-SA 3.0,
        adaptados (coleta em {fetched}). Imagens: arte do Tibia © CipSoft, via TibiaWiki. Dados do Tibia global; áreas
        exclusivas do RubinOT podem não aparecer.
      </p>
    </>
  );
}
