"use client";

import { useState } from "react";
import { TibiaMap } from "@/components/map/tibia-map";
import { floorsUsed, GROUND_FLOOR, POI_COLOR, POI_TYPE_LABEL, type RoutePoi, type RoutePoint } from "@/lib/routes";

export function RouteViewer({ points, pois }: { points: RoutePoint[]; pois: RoutePoi[] }) {
  const floors = floorsUsed(points, pois);
  const [floor, setFloor] = useState(floors[0] ?? GROUND_FLOOR);
  const usedPoiTypes = [...new Set(pois.map((p) => p.type))];
  return (
    <div className="flex flex-col gap-2">
      <TibiaMap points={points} pois={pois} floor={floor} onFloorChange={setFloor} floorsHighlighted={floors} className="h-[520px]" />
      <div className="flex flex-wrap gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-positive" />Início</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-yellow" />Troca de andar</span>
        {usedPoiTypes.map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: POI_COLOR[t] }} />
            {POI_TYPE_LABEL[t]}
          </span>
        ))}
      </div>
    </div>
  );
}
