"use client";

import { useActionState, useMemo, useState } from "react";
import { formatCompact, formatDuration, parseHuntLog, perHour } from "@/lib/hunt-parser";
import { saveHunt, type ImportState } from "./actions";

type Props = { characters: { id: string; name: string }[]; spotNames: string[]; defaultCharacterId?: string };

const control = "rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";

export function ImportForm({ characters, spotNames, defaultCharacterId }: Props) {
  const [log, setLog] = useState("");
  const [state, action, pending] = useActionState<ImportState, FormData>(saveHunt, {});
  const result = useMemo(() => (log.trim() ? parseHuntLog(log) : null), [log]);
  const h = result?.ok ? result.hunt : null;

  const rows: [string, string][] = h
    ? [
        ["Início", h.startLocal ? h.startLocal.replace("T", " · ").slice(0, 18) : "não informado"],
        ["Duração", formatDuration(h.durationSeconds)],
        ["XP/h bruto", formatCompact(perHour(h.rawXp ?? h.xp, h.durationSeconds))],
        ["Lucro/h", `${formatCompact(perHour(h.balance, h.durationSeconds))} gp`],
        ["Loot / Supplies", `${formatCompact(h.loot)} / ${formatCompact(h.supplies)}`],
        ["Monstros", `${h.monsters.length} tipos · ${h.monsters.reduce((s, m) => s + m.count, 0).toLocaleString("pt-BR")} abates`],
      ]
    : [];

  return (
    <form
      action={(fd) => {
        fd.set("tz_offset", String(new Date().getTimezoneOffset()));
        action(fd);
      }}
      className="grid gap-4 lg:grid-cols-[1fr_400px]">
      <section className="rounded-xl border border-line bg-surface p-5">
        <div className="mb-4 flex items-center">
          <h2 className="flex-1 text-[15px] font-semibold">1. Cole o log da sessão</h2>
          <span className="text-xs text-muted">Hunt Analyser</span>
        </div>
        <textarea
          name="log"
          value={log}
          onChange={(e) => setLog(e.target.value)}
          rows={14}
          spellCheck={false}
          placeholder={"No jogo, abra o Hunt Analyser e use o botão de copiar.\nDepois cole aqui (Ctrl+V)."}
          className="w-full resize-y rounded-lg border border-line-strong bg-ink p-4 font-mono text-xs leading-6 text-fg placeholder:text-faint focus:border-yellow focus:outline-none"
        />
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex items-center">
          <h2 className="flex-1 text-[15px] font-semibold">2. Confira e salve</h2>
        </div>

        {!result && <p className="text-sm text-muted">A prévia aparece aqui assim que você colar o log.</p>}
        {result && !result.ok && (
          <p className="rounded-lg bg-raised p-3 text-sm text-negative" role="alert">
            {result.error}
          </p>
        )}
        {h && (
          <dl className="flex flex-col">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center border-b border-line py-2 text-[13px]">
                <dt className="flex-1 text-muted">{k}</dt>
                <dd className="font-mono font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {result?.ok && result.warnings.length > 0 && (
          <ul className="text-xs text-muted">
            {result.warnings.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        )}

        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-muted">
          Personagem
          <select name="character_id" required defaultValue={defaultCharacterId ?? characters[0]?.id} className={control}>
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-muted">
          Spot (opcional)
          <input name="spot" list="spot-names" placeholder="Detectar pelos monstros" className={control} />
          <datalist id="spot-names">
            {spotNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </label>

        {state.error && (
          <p className="text-sm text-negative" role="alert">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={!h || pending}
          className="rounded-lg bg-yellow py-3 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-50"
        >
          {pending ? "Salvando…" : "Salvar hunt"}
        </button>
      </section>
    </form>
  );
}
