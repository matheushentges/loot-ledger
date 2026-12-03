import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Loot Ledger",
    short_name: "Loot Ledger",
    description: "Analisador de hunts para RubinOT: lucro, XP/h, evolução, hunting places e rotas.",
    lang: "pt-BR",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#070b17",
    theme_color: "#070b17",
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Importar hunt", url: "/importar", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: "Hunting places", url: "/hunts", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
