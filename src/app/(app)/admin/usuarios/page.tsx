import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin-gate";
import { Card, Chip, PageHeader } from "@/components/ui";
import { filterUsers, summarizeUsers, type AdminUser } from "@/lib/admin-users";
import { createClient } from "@/lib/supabase/server";
import { setBlocked } from "./actions";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

function fmt(iso: string | null, withTime = false) {
  if (!iso) return "—";
  return (withTime ? dateTimeFmt : dateFmt).format(new Date(iso));
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium md:text-[28px]">{value.toLocaleString("pt-BR")}</p>
    </div>
  );
}

function Avatar({ user }: { user: AdminUser }) {
  if (user.avatar_url) return <Image src={user.avatar_url} alt="" width={28} height={28} className="rounded-full" />;
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blue text-xs font-semibold">
      {(user.username ?? "?").slice(0, 1).toUpperCase()}
    </span>
  );
}

function Status({ user }: { user: AdminUser }) {
  if (user.is_owner) return <Chip tone="yellow">Dono</Chip>;
  if (user.blocked_at) {
    return (
      <span
        title={`Bloqueado em ${fmt(user.blocked_at, true)}`}
        className="inline-flex rounded-full border border-negative/40 bg-negative/10 px-2 py-0.5 text-[11px] font-semibold text-negative"
      >
        Bloqueado
      </span>
    );
  }
  return <Chip tone="positive">Ativo</Chip>;
}

function BlockButton({ user }: { user: AdminUser }) {
  if (user.is_owner) return null;
  const blocked = user.blocked_at != null;
  return (
    <form action={setBlocked}>
      <input type="hidden" name="user_id" value={user.id} />
      <input type="hidden" name="blocked" value={blocked ? "0" : "1"} />
      <button
        type="submit"
        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
          blocked ? "border-line-strong text-fg hover:bg-raised" : "border-negative/40 text-negative hover:bg-negative/10"
        }`}
      >
        {blocked ? "Desbloquear" : "Bloquear"}
      </button>
    </form>
  );
}

async function Users({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const supabase = await createClient();
  const [{ data, error }, params] = await Promise.all([supabase.rpc("admin_list_users"), searchParams]);
  if (error) throw new Error(`admin_list_users: ${error.message}`);
  const users = (data ?? []) as AdminUser[];
  const q = typeof params.q === "string" ? params.q : "";
  const summary = summarizeUsers(users);
  const visible = filterUsers(users, q);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Usuários cadastrados" value={summary.total} />
        <Kpi label="Novos nos últimos 7 dias" value={summary.newLast7d} />
        <Kpi label="Acessaram nos últimos 7 dias" value={summary.activeLast7d} />
        <Kpi label="Bloqueados" value={summary.blocked} />
      </div>

      <Card title="Usuários" right={q ? `${visible.length} de ${users.length}` : `${users.length} no total`}>
        <form method="get" className="mb-4 flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar por nome, e-mail ou Discord ID"
            aria-label="Buscar usuários"
            className="min-w-0 flex-1 rounded-lg border border-line-strong bg-raised px-3 py-2 text-sm placeholder:text-faint"
          />
          <button type="submit" className="rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold hover:bg-raised">
            Buscar
          </button>
        </form>

        {visible.length === 0 ? (
          <p className="text-sm text-muted">{q ? "Nenhum usuário encontrado." : "Nenhum usuário cadastrado ainda."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="text-[11px] tracking-[0.06em] text-faint">
                <tr>
                  <th className="py-2 font-semibold">USUÁRIO</th>
                  <th className="font-semibold">E-MAIL</th>
                  <th className="font-semibold">CADASTRO</th>
                  <th className="font-semibold">ÚLTIMO ACESSO</th>
                  <th className="text-right font-semibold">CHARS</th>
                  <th className="text-right font-semibold">HUNTS</th>
                  <th className="pl-4 font-semibold">STATUS</th>
                  <th>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((u) => (
                  <tr key={u.id} className="border-t border-line">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar user={u} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{u.username ?? "Sem nome"}</p>
                          {u.discord_id && <p className="font-mono text-[11px] text-faint">{u.discord_id}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="text-muted">{u.email ?? "—"}</td>
                    <td className="font-mono">{fmt(u.created_at)}</td>
                    <td className="font-mono">{fmt(u.last_sign_in_at, true)}</td>
                    <td className="text-right font-mono">{u.characters_count}</td>
                    <td className="text-right font-mono">{u.hunts_count}</td>
                    <td className="pl-4">
                      <Status user={u} />
                    </td>
                    <td className="text-right">
                      <BlockButton user={u} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/usuarios">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/admin/usuarios">
        <PageHeader title="Usuários" subtitle="Quem se cadastrou, quando acessou e quem está bloqueado. Só você vê." />
        <Users searchParams={searchParams} />
      </AdminGate>
    </Suspense>
  );
}
