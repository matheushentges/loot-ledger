"use client";

import { useState } from "react";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

export function DiscordLoginButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login() {
    setPending(true);
    setError(null);
    const next = safeNext(new URLSearchParams(window.location.search).get("next"));
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`, scopes: "identify" },
    });
    if (error) {
      setError("Não foi possível iniciar o login. Tente de novo.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={login}
        disabled={pending}
        className="rounded-[10px] bg-discord py-3.5 text-[15px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Abrindo o Discord…" : "Continuar com Discord"}
      </button>
      {error && <p className="text-xs text-negative" role="alert">{error}</p>}
    </div>
  );
}
