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
  canvas { position: absolute; bottom: 0; image-rendering: pixelated; } svg { display: block; }</style>`;

// Paints Lower Manhattan, as the front page starts. It leaves the top quarter for a title.
async function paint(page, width, height) {
  await page.evaluate(async ({ wasm, file, width, height }) => {
    const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    const blood = (await WebAssembly.instantiate(bytes(wasm), {})).instance.exports;
    blood.__wasm_call_ctors?.();
    const city = bytes(file), at = blood.blood_alloc(city.length, 16) >>> 0;
    new Uint8Array(blood.memory.buffer).set(city, at);
    const view = blood.city_new(at, city.length);
    blood.city_cut(view);
    blood.city_settle(view);
    blood.city_resize(view, width, height, 2);
    blood.city_move(view, 4);
    const size = width * height * 4, out = blood.blood_alloc(size, 16) >>> 0;
    blood.city_paint(view, out, size);
    const canvas = Object.assign(document.querySelector("canvas"), { width, height });
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(blood.memory.buffer.slice(out, out + size)), width, height), 0, 0);
  }, { wasm: base64(`dist/${version}/viewer.wasm`), file: base64("data/manhattan.bin"), width, height });
}

const browser = await chromium.launch();
const shoot = async (name, width, height, html, scene, transparent = false) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready);
  if (scene) await paint(page, ...scene);
  await page.screenshot({ path: fileURLToPath(new URL(name, import.meta.url)), omitBackground: transparent });
  await page.close();
};
await shoot("card.png", 1200, 470, "<canvas></canvas>", [1200, 635]);
await shoot("link.png", 1200, 630, `<header style="position:relative;z-index:1;box-sizing:border-box;height:140px;padding:0 56px;display:flex;justify-content:space-between;align-items:center">
  <b style="font-size:64px;line-height:1">blood-earcut</b><span style="text-align:right">Polygon triangulation<br>in Blood</span></header><canvas></canvas>`, [1200, 662]);

// An artery that runs around a triangle, and on from its corners.
const icon = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="#ff4258" stroke-linecap="round" stroke-linejoin="round">
  <path stroke-width="5" d="M16 8 L25.6 24 L6.4 24 Z"/><path stroke-width="4" d="M16 8 V2.4 M25.6 24 L29.4 27.4 M6.4 24 L2.6 27.4"/></svg>`;
for (const size of [16, 32]) await shoot(`icon-${size}.png`, size, size, `<style>body { background: none; }</style>${icon(size)}`, undefined, true);
await shoot("apple-touch-icon.png", 180, 180, `<div style="padding:22px">${icon(136)}</div>`);
await browser.close();
