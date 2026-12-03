"use client";

import Link from "next/link";
import { useState } from "react";
import { TibiaMap } from "@/components/map/tibia-map";
import { floorsUsed, GROUND_FLOOR, type RoutePoi, type RoutePoint } from "@/lib/routes";

export type MapRoute = { id: string; title: string; points: RoutePoint[]; pois: RoutePoi[] } | null;

function RouteMap({ route, center }: { route: MapRoute; center: { x: number; y: number; z: number } | null }) {
  const pois: RoutePoi[] = route ? route.pois : center ? [{ ...center, type: "respawn", label: "Entrada da hunt" }] : [];
  const points = route?.points ?? [];
  const floors = floorsUsed(points, pois);
  const [floor, setFloor] = useState(floors[0] ?? center?.z ?? GROUND_FLOOR);
  return (
    <TibiaMap
      points={points}
      pois={pois}
      floor={floor}
      onFloorChange={setFloor}
      floorsHighlighted={floors}
      center={center ?? null}
      className="h-[460px]"
    />
  );
}

export function SpotMap({ slug, hunt, access, center }: { slug: string; hunt: MapRoute; access: MapRoute; center: { x: number; y: number; z: number } | null }) {
  // Sem rota da hunt, abre no "Como chegar" (quando existe) para não mostrar um mapa sem trajeto.
  const [mode, setMode] = useState<"hunt" | "acesso">(!hunt && access ? "acesso" : "hunt");
  const route = mode === "hunt" ? hunt : access;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-2 border-b border-line p-3">
        {(["hunt", "acesso"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${mode === m ? "bg-yellow text-ink" : "text-muted hover:text-fg"}`}
          >
            {m === "hunt" ? "Rota da hunt" : "Como chegar"}
          </button>
        ))}
        <span className="flex-1" />
        {route ? (
          <Link href={`/rotas/${route.id}`} className="min-w-0 truncate text-xs text-info hover:underline">{route.title}</Link>
        ) : (
          <Link href={`/rotas/nova?spot=${slug}${mode === "acesso" ? "&tipo=acesso" : ""}`} className="text-xs text-yellow hover:underline">
            {mode === "hunt" ? "Sem rota ainda · desenhar" : "Sem caminho ainda · desenhar"}
          </Link>
        )}
      </div>
      <div className="relative p-3">
        <RouteMap key={mode} route={route} center={center} />
        {!route && (
          <p className="pointer-events-none absolute inset-x-6 bottom-6 z-[500] rounded-lg bg-ink/85 px-3 py-2 text-center text-xs text-muted">
            {mode === "hunt"
              ? "Ninguém publicou a rota desta hunt ainda. O mapa mostra só a entrada."
              : "Ninguém publicou o caminho até esta hunt ainda."}
          </p>
        )}
      </div>
      {mode === "hunt" ? (
        access ? (
          <button type="button" onClick={() => setMode("acesso")} className="block w-full bg-yellow py-3 text-center text-sm font-bold tracking-wide text-ink hover:brightness-110">
            COMO CHEGAR AQUI
          </button>
        ) : (
          <Link href={`/rotas/nova?spot=${slug}&tipo=acesso`} className="block w-full bg-yellow py-3 text-center text-sm font-bold tracking-wide text-ink hover:brightness-110">
            DESENHAR “COMO CHEGAR AQUI”
          </Link>
        )
      ) : (
        <button type="button" onClick={() => setMode("hunt")} className="block w-full bg-raised py-3 text-center text-sm font-bold tracking-wide text-fg hover:bg-blue-soft">
          VOLTAR PARA A ROTA DA HUNT
        </button>
      )}
    </div>
  );
}
