// The same program as `bench/size/blood`, with Mapbox's earcut.
import earcut from "earcut";

export function query(corners) {
  const points = [];
  for (let i = 0; i < corners; i++) points.push(i, i % 2);
  for (let i = 0; i < corners; i++) points.push(corners - 1 - i, 10 - (i % 2));
  points.push(1, 4, 1, 6, 2, 6, 2, 4);
  const triangles = earcut(points, [corners * 2]);
  let twice = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [triangles[i] * 2, triangles[i + 1] * 2, triangles[i + 2] * 2];
    twice += Math.abs((points[b] - points[a]) * (points[c + 1] - points[a + 1]) - (points[b + 1] - points[a + 1]) * (points[c] - points[a]));
  }
  return twice / 2;
}
