// The numbers under the scenes on the front page, and the bars that race.
import { canvases, worker } from "./viewer.js";

const count = (n) => n.toLocaleString("en");
const says = {
  network: ({ points, parts, ms }) => `${count(points)} points and ${parts} holes, cut again for every frame in ${ms} ms.`,
  stream: ({ points, parts, triangles, ms }) => `${count(points)} points, ${parts} holes, ${count(triangles)} triangles, cut in ${ms} ms.`,
  world: ({ points, parts, triangles, ms }) => `${count(parts)} polygons, ${count(points)} points, ${count(triangles)} triangles, cut in ${ms} ms.`,
  city: ({ parts, triangles, ms, picked }) => `${count(parts)} buildings, ${count(triangles)} triangles, made in ${ms} ms.${picked ? ` The outlined one is ${picked} m tall.` : ""}`,
};
worker.onmessage = ({ data }) => {
  const canvas = canvases[data.id];
  canvas.closest("main, section").querySelector(".stats").textContent = says[canvas.dataset.kind](data);
};

const speed = document.querySelector(".speed");
new IntersectionObserver(([{ isIntersecting }]) => speed.classList.toggle("is-on", isIntersecting), { threshold: 0.4 }).observe(speed);
