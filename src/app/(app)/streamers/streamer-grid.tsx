"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { channelUrl, frameUrl, PLATFORM_LABEL, playerUrl, type Platform, type StreamerView } from "@/lib/streamers";

const PLATFORM_COLOR: Record<Platform, string> = { twitch: "#9146FF", kick: "#53FC18" };
const fmt = new Intl.NumberFormat("pt-BR");
const REFRESH_MS = 120_000;
const noop = () => () => {};

function PlatformDot({ platform }: { platform: Platform }) {
  return <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[platform] }} aria-hidden />;
}

function LiveBadge() {
  return <span className="rounded bg-[#e91916] px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white">AO VIVO</span>;
}

function ViewersPill({ n }: { n: number }) {
  return <span className="shrink-0 rounded-full bg-[#e91916] px-2 py-0.5 text-[11px] font-bold text-white">{fmt.format(n)} viewers</span>;
}

function OpenChannel({ platform, channel, className = "" }: { platform: Platform; channel: string; className?: string }) {
  return (
    <a
      href={channelUrl(platform, channel)}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center gap-1.5 rounded-lg border border-yellow/60 px-3 py-2 text-sm font-semibold text-yellow transition hover:bg-yellow hover:text-ink ${className}`}
    >
      Abrir canal <span aria-hidden>↗</span>
    </a>
  );
}

/** Imagem de quem está offline: último frame salvo (escurecido) com o avatar por cima; sem nada, a inicial na cor da plataforma. */
function OfflineArt({ s, supabaseUrl, avatarSize = 72 }: { s: StreamerView; supabaseUrl: string; avatarSize?: number }) {
  const frame = frameUrl(supabaseUrl, s);
  const avatar = s.avatar_url ?? s.channels.map((c) => c.info?.avatar).find(Boolean) ?? null;
  const color = PLATFORM_COLOR[s.channels[0].platform];
  return (
    <span className="absolute inset-0 grid place-items-center overflow-hidden bg-ink">
      {frame && (
        // eslint-disable-next-line @next/next/no-img-element -- frame salvo no Storage, muda a cada captura
        <img src={frame} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-35 grayscale" />
      )}
      {!frame && <span className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${color}26, transparent 70%)` }} />}
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto do canal hospedada pela Twitch/Kick
        <img src={avatar} alt="" loading="lazy" width={avatarSize} height={avatarSize} className="relative rounded-full border-2 border-white/20 object-cover shadow-lg" style={{ width: avatarSize, height: avatarSize }} />
      ) : (
        <span className="relative grid place-items-center rounded-full border-2 border-white/20 text-2xl font-bold text-ink" style={{ width: avatarSize, height: avatarSize, background: color }}>
          {s.name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function Hero({ s, supabaseUrl }: { s: StreamerView; supabaseUrl: string }) {
  const [current, setCurrent] = useState<Platform>(s.channels[0].platform);
  const ch = s.channels.find((c) => c.platform === current) ?? s.channels[0];
  const info = ch.info;
  // Domínio da página (a Twitch exige no player); no servidor ainda não existe, então o iframe só monta no navegador.
  const host = useSyncExternalStore(noop, () => window.location.hostname, () => null);

  return (
    <section aria-label="Player em destaque" className="grid overflow-hidden rounded-2xl border border-line-strong bg-surface lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="relative aspect-video bg-ink">
        {s.live && host ? (
          <iframe
            key={`${ch.platform}:${ch.channel}`}
            src={playerUrl(ch.platform, ch.channel, host)}
            title={`Live de ${s.name} na ${PLATFORM_LABEL[ch.platform]}`}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : s.live ? null : (
          <>
            <OfflineArt s={s} supabaseUrl={supabaseUrl} avatarSize={96} />
            <span className="absolute left-3 top-3 rounded bg-black/70 px-2 py-0.5 text-xs font-semibold text-muted">Offline</span>
          </>
        )}
      </div>
      <div className="flex flex-col gap-3 p-5">
        {s.featured && <span className="text-[11px] font-bold tracking-[0.08em] text-yellow">★ PARCEIRO EM DESTAQUE</span>}
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-bold">{s.name}</h2>
          {s.live && <LiveBadge />}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <PlatformDot platform={ch.platform} />@{ch.channel}
          {info?.live && info.viewers != null && <span className="ml-1"><ViewersPill n={info.viewers} /></span>}
        </p>
        {info?.live && info.title && <p className="line-clamp-3 text-sm leading-relaxed">{info.title}</p>}
        {info?.live && info.category && <p className="text-xs text-faint">{info.category}</p>}
        {!s.live && <p className="text-sm text-muted">Offline agora. Siga o canal para saber quando entrar ao vivo.</p>}
        {s.channels.length > 1 && (
          <div className="flex gap-2">
            {s.channels.map((c) => (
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
          </div>
        )}
        <OpenChannel platform={ch.platform} channel={ch.channel} className="mt-auto" />
      </div>
    </section>
  );
}

function LiveCard({ s, playing, onPlay }: { s: StreamerView; playing: boolean; onPlay: () => void }) {
  const ch = s.channels.find((c) => c.info?.live) ?? s.channels[0];
  const info = ch.info;
  return (
    <article className={`flex flex-col overflow-hidden rounded-xl border bg-surface transition ${playing ? "border-yellow" : "border-line hover:border-line-strong"}`}>
      <button type="button" onClick={onPlay} className="group relative aspect-video bg-ink" aria-label={`Assistir ${s.name} no player do topo`}>
        {info?.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element -- thumbnails da Twitch/Kick mudam a cada poucos minutos
          <img src={info.thumbnail} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
        )}
        <span className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/35">
          <span className="grid size-12 place-items-center rounded-full bg-black/60 text-xl text-white opacity-0 transition group-hover:opacity-100">▶</span>
        </span>
        <span className="absolute left-2 top-2"><LiveBadge /></span>
        {playing && <span className="absolute bottom-2 left-2 rounded bg-yellow px-1.5 py-0.5 text-[11px] font-bold text-ink">Tocando agora</span>}
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate font-bold">{s.name}</h3>
          {s.viewers > 0 && <ViewersPill n={s.viewers} />}
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <PlatformDot platform={ch.platform} />
          <span className="truncate">@{ch.channel}</span>
        </p>
        {info?.title && <p className="line-clamp-1 text-xs text-faint" title={info.title}>{info.title}</p>}
        <OpenChannel platform={ch.platform} channel={ch.channel} className="mt-2" />
      </div>
    </article>
  );
}

function OfflineCard({ s, supabaseUrl }: { s: StreamerView; supabaseUrl: string }) {
  const ch = s.channels[0];
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative aspect-video">
        <OfflineArt s={s} supabaseUrl={supabaseUrl} />
        <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-muted">Offline</span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="truncate font-bold text-muted">{s.name}</h3>
        <p className="flex items-center gap-1.5 text-xs text-faint">
          <PlatformDot platform={ch.platform} />
          <span className="truncate">@{ch.channel}</span>
        </p>
        <OpenChannel platform={ch.platform} channel={ch.channel} className="mt-2" />
      </div>
    </article>
  );
}

export function StreamerGrid({ views, statusAvailable, supabaseUrl }: { views: StreamerView[]; statusAvailable: boolean; supabaseUrl: string }) {
  const router = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number | null>(null);

  // Atualiza o status a cada ~2 min, só com a aba visível.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [router]);

  const live = views.filter((s) => s.live);
  const hero =
    views.find((s) => s.id === picked) ??
    views.find((s) => s.featured && s.live) ??
    live[0] ??
    views.find((s) => s.featured) ??
    views[0];
  // Quem está offline e já aparece no topo não se repete na lista.
  const offline = views.filter((s) => !s.live && s.id !== hero.id);

  const play = (id: number) => {
    setPicked(id);
    heroRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-8">
      <div ref={heroRef} className="scroll-mt-4">
        <Hero key={hero.id} s={hero} supabaseUrl={supabaseUrl} />
      </div>

      <section aria-labelledby="ao-vivo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="ao-vivo" className="text-xl font-bold">Ao vivo agora</h2>
          {statusAvailable ? (
            <p className="text-sm text-muted" aria-live="polite">
              {live.length > 0 ? <><span className="font-semibold text-[#ff4d4a]">● {live.length}</span> {live.length === 1 ? "parceiro" : "parceiros"}</> : "Nenhum parceiro ao vivo agora."}{" "}
              <span className="text-faint">Atualiza a cada ~2 min.</span>
            </p>
          ) : (
            <p className="text-xs text-faint">Status ao vivo indisponível no momento.</p>
          )}
        </div>
        {live.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {live.map((s) => (
              <LiveCard key={s.id} s={s} playing={s.id === hero.id} onPlay={() => play(s.id)} />
            ))}
          </div>
        )}
      </section>

      {offline.length > 0 && (
        <section aria-labelledby="offline" className="flex flex-col gap-3">
          <div>
            <h2 id="offline" className="text-xl font-bold">Offline</h2>
            <p className="text-sm text-muted">Canais fora do ar agora. Dá para abrir e seguir.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {offline.map((s) => (
              <OfflineCard key={s.id} s={s} supabaseUrl={supabaseUrl} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
