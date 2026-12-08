"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import { setActiveCharacter } from "@/app/(app)/personagens/actions";
import { VOCATION_LABELS } from "@/lib/labels";
import { outfitFor } from "@/lib/tibia-icons";

export type SwitcherCharacter = { id: string; name: string; vocation: string | null; level: number | null };

function detail(c: SwitcherCharacter) {
  return `${c.vocation ? VOCATION_LABELS[c.vocation] ?? "Vocação ?" : "Vocação ?"} · Level ${c.level ?? "?"}`;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 text-yellow">
      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SwapIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 shrink-0">
      <path d="M5 2.5v11M5 2.5L2.5 5M5 2.5L7.5 5M11 13.5v-11M11 13.5L8.5 11M11 13.5l2.5-2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Lista de personagens para escolher o ativo. Usada no popover da sidebar e no menu do avatar (mobile).
 * `onPicked` roda depois que a troca termina (fecha o popover).
 */
export function CharacterOptions({ characters, activeId, onPicked }: { characters: SwitcherCharacter[]; activeId: string; onPicked?: () => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function pick(id: string) {
    if (id === activeId) return onPicked?.();
    setError(null);
    startTransition(async () => {
      const res = await setActiveCharacter(id);
      if (res.error) setError(res.error);
      else onPicked?.();
    });
  }

  return (
    <div className={pending ? "opacity-60" : undefined} aria-busy={pending}>
      <ul role="listbox" aria-label="Personagem ativo" className="flex flex-col gap-0.5">
        {characters.map((c) => {
          const active = c.id === activeId;
          return (
            <li key={c.id} role="option" aria-selected={active}>
              <button
                type="button"
                disabled={pending}
                onClick={() => pick(c.id)}
                className="ti-host flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-raised disabled:cursor-wait"
              >
                <TibiaIcon name={outfitFor(c.vocation)} size={28} />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm ${active ? "font-semibold text-fg" : "font-medium"}`}>{c.name}</span>
                  <span className="block truncate text-[11px] text-muted">{detail(c)}</span>
                </span>
                {active && <CheckIcon />}
              </button>
            </li>
          );
        })}
      </ul>
      {error && <p className="px-2.5 pt-1 text-xs text-negative">{error}</p>}
    </div>
  );
}

/** Card do personagem ativo no canto da sidebar; com 2+ personagens abre a lista para trocar. */
export function CharacterSwitcher({ characters, activeId }: { characters: SwitcherCharacter[]; activeId: string }) {
  const active = characters.find((c) => c.id === activeId) ?? characters[0];
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canSwitch = characters.length > 1;

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const body = (
    <>
      <span className="flex items-center justify-between text-[10px] font-semibold tracking-[0.08em] text-faint">
        PERSONAGEM ATIVO
        {canSwitch && (
          <span className="inline-flex items-center gap-1 text-muted group-hover:text-yellow">
            <SwapIcon />
            Trocar
          </span>
        )}
      </span>
      <span className="mt-1.5 flex items-center gap-2.5">
        <TibiaIcon name={outfitFor(active.vocation)} size={36} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{active.name}</span>
          <span className="block text-xs text-muted">{detail(active)}</span>
        </span>
      </span>
    </>
  );

  if (!canSwitch) {
    return <div className="ti-host block rounded-xl border border-line bg-raised p-3.5">{body}</div>;
  }

  return (
    <div ref={rootRef} className="relative">
      {open && (
        <div className="absolute inset-x-0 bottom-full z-[1000] mb-2 rounded-xl border border-line-strong bg-surface p-1.5 shadow-xl">
          <CharacterOptions
            characters={characters}
            activeId={active.id}
            onPicked={() => {
              setOpen(false);
              buttonRef.current?.focus();
            }}
          />
          <div className="my-1.5 border-t border-line" />
          <Link href="/personagens" onClick={() => setOpen(false)} className="block rounded-md px-2.5 py-1.5 text-xs text-muted hover:bg-raised hover:text-yellow">
            Gerenciar personagens
          </Link>
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`ti-host group block w-full rounded-xl border bg-raised p-3.5 text-left transition-colors hover:border-line-strong ${open ? "border-line-strong" : "border-line"}`}
      >
        {body}
      </button>
    </div>
  );
}
