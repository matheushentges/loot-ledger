import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { captureFrames } from "@/lib/streamer-frames";
import { EmptyState, PageHeader } from "@/components/ui";
import { getStreamerViews } from "@/lib/streamer-data";
import { SUPPORT } from "@/lib/support";
import { StreamerGrid } from "./streamer-grid";
import { isOwner } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Streamers",
  description: "Lives dos streamers parceiros do Loot Ledger na Twitch e no Kick.",
};

async function Content() {
  const [{ views, statusAvailable }, admin] = await Promise.all([getStreamerViews(), isOwner()]);
  // Depois da resposta: guarda o frame de quem está ao vivo, para o card de offline mostrar a última live.
  after(() => captureFrames(views).catch(() => {}));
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
        <StreamerGrid views={views} statusAvailable={statusAvailable} supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL!} />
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
