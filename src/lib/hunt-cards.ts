// Resumo de cada hunting place para a tela de busca (dados estáticos do TibiaWiki).
import { spotCreatures, spotProfile, type Element } from "./creatures";
import type { CharVocation } from "./vocations";
import { spotSlug } from "./spot-match";
import { getHuntingPlaces } from "./tibiawiki";

export type HuntCard = {
  slug: string;
  name: string;
  city: string | null;
  levels: Record<CharVocation, number | null>;
  expStars: number | null;
  lootStars: number | null;
  creatures: { name: string; image: string | null }[];
  search: string;
  bestElement: Element | null;
};

export function buildHuntCards(): HuntCard[] {
  return getHuntingPlaces().map((p) => {
    const creatures = spotCreatures(p);
    const profile = spotProfile(creatures);
    const { knights, paladins, mages } = p.level;
    const all = [knights, paladins, mages].filter((v): v is number => v != null);
    return {
      slug: spotSlug(p.title),
      name: p.name,
      city: p.city,
      levels: {
        knight: knights,
        paladin: paladins,
        sorcerer: mages,
        druid: mages,
        monk: all.length ? Math.min(...all) : null,
      },
      expStars: p.exp.stars,
      lootStars: p.loot.stars,
      creatures: creatures.slice(0, 4).map((c) => ({ name: c.name, image: c.image })),
      search: [p.name, p.city ?? "", ...p.creatures.flatMap((s) => s.creatures)].join(" ").toLowerCase(),
      bestElement: profile.bestElement && profile.bestElement.mod > 100 ? profile.bestElement.element : null,
    };
  });
}

export { minLevel } from "./hunt-level";
