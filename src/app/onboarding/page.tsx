import type { Metadata } from "next";
import { LogoMark } from "@/components/brand/pixel-art";
import { Wordmark } from "@/components/shell/app-shell";

export const metadata: Metadata = { title: "Cadastrar personagem" };

const STEPS = ["Conta Discord", "Personagem", "Primeira hunt"];

function Field({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <label className="flex flex-1 flex-col gap-1.5 text-[13px] font-medium text-muted">
      {label}
      <input
        disabled
        placeholder={placeholder}
        className="rounded-lg border border-line-strong bg-ink px-3.5 py-3 text-sm text-fg placeholder:text-faint"
      />
    </label>
  );
}

export default function OnboardingPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center gap-7 px-5 py-12">
      <div className="flex items-center gap-2.5">
        <LogoMark size={28} />
        <Wordmark />
      </div>
      <ol className="flex flex-wrap items-center justify-center gap-3 text-[13px]">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-2 ${i === 1 ? "font-semibold text-fg" : "text-muted"}`}>
            <span
              className={`grid size-6 place-items-center rounded-full border text-xs ${
                i === 0 ? "border-yellow bg-yellow text-ink" : i === 1 ? "border-yellow text-yellow" : "border-line-strong"
              }`}
            >
              {i === 0 ? "✓" : i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>
      <section className="flex w-full max-w-xl flex-col gap-5 rounded-2xl border border-line-strong bg-surface p-8">
        <h1 className="text-2xl font-bold">Cadastre seu personagem</h1>
        <p className="text-sm leading-relaxed text-muted">
          Buscamos level e vocação pelo nome no RubinOT. Você informa o set que está usando para refinar as recomendações.
        </p>
        <Field label="Nome do personagem" placeholder="Ex.: Sir Valdemar" />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Field label="Set equipado" placeholder="Ex.: Soul War (completo)" />
          <Field label="Objetivo principal" placeholder="Mais XP/h" />
        </div>
        <button type="button" disabled className="rounded-lg bg-yellow py-3.5 text-sm font-semibold text-ink opacity-60">
          Disponível após o login com Discord
        </button>
      </section>
    </div>
  );
}
