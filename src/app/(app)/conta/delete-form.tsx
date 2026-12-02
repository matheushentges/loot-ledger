"use client";

import { useActionState } from "react";
import { deleteAccount, type DeleteState } from "./actions";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        Apaga para sempre sua conta e tudo ligado a ela: personagens, hunts, histórico de level, rotas e votos. Não dá para desfazer.
      </p>
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-muted">
        Digite EXCLUIR para confirmar
        <input name="confirm" autoComplete="off" className="rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-negative focus:outline-none" />
      </label>
      {state.error && <p className="text-sm text-negative" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="self-start rounded-lg border border-negative px-4 py-2 text-sm font-semibold text-negative hover:bg-negative/10 disabled:opacity-60">
        {pending ? "Excluindo…" : "Excluir minha conta"}
      </button>
    </form>
  );
}
