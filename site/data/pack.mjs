// Packs the two maps on the front page into small files: whole numbers, each stored as the
// difference from the last one. `node site/data/pack.mjs world.geojson buildings.geojson`, where
//   world.geojson      Natural Earth, 1:50m countries (public domain)
//                      github.com/nvkelso/natural-earth-vector, geojson/ne_50m_admin_0_countries.geojson
//   buildings.geojson  NYC Open Data, building footprints (free to use)
//                      data.cityofnewyork.us, dataset 5zhs-2jue, everything south of 40.76
import { readFileSync, writeFileSync } from "node:fs";

const [world, buildings] = process.argv.slice(2).map((path) => JSON.parse(readFileSync(path, "utf8")).features);
const polygons = ({ geometry: g }) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);

class Bytes {
  bytes = [];
  // Seven bits at a time, the last byte below 128. Signs go in the lowest bit.
  push(n) {
    while (n > 127) (this.bytes.push((n & 127) | 128), (n = Math.floor(n / 128)));
    this.bytes.push(n);
  }
  signed(n) { this.push(n < 0 ? -n * 2 - 1 : n * 2); }
}

// Rounds a ring's points, drops the repeated last one and any that add nothing.
function tidy(ring, place) {
  const out = [];
  for (const p of ring.map(place)) if (!out.length || p[0] !== out.at(-1)[0] || p[1] !== out.at(-1)[1]) out.push(p);
  if (out.length > 1 && out[0][0] === out.at(-1)[0] && out[0][1] === out.at(-1)[1]) out.pop();
  const flat = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) === (b[1] - a[1]) * (c[0] - b[0]);
  return out.filter((p, i) => !flat(out.at(i - 1), p, out[(i + 1) % out.length]));
}

// How many polygons, then for each: its number (a country, or a height), its rings, and their points.
function pack(name, list) {
  const out = new Bytes();
  let [x, y, points] = [0, 0, 0];
  out.push(list.length);
  for (const { number, rings } of list) {
    out.push(number);
    out.push(rings.length);
    for (const ring of rings) {
      out.push(ring.length);
      for (const p of ring) (out.signed(p[0] - x), out.signed(p[1] - y), ([x, y] = p), points++);
    }
  }
  writeFileSync(new URL(name, import.meta.url), Uint8Array.from(out.bytes));
  console.log(name, list.length, "polygons,", points, "points,", out.bytes.length, "bytes");
}
const keep = (rings) => rings.filter((ring) => ring.length > 2);

// Hundredths of a degree, with north stretched the way web maps do it. Antarctica stays off.
const mercator = ([lon, lat]) => {
  const north = Math.max(-70, Math.min(84, lat)) * (Math.PI / 180);
  return [Math.round(lon * 100), Math.round(Math.log(Math.tan(Math.PI / 4 + north / 2)) * (18000 / Math.PI))];
};
pack("world.bin", world.flatMap((country, number) =>
  country.properties.ADM0_A3 === "ATA" ? [] : polygons(country).map((rings) => ({ number, rings: keep(rings.map((ring) => tidy(ring, mercator))) })),
).filter(({ rings }) => rings.length));

// Quarters of a meter from the middle of Manhattan's southern end, turned so that its avenues run
// straight up. Heights are in quarters of a meter too.
const [LON, LAT, TURN] = [-74.0065, 40.7135, 29 * (Math.PI / 180)];
const meters = ([lon, lat]) => {
  const [x, y] = [(lon - LON) * 111320 * Math.cos(LAT * (Math.PI / 180)), (lat - LAT) * 111132];
  return [x * Math.cos(TURN) - y * Math.sin(TURN), x * Math.sin(TURN) + y * Math.cos(TURN)].map((n) => Math.round(n * 4));
};
pack("manhattan.bin", buildings
  .filter(({ properties: p }) => p.mappluto_bbl?.[0] === "1" && Number(p.height_roof) > 0)
  .flatMap((b) => polygons(b).map((rings) => ({ number: Math.round(Number(b.properties.height_roof) * 0.3048 * 4), rings: keep(rings.map((ring) => tidy(ring, meters))) })))
  .filter(({ rings }) => rings.length && rings[0][0][1] < 1500 * 4 && Math.abs(rings[0][0][0]) < 1500 * 4));
