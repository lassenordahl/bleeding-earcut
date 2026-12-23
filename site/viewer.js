// Passes the pointer, the chosen step and each canvas's size to site/worker.js, which draws.
export const worker = new Worker(new URL("worker.js", import.meta.url), { type: "module" });
const still = matchMedia("(prefers-reduced-motion: reduce)");
const canvases = [...document.querySelectorAll("canvas")];
export const send = (canvas, message) => worker.postMessage({ id: canvases.indexOf(canvas), ...message });

const sizes = new ResizeObserver((entries) => {
  for (const { target, contentRect: box } of entries) send(target, { size: [Math.round(box.width), Math.round(box.height)] });
});
const seen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) send(target, { visible: isIntersecting });
});

for (const canvas of canvases) {
  const { what, show } = canvas.dataset;
  const picture = canvas.transferControlToOffscreen();
  const start = { canvas: picture, what: Number(what), show: Number(show), still: still.matches };
  worker.postMessage({ id: canvases.indexOf(canvas), start }, [picture]);
  sizes.observe(canvas);
  seen.observe(canvas);

  // Where to look from.
  const names = ["Diagonal", "Top down"];
  let from = names[0];
  const views = document.createElement("div");
  views.className = "views";
  for (const name of names) {
    const button = document.createElement("button");
    button.textContent = name;
    button.addEventListener("click", () => {
      press(name);
      send(canvas, { from: names.indexOf(name) });
    });
    views.append(button);
  }
  const press = (name) => {
    from = name;
    for (const button of views.children) button.setAttribute("aria-pressed", button.textContent === name);
  };
  // Turning the top-down view tips it over.
  const turn = (orbit) => {
    if (from === "Top down") press("Diagonal");
    send(canvas, { orbit });
  };
  press(from);
  canvas.after(views);

  let held;
  canvas.addEventListener("pointerdown", (event) => {
    held = [event.clientX, event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    send(canvas, { point: [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2] });
    if (!held) return;
    turn([(held[0] - event.clientX) * 0.008, (event.clientY - held[1]) * 0.008]);
    held = [event.clientX, event.clientY];
  });
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => (held = undefined));
  canvas.addEventListener("pointerleave", () => send(canvas, { point: [2, 2] }));
  canvas.addEventListener("keydown", (event) => {
    const orbit = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
    if (!orbit) return;
    event.preventDefault();
    turn(orbit);
  });
}
still.addEventListener("change", () => canvases.forEach((canvas) => send(canvas, { still: still.matches })));
