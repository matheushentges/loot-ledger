import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin-gate";
import { Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const TABLE: Record<string, string> = { routes: "Rota", streamers: "Streamer", supporters: "Apoiador", boosted_daily: "Boostado", profiles: "Usuário" };
const ACTION: Record<string, string> = { insert: "criou", update: "alterou", delete: "removeu", block: "bloqueou", unblock: "desbloqueou" };
const STATUS: Record<string, string> = { draft: "rascunho", pending: "em revisão", published: "publicada", rejected: "rejeitada" };

type Entry = { id: number; at: string; action: string; table_name: string; row_id: string | null; details: Record<string, unknown> };

function summary(e: Entry): string {
  const d = e.details ?? {};
  if (e.table_name === "routes") {
    const t = String(d.titulo ?? e.row_id ?? "");
    return e.action === "update" ? `${t}: ${STATUS[String(d.de)] ?? d.de} → ${STATUS[String(d.para)] ?? d.para}` : t;
  }
  const changed = d.mudou && typeof d.mudou === "object" ? Object.keys(d.mudou as object).join(", ") : "";
  return [d.nome, changed && `(${changed})`].filter(Boolean).join(" ");
}

async function Log() {
  const supabase = await createClient();
  const { data } = await supabase.from("admin_audit").select("id, at, action, table_name, row_id, details").order("at", { ascending: false }).limit(200);
  const rows = (data ?? []) as Entry[];
  return (
    <Card title="Últimas ações" right={`${rows.length}`}>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma ação registrada ainda.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line text-sm">
          {rows.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
              <time className="font-mono text-xs text-faint" dateTime={e.at}>
                {new Date(e.at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}
              </time>
              <span className="font-semibold">{TABLE[e.table_name] ?? e.table_name}</span>
              <span className="text-muted">{ACTION[e.action] ?? e.action}</span>
              <span className="min-w-0 flex-1 truncate">{summary(e)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function AdminLogPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/admin/registro">
        <PageHeader title="Registro de ações" subtitle="Moderação de rotas, streamers, apoiadores e bloqueios de usuários. Só você vê." />
        <Log />
      </AdminGate>
    </Suspense>
  );
}
