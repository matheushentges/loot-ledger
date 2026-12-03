import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { CREATURES_FETCHED_AT } from "@/lib/creatures";
import { VOCATIONS } from "@/lib/guide";
import { buildHuntCards } from "@/lib/hunt-cards";
import { createClient } from "@/lib/supabase/server";
import { getFavoriteIds } from "@/lib/favorites";
import { HuntFinder, type CommunityByVocation } from "./hunt-finder";
import { Recommended } from "./recommended";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Hunting places",
  description: "Todos os hunting places do Tibia com criaturas, fraquezas, level recomendado, rotas e XP/h real da comunidade, e recomendações pelo seu personagem.",
};

async function Finder() {
  const supabase = await createClient();
  const [statsByVoc, routes, spots, favs] = await Promise.all([
    Promise.all(VOCATIONS.map((v) => supabase.rpc("community_spot_stats", { p_vocation: v, p_level: 2500, p_band: 5000 }))),
    supabase.from("routes").select("spot_id").eq("status", "published").not("spot_id", "is", null),
    supabase.from("spots").select("id, slug"),
    getFavoriteIds(),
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

  return <HuntFinder cards={buildHuntCards()} community={community} routeCounts={routeCounts} favoriteSlugs={favs.spots} loggedIn={favs.loggedIn} />;
}

async function Tabs({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const recommended = params.modo === "recomendadas";
  const tab = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-semibold ${active ? "bg-yellow text-ink" : "border border-line-strong text-muted hover:text-fg"}`;
  return (
    <>
      <nav className="mb-4 flex gap-2" aria-label="Modo">
        <Link href="/hunts" className={tab(!recommended)} aria-current={!recommended ? "page" : undefined}>Todas as hunts</Link>
        <Link href="/hunts?modo=recomendadas" className={tab(recommended)} aria-current={recommended ? "page" : undefined}>Recomendadas para mim</Link>
      </nav>
      {recommended ? <Recommended searchParams={searchParams} /> : <Finder />}
    </>
  );
}

export default function HuntsPage({ searchParams }: { searchParams: SearchParams }) {
  const fetched = new Date(CREATURES_FETCHED_AT).toLocaleDateString("pt-BR");
  return (
    <>
      <PageHeader
        title="Hunting places"
        subtitle="Todas as hunts com criaturas, fraquezas, level e rotas, ou recomendadas pelo seu level, vocação e objetivo. XP/h e lucro/h reais da comunidade quando houver hunts suficientes."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <Tabs searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-xs text-faint">
        Dados das hunts e criaturas: <a className="underline" href="https://tibia.fandom.com" target="_blank" rel="noopener noreferrer">TibiaWiki</a>, CC-BY-SA 3.0,
        adaptados (coleta em {fetched}). Imagens: arte do Tibia © CipSoft, via TibiaWiki. Dados do Tibia global; áreas
        exclusivas do RubinOT podem não aparecer. Números da comunidade são medianas de hunts de pelo menos 3 jogadores.
      </p>
    </>
  );
}
