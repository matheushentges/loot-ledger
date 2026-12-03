/* eslint-disable @next/next/no-img-element -- o ImageResponse (Satori) só aceita <img> comum */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getCreature } from "@/lib/creatures";
import { formatHuntDate } from "@/lib/format";
import { formatCompact, formatDuration, perHour } from "@/lib/hunt-parser";
import { huntXp } from "@/lib/hunt-stats";
import type { HuntDetail } from "@/lib/hunts";
import { VOCATION_LABELS } from "@/lib/labels";
import { coinFor, outfitFor, tibiaIcon } from "@/lib/tibia-icons";

// Card da hunt em PNG (1200x630). Fontes em src/assets/fonts; imagens de /public convertidas para PNG (o renderizador não lê WebP).

const C = { ink: "#070b17", surface: "#0e1528", raised: "#16203a", line: "#1e2a4a", yellow: "#facc15", fg: "#eef3ff", muted: "#9aa8c7", faint: "#5f6d8f", positive: "#4ade80", negative: "#f87171" };

const fontDir = join(process.cwd(), "src/assets/fonts");
const fonts = Promise.all([
  readFile(join(fontDir, "inter-latin-400-normal.ttf")),
  readFile(join(fontDir, "inter-latin-700-normal.ttf")),
  readFile(join(fontDir, "cinzel-latin-700-normal.ttf")),
]);

/** Lê um arquivo de /public (disco no dev; CDN do próprio site na Vercel) e devolve PNG em data URI, ampliado sem suavizar. */
async function pixelImage(src: string, origin: string, size: number): Promise<string | null> {
  try {
    let buf: Buffer;
    try {
      buf = await readFile(join(process.cwd(), "public", src));
    } catch {
      const res = await fetch(new URL(src, origin));
      if (!res.ok) return null;
      buf = Buffer.from(await res.arrayBuffer());
    }
    const png = await sharp(buf)
      .resize(size, size, { kernel: "nearest", fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

const cap = (s: string) => s.replace(/(^|\s)(\S)/g, (_, sp: string, c: string) => sp + c.toUpperCase());
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Desenha o card (sem checar dono: quem chama já buscou a hunt com a RLS). */
export async function renderHuntCard(hunt: HuntDetail, origin: string) {
  const xpH = perHour(huntXp(hunt), hunt.duration_seconds);
  const profitH = perHour(hunt.balance, hunt.duration_seconds);
  const vocation = hunt.char_vocation ?? hunt.character?.vocation ?? null;
  const top = hunt.monsters.slice(0, 3);

  const [[regular, bold, display], logo, outfit, xpIcon, coinIcon, ...monsterImgs] = await Promise.all([
    fonts,
    pixelImage("/brand/logo-mark.svg", origin, 48),
    pixelImage(tibiaIcon(outfitFor(vocation)).src, origin, 192),
    pixelImage(tibiaIcon("ind.xp").src, origin, 28),
    pixelImage(tibiaIcon(coinFor(profitH ?? 0)).src, origin, 28),
    ...top.map((m) => {
      const img = getCreature(m.name)?.image;
      return img ? pixelImage(img, origin, 72) : Promise.resolve(null);
    }),
  ]);

  const who = [hunt.character?.name, vocation && VOCATION_LABELS[vocation], hunt.char_level && `Level ${hunt.char_level}`].filter(Boolean).join(" · ");
  const negative = (hunt.balance ?? 0) < 0;
  const stats: { label: string; value: string; icon?: string | null; color?: string }[] = [
    { label: "LUCRO/H", value: formatCompact(profitH), icon: coinIcon, color: negative ? C.negative : C.fg },
    { label: "XP/H", value: formatCompact(xpH), icon: xpIcon },
    { label: "DURAÇÃO", value: formatDuration(hunt.duration_seconds) },
    { label: "LUCRO TOTAL", value: formatCompact(hunt.balance), color: negative ? C.negative : C.positive },
  ];
  const spotName = hunt.spot?.name ?? "Hunt";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.ink, padding: 28, fontFamily: "Inter", color: C.fg }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", border: `2px solid ${C.line}`, borderRadius: 24, background: C.surface, padding: "36px 44px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {logo && <img src={logo} width={40} height={40} alt="" />}
            <span style={{ fontFamily: "Cinzel", fontSize: 26, letterSpacing: 2 }}>LOOT LEDGER</span>
            <span style={{ flex: 1 }} />
            <span style={{ fontSize: 22, color: C.muted }}>{formatHuntDate(hunt.started_at, true)}</span>
          </div>

          <div style={{ display: "flex", flex: 1, marginTop: 28 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <span style={{ fontFamily: "Cinzel", fontSize: spotName.length > 22 ? 50 : 64, color: C.yellow, lineHeight: 1.1 }}>{spotName}</span>
              {who && <span style={{ fontSize: 28, color: C.muted, marginTop: 12 }}>{who}</span>}

              <div style={{ display: "flex", gap: 14, marginTop: "auto" }}>
                {stats.map((s) => (
                  <div
                    key={s.label}
                    style={{ display: "flex", flexDirection: "column", flex: 1, background: C.raised, border: `1px solid ${C.line}`, borderRadius: 16, padding: "16px 18px" }}
                  >
                    <span style={{ fontSize: 16, color: C.faint, fontWeight: 700, letterSpacing: 1 }}>{s.label}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                      {s.icon && <img src={s.icon} width={28} height={28} alt="" />}
                      <span style={{ fontSize: 36, fontWeight: 700, color: s.color ?? C.fg }}>{s.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 250, marginLeft: 28 }}>
              {outfit && <img src={outfit} width={176} height={176} alt="" />}
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                {top.map((m, i) => (
                  <div key={m.name} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 76 }}>
                    <div
                      style={{ display: "flex", width: 72, height: 72, alignItems: "center", justifyContent: "center", background: C.ink, border: `1px solid ${C.line}`, borderRadius: 12 }}
                    >
                      {monsterImgs[i] && <img src={monsterImgs[i]!} width={64} height={64} alt="" />}
                    </div>
                    <span style={{ fontSize: 15, color: C.muted, marginTop: 6 }}>{m.count.toLocaleString("pt-BR")}x</span>
                    <span style={{ fontSize: 12, color: C.faint, maxWidth: 76, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{cap(m.name)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
        { name: "Cinzel", data: display, weight: 700, style: "normal" },
      ],
    },
  );
}

