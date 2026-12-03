"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { TibiaIcon } from "@/components/tibia-icon";

/** Botão "Apoiar o projeto" que abre um <dialog> com as formas de apoio (renderizadas no servidor). */
export function SupportButton({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={`ti-host inline-flex items-center justify-center gap-1.5 rounded-lg border border-yellow/60 bg-blue-soft font-semibold text-yellow hover:bg-yellow hover:text-ink ${compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"}`}
      >
        <TibiaIcon name="ind.crystal" size={compact ? 14 : 16} />
        {compact ? "Apoiar" : "Apoiar o projeto"}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="apoiar-titulo"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
        className="m-auto w-[min(640px,calc(100vw-32px))] rounded-2xl border border-line-strong bg-surface p-0 text-fg backdrop:bg-black/70"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h2 id="apoiar-titulo" className="text-xl font-bold">Apoie o Loot Ledger</h2>
              <p className="mt-1 text-sm text-muted">
                O site é gratuito e feito nas horas vagas. Seu apoio ajuda a pagar servidor e domínio e a manter novas funções saindo.
              </p>
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="rounded-lg px-2 py-1 text-lg text-muted hover:bg-raised hover:text-fg">
              ×
            </button>
          </div>
          {children}
          <Link href="/sobre#apoio" onClick={() => ref.current?.close()} className="text-xs text-info hover:underline">
            Para onde vai o apoio →
          </Link>
        </div>
      </dialog>
    </>
  );
}
