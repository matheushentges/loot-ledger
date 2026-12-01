import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cinzel, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["700"] });

export const metadata: Metadata = {
  title: { default: "Loot Ledger — Analisador de hunts para RubinOT", template: "%s · Loot Ledger" },
  description:
    "Cole o Hunt Analyser do jogo e veja lucro, XP/h e evolução do seu personagem. Guia de hunts e builds por vocação, level e set.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${jetbrains.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
