// Turns the benchmarks' lines of JSON into a Markdown table, and checks that they agree.
import { readFileSync } from "node:fs";
const rows = readFileSync(0, "utf8").trim().split("\n").map((line) => JSON.parse(line));
const libraries = [...new Set(rows.map((row) => row.library))];
console.log(`| | ${libraries.join(" | ")} |\n|---|${"---:|".repeat(libraries.length)}`);
for (const what of new Set(rows.map((row) => row.what))) {
  const same = rows.filter((row) => row.what === what);
  if (new Set(same.map((row) => row.triangles)).size > 1) {
    console.error(`${what}: the libraries disagree`, same);
    process.exitCode = 1;
  }
  console.log(`| ${what} | ${libraries.map((l) => `${same.find((r) => r.library === l).ms.toFixed(1)} ms`).join(" | ")} |`);
}
