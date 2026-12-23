// Redraws the pictures in this folder from site/dist, so run site/build.sh first. They're committed,
// so the site's build doesn't need a browser. Needs Playwright: `node site/preview/render.mjs`, or
// PLAYWRIGHT=/folder/that/has/it if it isn't installed here.
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(process.env.PLAYWRIGHT ? `${process.env.PLAYWRIGHT}/` : import.meta.url)("playwright");
const site = new URL("../", import.meta.url);
const version = readdirSync(new URL("dist/", site)).find((name) => /^\d+$/.test(name));
const base64 = (path) => readFileSync(new URL(path, site)).toString("base64");
const font = (weight, name) => `@font-face { font-family: OpenMono; font-weight: ${weight}; src: url(data:font/woff2;base64,${base64(`fonts/OpenMono-${name}.woff2`)}); }`;
const style = `<style>${font(400, "Regular")}${font(700, "Bold")}
  * { margin: 0; } body { background: #000; color: #fff; font: 26px/1.4 OpenMono; }
  canvas { display: block; image-rendering: pixelated; } svg { display: block; }</style>`;

// Paints one moment of the front page's arteries, which leave room for whatever is in the header.
async function paint(page, { width, height, time }) {
  await page.evaluate(async ({ wasm, width, height, time }) => {
    const bytes = Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0));
    const blood = (await WebAssembly.instantiate(bytes, {})).instance.exports;
    blood.__wasm_call_ctors?.();
    const view = blood.network_new();
    const words = document.querySelector("header")?.getBoundingClientRect();
    if (words) blood.network_words(view, words.left, words.top, words.right, words.bottom);
    blood.network_resize(view, width, height, 2);
    blood.network_move(view, time);
    blood.network_cut(view);
    const size = width * height * 4, out = blood.blood_alloc(size, 16) >>> 0;
    blood.network_paint(view, out, size);
    const canvas = Object.assign(document.querySelector("canvas"), { width, height });
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(blood.memory.buffer.slice(out, out + size)), width, height), 0, 0);
  }, { wasm: base64(`dist/${version}/viewer.wasm`), width, height, time });
}

const browser = await chromium.launch();
const shoot = async (name, width, height, html, scene, transparent = false) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready);
  if (scene) await paint(page, { width, height, ...scene });
  await page.screenshot({ path: fileURLToPath(new URL(name, import.meta.url)), omitBackground: transparent });
  await page.close();
};
await shoot("card.png", 1200, 470, "<canvas></canvas>", { time: 4 });
await shoot("link.png", 1200, 630, `<canvas></canvas><header style="position:absolute;left:64px;top:56px">
  <b style="font-size:72px;line-height:1">bleeding-earcut</b><p style="margin-top:20px">Polygon triangulation in Blood</p></header>`, { time: 4 });

// An artery that runs around a triangle, and on from its corners.
const icon = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="#ff4258" stroke-linecap="round" stroke-linejoin="round">
  <path stroke-width="5" d="M16 8 L25.6 24 L6.4 24 Z"/><path stroke-width="4" d="M16 8 V2.4 M25.6 24 L29.4 27.4 M6.4 24 L2.6 27.4"/></svg>`;
for (const size of [16, 32]) await shoot(`icon-${size}.png`, size, size, `<style>body { background: none; }</style>${icon(size)}`, undefined, true);
await shoot("apple-touch-icon.png", 180, 180, `<div style="padding:22px">${icon(136)}</div>`);
await browser.close();
