// Passes the pointer, the buttons and each canvas's size to site/worker.js, which draws.
export const worker = new Worker(new URL("worker.js", import.meta.url), { type: "module" });
export const canvases = [...document.querySelectorAll("canvas")];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const send = (canvas, message, move) => worker.postMessage({ id: canvases.indexOf(canvas), ...message }, move);

const sizes = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const canvas = target.matches("canvas") ? target : target.parentElement.querySelector("canvas");
    const box = canvas.getBoundingClientRect();
    const message = { size: [Math.round(box.width), Math.round(box.height)] };
    // The arteries on the front page grow around its words.
    const words = canvas.parentElement.querySelector("header")?.getBoundingClientRect();
    if (words) message.words = [words.left - box.left, words.top - box.top, words.right - box.left, words.bottom - box.top];
    send(canvas, message);
  }
});
const seen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) send(target, { visible: isIntersecting });
});

for (const canvas of canvases) {
  const { kind, file, what, show, views } = canvas.dataset;
  const picture = canvas.transferControlToOffscreen();
  send(canvas, { start: { canvas: picture, kind, file, what: Number(what), show: Number(show), still: still.matches } }, [picture]);
  sizes.observe(canvas);
  const header = canvas.parentElement.querySelector("header");
  if (header) sizes.observe(header);
  seen.observe(canvas);

  canvas.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    send(canvas, { point: [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2] });
  });
  canvas.addEventListener("pointerleave", () => send(canvas, { point: [2, 2] }));
  if (kind === "network" || kind === "stream") continue;

  // Where to look from.
  const names = (views ?? "Diagonal,Top down").split(",");
  const buttons = names.map((name, from) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.addEventListener("click", () => {
      press(from);
      send(canvas, { from });
    });
    return button;
  });
  const press = (from) => buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === from));
  const row = document.createElement("div");
  row.className = "views";
  row.append(...buttons);
  press(0);
  canvas.after(row);

  // Drags the map, or turns anything else. After that it isn't in any of the views.
  const drag = (x, y) => {
    press(-1);
    send(canvas, kind === "world" ? { drag: [x, y] } : { orbit: [x * -0.008, y * 0.008] });
  };
  let held;
  canvas.addEventListener("pointerdown", (event) => {
    held = [event.clientX, event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!held) return;
    drag(event.clientX - held[0], event.clientY - held[1]);
    held = [event.clientX, event.clientY];
  });
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => (held = undefined));
  canvas.addEventListener("keydown", (event) => {
    const way = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[event.key];
    if (!way) return;
    event.preventDefault();
    drag(...way);
  });
}
still.addEventListener("change", () => canvases.forEach((canvas) => send(canvas, { still: still.matches })));
