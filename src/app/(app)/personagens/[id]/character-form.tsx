"use client";

import { useActionState, useState } from "react";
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

type Props = { id: string; name: string; vocation: string | null; level: number | null; goal: string | null; isPublic: boolean; showStats: boolean; hideFromRanking: boolean };

export function CharacterForm({ id, name, vocation, level, goal, isPublic, showStats, hideFromRanking }: Props) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(updateCharacter, {});
  const [pub, setPub] = useState(isPublic);
  const [stats, setStats] = useState(isPublic && showStats);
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
        <input
          type="checkbox"
          name="is_public"
          checked={pub}
          onChange={(e) => {
            setPub(e.target.checked);
            if (!e.target.checked) setStats(false);
          }}
          className="mt-0.5 accent-yellow"
        />
        <span>
          <span className="font-medium">Perfil público</span>
          <span className="block text-xs text-muted">
            Aparece na Comunidade: qualquer pessoa vê o nome, a vocação, o level, o mundo e os seus sets, inclusive nas rotas que você publicar com este personagem.
          </span>
        </span>
      </label>
      <label className={`flex items-start gap-2.5 rounded-lg border border-line bg-ink p-3 text-sm ${pub ? "" : "opacity-50"}`}>
        <input type="checkbox" name="show_stats" checked={stats} disabled={!pub} onChange={(e) => setStats(e.target.checked)} className="mt-0.5 accent-yellow" />
        <span>
          <span className="font-medium">Mostrar estatísticas das minhas hunts</span>
          <span className="block text-xs text-muted">
            XP/h e lucro/h medianos, horas caçadas e os spots onde você caça aparecem no seu perfil e no ranking da Comunidade. Hunts
            individuais nunca são mostradas.{!pub && " Requer perfil público."}
          </span>
        </span>
      </label>
      <label className="flex items-start gap-2.5 rounded-lg border border-line bg-ink p-3 text-sm">
        <input type="checkbox" name="hide_from_ranking" defaultChecked={hideFromRanking} className="mt-0.5 accent-yellow" />
        <span>
          <span className="font-medium">Ocultar do ranking mensal</span>
          <span className="block text-xs text-muted">
            Por padrão, o nome, a vocação, o mundo e o total de XP e de profit do mês podem aparecer no pódio do ranking mensal. Hunts
            individuais nunca são mostradas.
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
