// Compares what bleeding-earcut wrote with earcut's triangles, number for number. Messy shapes overlap
// themselves, so there's no right answer and a few ties may go the other way.
import earcut, { deviation } from "earcut";
import { read, shapes } from "./shapes.mjs";

for (const name of process.argv.slice(2)) {
  const ours = read(`${name}.cut`, Uint32Array);
  const different = [];
  let at = 0;
  shapes(name).forEach(({ points, holes }, i) => {
    const theirs = earcut(points, holes);
    const cut = ours.subarray(at + 1, at + 1 + ours[at]);
    at += 1 + ours[at];
    if (cut.length === theirs.length && theirs.every((p, k) => p === cut[k])) return;
    different.push({ i, points: points.length / 2, holes: holes.length, ours: cut.length / 3, theirs: theirs.length / 3, off: [deviation(points, holes, 2, cut), deviation(points, holes, 2, theirs)] });
  });
  console.log(`${name}: ${different.length} of ${read(`${name}.u32`, Uint32Array)[0]} are cut differently`);
  if (name === "messy" ? different.length < 100 : !different.length) continue;
  for (const d of different.slice(0, 20)) console.log(" ", JSON.stringify(d));
  process.exitCode = 1;
}
