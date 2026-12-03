"use client";

import { useActionState } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import { outfitFor } from "@/lib/tibia-icons";
import { createCharacter, type OnboardingState } from "./actions";

const VOCATIONS = [
  ["knight", "Knight"],
  ["paladin", "Paladin"],
  ["sorcerer", "Sorcerer"],
  ["druid", "Druid"],
  ["monk", "Monk"],
] as const;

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
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[13px] font-medium text-muted">Vocação</legend>
        <div className="grid grid-cols-5 gap-2">
          {VOCATIONS.map(([value, name]) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-line-strong bg-ink px-1 py-2.5 text-xs font-medium text-muted has-[:checked]:border-yellow has-[:checked]:text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-yellow"
            >
              <input type="radio" name="vocation" value={value} required className="sr-only" />
              <TibiaIcon name={outfitFor(value)} size={44} />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-3 sm:flex-row">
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
