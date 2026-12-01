import type { Metadata } from "next";
import { Card, Chip, PageHeader, Stars } from "@/components/ui";
import { getHuntingPlaces, recommendedFor, TIBIAWIKI_FETCHED_AT, type Vocation } from "@/lib/tibiawiki";

export const metadata: Metadata = { title: "Guia de hunts e builds" };

const VOCATIONS: { key: Vocation; label: string }[] = [
  { key: "knights", label: "Knights" },
  { key: "paladins", label: "Paladins" },
  { key: "mages", label: "Mages" },
];
const SAMPLE_LEVEL = 150;

export default function GuiaPage() {
  const total = getHuntingPlaces().length;
  const fetched = new Date(TIBIAWIKI_FETCHED_AT).toLocaleDateString("pt-BR");

  return (
    <>
      <PageHeader
        title="Guia de hunts e builds"
        subtitle={`${total} hunting places do Tibia. Os filtros por personagem e os dados de XP/h da comunidade entram nas próximas etapas.`}
      />
      <div className="flex flex-col gap-6">
        {VOCATIONS.map((v) => {
          const places = recommendedFor(v.key, SAMPLE_LEVEL, 6);
          return (
            <Card key={v.key} title={`${v.label} · até level ${SAMPLE_LEVEL}`} right="ordenado por level recomendado">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {places.map((p) => (
                  <article key={p.title} className="flex flex-col gap-2 rounded-lg border border-line bg-raised p-4">
                    <div className="flex items-start gap-2">
                      <h3 className="flex-1 font-semibold">{p.name}</h3>
                      <Chip tone="yellow">Lv {p.level[v.key]}+</Chip>
                    </div>
                    <p className="text-xs text-muted">{p.city ?? "Local não informado"}</p>
                    <dl className="grid grid-cols-2 gap-1 text-xs">
                      <dt className="text-faint">XP</dt>
                      <dd><Stars value={p.exp.stars} /></dd>
                      <dt className="text-faint">Loot</dt>
                      <dd><Stars value={p.loot.stars} /></dd>
                    </dl>
                    {p.bestLoot.length > 0 && <p className="text-xs text-muted">Melhor loot: {p.bestLoot.slice(0, 3).join(", ")}</p>}
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-auto text-xs text-info hover:underline">
                      Ver no TibiaWiki
                    </a>
                  </article>
                ))}
              </div>
            </Card>
          );
        })}
        <p className="text-xs text-faint">
          Dados de hunting places: <a className="underline" href="https://tibia.fandom.com/wiki/Category:Hunting_Places" target="_blank" rel="noopener noreferrer">TibiaWiki</a>,
          sob licença{" "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC-BY-SA 3.0</a>
          , adaptados (coleta em {fetched}). Dados do Tibia global; áreas exclusivas do RubinOT podem não aparecer.
        </p>
      </div>
    </>
  );
}
