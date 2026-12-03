import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Cinzel, Inter, JetBrains_Mono } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["700"] });

const DESCRIPTION =
  "Cole o Hunt Analyser do jogo e veja lucro, XP/h e evolução do seu personagem. Guia de hunts, builds e rotas por vocação, level e set.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Loot Ledger — Analisador de hunts para RubinOT", template: "%s · Loot Ledger" },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Loot Ledger",
    title: "Loot Ledger — Analisador de hunts para RubinOT",
    description: DESCRIPTION,
    images: [{ url: "/brand/logo-mark.svg", width: 512, height: 512, alt: "Loot Ledger" }],
  },
  twitter: { card: "summary", title: "Loot Ledger", description: DESCRIPTION },
  appleWebApp: { capable: true, title: "Loot Ledger", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#070b17" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${jetbrains.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
