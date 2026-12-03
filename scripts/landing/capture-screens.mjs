// Tira os prints da vitrine da página inicial (public/landing/*.webp).
// Uso: com o site rodando (next start -p 3100), node scripts/landing/capture-screens.mjs [--base=http://localhost:3100]
// O print do dashboard usa a página temporária /vitrine-demo (dados de exemplo), que não vai para produção.
import { createRequire } from "node:module";
import sharp from "sharp";

// Playwright fica instalado fora do projeto (não é dependência do site): carregado via require.
const { chromium } = createRequire(import.meta.url)("playwright");

const base = (process.argv.find((a) => a.startsWith("--base="))?.split("=")[1] ?? "http://localhost:3100").replace(/\/$/, "");
const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1]?.split(",");

// Recorte focado (não a página inteira), sempre em 16:10, para o texto ficar legível no carrossel.
// offsetY: quanto pular do topo do <main> (em px CSS).
const SHOTS = [
  { name: "dashboard", url: "/vitrine-demo", offsetY: 0 },
  { name: "hunts", url: "/hunts", offsetY: 0 },
  { name: "spot", url: "/guia/asura-palace", offsetY: 0 },
];
const RATIO = 10 / 16;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2 });

for (const shot of SHOTS.filter((s) => !only || only.includes(s.name))) {
  await page.goto(base + shot.url, { waitUntil: "networkidle" });
  // garante que imagens lazy carreguem: rola até o fim e volta
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  // só a área de conteúdo (sem a barra lateral)
  const main = await page.locator("main").first().boundingBox();
  const clip = { x: main.x, y: main.y + shot.offsetY, width: main.width, height: Math.round(main.width * RATIO) };
  const png = await page.screenshot({ clip, fullPage: true });
  const out = `public/landing/${shot.name}.webp`;
  const info = await sharp(png).webp({ quality: 90 }).toFile(out);
  console.log(out, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
await browser.close();
