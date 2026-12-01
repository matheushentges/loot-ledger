"use client";

import { useActionState } from "react";
import { createCharacter, type OnboardingState } from "./actions";

const input = "rounded-lg border border-line-strong bg-ink px-3.5 py-3 text-sm text-fg placeholder:text-faint focus:border-yellow focus:outline-none";
const label = "flex flex-1 flex-col gap-1.5 text-[13px] font-medium text-muted";

export function OnboardingForm() {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(createCharacter, {});

  return (
    <form action={action} className="flex flex-col gap-5">
      <label className={label}>
        Nome do personagem
        <input name="name" required minLength={2} maxLength={40} placeholder="Ex.: Sir Valdemar" className={input} />
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className={label}>
          Vocação
          <select name="vocation" required defaultValue="" className={input}>
            <option value="" disabled>Escolha…</option>
            <option value="knight">Knight</option>
            <option value="paladin">Paladin</option>
            <option value="sorcerer">Sorcerer</option>
            <option value="druid">Druid</option>
            <option value="monk">Monk</option>
          </select>
        </label>
        <label className={label}>
          Level
          <input name="level" type="number" required min={1} max={5000} placeholder="Ex.: 412" className={input} />
        </label>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className={label}>
          Set equipado (opcional)
          <input name="equipment_set" maxLength={80} placeholder="Ex.: Soul War (completo)" className={input} />
        </label>
        <label className={label}>
          Objetivo principal
          <select name="goal" required defaultValue="xp" className={input}>
            <option value="xp">Mais XP/h</option>
            <option value="lucro">Mais lucro</option>
            <option value="equilibrio">Equilíbrio</option>
          </select>
        </label>
      </div>
      {state.error && (
        <p className="text-sm text-negative" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="rounded-lg bg-yellow py-3.5 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-60">
        {pending ? "Salvando…" : "Confirmar e continuar"}
      </button>
      <p className="text-xs text-faint">A busca automática do personagem no site do RubinOT entra numa próxima etapa.</p>
    </form>
  );
}
