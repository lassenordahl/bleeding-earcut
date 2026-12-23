// Writes the same polygons for every library to read.
//
// The map is the one that Mapbox measures earcut with: every polygon of a set of real map tiles.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const out = new URL("./data/", import.meta.url);
mkdirSync(out, { recursive: true });
let seed = 1;

// Files from Mapbox's own repository, kept after the first time.
async function mapbox(path) {
  const commit = "90f0e76", copy = new URL(`earcut-${commit}/${path}`, out);
  if (!existsSync(copy)) {
    const from = `https://raw.githubusercontent.com/mapbox/earcut/${commit}/${path}`;
    const answer = await fetch(from);
    if (!answer.ok) throw new Error(`${from}: ${answer.status}`);
    mkdirSync(new URL("./", copy), { recursive: true });
    writeFileSync(copy, Buffer.from(await answer.arrayBuffer()));
  }
  return readFileSync(copy);
}

// Each file has the number of polygons, then for each its number of points, of holes, and where
// those start. The points of all of them follow in a second file.
function save(name, polygons, Coordinate = Float32Array) {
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
  const kind = Coordinate === Float32Array ? "f32" : "f64";
  writeFileSync(new URL(`${name}.${kind}`, out), Buffer.from(new Coordinate(points).buffer));
  console.log(`${name}: ${polygons.length} polygons, ${points.length / 2} points`);
}

const map = readTiles(await mapbox("bench/tiles-fixture.bin"));
save("map", map);
save("small", map.filter((rings) => rings.flat().length <= 12));
save("lakes", [lakes()]);
// Only for `bench/same.sh`: the polygons that earcut is tested with, turned four ways, then shapes
// with touching holes and points along their sides, and messy ones that mostly cross themselves.
if (process.argv[2]) {
  const count = +process.argv[2], tests = [];
  for (const name of Object.keys(JSON.parse(await mapbox("test/expected.json")).triangles)) {
    const rings = JSON.parse(await mapbox(`test/fixtures/${name}.json`)).filter((ring) => ring.length);
    for (const turn of [([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x]]) tests.push(rings.map((ring) => ring.map(turn)));
  }
  save("tests", tests, Float64Array);
  save("cells", Array.from({ length: count }, cells));
  save("messy", Array.from({ length: count }, messy));
}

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

// The outline of a connected patch of squares, and of the gaps in it.
function cells() {
  const size = pick([3, 5, 9, 16, 30]), side = size + 2, full = new Uint8Array(side * side);
  const steps = [1, side, -1, -side], reach = [below(size) + 1 + (below(size) + 1) * side];
  for (let left = 1 + below(size * size); left > 0 && reach.length;) {
    const at = reach.splice(below(reach.length), 1)[0], [x, y] = [at % side, (at / side) | 0];
    if (full[at] || !x || !y || x > size || y > size) continue;
    full[at] = 1;
    left--;
    reach.push(...steps.map((step) => at + step));
  }
  // Each square's sides run counterclockwise. The ones between two squares cancel out.
  const next = new Map();
  const add = (from, to) => next.set(from, [...(next.get(from) ?? []), to]);
  full.forEach((on, at) => {
    if (!on) return;
    if (!full[at - side]) add(at, at + 1);
    if (!full[at + 1]) add(at + 1, at + 1 + side);
    if (!full[at + side]) add(at + 1 + side, at + side);
    if (!full[at - 1]) add(at + side, at);
  });
  const everyPoint = random() < 0.5, rings = [];
  while (next.size) {
    const start = next.keys().next().value, ring = [];
    let at = start, step = 0;
    do {
      const ways = next.get(at);
      // Where two gaps touch, turn right to stay with the same one.
      const right = steps[(steps.indexOf(step) + 3) % 4];
      const to = ways.length > 1 && step && ways.includes(at + right) ? at + right : ways[0];
      ways.splice(ways.indexOf(to), 1);
      if (!ways.length) next.delete(at);
      if (everyPoint || to - at !== step) ring.push([at % side, (at / side) | 0]);
      step = to - at;
      at = to;
    } while (at !== start || (next.has(at) && step && next.get(at).includes(at + steps[(steps.indexOf(step) + 3) % 4])));
    rings.push(ring);
  }
  const area = (ring) => ring.reduce((sum, p, i) => sum + ring.at(i - 1)[0] * p[1] - p[0] * ring.at(i - 1)[1], 0);
  return rings.sort((a, b) => area(b) - area(a));
}

// Rings of random points on a small grid, which makes for ties, straight lines and repeated points.
function messy() {
  const size = pick([3, 5, 9, 30, 1000]), around = random() < 0.5;
  const ring = (cx, cy, r, count) => {
    const angles = Array.from({ length: count }, () => random() * 2 * Math.PI).sort((a, b) => a - b);
    return angles.map((a) => {
      const k = r * (0.3 + 0.7 * random());
      return around ? [Math.round(cx + Math.cos(a) * k), Math.round(cy + Math.sin(a) * k)] : [cx, cy].map((c) => Math.round(c + (2 * random() - 1) * r));
    });
  };
  const rings = [ring(0, 0, size, 3 + below(pick([3, 8, 40, 200])))];
  for (let i = pick([0, 0, 1, 3, 12]); i > 0; i--) {
    const r = size * (0.05 + random() * 0.3);
    rings.push(ring((random() - 0.5) * size * 1.3, (random() - 0.5) * size * 1.3, r, 1 + below(pick([1, 4, 12]))));
  }
  return rings;
}
function below(n) { return Math.floor(random() * n); }
function pick(list) { return list[below(list.length)]; }

// A small seeded generator, so that every run makes the same shapes.
function random() { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }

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
