import Image from "next/image";
import type { ReactNode } from "react";
import { INVENTORY_LAYOUT, SLOT_GHOST, SLOT_LABEL, type SetItemsResolved, type Slot } from "@/lib/equipment";

/** Slot do inventário no estilo do cliente: moldura escura, item centralizado, item básico apagado se vazio. */
export function InventorySlot({ slot, item, size = 56, warn, children }: { slot: Slot; item?: { n: string; i: string }; size?: number; warn?: boolean; children?: ReactNode }) {
  const img = Math.round(size * 0.68);
  return (
    <span
      className={`relative grid place-items-center rounded-md border bg-[#0a0f1e] shadow-[inset_0_2px_6px_rgb(0_0_0/0.6)] ${warn ? "border-negative" : "border-line-strong"}`}
      style={{ width: size, height: size }}
    >
      {item ? (
        <Image src={item.i} alt={item.n} width={img} height={img} unoptimized className="pixelated object-contain" style={{ width: img, height: img }} />
      ) : (
        <Image src={SLOT_GHOST[slot]} alt="" width={img} height={img} unoptimized className="pixelated object-contain opacity-20 grayscale" style={{ width: img, height: img }} />
      )}
      {children}
      <span className="sr-only">{item ? `${SLOT_LABEL[slot]}: ${item.n}` : `${SLOT_LABEL[slot]} vazio`}</span>
    </span>
  );
}

/** Inventário somente leitura (grade 3×4 do cliente). */
export function Inventory({ items, size = 48 }: { items: SetItemsResolved; size?: number }) {
  return (
    <div className="grid w-fit grid-cols-3 gap-1.5" role="list" aria-label="Set equipado">
      {INVENTORY_LAYOUT.map((slot, i) =>
        slot ? (
          <span key={slot} role="listitem" title={items[slot] ? `${SLOT_LABEL[slot]}: ${items[slot]!.n}` : SLOT_LABEL[slot]}>
            <InventorySlot slot={slot} item={items[slot]} size={size} />
          </span>
        ) : (
          <span key={`gap-${i}`} style={{ width: size, height: size }} />
        ),
      )}
    </div>
  );
}
