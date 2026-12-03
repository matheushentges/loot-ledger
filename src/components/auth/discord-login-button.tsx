"use client";

import { useState } from "react";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

export function DiscordLoginButton({ size = "lg", next: nextPath }: { size?: "lg" | "sm"; next?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login() {
    setPending(true);
    setError(null);
    const next = safeNext(nextPath ?? new URLSearchParams(window.location.search).get("next"));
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
        className={`bg-discord font-semibold text-white transition hover:brightness-110 disabled:opacity-60 ${
          size === "sm" ? "whitespace-nowrap rounded-lg px-3.5 py-2 text-sm" : "rounded-[10px] px-6 py-3.5 text-[15px]"
        }`}
      >
        {pending ? (
          "Abrindo o Discord…"
        ) : size === "sm" ? (
          <>
            Entrar<span className="hidden sm:inline"> com Discord</span>
          </>
        ) : (
          "Continuar com Discord"
        )}
      </button>
      {error && <p className="text-xs text-negative" role="alert">{error}</p>}
    </div>
  );
}
