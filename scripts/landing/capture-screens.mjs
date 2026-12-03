// Tira os prints da vitrine da página inicial (public/landing/*.webp).
// Uso: com o site rodando (next start -p 3100), node scripts/landing/capture-screens.mjs [--base=http://localhost:3100]
// O print do dashboard usa a página temporária /vitrine-demo (dados de exemplo), que não vai para produção.
import { createRequire } from "node:module";
import sharp from "sharp";

// Playwright fica instalado fora do projeto (não é dependência do site): carregado via require.
const { chromium } = createRequire(import.meta.url)("playwright");

const base = (process.argv.find((a) => a.startsWith("--base="))?.split("=")[1] ?? "http://localhost:3100").replace(/\/$/, "");
const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1]?.split(",");

const SHOTS = [
  { name: "dashboard", url: "/vitrine-demo", height: 1010 },
  { name: "hunts", url: "/hunts", height: 1010 },
  { name: "spot", url: "/guia/asura-palace", height: 1010 },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1360, height: 1100 }, deviceScaleFactor: 2 });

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
  const clip = { x: main.x, y: 0, width: main.width, height: Math.min(shot.height, main.y + main.height) };
  const png = await page.screenshot({ clip });
  const out = `public/landing/${shot.name}.webp`;
  const info = await sharp(png).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
  console.log(out, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
await browser.close();
