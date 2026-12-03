"use client";

import Link from "next/link";
import { TibiaIcon } from "@/components/tibia-icon";

// Tela de erro dentro do app (menu continua visível). O código abaixo bate com a linha "loot-ledger:error" nos logs.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : null;
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
      <TibiaIcon name="marker.skull" size={40} />
      <h1 className="font-display text-2xl font-bold text-yellow">You are dead.</h1>
      <p className="text-muted">Algo deu errado ao carregar esta página. Tente de novo; se continuar, avise com o código abaixo.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-yellow px-3.5 py-2 text-[13px] font-semibold text-ink hover:brightness-110"
        >
          Tentar de novo
        </button>
        <Link href="/" className="rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold hover:bg-raised">
          Voltar ao início
        </Link>
      </div>
      {digest && <p className="font-mono text-[11px] text-faint">código: {digest}</p>}
    </div>
  );
}
