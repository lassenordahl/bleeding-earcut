// The numbers under the scenes on the front page, and the bars that race.
import { canvases, worker } from "./viewer.js";

const count = (n) => n.toLocaleString("en");
const says = {
  network: ({ points, parts, ms }) => `${count(points)} points and ${parts} holes, triangulated in ${ms} ms.`,
  stream: ({ points, parts, triangles, ms }) => `${count(points)} points, ${parts} holes, ${count(triangles)} triangles in ${ms} ms.`,
  world: ({ points, parts, triangles, ms }) => `${count(parts)} polygons, ${count(points)} points, ${count(triangles)} triangles in ${ms} ms.`,
  city: ({ parts, triangles, ms }) => `${count(parts)} buildings, ${count(triangles)} triangles in ${Math.round(ms)} ms`,
};
worker.onmessage = ({ data }) => {
  const canvas = canvases[data.id];
  canvas.closest(".hero, .example").querySelector(".stats").textContent = says[canvas.dataset.kind](data);
  if (canvas.dataset.kind === "city") document.querySelector(".picked").textContent = data.picked ? `Outlined: ${data.picked} m tall` : "";
};

const speed = document.querySelector(".speed");
new IntersectionObserver(([{ isIntersecting }]) => speed.classList.toggle("is-on", isIntersecting), { threshold: 0.4 }).observe(speed);
