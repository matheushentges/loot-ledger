import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { spotSlug } from "@/lib/spot-match";
import { getHuntingPlaces, TIBIAWIKI_FETCHED_AT } from "@/lib/tibiawiki";

export default function sitemap(): MetadataRoute.Sitemap {
  const dataDate = new Date(TIBIAWIKI_FETCHED_AT);
  const pages = ["", "/ranking", "/hunts", "/rotas", "/comunidade", "/streamers", "/sobre", "/termos", "/privacidade"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  const spots = getHuntingPlaces().map((p) => ({
    url: `${SITE_URL}/guia/${spotSlug(p.title)}`,
    lastModified: dataDate,
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));
  return [...pages, ...spots];
}
