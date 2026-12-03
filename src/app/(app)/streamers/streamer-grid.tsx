"use client";

import { useState } from "react";
import { channelUrl, PLATFORM_LABEL, playerUrl, type Platform, type StreamerView } from "@/lib/streamers";

const PLATFORM_COLOR: Record<Platform, string> = { twitch: "#9146FF", kick: "#53FC18" };
const fmt = new Intl.NumberFormat("pt-BR");

function PlatformDot({ platform }: { platform: Platform }) {
  return <span className="inline-block size-2 rounded-full" style={{ background: PLATFORM_COLOR[platform] }} aria-hidden />;
}

function StreamerCard({ s, big, open, onOpen, statusAvailable }: { s: StreamerView; big: boolean; open: boolean; onOpen: (platform: Platform | null) => void; statusAvailable: boolean }) {
  const [current, setCurrent] = useState<Platform>(s.channels[0].platform);
  const ch = s.channels.find((c) => c.platform === current) ?? s.channels[0];
  const info = ch.info;
  const host = typeof window === "undefined" ? "localhost" : window.location.hostname;

  return (
    <article className={`flex flex-col overflow-hidden rounded-xl border bg-surface ${big ? "border-yellow/50" : "border-line"} ${s.live ? "" : "opacity-95"}`}>
      <div className="relative aspect-video bg-ink">
        {open ? (
          <iframe
            key={`${ch.platform}:${ch.channel}`}
            src={playerUrl(ch.platform, ch.channel, host)}
            title={`Live de ${s.name} na ${PLATFORM_LABEL[ch.platform]}`}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button type="button" onClick={() => onOpen(ch.platform)} className="group absolute inset-0 size-full text-left" aria-label={`Assistir ${s.name} na ${PLATFORM_LABEL[ch.platform]}`}>
            {info?.live && info.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element -- thumbnails externas (Twitch/Kick) mudam a cada poucos minutos
              <img src={info.thumbnail} alt="" className="size-full object-cover" loading="lazy" />
            ) : (
              <span className="grid size-full place-items-center" style={{ background: `radial-gradient(circle at 50% 40%, ${PLATFORM_COLOR[ch.platform]}22, transparent 70%)` }}>
                <span className="flex flex-col items-center gap-1 text-sm text-muted">
                  <span className="mb-2 grid size-12 place-items-center rounded-full bg-black/50 text-xl text-white transition group-hover:scale-110">▶</span>
                  <span className="text-2xl font-bold" style={{ color: PLATFORM_COLOR[ch.platform] }}>{PLATFORM_LABEL[ch.platform]}</span>
                  {statusAvailable ? (info?.live ? "Ao vivo" : "Offline agora") : "Clique para abrir o player"}
                </span>
              </span>
            )}
            {info?.live && info.thumbnail && (
              <span className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/35">
                <span className="grid size-14 place-items-center rounded-full bg-black/60 text-2xl text-white opacity-80 transition group-hover:scale-110 group-hover:opacity-100">▶</span>
              </span>
            )}
            {info?.live && (
              <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded bg-[#e91916] px-1.5 py-0.5 text-[11px] font-bold text-white">
                AO VIVO
                {info.viewers != null && <span className="font-semibold">· {fmt.format(info.viewers)}</span>}
              </span>
            )}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center gap-2">
          <h3 className={`flex-1 truncate font-semibold ${big ? "text-lg" : ""}`}>{s.name}</h3>
          {open && (
            <button type="button" onClick={() => onOpen(null)} className="rounded-lg border border-line-strong px-2 py-1 text-xs text-muted hover:text-fg">
              Fechar player
            </button>
          )}
        </div>
        {info?.live && info.title && <p className="line-clamp-2 text-sm text-muted">{info.title}</p>}
        {info?.live && info.category && <p className="text-[11px] text-faint">{info.category}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          {s.channels.length > 1 &&
            s.channels.map((c) => (
              <button
                key={c.platform}
                type="button"
                aria-pressed={c.platform === ch.platform}
                onClick={() => setCurrent(c.platform)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${c.platform === ch.platform ? "border-yellow bg-blue-soft text-yellow" : "border-line-strong text-muted hover:text-fg"}`}
              >
                <PlatformDot platform={c.platform} />
                {PLATFORM_LABEL[c.platform]}
                {c.info?.live && <span className="text-[#ff4d4a]">●</span>}
              </button>
            ))}
          {s.channels.length === 1 && (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <PlatformDot platform={ch.platform} />
              {PLATFORM_LABEL[ch.platform]}
            </span>
          )}
          <span className="flex-1" />
          <a href={channelUrl(ch.platform, ch.channel)} target="_blank" rel="noopener noreferrer" className="text-xs text-info hover:underline">
            Abrir na {PLATFORM_LABEL[ch.platform]} ↗
          </a>
        </div>
      </div>
    </article>
  );
}

export function StreamerGrid({ views, statusAvailable }: { views: StreamerView[]; statusAvailable: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const featured = views.filter((s) => s.featured);
  const others = views.filter((s) => !s.featured);
  const card = (s: StreamerView, big: boolean) => (
    <StreamerCard key={s.id} s={s} big={big} open={open === s.id} statusAvailable={statusAvailable} onOpen={(p) => setOpen(p ? s.id : null)} />
  );
  const liveCount = views.filter((s) => s.live).length;

  return (
    <div className="flex flex-col gap-6">
      {statusAvailable ? (
        <p className="text-sm text-muted" aria-live="polite">
          {liveCount > 0 ? <><span className="font-semibold text-[#ff4d4a]">● {liveCount}</span> {liveCount === 1 ? "parceiro ao vivo agora" : "parceiros ao vivo agora"}</> : "Nenhum parceiro ao vivo agora."}{" "}
          <span className="text-faint">Atualiza a cada ~2 min.</span>
        </p>
      ) : (
        <p className="text-xs text-faint">Status ao vivo indisponível no momento: clique em um canal para abrir o player.</p>
      )}
      {featured.length > 0 && (
        <section aria-labelledby="destaque" className="flex flex-col gap-3">
          <h2 id="destaque" className="flex items-center gap-2 text-sm font-semibold tracking-[0.06em] text-yellow">★ PARCEIROS QUE DIVULGAM O LOOT LEDGER</h2>
          <div className="grid gap-4 lg:grid-cols-2">{featured.map((s) => card(s, true))}</div>
        </section>
      )}
      {others.length > 0 && (
        <section aria-labelledby="todos" className="flex flex-col gap-3">
          {featured.length > 0 && <h2 id="todos" className="text-sm font-semibold tracking-[0.06em] text-faint">TODOS OS PARCEIROS</h2>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{others.map((s) => card(s, false))}</div>
        </section>
      )}
    </div>
  );
}
