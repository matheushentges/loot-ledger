"use client";

import { useSearchParams } from "next/navigation";

/** Aviso exibido na home quando o proxy encerra a sessão de um usuário bloqueado. */
export function BlockedNotice() {
  const params = useSearchParams();
  if (params.get("bloqueado") !== "1") return null;
  return (
    <p role="alert" className="rounded-lg border border-negative/40 bg-negative/10 px-3.5 py-2.5 text-sm text-negative">
      Seu acesso foi bloqueado pela administração. Se achar que é um engano, fale com o suporte.
    </p>
  );
}
