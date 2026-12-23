// Runs what `bench/size/run.sh` built, and prints each one's size as a line of JSON.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const file = (name) => new URL(`../bin/size-${name}`, import.meta.url);
const wasm = (name) => new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file(name)))).exports.query;
const programs = [
  ["bleeding-earcut", "bleeding-earcut.wasm", wasm("bleeding-earcut.wasm")],
  ["earcut (Rust)", "rust.wasm", wasm("rust.wasm")],
  ["earcut (JS)", "js.mjs", (await import(file("js.mjs"))).query],
];
for (const [library, name, query] of programs) {
  // The strip is 10 high at its ends and has a hole of 2 by 2.
  for (const corners of [4, 300]) {
    const area = query(corners);
    if (area !== programs[0][2](corners) || !(area > 0)) throw new Error(`${library} disagrees: ${area}`);
  }
  const bytes = readFileSync(file(name));
  console.log(JSON.stringify({ library, bytes: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length }));
}
