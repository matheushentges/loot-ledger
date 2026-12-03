"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { InventorySlot } from "@/components/equipment/inventory";
import { ResistSummary } from "@/components/equipment/resist-summary";
import {
  equipBlock, INVENTORY_LAYOUT, MAX_SETS, RESIST_LABEL, resistIcon, SET_NAME_MAX, SLOT_LABEL, SLOTS, sumResist, totalArmor,
  type EquipItem, type ResistElement, type SetItemsResolved, type Slot,
} from "@/lib/equipment";
import { VOCATION_LABELS } from "@/lib/labels";
import { activateSet, deleteSet, saveSet } from "../actions";

export type EditorSet = { id: string; name: string; is_active: boolean; resolved: SetItemsResolved };

type Props = { characterId: string; vocation: string | null; level: number | null; sets: EditorSet[] };

const VOC_SHORT: Record<string, string> = { knight: "EK", paladin: "RP", sorcerer: "MS", druid: "ED", monk: "EM" };
const RESULTS_LIMIT = 150;

// Catálogo por slot, baixado uma vez por sessão.
const catalogCache = new Map<Slot, Promise<EquipItem[]>>();
function loadCatalog(slot: Slot): Promise<EquipItem[]> {
  if (!catalogCache.has(slot)) {
    catalogCache.set(
      slot,
      fetch(`/data/equipment/${slot}.json`)
        .then((r) => r.json() as Promise<{ items: EquipItem[] }>)
        .then((d) => d.items)
        .catch(() => {
          catalogCache.delete(slot);
          return [];
        }),
    );
  }
  return catalogCache.get(slot)!;
}

