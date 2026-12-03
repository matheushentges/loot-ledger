"use client";

import { useActionState } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import { outfitFor } from "@/lib/tibia-icons";
import { updateCharacter, type ActionResult } from "../actions";

const input = "rounded-lg border border-line-strong bg-ink px-3 py-2 text-sm text-fg focus:border-yellow focus:outline-none";
const label = "flex flex-col gap-1 text-xs font-medium text-muted";
const VOCATIONS = [
  ["knight", "Knight"],
  ["paladin", "Paladin"],
  ["sorcerer", "Sorcerer"],
  ["druid", "Druid"],
  ["monk", "Monk"],
] as const;

type Props = { id: string; name: string; vocation: string | null; level: number | null; goal: string | null; isPublic: boolean };

export function CharacterForm({ id, name, vocation, level, goal, isPublic }: Props) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(updateCharacter, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <label className={label}>
        Nome
        <input name="name" defaultValue={name} required minLength={2} maxLength={40} className={input} />
      </label>
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-muted">Vocação</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {VOCATIONS.map(([value, title]) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border border-line-strong bg-ink py-2 text-[11px] text-muted has-[:checked]:border-yellow has-[:checked]:text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-yellow"
            >
              <input type="radio" name="vocation" value={value} defaultChecked={vocation === value} required className="sr-only" />
              <TibiaIcon name={outfitFor(value)} size={34} />
              {title}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          Level
          <input name="level" type="number" defaultValue={level ?? ""} required min={1} max={5000} className={input} />
        </label>
        <label className={label}>
          Objetivo
          <select name="goal" defaultValue={goal ?? "xp"} className={input}>
            <option value="xp">Mais XP/h</option>
            <option value="lucro">Mais lucro</option>
            <option value="equilibrio">Equilíbrio</option>
          </select>
        </label>
      </div>
      <label className="flex items-start gap-2.5 rounded-lg border border-line bg-ink p-3 text-sm">
        <input type="checkbox" name="is_public" defaultChecked={isPublic} className="mt-0.5 accent-yellow" />
        <span>
          <span className="font-medium">Perfil público</span>
          <span className="block text-xs text-muted">
            Qualquer pessoa vê o nome, a vocação, o level e o set em uso, inclusive nas rotas que você publicar com este personagem.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-yellow px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {pending ? "Salvando…" : "Salvar personagem"}
        </button>
        {state.ok && <span className="text-sm text-positive" role="status">Salvo.</span>}
        {state.error && <span className="text-sm text-negative" role="alert">{state.error}</span>}
      </div>
    </form>
  );
}
