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

// Paints one moment of the front page's scene onto the page's canvas.
async function paint(page, { step, part, width, height, cell }) {
  await page.evaluate(async ({ wasm, step, part, width, height, cell }) => {
    const bytes = Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0));
    const blood = (await WebAssembly.instantiate(bytes, {})).instance.exports;
    blood.__wasm_call_ctors?.();
    const view = blood.view_new(0);
    blood.view_show(view, step);
    blood.view_resize(view, width, height, cell);
    blood.view_move(view, 5, 1);
    blood.view_hold(view, part * blood.view_total(view));
    blood.view_move(view, 5, 1);
    const size = width * height * 4, out = blood.blood_alloc(size, 16) >>> 0;
    blood.view_paint(view, out, size);
    const canvas = Object.assign(document.querySelector("canvas"), { width, height });
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(blood.memory.buffer.slice(out, out + size)), width, height), 0, 0);
  }, { wasm: base64(`dist/${version}/viewer.wasm`), step, part, width, height, cell });
}

const browser = await chromium.launch();
const shoot = async (name, width, height, html, scene, transparent = false) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready);
  if (scene) await paint(page, scene);
  await page.screenshot({ path: fileURLToPath(new URL(name, import.meta.url)), omitBackground: transparent });
  await page.close();
};
await shoot("card.png", 1200, 470, "<canvas></canvas>", { step: 1, part: 0.52, width: 1200, height: 470, cell: 2 });
await shoot("link.png", 1200, 630, `<canvas></canvas><div style="position:absolute;left:64px;right:64px;bottom:56px;display:flex;justify-content:space-between;align-items:end">
  <b style="font-size:64px;line-height:1">bleeding-earcut</b><span style="text-align:right">Polygon triangulation<br>written in Blood</span></div>`, { step: 1, part: 0.52, width: 1200, height: 490, cell: 2 });

// The same ear as in site/viewer/shapes.blood, standing up.
const rings = [
  [[0.52, 3.3], [0.62, 4.1], [1.15, 4.8], [1.95, 4.98], [2.75, 4.55], [3.12, 3.75], [3.02, 2.9], [2.66, 2.2], [2.36, 1.5], [2.06, 0.75], [1.55, 0.2], [0.98, 0.18], [0.66, 0.62], [0.72, 1.2], [0.62, 1.65], [0.98, 1.95], [0.98, 2.3], [0.62, 2.55]],
  [[1.18, 2.86], [1.3, 3.6], [1.75, 3.95], [2.2, 3.55], [2.1, 2.62], [1.96, 2.1], [1.62, 1.62], [1.2, 1.5], [1.36, 2], [1.34, 2.42]],
];
const curve = (ring) => ring.map((b, i) => {
  const [a, c, d] = [ring.at(i - 1), ring[(i + 1) % ring.length], ring[(i + 2) % ring.length]];
  const pull = [0, 1].map((k) => b[k] + (c[k] - a[k]) / 6), push = [0, 1].map((k) => c[k] - (d[k] - b[k]) / 6);
  return `${i ? "" : `M${b[0]} ${5.16 - b[1]}`}C${pull[0]} ${5.16 - pull[1]} ${push[0]} ${5.16 - push[1]} ${c[0]} ${5.16 - c[1]}`;
}).join("") + "Z";
const icon = (size, back) => `<svg width="${size}" height="${size}" viewBox="-0.9 -0.12 5.4 5.4" style="background:${back}"><path fill="#ff4258" fill-rule="evenodd" d="${rings.map(curve).join("")}"/></svg>`;
for (const size of [16, 32]) await shoot(`icon-${size}.png`, size, size, `<style>body { background: none; }</style>${icon(size, "none")}`, undefined, true);
await shoot("apple-touch-icon.png", 180, 180, `<div style="padding:22px">${icon(136, "none")}</div>`);
await browser.close();
