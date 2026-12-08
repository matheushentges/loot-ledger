import type { Metadata } from "next";
import { getFavoriteIds } from "@/lib/favorites";
import { FavoriteButton } from "@/components/favorite-button";
import Image from "next/image";
import { TibiaIcon } from "@/components/tibia-icon";
import { getActiveCharacter } from "@/lib/auth";
import { isSlot, protectionNotes, SLOT_LABEL, sumResist, type Slot } from "@/lib/equipment";
import { equipItem, resolveSet } from "@/lib/equipment-data";
import { getActiveSet } from "@/lib/sets";
import { coinFor, type TibiaIconKey } from "@/lib/tibia-icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Chip, Stars } from "@/components/ui";
import { VOCATION_LABEL } from "@/lib/auth";
import { getSpotCommunity } from "@/lib/community";
import { ELEMENT_COLOR, ELEMENT_ICON, ELEMENT_LABEL, ELEMENTS, spotCreatures, spotProfile, type Creature, type Element } from "@/lib/creatures";
import { confidence, VOCATIONS } from "@/lib/guide";
import { formatCompact } from "@/lib/hunt-parser";
import { fallbackAreaRune, majorCharm, minorCharm, recommendedRune, TIER_ICON, type CharmPick } from "@/lib/charms";
import { autoSupplyGroups, type SpotLevels } from "@/lib/supplies";
import { kitIcon, splitRouteSupplies, spotKit } from "@/lib/spot-kits";
import { IconTile, TileGrid } from "./kit-tiles";
import { SuppliesTabs, type SupplyGroup } from "./supplies-tabs";
import { damageIcon, imbuementIcon } from "@/lib/hunt-assets";
import { recommendImbuements } from "@/lib/imbuements";
import { getPublishedRoutes, getRoute } from "@/lib/route-data";
import { ROUTE_KIND_LABEL } from "@/lib/routes";
import { spotSlug } from "@/lib/spot-match";
import { getHuntingPlaces, type HuntingPlace } from "@/lib/tibiawiki";
import { SpotMap, type MapRoute } from "./spot-map";

type Params = Promise<{ slug: string }>;

function findPlace(slug: string) {
  return getHuntingPlaces().find((p) => spotSlug(p.title) === slug);
}

