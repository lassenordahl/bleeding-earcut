import earcut from "earcut";
import { shapes } from "./shapes.mjs";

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
