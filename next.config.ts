import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: { remotePatterns: [{ protocol: "https", hostname: "cdn.discordapp.com" }], qualities: [75, 90] },
  partialPrefetching: true,
  // O guia virou a aba "Recomendadas para mim" de /hunts; as páginas dos spots continuam em /guia/[slug].
  async redirects() {
    return [{ source: "/guia", destination: "/hunts?modo=recomendadas", permanent: true }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