export function generateStaticParams() {
  return getHuntingPlaces().map((p) => ({ slug: spotSlug(p.title) }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const place = findPlace((await params).slug);
  return {
    title: place ? `${place.name} — hunting place` : "Spot não encontrado",
    description: place ? `${place.name}${place.city ? ` (${place.city})` : ""}: rota, criaturas, fraquezas, imbuements, loot e level recomendado.` : undefined,
  };
}

function Section({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-xs font-bold tracking-[0.08em] text-yellow">{title}</h2>
        {right}
      </div>
      <div className="rounded-xl border border-line bg-surface p-3">{children}</div>
    </section>
  );
}

function Stat({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: TibiaIconKey }) {
  return (
    <div className="flex-1 px-4 py-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.08em] text-faint">
        {icon && <TibiaIcon name={icon} size={12} />}
        {label}
      </p>
      <p className="font-mono text-xl font-medium">{value}</p>
      {hint && <p className="text-[10px] text-faint">{hint}</p>}
    </div>
  );
}

const DAMAGE_LABEL: Record<string, string> = { drown: "Afogamento", lifedrain: "Life drain", manadrain: "Mana drain" };

function damageLabel(el: string) {
  return ELEMENT_LABEL[el as Element] ?? DAMAGE_LABEL[el] ?? el;
}

function Icon({ src, alt = "", size = 16, className = "" }: { src: string | null; alt?: string; size?: number; className?: string }) {
  if (!src) return null;
  return <Image src={src} alt={alt} width={size} height={size} unoptimized className={`pixelated shrink-0 ${className}`} style={{ width: size, height: size }} />;
}

function recommendedLevelText(place: HuntingPlace) {
  const all = [place.level.knights, place.level.paladins, place.level.mages].filter((v): v is number => v != null);
  return all.length ? `${Math.min(...all)}+` : "—";
}

async function HeaderStats({ place, slug }: { place: HuntingPlace; slug: string }) {
  const rows = await getSpotCommunity(slug, VOCATIONS);
  const best = rows.slice().sort((a, b) => b.stats.median_xp_h - a.stats.median_xp_h)[0];
  return (
    <div className="flex divide-x divide-line rounded-xl border border-line bg-surface">
      <Stat label="NÍVEL RECOMENDADO" value={recommendedLevelText(place)} />
      <Stat label="XP/H" icon="ind.xp" value={best ? formatCompact(best.stats.median_xp_h) : "—"} hint={best ? `mediana · ${VOCATION_LABEL[best.vocation]}` : "sem dados da comunidade"} />
      <Stat label="LUCRO/H" icon={coinFor(best?.stats.median_profit_h ?? 0)} value={best ? formatCompact(best.stats.median_profit_h) : "—"} hint={best ? `${best.stats.players} jogadores` : "importe suas hunts"} />
    </div>
  );
}

function toMapRoute(r: Awaited<ReturnType<typeof getRoute>>): MapRoute {
  return r && r.points.length ? { id: r.id, title: r.title, points: r.points, pois: r.pois } : null;
}

async function MapAndRouteInfo({ slug, center }: { slug: string; center: { x: number; y: number; z: number } | null }) {
  const routes = await getPublishedRoutes({ spotSlug: slug, limit: 20 });
  const huntSummary = routes.find((r) => r.kind === "hunt");
  const accessSummary = routes.find((r) => r.kind === "acesso");
  const [hunt, access] = await Promise.all([huntSummary ? getRoute(huntSummary.id) : null, accessSummary ? getRoute(accessSummary.id) : null]);
  return { map: <SpotMap slug={slug} hunt={toMapRoute(hunt)} access={toMapRoute(access)} center={center} />, hunt, routes };
}

async function MapColumn({ slug, center }: { slug: string; center: { x: number; y: number; z: number } | null }) {
  const { map, routes } = await MapAndRouteInfo({ slug, center });
  return (
    <div className="flex flex-col gap-3">
      {map}
      {routes.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface px-3">
          {routes.map((r) => (
            <li key={r.id} className="flex items-center gap-2 py-2 text-sm">
              <span className="rounded border border-line-strong px-1.5 py-0.5 text-[10px] text-muted">{ROUTE_KIND_LABEL[r.kind]}</span>
              <Link href={`/rotas/${r.id}`} className="flex-1 truncate hover:text-yellow hover:underline">{r.title}</Link>
              {r.is_auto && <span className="text-[10px] text-faint">automática</span>}
              <span className="font-mono text-xs text-muted">{r.score > 0 ? `+${r.score}` : r.score}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href={`/rotas/nova?spot=${slug}`} className="text-xs font-semibold text-yellow hover:underline">+ Desenhar uma rota para este spot</Link>
    </div>
  );
}

type ImbueTile = { name: string; count: number; title: string };

/** Requisitos, imbuements, suprimentos (por vocação) e trinket. Usa o kit do spot; sem kit, a rota da comunidade; sem rota, a sugestão automática. */
async function RouteKit({ slug, levels, rune, imbues }: { slug: string; levels: SpotLevels; rune: string; imbues: ImbueTile[] }) {
  const kit = spotKit(slug);
  const routes = await getPublishedRoutes({ spotSlug: slug, limit: 5 });
  const top = routes.find((r) => r.kind === "hunt") ?? routes[0];
  const detail = top ? await getRoute(top.id) : null;
  const fromRoute = detail?.supplies ? splitRouteSupplies(detail.supplies) : null;

  const requirements = detail?.requirements ? [detail.requirements] : kit?.requirements ?? [];
  const groups: SupplyGroup[] = (
    kit?.supplies.length ? kit.supplies
      : fromRoute?.supplies.length ? [{ voc: "Todas", items: fromRoute.supplies }]
        : autoSupplyGroups(levels, rune)
  ).map((g) => ({ voc: g.voc, items: g.items.map((name) => ({ name, icon: kitIcon(name) })) }));
  const auto = !kit?.supplies.length && !fromRoute?.supplies.length;
  const trinkets = kit?.trinkets.length ? kit.trinkets : fromRoute?.trinkets ?? [];
  const imbueTiles: ImbueTile[] = kit?.imbues.length ? kit.imbues.map((i) => ({ name: i.name, count: i.count, title: `${i.name} · ${i.count}x` })) : imbues;

  return (
    <>
      <Section title="REQUISITOS DA ROTA">
        {requirements.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {requirements.map((r) => <li key={r} className="whitespace-pre-line">{r}</li>)}
          </ul>
        ) : (
          <p className="text-sm text-faint">Nenhum requisito informado.</p>
        )}
      </Section>
      <Section title="IMBUEMENTS RECOMENDADOS">
        <TileGrid gap="lg">
          {imbueTiles.map((i) => <IconTile key={i.name} src={imbuementIcon(i.name)} name={i.name} title={i.title} badge={`${i.count}x`} size="lg" />)}
        </TileGrid>
      </Section>
      <Section title="SUPRIMENTOS RECOMENDADOS">
        <SuppliesTabs groups={groups} />
        {auto && <p className="mt-3 border-t border-line pt-2 text-[11px] text-faint">Sugestão automática pelo level recomendado e pela fraqueza do spot. Adicione a sua na rota.</p>}
      </Section>
      {trinkets.length > 0 && (
        <Section title="TRINKET">
          <TileGrid>
            {trinkets.map((t) => <IconTile key={t} src={kitIcon(t)} name={t} />)}
          </TileGrid>
        </Section>
      )}
    </>
  );
}

/** Proteção do set em uso (personagem ativo) contra os elementos que mais machucam no spot. */
async function MySetHere({ damageTaken }: { damageTaken: { element: string; max: number }[] }) {
  const main = await getActiveCharacter();
  if (!main) return <p className="text-sm text-faint"><Link href="/" className="text-yellow hover:underline">Entre</Link> e monte seu set para ver a proteção contra o dano deste spot.</p>;
  const set = await getActiveSet(main.id);
  const items = resolveSet(set?.items);
  if (Object.keys(items).length === 0) {
    return (
      <p className="text-sm text-faint">
        <Link href={`/personagens/${main.id}`} className="text-yellow hover:underline">Monte o set</Link> de {main.name} para comparar a proteção com o dano deste spot.
      </p>
    );
  }
  const notes = protectionNotes(damageTaken, sumResist(items));
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="text-xs text-muted">
        {main.name} · <Link href={`/personagens/${main.id}`} className="hover:text-yellow">{set?.name}</Link>
      </p>
      {notes.length === 0 ? (
        <p className="text-xs text-faint">O dano deste spot é físico: proteção vem do armor e do escudo.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {notes.map((n) => (
            <li key={n.element} className="flex items-center gap-2">
              <Icon src={damageIcon(n.element)} size={16} />
              <span className="flex-1">{damageLabel(n.element)}</span>
              <span className="font-mono text-[11px] text-faint">até {n.max.toLocaleString("pt-BR")}</span>
              <span className={`w-12 text-right font-mono text-xs ${n.resist > 0 ? "text-positive" : "text-negative"}`}>
                {n.resist > 0 ? "+" : ""}
                {n.resist}%
              </span>
            </li>
          ))}
        </ul>
      )}
      {notes.some((n) => n.resist <= 0) && <p className="text-xs text-negative">Sem proteção contra parte do dano deste spot.</p>}
    </div>
  );
}

async function CommunityByVocation({ slug }: { slug: string }) {
  const rows = await getSpotCommunity(slug, VOCATIONS);
  if (rows.length === 0) return <p className="text-sm text-faint">Mínimo de 3 jogadores e 5 hunts por vocação. Importe as suas para ajudar.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.vocation} className="text-sm">
          <div className="flex items-center gap-2">
            <span className="flex-1 font-semibold">{VOCATION_LABEL[r.vocation]}</span>
            <Chip tone="info">{confidence(r.stats.players)}</Chip>
          </div>
          <p className="font-mono text-xs text-muted">{formatCompact(r.stats.median_xp_h)} XP/h · {formatCompact(r.stats.median_profit_h)} gp/h · {r.stats.players} jog.</p>
          {r.items.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1" aria-label="Itens mais usados">
              {r.items.map((i) => {
                const it = isSlot(i.slot) ? equipItem(i.slot, i.item) : null;
                return it ? (
                  <span key={i.slot} title={`${SLOT_LABEL[i.slot as Slot]}: ${i.item} (${i.players} jogadores)`} className="grid size-8 place-items-center rounded-md border border-line bg-ink">
                    <Icon src={it.i} alt={i.item} size={22} />
                  </span>
                ) : null;
              })}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function ElementChip({ element, mod }: { element: Element; mod: number | null }) {
  const tone = mod == null ? "text-faint" : mod > 100 ? "text-positive" : mod < 100 ? "text-negative" : "text-muted";
  return (
    <span className="flex items-center gap-1.5 rounded-md border border-line bg-ink px-2 py-1 text-[11px]">
      <Icon src={ELEMENT_ICON[element]} size={14} />
      <span className="text-muted">{ELEMENT_LABEL[element]}</span>
      <span className={`font-mono ${tone}`}>{mod == null ? "—" : `${mod}%`}</span>
    </span>
  );
}

function CharmBadge({ pick }: { pick: CharmPick }) {
  const ring = pick.tier === "major" ? "border-[#F472B6]/60 bg-[#F472B6]/10" : "border-[#A78BFA]/60 bg-[#A78BFA]/10";
  return (
    <span className={`group relative flex items-center gap-1.5 rounded-lg border px-1.5 py-1 ${ring}`} title={`${pick.tier === "major" ? "Major" : "Minor"} charm: ${pick.name} — ${pick.reason}`}>
      <Image src={pick.icon} alt="" width={24} height={24} unoptimized className="size-6" />
      <span className="hidden text-[11px] font-semibold @[28rem]:inline">{pick.name}</span>
      <Image src={TIER_ICON[pick.tier]} alt={pick.tier === "major" ? "Major" : "Minor"} width={12} height={12} unoptimized className="size-3" />
    </span>
  );
}

function CreatureRow({ c }: { c: Creature }) {
  return (
    <div className="@container rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-3 p-3">
        <div className="grid size-14 shrink-0 place-items-center">
          {c.image && <Image src={c.image} alt={c.name} width={56} height={56} unoptimized className="pixelated size-14 object-contain" />}
        </div>
        <div className="min-w-0 flex-1">
          <a href={c.url} target="_blank" rel="noopener noreferrer" className="break-words font-bold uppercase tracking-wide hover:text-yellow">{c.name}</a>
          {c.isBoss && <span className="ml-2 text-[10px] font-semibold text-negative">BOSS</span>}
          <p className="flex items-center gap-1.5 font-mono text-xs"><TibiaIcon name="ind.hp" size={11} alt="HP" /> {c.hp?.toLocaleString("pt-BR") ?? "—"}</p>
          <p className="flex items-center gap-1.5 font-mono text-xs"><TibiaIcon name="ind.xp" size={11} alt="XP" /> {c.exp?.toLocaleString("pt-BR") ?? "—"}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <CharmBadge pick={majorCharm(c)} />
          <CharmBadge pick={minorCharm(c)} />
        </div>
      </div>
      <details className="border-t border-line">
        <summary className="cursor-pointer list-none py-2 text-center text-[11px] font-semibold tracking-wide text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
          › RESISTÊNCIAS
        </summary>
        <div className="flex flex-wrap gap-1.5 px-3 pb-3">
          {ELEMENTS.map((e) => <ElementChip key={e} element={e} mod={c.mods[e]} />)}
        </div>
      </details>
    </div>
  );
}

async function SpotFavorite({ slug }: { slug: string }) {
  const favs = await getFavoriteIds();
  return <FavoriteButton kind="spot" id={slug} on={favs.spots.includes(slug)} loggedIn={favs.loggedIn} />;
}

export default async function SpotPage({ params }: { params: Params }) {
  const { slug } = await params;
  const place = findPlace(slug);
  if (!place) notFound();
  const c = place.coords[0] ?? null;
  const creatures = spotCreatures(place);
  const profile = spotProfile(creatures);
  const imbuements = recommendImbuements(profile);
  const rune = recommendedRune(profile.bestElement);
  const areaRune = rune ? null : fallbackAreaRune(profile.avgMods);
  const kit = spotKit(slug);

  return (
    <>
      <Link href="/hunts" className="mb-3 inline-block text-xs text-muted hover:text-yellow">← Hunting places</Link>
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold md:text-[28px]">{place.name}</h1>
            <Suspense fallback={<span className="size-8 rounded-lg bg-surface" />}>
              <SpotFavorite slug={slug} />
            </Suspense>
          </div>
          <p className="mt-1 text-sm text-muted">{[place.city, place.location].filter(Boolean).join(" · ")}</p>
        </div>
        <Suspense fallback={<div className="h-16 w-full animate-pulse rounded-xl bg-surface xl:w-[520px]" />}>
          <div className="xl:w-[560px]">
            <HeaderStats place={place} slug={slug} />
          </div>
        </Suspense>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr_0.9fr]">
        <div className="flex flex-col gap-3">
          <Suspense fallback={<div className="h-[560px] animate-pulse rounded-xl bg-surface" />}>
            <MapColumn slug={slug} center={c} />
          </Suspense>
        </div>

        <Section title="CRIATURAS" right={<span className="text-xs text-muted">{creatures.length}</span>}>
          {creatures.length === 0 ? (
            <p className="text-sm text-faint">Não informado.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {creatures.map((cr) => <CreatureRow key={cr.name} c={cr} />)}
            </div>
          )}
        </Section>

        <div className="flex flex-col gap-5">
          <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-surface" />}>
            <RouteKit
              slug={slug}
              levels={place.level}
              rune={rune?.name ?? areaRune?.name ?? "Great Fireball"}
              imbues={imbuements.map((i) => ({ name: i.name, count: i.count, title: `${i.name} · ${i.effect} (${i.slot}): ${i.reason}` }))}
            />
          </Suspense>
          <Section title="QUEDA VALIOSA" right={kit?.valuable.length ? undefined : <a href={place.url} target="_blank" rel="noopener noreferrer" className="text-xs text-info hover:underline">TibiaWiki</a>}>
            {kit?.valuable.length ? (
              <TileGrid>
                {kit.valuable.map((v) => (
                  <IconTile
                    key={v.name}
                    tone="loot"
                    src={kitIcon(v.name)}
                    name={v.name}
                    title={[v.name, v.price ? `${v.price.toLocaleString("pt-BR")} gp` : null, v.rate, v.chance != null ? `${v.chance}%` : null].filter(Boolean).join(" · ")}
                  />
                ))}
              </TileGrid>
            ) : place.bestLoot.length === 0 ? (
              <p className="text-sm text-faint">Não informado.</p>
            ) : (
              <TileGrid>
                {place.bestLoot.map((l) => <IconTile key={l} tone="loot" src={kitIcon(l)} name={l} />)}
              </TileGrid>
            )}
          </Section>
          <Section title="RUNAS RECOMENDADAS">
            {rune ? (
              <div className="flex items-center gap-3">
                <Image src={rune.icon} alt={rune.name} width={32} height={32} unoptimized className="size-8" />
                <div className="text-sm">
                  <p className="font-semibold">{rune.name} Rune</p>
                  <p className="text-xs text-faint">{rune.area ? "área" : "alvo único"} · fraqueza média do spot</p>
                </div>
              </div>
            ) : areaRune ? (
              <div className="flex items-center gap-3">
                <Image src={areaRune.icon} alt={areaRune.name} width={32} height={32} unoptimized className="size-8" />
                <div className="text-sm">
                  <p className="font-semibold">{areaRune.name} Rune</p>
                  <p className="text-xs text-faint">
                    área · sem fraqueza elemental clara{areaRune.mod != null ? `; a que as criaturas menos resistem (${areaRune.mod}% de dano)` : ""}
                  </p>
                </div>
              </div>
            ) : null}
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-2 text-[11px] text-faint">
              <span className="flex items-center gap-1"><Image src={TIER_ICON.major} alt="" width={12} height={12} unoptimized className="size-3" /> Major charm</span>
              <span className="flex items-center gap-1"><Image src={TIER_ICON.minor} alt="" width={12} height={12} unoptimized className="size-3" /> Minor charm</span>
            </div>
          </Section>
          <Section title="FRAQUEZAS E DANO RECEBIDO">
            <p className="text-sm">
              Melhor elemento:{" "}
              {profile.bestElement && profile.bestElement.mod > 100 ? (
                <span className="inline-flex items-center gap-1 font-semibold" style={{ color: ELEMENT_COLOR[profile.bestElement.element] }}>
                  <Icon src={ELEMENT_ICON[profile.bestElement.element]} size={16} />
                  {ELEMENT_LABEL[profile.bestElement.element]} ({profile.bestElement.mod}%)
                </span>
              ) : (
                <span className="text-muted">sem fraqueza clara</span>
              )}
            </p>
            <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-7 xl:grid-cols-4">
              {ELEMENTS.map((e) => {
                const mod = profile.avgMods[e];
                const tone = mod == null ? "text-faint" : mod > 100 ? "text-positive" : mod < 100 ? "text-negative" : "text-muted";
                return (
                  <div key={e} className="flex flex-col items-center gap-0.5 rounded-md border border-line bg-ink py-1.5" title={`${ELEMENT_LABEL[e]}: criaturas recebem ${mod ?? "—"}% de dano (média)`}>
                    <Icon src={ELEMENT_ICON[e]} alt={ELEMENT_LABEL[e]} size={20} />
                    <span className={`font-mono text-[11px] ${tone}`}>{mod == null ? "—" : `${mod}%`}</span>
                  </div>
                );
              })}
            </div>
            {profile.damageTaken.length > 0 && (
              <>
                <p className="mt-3 text-[10px] font-semibold tracking-[0.08em] text-faint">DANO MÁXIMO RECEBIDO</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {profile.damageTaken.slice(0, 6).map((d) => (
                    <span key={d.element} className="flex items-center gap-1.5 rounded-md border border-line bg-ink px-2 py-1 text-[11px]" title={damageLabel(d.element)}>
                      <Icon src={damageIcon(d.element)} size={14} />
                      <span className="text-muted">{damageLabel(d.element)}</span>
                      <span className="font-mono">{d.max.toLocaleString("pt-BR")}</span>
                    </span>
                  ))}
                </div>
              </>
            )}
            {profile.bestiaryClasses.length > 0 && <p className="mt-2 text-xs text-faint">Bestiário: {profile.bestiaryClasses.join(", ")}</p>}
          </Section>
          <Section title="RECOMENDADO PELO TIBIAWIKI">
            <table className="w-full text-left text-sm">
              <thead className="text-[10px] tracking-[0.06em] text-faint">
                <tr><th className="pb-1 font-semibold">VOCAÇÃO</th><th className="font-semibold">LEVEL</th><th className="font-semibold">SKILL</th><th className="font-semibold">DEF</th></tr>
              </thead>
              <tbody>
                {(["knights", "paladins", "mages"] as const).map((v) => (
                  <tr key={v} className="border-t border-line">
                    <td className="py-1.5 capitalize text-muted">{v}</td>
                    <td className="font-mono">{place.level[v] ?? "—"}</td>
                    <td className="font-mono">{place.skill[v] ?? "—"}</td>
                    <td className="font-mono">{place.defense[v] ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-3 grid grid-cols-[48px_1fr] gap-1 text-sm">
              <dt className="text-faint">XP</dt><dd><Stars value={place.exp.stars} /></dd>
              <dt className="text-faint">Loot</dt><dd><Stars value={place.loot.stars} /></dd>
            </dl>
          </Section>
          <Section title="SEU SET NESTE SPOT">
            <Suspense fallback={<div className="h-16 animate-pulse rounded bg-raised" />}>
              <MySetHere damageTaken={profile.damageTaken} />
            </Suspense>
          </Section>
          <Section title="COMUNIDADE POR VOCAÇÃO">
            <Suspense fallback={<div className="h-12 animate-pulse rounded bg-raised" />}>
              <CommunityByVocation slug={slug} />
            </Suspense>
          </Section>
          {place.creatures.length > 0 && (
            <Section title="ÁREAS">
              <dl className="flex flex-col gap-2 text-sm">
                {place.creatures.map((s) => (
                  <div key={s.section}>
                    <dt className="text-xs font-semibold text-muted">{s.section}</dt>
                    <dd>{s.creatures.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          <p className="text-xs text-faint">
            Fonte: <a href={place.url} target="_blank" rel="noopener noreferrer" className="underline">{place.title} no TibiaWiki</a> e páginas das criaturas
            (CC-BY-SA 3.0), adaptado. Imagens e ícones: arte do Tibia © CipSoft; Charms, runas e imbuements: sugestão automática do Loot Ledger a partir das fraquezas e do dano.
          </p>
        </div>
      </div>
    </>
  );
}
