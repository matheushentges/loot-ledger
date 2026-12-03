"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setFavorite } from "@/lib/favorite-actions";
import type { FavoriteKind } from "@/lib/favorites";

type Props = { kind: FavoriteKind; id: string; on: boolean; loggedIn: boolean; label?: string; className?: string };

function Star({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden className={filled ? "fill-yellow stroke-yellow" : "fill-none stroke-current"} strokeWidth="2" strokeLinejoin="round">
      <path d="M12 2.8l2.84 5.76 6.36.92-4.6 4.49 1.08 6.33L12 17.31 6.32 20.3l1.08-6.33-4.6-4.49 6.36-.92z" />
    </svg>
  );
}

/** Estrela de favorito. Sem login vira um link para entrar e voltar à página atual. */
export function FavoriteButton({ kind, id, on, loggedIn, label, className = "" }: Props) {
  const path = usePathname();
  const [optimistic, setOptimistic] = useOptimistic(on);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const what = kind === "spot" ? "hunting place" : "rota";
  const title = optimistic ? `Remover ${what} dos favoritos` : `Favoritar ${what}`;
  const base = `inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-ink/80 p-1.5 text-muted transition hover:text-yellow ${className}`;

  if (!loggedIn) {
    return (
      <Link href={`/?next=${encodeURIComponent(path)}`} title={`Entre para favoritar`} aria-label={`Entre para favoritar`} className={base}>
        <Star filled={false} />
        {label && <span className="pr-1 text-xs font-semibold">{label}</span>}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={title}
      title={error ?? title}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = !optimistic;
        setError(null);
        start(async () => {
          setOptimistic(next);
          const res = await setFavorite(kind, id, next);
          if (!res.ok) setError(res.error ?? "Não deu para salvar. Tente de novo.");
        });
      }}
      className={`${base} ${optimistic ? "text-yellow" : ""}`}
    >
      <Star filled={optimistic} />
      {label && <span className="pr-1 text-xs font-semibold">{optimistic ? "Favorito" : label}</span>}
    </button>
  );
}
