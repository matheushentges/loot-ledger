import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DeleteAccountForm } from "./delete-form";

export const metadata: Metadata = { title: "Meus dados" };

async function AccountContent() {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const count = async (table: string, column?: string) => {
    let q = supabase.from(table).select("*", { count: "exact", head: true });
    if (column) q = q.eq(column, user.id);
    return (await q).count ?? 0;
  };
  const [characters, hunts, routes] = await Promise.all([count("characters"), count("hunts", "user_id"), supabase.rpc("my_routes", undefined, { count: "exact", head: true }).then((r) => r.count ?? 0)]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="O que guardamos sobre você">
        <ul className="flex flex-col gap-2 text-sm">
          <li className="flex justify-between"><span className="text-muted">Nome no Discord</span><span>{user.username}</span></li>
          <li className="flex justify-between"><span className="text-muted">Personagens</span><span className="font-mono">{characters}</span></li>
          <li className="flex justify-between"><span className="text-muted">Hunts importadas</span><span className="font-mono">{hunts}</span></li>
          <li className="flex justify-between"><span className="text-muted">Rotas criadas</span><span className="font-mono">{routes}</span></li>
        </ul>
        <p className="mt-3 text-xs text-faint">
          Detalhes na <Link href="/privacidade" className="underline">Política de privacidade</Link>.
        </p>
      </Card>
      <Card title="Baixar meus dados">
        <p className="mb-3 text-sm text-muted">Um arquivo JSON com tudo o que está ligado à sua conta.</p>
        <a href="/conta/exportar" className="inline-flex rounded-lg bg-yellow px-4 py-2 text-sm font-semibold text-ink hover:brightness-110">
          Baixar (JSON)
        </a>
      </Card>
      <Card title="Excluir conta" className="lg:col-span-2">
        <DeleteAccountForm />
      </Card>
    </div>
  );
}

export default function ContaPage() {
  return (
    <>
      <PageHeader title="Meus dados" subtitle="Acesse, baixe ou exclua seus dados a qualquer momento." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
        <AccountContent />
      </Suspense>
    </>
  );
}
