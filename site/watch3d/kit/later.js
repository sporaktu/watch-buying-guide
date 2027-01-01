// The movement behind a glass back, drawn a moment after the watch. Its parts are built with the rest, but they are half of a watch's shaders and
// draw calls, and the first picture is of the front, where none of them shows: that picture does not wait for them. They then come a few at a
// time, between the pictures: a part's shaders are asked for, and once they are there the part is drawn by itself, under the picture of that
// frame, so that the graphics card has it. When the last has been, all of them are in the watch at once.
//
// The stage (kit/stage.js) never shows the back before that. A picture from behind waits for the movement (stops(), when the watch is moving), or
// brings it in on the spot (finish(), for a single picture), wherever the camera was sent from. docs/watch3d-loading.md has the whole of it.
import { KEPT } from './later-kept.js';

const GROUP = /^(back movement|movement|works|rotor|calibre\b.*)$/i;
const LAYER = 29;          // the camera layer in which a part is drawn by itself; sharp.js and overlay.js have others
const SLICE = 4;           // ms of a frame for it, when nobody asks for more. A part goes in whole, so a frame can take longer
const drawable = (o) => o.isMesh || o.isLine || o.isPoints;

/** The parts of the movement that can come later: all that shows in its groups but the ones a picture of the front needs (kit/later-kept.js). Empty for a watch without a movement to see. */
export function partsOf(group, id) {
  const kept = KEPT[id], found = [];
  if (kept === true) return found;            // it shows from the front: a dial that is cut open
  const walk = (o, within) => {
    if (!o.visible) return;
    within ||= !o.isMesh && GROUP.test(o.name);
    if (within && drawable(o) && !(kept && kept.includes(o.name))) found.push(o);
    for (const c of o.children) walk(c, within);
  };
  walk(group, false);
  return found;
}

/** key: the lamp that throws shadows. */
export function makeLater({ renderer, scene, camera, key }) {
  let list = [], parts = [], then = null, slice = SLICE, news = false, tell = () => {}, ready = Promise.resolve(true), lamps = [], stopped = false;
  /** Asks for the shaders of these parts in the light there is now: true once all are there. Theirs only: on the wrist the page has its own on order for
   *  seconds. And each time anew: the lamps can have changed since, and then it is others that are needed. */
  const made = (some) => {
    const used = renderer.compile({ traverse: (f) => some.forEach(f), traverseVisible() {} }, camera, scene);   // the lights are taken from the scene itself
    for (const m of used) for (const p of renderer.properties.get(m).programs.values()) if (!p.isReady()) return false;
    return true;
  };

  // A part that is not drawn yet throws its shadow from the first picture on. The list of what a picture has is made before its shadows are
  // (three.js, render()), so a part put in when the lamp is asked for its place is in the shadows alone.
  const casting = (on) => { for (const o of parts) if (o.castShadow) { if (on) o.layers.enable(0); else o.layers.disable(0); } };
  const aim = key.shadow.updateMatrices, seen = scene.onAfterRender;
  const shade = (on) => {
    if (on) { key.shadow.updateMatrices = function (...a) { casting(true); return aim.apply(this, a); }; scene.onAfterRender = () => casting(false); }
    else { delete key.shadow.updateMatrices; scene.onAfterRender = seen; }
  };
  /** Draws these parts by themselves, a dot of them: their shapes, pictures and shaders are then on the graphics card. The picture of this frame is drawn over it. */
  function alone(some) {
    const was = { bits: camera.layers.mask, test: renderer.getScissorTest(), shadows: renderer.shadowMap.autoUpdate, ground: scene.background, after: scene.onAfterRender }, culled = some.map((o) => o.frustumCulled);
    for (const l of lamps) l.layers.enable(LAYER);
    for (const o of some) { o.layers.enable(LAYER); o.frustumCulled = false; }
    try {
      camera.layers.set(LAYER); renderer.shadowMap.autoUpdate = false; scene.background = null; scene.onAfterRender = seen;
      renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
      renderer.render(scene, camera);
    } finally {
      renderer.setScissorTest(was.test); camera.layers.mask = was.bits; renderer.shadowMap.autoUpdate = was.shadows; scene.background = was.ground; scene.onAfterRender = was.after;
      some.forEach((o, i) => { o.layers.disable(LAYER); o.frustumCulled = culled[i]; });
      for (const l of lamps) l.layers.disable(LAYER);
    }
  }
  const lit = () => { lamps = []; scene.traverse((o) => { if (o.isLight) lamps.push(o); }); };
  function whole() { const swap = then; for (const o of parts) o.layers.enable(0); shade(false); list = []; parts = []; then = null; stopped = false; news = true; if (swap) swap(); }
  const later = {
    get waiting() { return parts.length > 0; },
    /** What waits is not missing from the picture: it is to take the place of what is in it (bring()). */
    get extra() { return !!then; },
    get left() { return list.length; },
    /** Resolves true when the movement of the watch showing is in it and has been drawn, and false if that watch went first. */
    get ready() { return ready; },
    has: (o) => parts.includes(o),
    /** The movement of this watch is left out from here on, until it has come. */
    take(group, id) {
      later.drop();
      parts = partsOf(group, id).filter((o) => o.layers.isEnabled(0)); if (!parts.length) return;
      list = [...parts]; for (const o of parts) o.layers.disable(0);
      shade(true); ready = new Promise((done) => { tell = done; });
    },
    /** The same for the watch's own parts (kit/apart.js), which are to take its place: once they can all be drawn, swap() is called, and the next picture has them. */
    bring(group, swap) {
      later.drop(); then = swap;
      group.traverseVisible((o) => { if (drawable(o) && o.layers.isEnabled(0)) parts.push(o); }); if (!parts.length) { then = null; return Promise.resolve(false); }
      list = [...parts]; for (const o of parts) o.layers.disable(0);
      return (ready = new Promise((done) => { tell = done; }));
    },
    /** Some of it, between two pictures: the next picture has to follow in the same frame. */
    work() {
      if (!parts.length) return;
      const until = performance.now() + slice; lit();
      do {
        if (!made([list[0]])) return;
        alone([list.shift()]);
      } while (list.length && performance.now() < until);
      if (!list.length) whole();
    },
    /** For a picture from behind while the watch moves: true while it has to wait. The page stays free until the shaders are there. */
    stops() {
      if (!parts.length || !stopped) return false;
      if (!made(list)) return true;
      later.finish(); return false;
    },
    /** That picture is asked for. */
    stop() { stopped = true; },
    /** All of it, now. */
    finish() { if (!parts.length) return; lit(); alone(list); whole(); },
    /** True once, when the picture just drawn is the first with the movement in it. */
    fresh() { if (!news) return false; news = false; tell(true); return true; },
    /** From now on this many ms of each frame: for a motion of the watch that hides its coming. */
    hurry(ms = SLICE) { slice = Math.max(1, +ms || SLICE); return ready; },
    /** The watch goes, or its parts do: as they were. */
    drop() { then = null; if (parts.length) { whole(); tell(false); } news = false; slice = SLICE; },
  };
  return later;
}
