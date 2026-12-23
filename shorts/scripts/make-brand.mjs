// Writes the channel logo and banner to brand/. Needs Playwright (npm i -g playwright, or NODE_PATH).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const font = readFileSync(path("../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2")).toString("base64");
const base = `@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}
body{font-family:B;text-transform:uppercase;overflow:hidden;background:radial-gradient(circle at 35% 25%,#2a7c7b,#15484b 75%);color:#fff6e6;display:grid;place-items:center;height:100vh}`;
// The question mark is drawn, so its dot can be the red brand dot.
const mark = (h) => `<svg height="${h}" viewBox="0 0 62 100" style="overflow:visible"><path d="M10 27C10 1 54 1 54 28C54 46 32 46 32 66" fill="none" stroke="#ffd23f" stroke-width="18"/><circle cx="32" cy="88" r="12" fill="#f0432e"/></svg>`;

const logo = `<style>${base}.b{font-size:170px;line-height:.8;text-align:center;margin-bottom:14px}.w{display:flex;align-items:center;gap:12px;font-size:285px;line-height:.86;color:#ffd23f}</style>
<div><div class="b">But</div><div class="w">Why${mark(204)}</div></div>`;
// YouTube shows only the middle 1235x338 of a 2048x1152 banner on phones.
const banner = `<style>${base}.s{width:1235px;height:338px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px}
.t{display:flex;align-items:center;gap:26px;font-size:190px;line-height:.8}.t b{color:#ffd23f;font-weight:800}.l{font-size:50px;line-height:1;letter-spacing:2px}</style>
<div class="s"><div class="t"><span>But <b>Why</b> Sonu</span>${mark(140)}</div><div class="l">Everyday things. The real reason.</div></div>`;

const browser = await chromium.launch();
for (const [name, html, width, height] of [["logo", logo, 800, 800], ["banner", banner, 2048, 1152]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path(`../brand/${name}.png`) });
}
await browser.close();
