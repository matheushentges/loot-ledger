import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Importar hunt" };

const EXEMPLO = `Session data: From 2025-11-28, 21:04:12 to 2025-11-28, 23:18:40
Session: 02:14h
Raw XP Gain: 4,120,000
Loot: 1,512,400
Supplies: 534,400
Balance: 978,000
Killed Monsters:
  1420x Dragon Lord`;

export default function ImportarPage() {
  return (
    <>
      <PageHeader title="Importar hunt" subtitle="Cole o texto do Hunt Analyser do jogo. Conferimos antes de salvar." />
      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        <Card title="1. Cole o log da sessão" right="Hunt Analyser">
          <textarea
            disabled
            rows={12}
            placeholder={EXEMPLO}
            className="w-full resize-none rounded-lg border border-line-strong bg-ink p-4 font-mono text-xs leading-6 text-fg placeholder:text-faint"
          />
          <p className="mt-3 text-xs text-faint">O parser entra na Etapa 4 do roadmap, testado com logs reais.</p>
        </Card>
        <Card title="2. Prévia do que foi lido" right="confira">
          <p className="text-sm text-muted">A prévia aparece aqui depois que você colar o log.</p>
        </Card>
      </div>
    </>
  );
}
