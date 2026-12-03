import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DiscordLoginButton } from "@/components/auth/discord-login-button";
import { Card } from "@/components/ui";
import { getOwnerSession } from "@/lib/admin";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** O dono com login antigo confirma a identidade pelo Discord antes de ações de admin. */
async function Confirm() {
  const { owner } = await getOwnerSession();
  if (!owner) notFound();
  return (
    <div className="mx-auto max-w-md">
      <Card title="Confirme que é você">
        <p className="mb-4 text-sm text-muted">
          Áreas de admin pedem um login feito nas últimas 24 horas. Entre de novo pelo Discord para continuar.
        </p>
        <DiscordLoginButton />
      </Card>
    </div>
  );
}

export default function ConfirmOwnerPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-48 max-w-md animate-pulse rounded-xl bg-surface" />}>
      <Confirm />
    </Suspense>
  );
}
