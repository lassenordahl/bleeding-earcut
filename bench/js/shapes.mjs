import { readFileSync } from "node:fs";

export const read = (name, Type) => { const b = readFileSync(new URL(`../data/${name}`, import.meta.url)); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

// Plain arrays are what earcut's own benchmark uses, and what it's fastest with.
export function shapes(name) {
  const points = read(`${name}.f32`, Float32Array), table = read(`${name}.u32`, Uint32Array), list = [];
  for (let at = 1, from = 0; at < table.length;) {
    const [count, holes] = [table[at], table[at + 1]];
    list.push({ points: Array.from(points.subarray(from * 2, (from + count) * 2)), holes: Array.from(table.subarray(at + 2, at + 2 + holes)) });
    from += count;
    at += 2 + holes;
  }
  return list;
}
