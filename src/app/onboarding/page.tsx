import type { Metadata } from "next";
import { LogoMark } from "@/components/brand/pixel-art";
import { Wordmark } from "@/components/shell/app-shell";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Cadastrar personagem" };

const STEPS = ["Conta Discord", "Personagem", "Primeira hunt"];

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
        <OnboardingForm />
      </section>
    </div>
  );
}
