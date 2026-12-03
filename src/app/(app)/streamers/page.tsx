import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/route-data";
import { getStreamerViews } from "@/lib/streamer-data";
import { SUPPORT } from "@/lib/support";
import { StreamerGrid } from "./streamer-grid";

export const metadata: Metadata = {
  title: "Streamers",
  description: "Lives dos streamers parceiros do Loot Ledger na Twitch e no Kick.",
};

async function Content() {
  const [{ views, statusAvailable }, user] = await Promise.all([getStreamerViews(), getCurrentUser()]);
  const admin = await isAdmin(user?.id);
  return (
    <>
      {admin && (
        <p className="mb-4 text-right text-xs">
          <Link href="/streamers/admin" className="text-yellow hover:underline">Gerenciar streamers</Link>
        </p>
      )}
      {views.length === 0 ? (
        <EmptyState title="Nenhum parceiro ainda">Em breve, as lives dos streamers parceiros do Loot Ledger aparecem aqui.</EmptyState>
      ) : (
        <StreamerGrid views={views} statusAvailable={statusAvailable} />
      )}
    </>
  );
}

export default function StreamersPage() {
  return (
    <>
      <PageHeader title="Streamers" subtitle="Assista às lives dos parceiros do Loot Ledger na Twitch e no Kick, sem sair do site." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
        <Content />
      </Suspense>
      <p className="mt-8 rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">
        <strong className="text-fg">Faz live de RubinOT e quer ser parceiro?</strong> Fale com {SUPPORT.character} no jogo
        {SUPPORT.discordUser ? <> ou no Discord <span className="font-mono text-fg">{SUPPORT.discordUser}</span></> : null}.
      </p>
    </>
  );
}
