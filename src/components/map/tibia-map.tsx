"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef, useState } from "react";
import {
  floorUrl, fromLatLng, GROUND_FLOOR, MAP_BOUNDS, POI_TYPE_LABEL, POINT_KIND_LABEL, toLatLng,
  type RoutePoi, type RoutePoint,
} from "@/lib/routes";
import { escapeHtml } from "@/lib/html";
import { END_MARKER, POI_MARKER, POINT_MARKER, START_MARKER, STOP_MARKER, tibiaIcon, type TibiaIconKey } from "@/lib/tibia-icons";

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
/** Distância (sqm) entre as setas de sentido (só sem animação). */
const ARROW_EVERY = 7;
/** Velocidade do marcador que percorre a rota (sqm por segundo). */
const WALK_SPEED = 9;

type Pt = { x: number; y: number };

/** Trechos contínuos da rota em um andar. */
function runsOnFloor(points: RoutePoint[], floor: number): Pt[][] {
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    // teleporte: o próximo ponto não é ligado por linha
    if (a.z !== floor || b.z !== floor || a.kind === "teleport") {
      if (run.length > 1) runs.push(run);
      run = [];
      continue;
    }
    if (run.length === 0) run.push(a);
    run.push(b);
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

function arrowIcon(lib: typeof Leaflet, angle: number) {
  return lib.divIcon({
    className: "",
    iconSize: [10, 10],
    iconAnchor: [5, 5],
    html: `<span style="display:block;width:10px;height:10px;transform:rotate(${angle.toFixed(0)}deg)"><span style="display:block;margin:1px 0 0 2px;width:0;height:0;border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:7px solid #FACC15;filter:drop-shadow(0 0 1px #0B1020) drop-shadow(0 0 1px #0B1020)"></span></span>`,
  });
}

/** Marcador do minimapa do Tibia (11×11 px ampliado sem suavizar), com texto opcional por cima (nº da parada). */
function markerIcon(lib: typeof Leaflet, key: TibiaIconKey, size: number, text = "") {
  return lib.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span class="map-marker" style="width:${size}px;height:${size}px;background-image:url(${tibiaIcon(key).src})">${escapeHtml(text)}</span>`,
  });
}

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
  const initialCenter = useRef(
    (() => {
      const onFloor = points.filter((p) => p.z === floor);
      const base = onFloor.length ? onFloor : points;
      if (base.length === 0) return center ?? { x: 32369, y: 32241 };
      const xs = base.map((p) => p.x), ys = base.map((p) => p.y);
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
    })(),
  );
  const fittedFloor = useRef<number | null>(null);
  const raf = useRef<number | null>(null);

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
      const runs = runsOnFloor(points, floor);
      // Sempre animado fora do editor (inclusive com "reduzir movimento": aí a animação só fica mais lenta, via CSS).
      const animate = !editable;

      // Enquadra o trecho da rota neste andar (a hunt), ao abrir e ao trocar de andar.
      if (!editable && fittedFloor.current !== floor) {
        const onFloor = points.filter((p) => p.z === floor);
        if (onFloor.length > 1) {
          m.fitBounds(lib.latLngBounds(onFloor.map((p) => cell(p.x, p.y))), { padding: [28, 28], maxZoom: 3 });
        } else if (onFloor.length === 1) {
          m.setView(cell(onFloor[0].x, onFloor[0].y), 2);
        }
        fittedFloor.current = floor;
      }

      // Linha base + traços que correm no sentido do trajeto.
      for (const run of runs) {
        const latlngs = run.map((p) => cell(p.x, p.y));
        // Contorno escuro: mantém a rota legível sobre áreas amarelas/claras do minimapa.
        lib.polyline(latlngs, { color: "#0B1020", weight: 8, opacity: 0.85, lineCap: "round", lineJoin: "round", interactive: false }).addTo(group);
        lib.polyline(latlngs, { color: "#FACC15", weight: 4, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(group);
        if (animate) {
          lib.polyline(latlngs, { color: "#0B1020", weight: 2.5, opacity: 1, lineCap: "round", lineJoin: "round", className: "route-flow", interactive: false }).addTo(group);
        }
      }
      // No editor: setas fixas indicam o sentido.
      if (!animate) {
        let since = ARROW_EVERY / 2;
        for (const run of runs) {
          for (let i = 1; i < run.length; i++) {
            const a = run[i - 1], b = run[i];
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            if (len === 0) continue;
            const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
            let t = ARROW_EVERY - since;
            while (t <= len) {
              const k = t / len;
              lib.marker(cell(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k), { interactive: false, keyboard: false, icon: arrowIcon(lib, angle) }).addTo(group);
              t += ARROW_EVERY;
            }
            since = len - (t - ARROW_EVERY);
          }
        }
      }
      // Marcador que percorre a rota em loop.
      if (animate && runs.length) {
        const segs: { a: Pt; b: Pt; len: number }[] = [];
        for (const run of runs) for (let i = 1; i < run.length; i++) segs.push({ a: run[i - 1], b: run[i], len: Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y) });
        const total = segs.reduce((acc, sg) => acc + sg.len, 0);
        if (total > 0) {
          const walker = lib
            .marker(cell(segs[0].a.x, segs[0].a.y), {
              interactive: false,
              keyboard: false,
              zIndexOffset: 2000,
              icon: lib.divIcon({ className: "", iconSize: [22, 22], iconAnchor: [11, 11], html: '<span class="route-walker"></span>' }),
            })
            .addTo(group);
          const start = performance.now();
          const tick = (now: number) => {
            let d = (((now - start) / 1000) * WALK_SPEED) % total;
            for (const sg of segs) {
              if (d <= sg.len) {
                const k = sg.len ? d / sg.len : 0;
                walker.setLatLng(cell(sg.a.x + (sg.b.x - sg.a.x) * k, sg.a.y + (sg.b.y - sg.a.y) * k));
                break;
              }
              d -= sg.len;
            }
            raf.current = requestAnimationFrame(tick);
          };
          raf.current = requestAnimationFrame(tick);
        }
      }
      // Rotas longas com paradas marcadas (ex.: importadas): mostra só início, paradas e trocas de andar, numeradas.
      const stopsOnly = points.length > 30 && points.some((p) => p.note);
      if (stopsOnly) {
        let n = 0;
        points.forEach((p, i) => {
          const change = FLOOR_CHANGE.has(p.kind);
          if (i !== 0 && !p.note && !change) return;
          n++;
          if (p.z !== floor) return;
          const last = i === points.length - 1;
          const icon =
            i === 0
              ? markerIcon(lib, START_MARKER, 28)
              : change
                ? markerIcon(lib, POINT_MARKER[p.kind] ?? STOP_MARKER, 24)
                : last
                  ? markerIcon(lib, END_MARKER, 24)
                  : markerIcon(lib, STOP_MARKER, 24, String(n));
          lib
            .marker(cell(p.x, p.y), { zIndexOffset: 1000, icon })
            .bindTooltip(escapeHtml(`${n}. ${change ? POINT_KIND_LABEL[p.kind] : i === 0 ? "Início" : "Parada"}${p.note && p.note !== "Parada" ? ` — ${p.note}` : ""}`))
            .addTo(group);
        });
      }
      points.forEach((p, i) => {
        if (stopsOnly || p.z !== floor) return;
        const key = i === 0 ? START_MARKER : POINT_MARKER[p.kind] ?? (i === points.length - 1 ? END_MARKER : null);
        const label = `${i + 1}. ${i === 0 ? "Início" : POINT_KIND_LABEL[p.kind]}${p.note ? ` — ${p.note}` : ""}`;
        const marker = key
          ? lib.marker(cell(p.x, p.y), { zIndexOffset: 500, icon: markerIcon(lib, key, i === 0 ? 28 : 24) })
          : lib.circleMarker(cell(p.x, p.y), { radius: 3.5, color: "#1E3A8A", weight: 2, fillColor: "#FACC15", fillOpacity: 1 });
        marker.bindTooltip(escapeHtml(label)).addTo(group);
      });
      for (const p of pois) {
        if (p.z !== floor) continue;
        lib
          .marker(cell(p.x, p.y), { zIndexOffset: 800, icon: markerIcon(lib, POI_MARKER[p.type], 26) })
          .bindTooltip(escapeHtml(`${POI_TYPE_LABEL[p.type]}${p.label ? `: ${p.label}` : ""}`))
          .addTo(group);
      }
    }
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [ready, floor, points, pois, editable]);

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
