// Gera os ícones do app instalável (PWA) a partir do logo em pixel art.
// Uso: node scripts/brand/generate-pwa-icons.mjs
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const BG = "#070b17";
const svg = await readFile("public/brand/logo-mark.svg");
// O logo tem 16x16 pixels: renderiza em 16px e amplia com "nearest" para manter os pixels nítidos.
const base = await sharp(svg, { density: 72 }).resize(16, 16).png().toBuffer();

async function icon(out, size, logoPx) {
  const logo = await sharp(base).resize(logoPx, logoPx, { kernel: "nearest" }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(out);
  console.log(out);
}

await icon("public/pwa/icon-192.png", 192, 160);
await icon("public/pwa/icon-512.png", 512, 432);
// Maskable: o sistema recorta em círculo/squircle, então o logo fica dentro da zona segura (~60%).
await icon("public/pwa/icon-maskable-512.png", 512, 304);
await icon("src/app/apple-icon.png", 180, 144);
