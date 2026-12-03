"use client";

import { useActionState, useEffect, useRef } from "react";
import { addSupporter, type SupporterFormState } from "../actions";

const input = "rounded-lg border border-line-strong bg-ink px-3 py-2 text-sm text-fg focus:border-yellow focus:outline-none";
const label = "flex flex-col gap-1 text-xs font-medium text-muted";

export function SupporterForm() {
  const [state, action, pending] = useActionState<SupporterFormState, FormData>(addSupporter, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_150px]">
        <label className={label}>
          Personagem
          <input name="character_name" required minLength={2} maxLength={40} className={input} />
        </label>
        <label className={label}>
          Mundo (opcional)
          <input name="world" maxLength={30} className={input} />
        </label>
        <label className={label}>
          Forma
          <select name="method" defaultValue="coins" className={input}>
            <option value="coins">Rubini Coins</option>
            <option value="pix">Pix</option>
          </select>
        </label>
      </div>
      <label className={label}>
        Mensagem (opcional, até 140)
        <input name="message" maxLength={140} className={input} />
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-yellow px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {pending ? "Adicionando…" : "Adicionar ao mural"}
        </button>
        {state.ok && <span className="text-sm text-positive" role="status">Adicionado.</span>}
        {state.error && <span className="text-sm text-negative" role="alert">{state.error}</span>}
      </div>
    </form>
  );
}
