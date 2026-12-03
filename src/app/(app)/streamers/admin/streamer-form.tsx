"use client";

import { useActionState, useEffect, useRef } from "react";
import { addStreamer, type StreamerFormState } from "../actions";

const input = "rounded-lg border border-line-strong bg-ink px-3 py-2 text-sm text-fg focus:border-yellow focus:outline-none";
const label = "flex flex-col gap-1 text-xs font-medium text-muted";

export function StreamerForm() {
  const [state, action, pending] = useActionState<StreamerFormState, FormData>(addStreamer, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>
          Nome
          <input name="name" required minLength={2} maxLength={40} className={input} />
        </label>
        <label className={label}>
          Twitch (login ou link)
          <input name="twitch" placeholder="twitch.tv/canal" className={input} />
        </label>
        <label className={label}>
          Kick (canal ou link)
          <input name="kick" placeholder="kick.com/canal" className={input} />
        </label>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <label className={label}>
          Ordem
          <input name="sort_order" type="number" defaultValue={0} className={`${input} w-24`} />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input name="featured" type="checkbox" className="size-4 accent-yellow" />
          Divulga o Loot Ledger (destaque)
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-yellow px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {pending ? "Cadastrando…" : "Cadastrar streamer"}
        </button>
        {state.ok && <span className="text-sm text-positive" role="status">Cadastrado.</span>}
        {state.error && <span className="text-sm text-negative" role="alert">{state.error}</span>}
      </div>
    </form>
  );
}
