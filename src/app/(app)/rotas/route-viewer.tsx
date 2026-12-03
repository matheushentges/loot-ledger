"use client";

import { useState } from "react";
import { TibiaMap } from "@/components/map/tibia-map";
import { TibiaIcon } from "@/components/tibia-icon";
import { floorsUsed, GROUND_FLOOR, POI_TYPE_LABEL, POINT_KIND_LABEL, type RoutePoi, type RoutePoint } from "@/lib/routes";
import { END_MARKER, POI_MARKER, POINT_MARKER, START_MARKER, STOP_MARKER, type TibiaIconKey } from "@/lib/tibia-icons";

export function RouteViewer({ points, pois }: { points: RoutePoint[]; pois: RoutePoi[] }) {
  const floors = floorsUsed(points, pois);
  const [floor, setFloor] = useState(floors[0] ?? GROUND_FLOOR);
  // Legenda só com o que aparece nesta rota.
  const legend: [TibiaIconKey, string][] = [[START_MARKER, "Início"]];
  for (const k of new Set(points.map((p) => p.kind))) {
    const key = POINT_MARKER[k];
    if (key && !legend.some(([m]) => m === key)) legend.push([key, POINT_KIND_LABEL[k]]);
  }
  // Mesmo critério do TibiaMap para rotas longas mostradas só com paradas numeradas.
  if (points.length > 30 && points.some((p) => p.note)) legend.push([STOP_MARKER, "Parada numerada"]);
  legend.push([END_MARKER, "Fim"]);
  for (const t of new Set(pois.map((p) => p.type))) legend.push([POI_MARKER[t], POI_TYPE_LABEL[t]]);
  return (
    <div className="flex flex-col gap-2">
      <TibiaMap points={points} pois={pois} floor={floor} onFloorChange={setFloor} floorsHighlighted={floors} className="h-[520px]" />
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
        {legend.map(([key, label]) => (
          <span key={label} className="flex items-center gap-1.5">
            <TibiaIcon name={key} size={18} />
            {label}
          </span>
        ))}
      </div>
      <p className="text-[11px] text-faint">
        O traço animado segue o sentido do percurso. Toque ou passe o mouse nos marcadores para ver os detalhes; os andares destacados têm trechos da rota.
      </p>
    </div>
  );
}
