import { readFileSync } from "node:fs";
import earcut from "earcut";

const read = (name, Type) => { const b = readFileSync(new URL(`../data/${name}`, import.meta.url)); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
// Plain arrays are what earcut's own benchmark uses, and what it's fastest with.
function shapes(name) {
  const points = read(`${name}.f32`, Float32Array), table = read(`${name}.u32`, Uint32Array), list = [];
  for (let at = 1, from = 0; at < table.length;) {
    const [count, holes] = [table[at], table[at + 1]];
    list.push({ points: Array.from(points.subarray(from * 2, (from + count) * 2)), holes: Array.from(table.subarray(at + 2, at + 2 + holes)) });
    from += count;
    at += 2 + holes;
  }
  return list;
}

function time(what) {
  const set = shapes(what);
  const cut = () => { let count = 0; for (const s of set) count += earcut(s.points, s.holes).length / 3; return count; };
  let checksum = 0, ms = Infinity, triangles;
  for (const s of set) earcut(s.points, s.holes).forEach((p, i) => { checksum = (checksum + p * (i + 1)) >>> 0; });
  for (let i = 0; i < 9; i++) { const t = performance.now(); triangles = cut(); ms = Math.min(ms, performance.now() - t); }
  console.log(JSON.stringify({ library: "earcut", what, ms: +ms.toFixed(2), triangles, checksum }));
}
time("map");
time("lakes");
