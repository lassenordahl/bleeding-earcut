// The steps and the slider on the front page.
import { send, worker } from "./viewer.js";

const canvas = document.querySelector(".scene canvas");
const list = document.querySelector(".steps");
const steps = [...list.children];
const slider = document.querySelector(".slider");
const [name, range, output] = slider.children;

function choose(step) {
  for (const other of steps) {
    other.classList.toggle("is-on", other === step);
    other.querySelector("button").setAttribute("aria-pressed", other === step);
  }
  name.textContent = step.dataset.counts;
  send(canvas, { show: Number(step.dataset.show) });
}

// The steps take turns. The line above each one is the timer: CSS fills it, and when it's full,
// the next step starts. Choosing a step stops that, and pointing at the scene pauses it.
list.addEventListener("animationend", (event) => {
  if (event.animationName !== "turn") return;
  choose(steps[(steps.indexOf(event.target) + 1) % steps.length]);
});
for (const step of steps) {
  step.addEventListener("click", () => {
    list.classList.remove("is-playing");
    choose(step);
  });
}
const scene = document.querySelector(".scene");
const pause = (paused) => {
  list.classList.toggle("is-paused", paused);
  send(canvas, { paused });
};
scene.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && pause(true));
scene.addEventListener("pointerleave", () => pause(false));

// The slider follows the scene until someone takes it.
send(canvas, { follow: true });
worker.onmessage = ({ data }) => {
  range.max = data.total;
  range.value = data.count;
  output.textContent = Math.floor(data.count + 0.001);
};
range.addEventListener("input", () => {
  list.classList.remove("is-playing");
  send(canvas, { hold: range.valueAsNumber });
});

// On a phone the scene stays put while the steps scroll under it, so scrolling picks the step.
const narrow = matchMedia("(max-width: 900px)");
const passing = new IntersectionObserver(
  (entries) => {
    const step = entries.find((entry) => entry.isIntersecting);
    if (step && narrow.matches && !step.target.classList.contains("is-on")) choose(step.target);
  },
  { rootMargin: "-70% 0px -29% 0px" },
);
for (const step of steps) passing.observe(step);
