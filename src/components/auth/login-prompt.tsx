"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { requiresLogin } from "@/lib/protected-paths";
import { DiscordLoginButton } from "./discord-login-button";

const EVENT = "loot:login-prompt";

/** Abre o popup de login; depois de entrar, o usuário volta para `next`. */
export function openLoginPrompt(next: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: next }));
}

/** Botão "Entrar" que abre o popup e volta para a página atual depois do login. */
export function LoginTrigger({ className, children }: { className?: string; children: ReactNode }) {
  const path = usePathname();
  return (
    <button type="button" onClick={() => openLoginPrompt(path)} className={className}>
      {children}
    </button>
  );
}

// Para quem não está logado: em vez de mandar para a página inicial, links para áreas que exigem login
// (e os antigos links "/?next=...") abrem um popup perguntando se quer entrar com o Discord.
function loginTarget(a: HTMLAnchorElement): string | null {
  if (a.target && a.target !== "_self") return null;
  if (a.hasAttribute("download")) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === "/" && url.searchParams.has("next")) return url.searchParams.get("next");
  return requiresLogin(url.pathname) ? url.pathname + url.search : null;
}

export function LoginPrompt() {
  const ref = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState("/dashboard");

  useEffect(() => {
    const open = (target: string) => {
      setNext(target);
      if (!ref.current?.open) ref.current?.showModal();
    };
    const onEvent = (e: Event) => open((e as CustomEvent<string>).detail);
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      const target = loginTarget(a);
      if (target === null) return;
      e.preventDefault(); // o next/link respeita defaultPrevented e não navega
      open(target);
    };
    window.addEventListener(EVENT, onEvent);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(EVENT, onEvent);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="login-titulo"
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close();
      }}
      className="m-auto w-[min(420px,calc(100vw-32px))] rounded-2xl border border-line-strong bg-surface p-0 text-fg backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h2 id="login-titulo" className="text-xl font-bold">Entre para continuar</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Essa parte usa os seus dados (hunts, personagens e favoritos). Entre com a sua conta do Discord: sem senha para criar ou
              lembrar.
            </p>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="rounded-lg px-2 py-1 text-lg text-muted hover:bg-raised hover:text-fg">
            ×
          </button>
        </div>
        <DiscordLoginButton next={next} />
        <button type="button" onClick={() => ref.current?.close()} className="text-sm font-medium text-muted hover:text-fg">
          Agora não
        </button>
        <p className="text-xs leading-relaxed text-faint">
          Ao continuar você aceita os{" "}
          <Link href="/termos" className="underline" onClick={() => ref.current?.close()}>
            Termos
          </Link>{" "}
          e a{" "}
          <Link href="/privacidade" className="underline" onClick={() => ref.current?.close()}>
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </dialog>
  );
}
