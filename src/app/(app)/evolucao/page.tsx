import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { getActiveCharacter, VOCATION_LABEL } from "@/lib/auth";
import { buildEvolution, type Point } from "@/lib/evolution";
import { formatCompact } from "@/lib/hunt-parser";
import { createClient } from "@/lib/supabase/server";
import { LevelForm } from "./level-form";

export const metadata: Metadata = { title: "Evolução" };

const fmtDate = (t: number) => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium md:text-[28px]">{value}</p>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  );
}

function LevelChart({ points }: { points: Point[] }) {
  if (points.length < 2) {
    return <p className="py-10 text-center text-sm text-muted">Importe hunts para ver a curva de evolução.</p>;
  }
  const W = 700, H = 220, P = 8;
  const t0 = points[0].t, t1 = points.at(-1)!.t;
  const lo = Math.floor(Math.min(...points.map((p) => p.level)));
  const hi = Math.ceil(Math.max(...points.map((p) => p.level))) || lo + 1;
  const x = (t: number) => P + ((t - t0) / Math.max(t1 - t0, 1)) * (W - 2 * P);
  const y = (l: number) => H - P - ((l - lo) / Math.max(hi - lo, 1)) * (H - 2 * P);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.level).toFixed(1)}`).join(" ");
  const last = points.at(-1)!;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" role="img" aria-label="Gráfico de level ao longo do tempo">
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1="0" x2={W} y1={P + (i * (H - 2 * P)) / 4} y2={P + (i * (H - 2 * P)) / 4} stroke="var(--color-line)" />
        ))}
        <path d={`${d} L${x(last.t)} ${H} L${x(t0)} ${H} Z`} fill="var(--color-yellow)" opacity="0.1" />
        <path d={d} fill="none" stroke="var(--color-yellow)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(last.t)} cy={y(last.level)} r="5" fill="var(--color-yellow)" />
      </svg>
      <div className="flex justify-between text-[11px] text-faint">
        <span>{fmtDate(t0)} · Lv {lo}</span>
        <span>{fmtDate(t1)} · Lv {hi}</span>
      </div>
    </div>
  );
}

async function EvolutionContent() {
  const character = await getActiveCharacter();
  if (!character) {
    return (
      <EmptyState title="Cadastre seu personagem" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        A evolução é calculada por personagem.
      </EmptyState>
    );
  }

  const supabase = await createClient();
  const [{ data: snaps }, { data: hunts }] = await Promise.all([
    supabase.from("character_snapshots").select("taken_at, level, experience").eq("character_id", character.id).order("taken_at"),
    supabase.from("hunts").select("started_at, duration_seconds, xp, raw_xp").eq("character_id", character.id).order("started_at").limit(2000),
  ]);
  const ev = buildEvolution(snaps ?? [], hunts ?? []);
  const maxWeek = Math.max(...ev.weekly.map((w) => w.xp), 1);

  return (
    <>
      <p className="-mt-4 mb-6 text-sm text-muted">
        {character.name}
        {character.vocation ? ` · ${VOCATION_LABEL[character.vocation]}` : ""} · level estimado pelo XP das hunts
      </p>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Kpi label="Level atual" value={ev.current ? String(ev.current.level) : "—"} hint={ev.current ? `${Math.floor(ev.current.progress * 100)}% para o próximo` : undefined} />
        <Kpi label="XP ganho (30d)" value={formatCompact(ev.xp30d)} />
        <Kpi label="Média por dia" value={formatCompact(Math.round(ev.avgPerDay))} />
        <Kpi label="Próximo level" value={ev.daysToNext == null ? "—" : ev.daysToNext < 1 ? "< 1 dia" : `~ ${Math.ceil(ev.daysToNext)} dias`} hint="no ritmo dos últimos 30 dias" />
      </div>
      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card title="Level ao longo do tempo">
          <LevelChart points={ev.points} />
        </Card>
        <div className="flex flex-col gap-4">
          <Card title="Marcos recentes">
            {ev.levelUps.length === 0 ? (
              <p className="text-sm text-muted">Os level ups detectados pelas hunts aparecem aqui.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {ev.levelUps.map((u) => (
                  <li key={u.level} className="flex items-center gap-3">
                    <span className="size-2 rounded-full bg-yellow" aria-hidden />
                    <span className="flex-1 text-sm font-semibold">Level {u.level}</span>
                    <span className="text-xs text-muted">{fmtDate(u.t)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Corrigir level">
            <LevelForm characterId={character.id} estimatedLevel={ev.current?.level ?? character.level} />
          </Card>
        </div>
      </div>
      <Card title="XP por semana" right="últimas 8 semanas">
        <div className="flex h-36 items-end gap-3">
          {ev.weekly.map((w, i) => (
            <div key={w.weekStart} className="flex h-full flex-1 flex-col justify-end gap-1">
              <div className={`rounded-t ${i === ev.weekly.length - 1 ? "bg-yellow" : "bg-blue"}`} style={{ height: `${Math.max(2, (w.xp / maxWeek) * 100)}%` }} title={`${formatCompact(w.xp)} XP`} />
              <span className="text-center font-mono text-[10px] text-faint">{fmtDate(w.weekStart)}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

export default function EvolucaoPage() {
  return (
    <>
      <PageHeader title="Evolução do personagem" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <EvolutionContent />
      </Suspense>
    </>
  );
}
