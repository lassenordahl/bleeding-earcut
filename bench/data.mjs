// Writes the same polygons for every library to read.
//
// The map is the one that Mapbox measures earcut with: every polygon of a set of real map tiles.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const out = new URL("./data/", import.meta.url);
mkdirSync(out, { recursive: true });

const commit = "90f0e76";
const fixture = new URL(`tiles-${commit}.bin`, out);
if (!existsSync(fixture)) {
  const from = `https://raw.githubusercontent.com/mapbox/earcut/${commit}/bench/tiles-fixture.bin`;
  const answer = await fetch(from);
  if (!answer.ok) throw new Error(`${from}: ${answer.status}`);
  writeFileSync(fixture, Buffer.from(await answer.arrayBuffer()));
}

// Each file has the number of polygons, then for each its number of points, of holes, and where
// those start. The points of all of them follow in a second file.
function save(name, polygons) {
  const shapes = [polygons.length], points = [];
  for (const rings of polygons) {
    const holes = [];
    let count = 0;
    for (const ring of rings) {
      if (count) holes.push(count);
      count += ring.length;
      for (const [x, y] of ring) points.push(x, y);
    }
    shapes.push(count, holes.length, ...holes);
  }
  writeFileSync(new URL(`${name}.u32`, out), Buffer.from(new Uint32Array(shapes).buffer));
  writeFileSync(new URL(`${name}.f32`, out), Buffer.from(new Float32Array(points).buffer));
  console.log(`${name}: ${polygons.length} polygons, ${points.length / 2} points`);
}

save("map", readTiles(readFileSync(fixture)));
save("lakes", [lakes()]);

// One big wobbly island with a lot of lakes in it.
function lakes() {
  const wobble = (cx, cy, r, count, seed) => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * Math.PI;
    let k = 1;
    for (let f = 1; f <= 7; f++) k += (0.22 / f) * Math.sin(a * (2 ** f + (f % 3)) + seed * f);
    return [Math.fround(cx + Math.cos(a) * r * k), Math.fround(cy + Math.sin(a) * r * k)];
  });
  const rings = [wobble(0, 0, 4000, 40_000, 1)];
  for (let i = -17; i <= 17; i++) for (let j = -17; j <= 17; j++) {
    if (Math.hypot(i, j) < 17) rings.push(wobble(i * 110 + 37 * Math.sin(j * 5), j * 110 + 31 * Math.sin(i * 3), 21, 40, i * 7 + j));
  }
  return rings;
}

// The tiles are stored as the drawing commands of Mapbox's vector tiles, one number after another.
function readTiles(bytes) {
  let at = 0;
  const number = () => { let value = 0, shift = 0, byte; do { byte = bytes[at++]; value |= (byte & 127) << shift; shift += 7; } while (byte & 128); return value >>> 0; };
  const signed = () => { const n = number(); return (n >> 1) ^ -(n & 1); };
  const polygons = [];
  while (at < bytes.length) {
    number(); // The zoom level.
    for (let features = number(); features > 0; features--) {
      let left = number(), x = 0, y = 0, polygon = null, ring = null;
      const close = () => {
        if (!ring || ring.length < 3) return;
        const area = ring.reduce((sum, p, i) => { const q = ring.at(i - 1); return sum + (q[0] - p[0]) * (p[1] + q[1]); }, 0);
        if (area > 0) polygons.push(polygon = [ring]);
        else if (area < 0 && polygon) polygon.push(ring);
      };
      while (left > 0) {
        const command = number(), count = command >> 3;
        left--;
        if ((command & 7) === 7) { close(); ring = null; continue; }
        for (let i = 0; i < count; i++) {
          x += signed(); y += signed(); left -= 2;
          if ((command & 7) === 1) { close(); ring = [[x, y]]; } else ring.push([x, y]);
        }
      }
      close();
    }
  }
  return polygons;
}
