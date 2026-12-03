"use client";

import { useActionState, useCallback, useState } from "react";
import { TibiaMap } from "@/components/map/tibia-map";
import { VOCATION_LABELS } from "@/lib/labels";
import {
  floorsUsed,
  GROUND_FLOOR,
  POI_TYPE_LABEL,
  POI_TYPES,
  POINT_KIND_LABEL,
  POINT_KINDS,
  type PoiType,
  type PointKind,
  type RoutePoi,
  type RoutePoint,
} from "@/lib/routes";
import { TibiaIcon } from "@/components/tibia-icon";
import { POI_MARKER, POINT_MARKER } from "@/lib/tibia-icons";
import { saveRoute, type RouteFormState } from "./actions";

export type EditorInitial = {
  id?: string;
  kind?: "hunt" | "acesso";
  title?: string;
  spotName?: string;
  vocations?: string[];
  level_min?: number | null;
  level_max?: number | null;
  requirements?: string | null;
  supplies?: string | null;
  tips?: string | null;
  points?: RoutePoint[];
  pois?: RoutePoi[];
  center?: { x: number; y: number; z: number } | null;
  characterId?: string | null;
};

const control =
  "w-full rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";
const label = "flex flex-col gap-1.5 text-[13px] font-medium text-muted";

export function RouteEditor({
  initial,
  spotNames,
  characters = [],
}: {
  initial: EditorInitial;
  spotNames: string[];
  characters?: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<RouteFormState, FormData>(
    saveRoute,
    {},
  );
  const [points, setPoints] = useState<RoutePoint[]>(initial.points ?? []);
  const [pois, setPois] = useState<RoutePoi[]>(initial.pois ?? []);
  const [floor, setFloor] = useState(
    initial.points?.[0]?.z ?? initial.center?.z ?? GROUND_FLOOR,
  );
  const [mode, setMode] = useState<"point" | "poi">("point");
  const [kind, setKind] = useState<PointKind>("walk");
  const kindMarker = POINT_MARKER[kind];
  const [poiType, setPoiType] = useState<PoiType>("respawn");
  const [poiLabel, setPoiLabel] = useState("");

  const onMapClick = useCallback(
    (x: number, y: number, z: number) => {
      if (mode === "point") {
        setPoints((ps) => (ps.length >= 500 ? ps : [...ps, { x, y, z, kind }]));
        if (kind !== "walk") setKind("walk");
      } else {
        setPois((ps) =>
          ps.length >= 100
            ? ps
            : [
                ...ps,
                { x, y, z, type: poiType, label: poiLabel.trim() || undefined },
              ],
        );
      }
    },
    [mode, kind, poiType, poiLabel],
  );

  return (
    <form action={action} className="grid gap-4 xl:grid-cols-[1fr_380px]">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="points" value={JSON.stringify(points)} />
      <input type="hidden" name="pois" value={JSON.stringify(pois)} />

      <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-line-strong text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("point")}
              className={`px-3 py-2 ${mode === "point" ? "bg-yellow text-ink" : "text-muted"}`}
            >
              Trajeto
            </button>
            <button
              type="button"
              onClick={() => setMode("poi")}
              className={`px-3 py-2 ${mode === "poi" ? "bg-yellow text-ink" : "text-muted"}`}
            >
              Ponto de interesse
            </button>
          </div>
          {mode === "point" ? (
            <>
              {kindMarker && <TibiaIcon name={kindMarker} size={22} />}
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as PointKind)}
                className="rounded-lg border border-line-strong bg-ink px-2 py-2 text-xs"
                aria-label="Tipo do próximo ponto"
              >
                {POINT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {POINT_KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <TibiaIcon name={POI_MARKER[poiType]} size={22} />
              <select
                value={poiType}
                onChange={(e) => setPoiType(e.target.value as PoiType)}
                className="rounded-lg border border-line-strong bg-ink px-2 py-2 text-xs"
                aria-label="Tipo do ponto de interesse"
              >
                {POI_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {POI_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
              <input
                value={poiLabel}
                onChange={(e) => setPoiLabel(e.target.value)}
                maxLength={60}
                placeholder="Descrição (opcional)"
                className="rounded-lg border border-line-strong bg-ink px-2 py-2 text-xs"
              />
            </>
          )}
          <button
            type="button"
            onClick={() =>
              mode === "point"
                ? setPoints((p) => p.slice(0, -1))
                : setPois((p) => p.slice(0, -1))
            }
            className="rounded-lg border border-line-strong px-3 py-2 text-xs text-muted hover:text-fg"
          >
            Desfazer
          </button>
          <button
            type="button"
            onClick={() => (mode === "point" ? setPoints([]) : setPois([]))}
            className="rounded-lg border border-line-strong px-3 py-2 text-xs text-muted hover:text-negative"
          >
            Limpar
          </button>
        </div>
        <TibiaMap
          points={points}
          pois={pois}
          floor={floor}
          onFloorChange={setFloor}
          floorsHighlighted={floorsUsed(points, pois)}
          editable
          onMapClick={onMapClick}
          center={initial.points?.[0] ?? initial.center ?? null}
          className="h-[560px]"
        />
        <p className="text-xs text-faint">
          {points.length} pontos · {pois.length} pontos de interesse. Para mudar
          de andar, marque o ponto da escada/corda, troque o andar e continue
          clicando.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
        <fieldset className="flex gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-muted">
            Tipo de rota
          </legend>
          {(["hunt", "acesso"] as const).map((k) => (
            <label
              key={k}
              className="flex flex-1 items-center gap-2 rounded-lg border border-line-strong px-3 py-2 text-sm"
            >
              <input
                type="radio"
                name="kind"
                value={k}
                defaultChecked={(initial.kind ?? "hunt") === k}
              />
              {k === "hunt" ? "Rota da hunt" : "Como chegar"}
            </label>
          ))}
        </fieldset>
        <label className={label}>
          Título
          <input
            name="title"
            required
            minLength={3}
            maxLength={80}
            defaultValue={initial.title}
            placeholder="Ex.: Asura Palace — volta completa"
            className={control}
          />
        </label>
        {characters.length > 0 && (
          <label className={label}>
            Personagem que fez a rota (opcional)
            <select name="character_id" defaultValue={initial.characterId ?? ""} className={control}>
              <option value="">Não mostrar</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <span className="text-xs font-normal text-faint">Se o perfil do personagem for público, a rota mostra o set dele.</span>
          </label>
        )}
        <label className={label}>
          Spot (opcional)
          <input
            name="spot"
            list="route-spots"
            defaultValue={initial.spotName}
            placeholder="Nome do hunting place"
            className={control}
          />
          <datalist id="route-spots">
            {spotNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </label>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-[13px] font-medium text-muted">
            Vocações
          </legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(VOCATION_LABELS).map(([v, l]) => (
              <label
                key={v}
                className="flex items-center gap-1.5 rounded-lg border border-line-strong px-2.5 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  name="vocations"
                  value={v}
                  defaultChecked={initial.vocations?.includes(v)}
                />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-3">
          <label className={`${label} flex-1`}>
            Level mínimo
            <input
              name="level_min"
              type="number"
              min={1}
              max={5000}
              defaultValue={initial.level_min ?? undefined}
              className={control}
            />
          </label>
          <label className={`${label} flex-1`}>
            Level máximo
            <input
              name="level_max"
              type="number"
              min={1}
              max={5000}
              defaultValue={initial.level_max ?? undefined}
              className={control}
            />
          </label>
        </div>
        <label className={label}>
          Requisitos e acessos
          <textarea
            name="requirements"
            rows={2}
            maxLength={1000}
            defaultValue={initial.requirements ?? ""}
            placeholder="Quests, acessos, itens necessários"
            className={control}
          />
        </label>
        <label className={label}>
          Supplies recomendados
          <textarea
            name="supplies"
            rows={2}
            maxLength={500}
            defaultValue={initial.supplies ?? ""}
            placeholder="Potions, runas, etc."
            className={control}
          />
        </label>
        <label className={label}>
          Dicas
          <textarea
            name="tips"
            rows={4}
            maxLength={2000}
            defaultValue={initial.tips ?? ""}
            placeholder="Ordem dos respawns, perigos, onde lurar"
            className={control}
          />
        </label>
        {state.error && (
          <p className="text-sm text-negative" role="alert">
            {state.error}
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            name="intent"
            value="draft"
            disabled={pending}
            className="flex-1 rounded-lg border border-line-strong bg-raised py-3 text-sm font-semibold hover:bg-blue-soft disabled:opacity-60"
          >
            Salvar rascunho
          </button>
          <button
            type="submit"
            name="intent"
            value="pending"
            disabled={pending}
            className="flex-1 rounded-lg bg-yellow py-3 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-60"
          >
            {pending ? "Salvando…" : "Enviar para revisão"}
          </button>
        </div>
        <p className="text-xs text-faint">
          Rotas enviadas passam pela moderação antes de aparecer para todos.
        </p>
      </section>
    </form>
  );
}
