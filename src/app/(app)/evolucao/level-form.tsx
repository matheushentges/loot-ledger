"use client";

import { useActionState } from "react";
import { updateLevel, type LevelState } from "./actions";

const control = "w-full rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";

export function LevelForm({ characterId, estimatedLevel }: { characterId: string; estimatedLevel: number | null }) {
  const [state, action, pending] = useActionState<LevelState, FormData>(updateLevel, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="character_id" value={characterId} />
      <p className="text-xs text-muted">
        A evolução é estimada pelo XP das hunts importadas. Se o level no jogo estiver diferente, corrija aqui.
      </p>
      <div className="flex gap-2">
        <label className="flex-1 text-[12px] font-medium text-muted">
          Level atual
          <input name="level" type="number" min={1} max={5000} required defaultValue={estimatedLevel ?? undefined} className={control} />
        </label>
        <label className="w-24 text-[12px] font-medium text-muted">
          % do level
          <input name="percent" inputMode="decimal" placeholder="0" className={control} />
        </label>
      </div>
      {state.error && <p className="text-xs text-negative" role="alert">{state.error}</p>}
      {state.ok && <p className="text-xs text-positive">Level atualizado.</p>}
      <button type="submit" disabled={pending} className="rounded-lg border border-line-strong bg-raised py-2 text-[13px] font-semibold hover:bg-blue-soft disabled:opacity-60">
        {pending ? "Salvando…" : "Atualizar level"}
      </button>
    </form>
  );
}
