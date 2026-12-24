import earcut, { refine } from "earcut";
import { shapes } from "./shapes.mjs";

const cuts = {
  map: (s) => earcut(s.points, s.holes),
  small: (s) => earcut(s.points, s.holes),
  lakes: (s) => earcut(s.points, s.holes),
  refine: (s) => { const triangles = earcut(s.points, s.holes); refine(triangles, s.points); return triangles; },
  // earcut only looks at x and y. For anything standing up, its users pick the two coordinates that
  // the outline is widest in themselves, which is what this does.
  standing: (s) => earcut(flatten3(s.standing, s.holes[0] ?? s.standing.length / 3), s.holes),
};

function flatten3(points, end) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0, j = (end - 1) * 3; i < end * 3; j = i, i += 3) {
    nx += (points[j + 1] - points[i + 1]) * (points[j + 2] + points[i + 2]);
    ny += (points[j + 2] - points[i + 2]) * (points[j] + points[i]);
    nz += (points[j] - points[i]) * (points[j + 1] + points[i + 1]);
  }
  const [ax, ay, az] = [Math.abs(nx), Math.abs(ny), Math.abs(nz)];
  let [u, v, toward] = az >= ax && az >= ay ? [0, 1, nz] : ax >= ay ? [1, 2, nx] : [2, 0, ny];
  if (toward < 0) [u, v] = [v, u];
  const flat = new Array((points.length / 3) * 2);
  for (let i = 0, k = 0; i < points.length; i += 3) { flat[k++] = points[i + u]; flat[k++] = points[i + v]; }
  return flat;
}

for (const [what, cut] of Object.entries(cuts)) {
  const set = shapes(what === "lakes" || what === "small" ? what : "map");
  if (what === "standing") for (const s of set) s.standing = s.points.flatMap((x, i) => (i % 2 ? [] : [x, 0, s.points[i + 1]]));
  let checksum = 0, ms = Infinity, triangles;
  for (const s of set) cut(s).forEach((p, i) => { checksum = (checksum + p * (i + 1)) >>> 0; });
  for (let i = 0; i < 9; i++) {
    const t = performance.now();
    triangles = 0;
    for (const s of set) triangles += cut(s).length / 3;
    ms = Math.min(ms, performance.now() - t);
  }
  console.log(JSON.stringify({ library: "earcut (JS)", what, ms: +ms.toFixed(2), triangles, checksum }));
}
