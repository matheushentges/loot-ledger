"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type SessionItem = {
  id: string;
  date: string;
  spot: { name: string; slug: string } | null;
  duration: string;
  xpH: string;
  profitH: string;
  negative: boolean;
};

const PAGE = 50;

/** Lista de sessões: escolha duas para comparar lado a lado. */
export function SessionList({ items }: { items: SessionItem[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [shown, setShown] = useState(PAGE);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <p className="flex-1 text-muted">
          {picked.length === 2 ? "Pronto para comparar." : `Marque ${picked.length === 1 ? "mais uma sessão" : "duas sessões"} para comparar.`}
        </p>
        <button
          type="button"
          disabled={picked.length !== 2}
          onClick={() => router.push(`/sessoes/comparar?a=${picked[0]}&b=${picked[1]}`)}
          className="rounded-lg bg-yellow px-3.5 py-2 text-[13px] font-semibold text-ink hover:brightness-110 disabled:opacity-40"
        >
          Comparar
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="text-[11px] tracking-[0.06em] text-faint">
            <tr>
              <th className="w-8 py-2" aria-label="Comparar" />
              <th className="font-semibold">DATA</th>
              <th className="font-semibold">SPOT</th>
              <th className="font-semibold">DURAÇÃO</th>
              <th className="font-semibold">XP/H</th>
              <th className="font-semibold">LUCRO/H</th>
              <th className="w-28" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {items.slice(0, shown).map((h) => (
              <tr key={h.id} className={`border-t border-line ${picked.includes(h.id) ? "bg-blue-soft" : ""}`}>
                <td className="py-3">
                  <input type="checkbox" checked={picked.includes(h.id)} onChange={() => toggle(h.id)} aria-label={`Comparar sessão de ${h.date}`} />
                </td>
                <td>
                  <Link href={`/sessoes/${h.id}`} className="hover:text-yellow hover:underline">{h.date}</Link>
                </td>
                <td className="font-medium">{h.spot ? h.spot.name : <span className="text-faint">não detectado</span>}</td>
                <td className="font-mono">{h.duration}</td>
                <td className="font-mono">{h.xpH}</td>
                <td className={`font-mono ${h.negative ? "text-negative" : ""}`}>{h.profitH}</td>
                <td className="whitespace-nowrap text-right text-xs font-semibold">
                  <a href={`/sessoes/${h.id}/card`} download className="mr-3 text-muted hover:text-yellow" title="Baixar o card desta hunt em PNG">Card</a>
                  <Link href={`/sessoes/${h.id}`} className="text-yellow hover:underline">Abrir</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown < items.length && (
        <button type="button" onClick={() => setShown((s) => s + PAGE)} className="self-center rounded-lg border border-line-strong px-3 py-1.5 text-sm text-muted hover:text-fg">
          Mostrar mais ({items.length - shown})
        </button>
      )}
    </div>
  );
}