export function SetEditor({ characterId, vocation, level, sets }: Props) {
  const initial = sets.find((s) => s.is_active) ?? sets[0] ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(initial?.id ?? null);
  const [name, setName] = useState(initial?.name ?? "Principal");
  const [items, setItems] = useState<SetItemsResolved>(initial?.resolved ?? {});
  const [dirty, setDirty] = useState(sets.length === 0);
  const [picker, setPicker] = useState<Slot | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const selected = sets.find((s) => s.id === selectedId) ?? null;

  function select(set: EditorSet | null) {
    if (dirty && !confirm("Descartar as mudanças não salvas deste set?")) return;
    setSelectedId(set?.id ?? null);
    setName(set ? set.name : `Set ${sets.length + 1}`);
    setItems(set ? set.resolved : {});
    setDirty(!set);
    setMessage(null);
  }

  function pick(slot: Slot, item: EquipItem | null) {
    setItems((cur) => {
      const next = { ...cur };
      if (item) next[slot] = item;
      else delete next[slot];
      return next;
    });
    setDirty(true);
    setPicker(null);
  }

  function save(activate = false) {
    const payload = Object.fromEntries(SLOTS.filter((s) => items[s]).map((s) => [s, items[s]!.n]));
    start(async () => {
      const res = await saveSet({ characterId, setId: selectedId, name, items: payload, activate });
      if (res.error) return setMessage({ tone: "error", text: res.error });
      setSelectedId(res.setId ?? selectedId);
      setDirty(false);
      setMessage({ tone: "ok", text: activate ? "Set salvo e em uso." : "Set salvo." });
    });
  }

  function activate() {
    if (!selectedId) return;
    if (dirty) return save(true);
    start(async () => {
      const res = await activateSet(selectedId);
      setMessage(res.error ? { tone: "error", text: res.error } : { tone: "ok", text: "Este set agora é o que você usa." });
    });
  }

  function remove() {
    if (!selectedId || !selected || !confirm(`Excluir o set "${selected.name}"?`)) return;
    start(async () => {
      const res = await deleteSet(selectedId);
      if (res.error) return setMessage({ tone: "error", text: res.error });
      const rest = sets.filter((s) => s.id !== selectedId);
      const next = rest.find((s) => s.is_active) ?? rest[0] ?? null;
      setSelectedId(next?.id ?? null);
      setName(next?.name ?? "Principal");
      setItems(next?.resolved ?? {});
      setDirty(!next);
      setMessage({ tone: "ok", text: "Set excluído." });
    });
  }

  const resist = useMemo(() => sumResist(items), [items]);
  const armor = useMemo(() => totalArmor(items), [items]);
  const imbueSlots = SLOTS.reduce((s, slot) => s + (items[slot]?.im ?? 0), 0);
  const blocked = SLOTS.flatMap((slot) => {
    const it = items[slot];
    const why = it ? equipBlock(it, vocation, level) : null;
    return it && why ? [{ slot, item: it, why }] : [];
  });
  const twoHanded = !!items.weapon?.h2;

  return (
    <section className="flex flex-col gap-4" aria-label="Sets de equipamento">
      {/* Abas dos sets */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Sets do personagem">
        {sets.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === selectedId}
            onClick={() => s.id !== selectedId && select(s)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium ${
              s.id === selectedId ? "border-yellow bg-blue-soft text-fg" : "border-line-strong text-muted hover:text-fg"
            }`}
          >
            {s.name}
            {s.is_active && <span className="rounded bg-positive/15 px-1.5 text-[10px] font-semibold tracking-wide text-positive">EM USO</span>}
          </button>
        ))}
        {selectedId === null && sets.length > 0 && (
          <span className="rounded-lg border border-yellow bg-blue-soft px-3 py-1.5 text-sm font-medium">Novo set</span>
        )}
        {sets.length < MAX_SETS && selectedId !== null && (
          <button type="button" onClick={() => select(null)} className="rounded-lg border border-dashed border-line-strong px-3 py-1.5 text-sm text-muted hover:text-yellow">
            + Novo set
          </button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        {/* Inventário */}
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
          <label className="flex flex-col gap-1 text-[11px] font-semibold tracking-[0.08em] text-faint">
            NOME DO SET
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
              maxLength={SET_NAME_MAX}
              className="rounded-lg border border-line-strong bg-ink px-3 py-2 text-sm font-normal tracking-normal text-fg focus:border-yellow focus:outline-none"
            />
          </label>
          <div className="mx-auto grid w-fit grid-cols-3 gap-2 rounded-xl border border-line bg-ink p-3">
            {INVENTORY_LAYOUT.map((slot, i) =>
              slot ? (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setPicker(slot)}
                  title={items[slot] ? `${SLOT_LABEL[slot]}: ${items[slot]!.n}` : `Escolher ${SLOT_LABEL[slot].toLowerCase()}`}
                  className="group rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow"
                >
                  <InventorySlot slot={slot} item={items[slot]} size={68} warn={blocked.some((b) => b.slot === slot)}>
                    <span className="pointer-events-none absolute inset-0 rounded-md ring-yellow/70 group-hover:ring-2" />
                    {slot === "shield" && twoHanded && (
                      <span className="absolute inset-x-0 bottom-0.5 text-center text-[9px] font-semibold text-faint">2 mãos</span>
                    )}
                  </InventorySlot>
                </button>
              ) : (
                <span key={`gap-${i}`} className="size-[68px]" />
              ),
            )}
          </div>
          <p className="text-center text-[11px] text-faint">Toque em um espaço para escolher o item.</p>
        </div>

        {/* Resumo */}
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
          <div className="grid grid-cols-3 gap-2">
            <Metric label="ARMOR" value={String(armor)} />
            <Metric label="SLOTS DE IMBUE" value={String(imbueSlots)} />
            <Metric label="ITENS" value={`${SLOTS.filter((s) => items[s]).length}/10`} />
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-faint">PROTEÇÕES</p>
            <ResistSummary resist={resist} all />
          </div>
          {blocked.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-lg border border-negative/40 bg-negative/10 p-3 text-xs text-negative">
              {blocked.map((b) => (
                <li key={b.slot}>
                  {b.item.n}: exige {b.why}.
                </li>
              ))}
            </ul>
          )}
          <ul className="flex flex-col divide-y divide-line text-sm">
            {SLOTS.filter((s) => items[s]).map((s) => (
              <li key={s} className="flex items-center gap-2 py-1.5">
                <span className="w-28 shrink-0 text-xs text-faint">{SLOT_LABEL[s]}</span>
                <span className="min-w-0 flex-1 truncate">{items[s]!.n}</span>
                {items[s]!.l && <span className="font-mono text-[11px] text-faint">Lv {items[s]!.l}</span>}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pending || !dirty}
              onClick={() => save(false)}
              className="rounded-lg bg-yellow px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40"
            >
              {pending ? "Salvando…" : "Salvar set"}
            </button>
            {(!selected?.is_active || dirty) && (
              <button type="button" disabled={pending} onClick={activate} className="rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold hover:border-yellow">
                {selectedId ? "Usar este set" : "Salvar e usar"}
              </button>
            )}
            {selectedId && (
              <button type="button" disabled={pending} onClick={remove} className="ml-auto text-sm text-muted hover:text-negative">
                Excluir set
              </button>
            )}
            {dirty && <span className="text-xs text-faint">Mudanças não salvas</span>}
          </div>
          {message && (
            <p role="status" className={`text-sm ${message.tone === "ok" ? "text-positive" : "text-negative"}`}>
              {message.text}
            </p>
          )}
        </div>
      </div>

      {picker && (
        <ItemPicker
          slot={picker}
          current={items[picker]}
          vocation={vocation}
          level={level}
          onPick={(it) => pick(picker, it)}
          onClose={() => setPicker(null)}
        />
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-ink px-3 py-2">
      <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">{label}</p>
      <p className="font-mono text-lg">{value}</p>
    </div>
  );
}

function ItemPicker({
  slot, current, vocation, level, onPick, onClose,
}: {
  slot: Slot; current?: EquipItem; vocation: string | null; level: number | null; onPick: (it: EquipItem | null) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [catalog, setCatalog] = useState<EquipItem[] | null>(null);
  const [q, setQ] = useState("");
  const [onlyMine, setOnlyMine] = useState(!!vocation);
  const [upToLevel, setUpToLevel] = useState(level != null);
  const [element, setElement] = useState<ResistElement | "">("");

  useEffect(() => {
    dialog.current?.showModal();
    let alive = true;
    loadCatalog(slot).then((c) => alive && setCatalog(c));
    return () => {
      alive = false;
    };
  }, [slot]);

  const results = useMemo(() => {
    if (!catalog) return [];
    const term = q.trim().toLowerCase();
    return catalog.filter((it) => {
      if (term && !it.n.toLowerCase().includes(term)) return false;
      if (onlyMine && vocation && it.v?.length && !it.v.includes(vocation)) return false;
      if (upToLevel && level != null && it.l && it.l > level) return false;
      if (element && !((it.r?.[element] ?? 0) > 0)) return false;
      return true;
    });
  }, [catalog, q, onlyMine, upToLevel, element, vocation, level]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      aria-label={`Escolher ${SLOT_LABEL[slot].toLowerCase()}`}
      className="m-auto h-[min(720px,92dvh)] w-[min(640px,96vw)] rounded-2xl border border-line-strong bg-surface p-0 text-fg backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <h2 className="flex-1 text-lg font-bold">{SLOT_LABEL[slot]}</h2>
          {current && (
            <button type="button" onClick={() => onPick(null)} className="text-xs text-muted hover:text-negative">
              Esvaziar espaço
            </button>
          )}
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-md px-2 py-1 text-muted hover:text-fg" aria-label="Fechar">
            ✕
          </button>
        </div>
        <div className="flex flex-col gap-2 border-b border-line p-4">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar item pelo nome"
            className="rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm focus:border-yellow focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            {vocation && (
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="accent-yellow" />
                Só {VOCATION_LABELS[vocation as keyof typeof VOCATION_LABELS] ?? vocation}
              </label>
            )}
            {level != null && (
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={upToLevel} onChange={(e) => setUpToLevel(e.target.checked)} className="accent-yellow" />
                Até o level {level}
              </label>
            )}
            <label className="flex items-center gap-1.5">
              Proteção
              <select value={element} onChange={(e) => setElement(e.target.value as ResistElement | "")} className="rounded-md border border-line-strong bg-ink px-2 py-1 text-xs text-fg">
                <option value="">qualquer</option>
                {(Object.keys(RESIST_LABEL) as ResistElement[]).map((el) => (
                  <option key={el} value={el}>
                    {RESIST_LABEL[el]}
                  </option>
                ))}
              </select>
            </label>
            <span className="ml-auto text-faint">{catalog ? `${results.length} itens` : "Carregando…"}</span>
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto p-2" aria-label="Itens">
          {results.slice(0, RESULTS_LIMIT).map((it) => {
            const why = equipBlock(it, vocation, level);
            const isCurrent = current?.n === it.n;
            return (
              <li key={it.n}>
                <button
                  type="button"
                  onClick={() => onPick(it)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-raised ${isCurrent ? "bg-blue-soft" : ""}`}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-md border border-line bg-ink">
                    <Image src={it.i} alt="" width={28} height={28} unoptimized loading="lazy" className="pixelated size-7 object-contain" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm font-medium ${why ? "text-muted" : ""}`}>{it.n}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                      {it.l ? <span className={why?.startsWith("level") ? "text-negative" : ""}>Lv {it.l}</span> : <span>sem level</span>}
                      {it.v?.length ? <span className={why === "outra vocação" ? "text-negative" : ""}>{it.v.map((v) => VOC_SHORT[v] ?? v).join("/")}</span> : null}
                      {it.a ? <span>Arm {it.a}</span> : null}
                      {it.im ? <span>{it.im} imbue</span> : null}
                      {it.h2 ? <span>2 mãos</span> : null}
                      {Object.entries(it.r ?? {}).slice(0, 4).map(([el, v]) => (
                        <span key={el} className="flex items-center gap-0.5">
                          <Image src={resistIcon(el)} alt={RESIST_LABEL[el as ResistElement]} width={11} height={11} unoptimized className="pixelated size-[11px]" />
                          <span className={v > 0 ? "text-positive" : "text-negative"}>
                            {v > 0 ? "+" : ""}
                            {v}%
                          </span>
                        </span>
                      ))}
                    </span>
                  </span>
                  {isCurrent && <span className="text-[10px] font-semibold text-yellow">EQUIPADO</span>}
                </button>
              </li>
            );
          })}
          {catalog && results.length === 0 && <li className="p-6 text-center text-sm text-faint">Nenhum item com esses filtros.</li>}
          {results.length > RESULTS_LIMIT && (
            <li className="p-3 text-center text-xs text-faint">Mostrando {RESULTS_LIMIT} de {results.length}. Refine a busca.</li>
          )}
        </ul>
      </div>
    </dialog>
  );
}
