"use client";

import { useActionState } from "react";
import { fetchBoostedNow, saveBoosted, type BoostedFormState } from "./actions";

const input = "rounded-lg border border-line-strong bg-ink px-3 py-2 text-sm text-fg focus:border-yellow focus:outline-none";
const label = "flex flex-col gap-1 text-xs font-medium text-muted";

export function BoostedForm({ creature, boss, names }: { creature: string; boss: string; names: string[] }) {
  const [state, action, pending] = useActionState<BoostedFormState, FormData>(saveBoosted, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Boosted boss
          <input name="boss" defaultValue={boss} maxLength={60} placeholder="The Moonlight Aster" className={input} />
        </label>
        <label className={label}>
          Boosted creature
          <input name="creature" defaultValue={creature} maxLength={60} list="criaturas" placeholder="Crusader" className={input} />
        </label>
      </div>
      <datalist id="criaturas">
        {names.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-yellow px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {pending ? "Salvando…" : "Salvar boostados de hoje"}
        </button>
        {state.ok && <span className="text-sm text-positive" role="status">Salvo. Já aparece no cabeçalho.</span>}
        {state.error && <span className="text-sm text-negative" role="alert">{state.error}</span>}
      </div>
    </form>
  );
}

export function FetchNowButton() {
  const [state, action, pending] = useActionState<BoostedFormState>(fetchBoostedNow, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold text-fg hover:border-yellow disabled:opacity-50">
        {pending ? "Buscando…" : "Buscar agora no RubinOT"}
      </button>
      {state.ok && <span className="text-sm text-positive" role="status">Atualizado pela API.</span>}
      {state.error && <span className="text-sm text-negative" role="alert">{state.error}</span>}
    </form>
  );
}
