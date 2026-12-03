"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef, useState } from "react";
import {
  floorUrl, fromLatLng, GROUND_FLOOR, MAP_BOUNDS, POI_COLOR, POI_TYPE_LABEL, POINT_KIND_LABEL, toLatLng,
  type RoutePoi, type RoutePoint,
} from "@/lib/routes";

type Props = {
  points: RoutePoint[];
  pois: RoutePoi[];
  floor: number;
  onFloorChange: (z: number) => void;
  floorsHighlighted?: number[];
  editable?: boolean;
  onMapClick?: (x: number, y: number, z: number) => void;
  center?: { x: number; y: number } | null;
  className?: string;
};

const FLOOR_CHANGE = new Set(["stairs_up", "stairs_down", "rope", "hole", "ladder", "teleport"]);
/** Distância (sqm) entre as setas de sentido desenhadas sobre a rota. */
const ARROW_EVERY = 7;

function floorLabel(z: number) {
  if (z === GROUND_FLOOR) return `Andar ${z} (térreo)`;
  return z < GROUND_FLOOR ? `Andar ${z} (+${GROUND_FLOOR - z})` : `Andar ${z} (−${z - GROUND_FLOOR})`;
}

export function TibiaMap({ points, pois, floor, onFloorChange, floorsHighlighted = [], editable, onMapClick, center, className = "h-[480px]" }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const overlay = useRef<Leaflet.ImageOverlay | null>(null);
  const drawings = useRef<Leaflet.LayerGroup | null>(null);
  const [ready, setReady] = useState(false);
  const clickRef = useRef(onMapClick);
  const floorRef = useRef(floor);
  useEffect(() => {
    clickRef.current = onMapClick;
    floorRef.current = floor;
  }, [onMapClick, floor]);
  const initialCenter = useRef(center ?? (points[0] ? { x: points[0].x, y: points[0].y } : { x: 32369, y: 32241 }));

  // cria o mapa uma única vez
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const lib = await import("leaflet");
      if (cancelled || !el.current || map.current) return;
      L.current = lib;
      const bounds: Leaflet.LatLngBoundsExpression = [[-MAP_BOUNDS.height, 0], [0, MAP_BOUNDS.width]];
      const m = lib.map(el.current, {
        crs: lib.CRS.Simple, minZoom: -2, maxZoom: 4, zoomSnap: 0.5, attributionControl: true,
        maxBounds: lib.latLngBounds(bounds).pad(0.1),
      });
      m.attributionControl.setPrefix(false);
      m.attributionControl.addAttribution('Mapa: <a href="https://tibiamaps.io" target="_blank" rel="noopener">tibiamaps.io</a> · © CipSoft');
      const c = initialCenter.current;
      m.setView(toLatLng(c.x + 0.5, c.y + 0.5), 2);
      m.on("click", (e: Leaflet.LeafletMouseEvent) => {
        const { x, y } = fromLatLng(e.latlng.lat, e.latlng.lng);
        clickRef.current?.(x, y, floorRef.current);
      });
      drawings.current = lib.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // troca a imagem do andar e redesenha
  useEffect(() => {
    {
      const lib = L.current, m = map.current, group = drawings.current;
      if (!ready || !lib || !m || !group) return;
      const bounds: Leaflet.LatLngBoundsExpression = [[-MAP_BOUNDS.height, 0], [0, MAP_BOUNDS.width]];
      overlay.current?.remove();
      overlay.current = lib.imageOverlay(floorUrl(floor), bounds, { className: "pixelated", crossOrigin: true }).addTo(m);
      overlay.current.bringToBack();

      group.clearLayers();
      const cell = (x: number, y: number) => toLatLng(x + 0.5, y + 0.5);
      // Linha contínua por trecho no mesmo andar, com setas indicando o sentido do trajeto.
      let run: Leaflet.LatLngExpression[] = [];
      const flush = () => {
        if (run.length > 1) lib.polyline(run, { color: "#FACC15", weight: 3, opacity: 0.9 }).addTo(group);
        run = [];
      };
      let sinceArrow = ARROW_EVERY / 2;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (a.z !== floor || b.z !== floor) {
          flush();
          continue;
        }
        if (run.length === 0) run.push(cell(a.x, a.y));
        run.push(cell(b.x, b.y));
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len === 0) continue;
        const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        // percorre o segmento colocando uma seta a cada ARROW_EVERY sqm de caminho
        let t = ARROW_EVERY - sinceArrow;
        while (t <= len) {
          const k = t / len;
          lib
            .marker(cell(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k), {
              interactive: false,
              keyboard: false,
              icon: lib.divIcon({
                className: "",
                iconSize: [10, 10],
                iconAnchor: [5, 5],
                html: `<span style="display:block;width:10px;height:10px;transform:rotate(${angle.toFixed(0)}deg)"><span style="display:block;margin:1px 0 0 2px;width:0;height:0;border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:7px solid #FACC15;filter:drop-shadow(0 0 1px #0B1020) drop-shadow(0 0 1px #0B1020)"></span></span>`,
              }),
            })
            .addTo(group);
          t += ARROW_EVERY;
        }
        sinceArrow = len - (t - ARROW_EVERY);
      }
      flush();
      // Rotas longas com paradas marcadas (ex.: importadas): mostra só início, paradas e trocas de andar, numeradas.
      const stopsOnly = points.length > 30 && points.some((p) => p.note);
      if (stopsOnly) {
        let n = 0;
        points.forEach((p, i) => {
          const change = FLOOR_CHANGE.has(p.kind);
          if (i !== 0 && !p.note && !change) return;
          n++;
          if (p.z !== floor) return;
          const bg = i === 0 ? "#4ADE80" : change ? "#FACC15" : "#2563EB";
          lib
            .marker(cell(p.x, p.y), {
              zIndexOffset: 1000,
              icon: lib.divIcon({
                className: "",
                iconSize: [20, 20],
                html: `<span style="display:grid;place-items:center;width:20px;height:20px;border-radius:9999px;background:${bg};border:2px solid #0B1020;color:${i === 0 || change ? "#0B1020" : "#fff"};font:700 10px/1 ui-monospace,monospace">${n}</span>`,
              }),
            })
            .bindTooltip(`${n}. ${change ? POINT_KIND_LABEL[p.kind] : i === 0 ? "Início" : "Parada"}${p.note && p.note !== "Parada" ? ` — ${p.note}` : ""}`)
            .addTo(group);
        });
      }
      points.forEach((p, i) => {
        if (stopsOnly || p.z !== floor) return;
        const change = FLOOR_CHANGE.has(p.kind);
        lib
          .circleMarker(cell(p.x, p.y), {
            radius: change ? 7 : i === 0 ? 6 : 4,
            color: change ? "#0B1020" : "#1E3A8A",
            weight: 2,
            fillColor: i === 0 ? "#4ADE80" : change ? "#FACC15" : "#2563EB",
            fillOpacity: 1,
          })
          .bindTooltip(`${i + 1}. ${POINT_KIND_LABEL[p.kind]}${p.note ? ` — ${p.note}` : ""}`)
          .addTo(group);
      });
      for (const p of pois) {
        if (p.z !== floor) continue;
        lib
          .circleMarker(cell(p.x, p.y), { radius: 8, color: "#0B1020", weight: 2, fillColor: POI_COLOR[p.type], fillOpacity: 0.95 })
          .bindTooltip(`${POI_TYPE_LABEL[p.type]}${p.label ? `: ${p.label}` : ""}`)
          .addTo(group);
      }
    }
  }, [ready, floor, points, pois]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-muted">
          Andar{" "}
          <select
            value={floor}
            onChange={(e) => onFloorChange(Number(e.target.value))}
            className="ml-1 rounded-md border border-line-strong bg-ink px-2 py-1 text-xs text-fg"
          >
            {Array.from({ length: 16 }, (_, z) => (
              <option key={z} value={z}>
                {floorLabel(z)}
                {floorsHighlighted.includes(z) ? " •" : ""}
              </option>
            ))}
          </select>
        </label>
        {floorsHighlighted.length > 1 &&
          floorsHighlighted.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => onFloorChange(z)}
              className={`rounded-md px-2 py-1 font-mono text-xs ${z === floor ? "bg-yellow text-ink" : "border border-line-strong text-muted hover:text-fg"}`}
            >
              {z}
            </button>
          ))}
        {editable && <span className="text-xs text-faint">Clique no mapa para adicionar.</span>}
      </div>
      <div ref={el} className={`w-full overflow-hidden rounded-lg border border-line bg-black ${editable ? "cursor-crosshair" : ""} ${className}`} />
    </div>
  );
}
