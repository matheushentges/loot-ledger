import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageHeader } from "@/components/ui";
import { getStreamers } from "@/lib/streamer-data";
import { channelUrl } from "@/lib/streamers";
import { removeStreamer, toggleFeatured } from "../actions";
import { StreamerForm } from "./streamer-form";
import { AdminGate } from "@/components/admin-gate";
import { requireOwner } from "@/lib/admin";

// Sem título próprio: quem não é o dono recebe 404 e não deve saber que a página existe.
export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Manager() {
  await requireOwner("/streamers/admin");
  const streamers = await getStreamers();
  const btn = "rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold";
  return (
    <div className="flex flex-col gap-6">
      <Card title="Cadastrar streamer">
        <StreamerForm />
      </Card>
      <Card title="Parceiros" right={`${streamers.length}`}>
        {streamers.length === 0 ? (
          <p className="text-sm text-muted">Nenhum streamer cadastrado.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {streamers.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {s.name}
                    {s.featured && <span className="ml-2 text-xs text-yellow">★ destaque</span>}
                  </p>
                  <p className="flex flex-wrap gap-3 text-xs text-muted">
                    {s.twitch_login && <a href={channelUrl("twitch", s.twitch_login)} target="_blank" rel="noopener noreferrer" className="hover:text-fg">Twitch: {s.twitch_login}</a>}
                    {s.kick_slug && <a href={channelUrl("kick", s.kick_slug)} target="_blank" rel="noopener noreferrer" className="hover:text-fg">Kick: {s.kick_slug}</a>}
                    <span>ordem {s.sort_order}</span>
                  </p>
                </div>
                <form action={toggleFeatured}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="featured" value={String(s.featured)} />
                  <button type="submit" className={`${btn} text-yellow hover:border-yellow`}>{s.featured ? "Remover destaque" : "Destacar"}</button>
                </form>
                <form action={removeStreamer}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className={`${btn} text-negative hover:border-negative`}>Remover</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function StreamersAdminPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/streamers/admin">
        <PageHeader title="Streamers parceiros" subtitle="Quem aparece na aba Streamers." actions={<Link href="/streamers" className="text-sm text-yellow hover:underline">Ver aba Streamers</Link>} />
        <Manager />
      </AdminGate>
    </Suspense>
  );
}
