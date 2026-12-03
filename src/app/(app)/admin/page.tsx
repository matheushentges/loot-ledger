import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin-gate";
import { TibiaIcon } from "@/components/tibia-icon";
import { Chip, PageHeader } from "@/components/ui";
import { ADMIN_LINKS } from "@/lib/admin-links";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Pendências que merecem destaque no card (por href). */
async function getBadges(): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { count } = await supabase.from("routes").select("id", { count: "exact", head: true }).eq("status", "pending");
  return count ? { "/rotas/moderacao": count === 1 ? "1 aguardando" : `${count} aguardando` } : {};
}

async function Tools() {
  const badges = await getBadges();
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {ADMIN_LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="ti-host flex items-start gap-3.5 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-raised"
        >
          <TibiaIcon name={l.icon} size={32} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold">{l.label}</h2>
              {badges[l.href] && <Chip tone="yellow">{badges[l.href]}</Chip>}
            </div>
            <p className="mt-1 text-sm text-muted">{l.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/admin">
        <PageHeader title="Painel admin" subtitle="Todas as ferramentas de administração do site. Só você vê." />
        <Tools />
      </AdminGate>
    </Suspense>
  );
}
