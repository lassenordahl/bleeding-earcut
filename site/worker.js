// Runs site/viewer, which is written in Blood, and copies its pictures onto the canvases.
const FRAME = 1000 / 30;
const loading = fetch(new URL("viewer.wasm", import.meta.url))
  .then((source) => source.arrayBuffer())
  .then((bytes) => WebAssembly.instantiate(bytes, {}))
  .then(({ instance }) => (instance.exports.__wasm_call_ctors?.(), instance.exports));

const scenes = [];
onmessage = async ({ data }) => {
  const blood = await loading;
  if (data.start) {
    const { canvas, what, show, still } = data.start;
    const view = blood.view_new(what);
    blood.view_show(view, show);
    scenes[data.id] = { canvas, view, still, pen: canvas.getContext("2d"), visible: false, stale: true, fresh: true };
    return;
  }
  const scene = scenes[data.id];
  scene.stale = true;
  if (data.size) resize(blood, scene, ...data.size);
  if (data.orbit) blood.view_orbit(scene.view, ...data.orbit);
  if ("from" in data) blood.view_from(scene.view, data.from, scene.still ? 1 : 0);
  if (data.point) blood.view_point(scene.view, ...data.point);
  if ("show" in data) {
    blood.view_show(scene.view, data.show);
    scene.fresh = true;
  }
  if ("hold" in data) blood.view_hold(scene.view, data.hold);
  if ("paused" in data) scene.paused = data.paused;
  // The front page's slider follows along.
  if (data.follow) scene.follow = true;
  if ("visible" in data) scene.visible = data.visible;
  if ("still" in data) scene.still = data.still;
};

function resize(blood, scene, width, height) {
  if (!width || !height) return;
  Object.assign(scene.canvas, { width, height });
  if (scene.pixels) blood.blood_free(scene.pixels, scene.size);
  scene.size = width * height * 4;
  scene.pixels = blood.blood_alloc(scene.size, 16) >>> 0;
  scene.picture = scene.pen.createImageData(width, height);
  scene.cell ??= 2;
  blood.view_resize(scene.view, width, height, scene.cell);
}

// A still picture shows a step when it's nearly done, unless the slider holds it somewhere.
function settle(blood, scene) {
  scene.at ??= 0;
  if (scene.fresh) for (let i = 0; i < 150; i++) blood.view_move(scene.view, (scene.at += 1 / 30), 0);
  else blood.view_move(scene.view, scene.at, 1);
  scene.fresh = false;
}

function draw(blood, scene, now) {
  if (!scene.pixels || !scene.visible || (scene.still && !scene.stale)) return;
  const started = performance.now();
  if (scene.still) settle(blood, scene);
  else blood.view_move(scene.view, now / 1000, scene.paused ? 1 : 0);
  if (scene.follow) postMessage({ id: scenes.indexOf(scene), count: blood.view_count(scene.view), total: blood.view_total(scene.view) });
  blood.view_paint(scene.view, scene.pixels, scene.size);
  scene.picture.data.set(new Uint8Array(blood.memory.buffer, scene.pixels, scene.size));
  scene.pen.putImageData(scene.picture, 0, 0);
  scene.stale = false;
  // Slow machines get bigger dots.
  scene.slow = performance.now() - started > 60 ? (scene.slow ?? 0) + 1 : 0;
  if (scene.slow > 5 && scene.cell < 5) {
    blood.view_resize(scene.view, scene.canvas.width, scene.canvas.height, ++scene.cell);
    scene.slow = 0;
  }
}

const blood = await loading;
(function frame() {
  const started = performance.now();
  for (const scene of scenes) if (scene) draw(blood, scene, started);
  setTimeout(frame, Math.max(4, FRAME - (performance.now() - started)));
})();
