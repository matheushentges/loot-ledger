"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserFrame } from "./browser-frame";

export type ShowcaseSlide = { title: string; text: string; src: string; path: string; alt: string; badge?: string };

const INTERVAL = 6000;

// Carrossel dos prints do site no topo da página inicial: crossfade, abas com rótulo, autoplay que pausa no hover/foco
// e respeita prefers-reduced-motion, setas do teclado e swipe.
export function ShowcaseCarousel({ slides }: { slides: ShowcaseSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false); // o usuário escolheu um slide: não volta a girar sozinho
  const [reduced, setReduced] = useState(false);
  const [cycle, setCycle] = useState(0); // reinicia a barra de progresso a cada troca
  const startX = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const go = useCallback(
    (i: number) => {
      setActive((i + slides.length) % slides.length);
      setCycle((c) => c + 1);
    },
    [slides.length],
  );
  const pick = (i: number) => {
    setStopped(true);
    go(i);
  };

  const autoplay = !paused && !stopped && !reduced;
  useEffect(() => {
    if (!autoplay) return;
    const t = setTimeout(() => go(active + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [autoplay, active, cycle, go]);

  const slide = slides[active];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Telas do Loot Ledger"
      className="flex flex-col gap-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") pick(active + 1);
        if (e.key === "ArrowLeft") pick(active - 1);
      }}
    >
      <BrowserFrame path={slide.path} badge={slide.badge}>
        <div
          className="relative aspect-[16/10] touch-pan-y select-none"
          onPointerDown={(e) => (startX.current = e.clientX)}
          onPointerUp={(e) => {
            if (startX.current === null) return;
            const dx = e.clientX - startX.current;
            startX.current = null;
            if (Math.abs(dx) > 40) pick(active + (dx < 0 ? 1 : -1));
          }}
        >
          {slides.map((s, i) => (
            <div
              key={s.src}
              id={`slide-${i}`}
              role="tabpanel"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${slides.length}: ${s.title}`}
              aria-hidden={i !== active}
              className={`absolute inset-0 transition-opacity duration-400 motion-reduce:transition-none ${i === active ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <Image
                src={s.src}
                alt={s.alt}
                fill
                quality={90}
                sizes="(min-width: 1760px) 980px, (min-width: 1024px) 58vw, 100vw"
                priority={i === 0}
                className="object-cover object-top"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </BrowserFrame>

      <div role="tablist" aria-label="Escolher tela" className="grid grid-cols-3 gap-2">
        {slides.map((s, i) => (
          <button
            key={s.src}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`slide-${i}`}
            onClick={() => pick(i)}
            className={`group flex flex-col gap-2 rounded-lg px-1 pt-1 text-left text-xs font-semibold transition sm:text-sm ${
              i === active ? "text-fg" : "text-faint hover:text-muted"
            }`}
          >
            <span className="relative h-1 overflow-hidden rounded-full bg-line">
              {i === active && (
                <span
                  key={cycle}
                  className={`absolute inset-y-0 left-0 rounded-full bg-yellow ${autoplay ? "animate-[showcase-progress_6s_linear_forwards]" : "w-full"}`}
                />
              )}
            </span>
            {s.title}
          </button>
        ))}
      </div>
      <p className="min-h-12 text-sm leading-relaxed text-muted" aria-live="polite">
        {slide.text}
      </p>
    </section>
  );
}
