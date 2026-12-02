import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/guia", "/rotas", "/termos", "/privacidade"],
      disallow: ["/dashboard", "/importar", "/evolucao", "/personagens", "/onboarding", "/conta", "/auth", "/rotas/nova", "/rotas/moderacao"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
