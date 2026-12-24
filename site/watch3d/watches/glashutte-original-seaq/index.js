// Glashütte Original SeaQ, ref. 1-39-11-09-61-70: 39.5 mm steel, blue sunray dial, blue ceramic dive bezel,
// sapphire case back over calibre 39-11, three-row steel bracelet. The watch for the shared stage (../../kit/stage.js).
// What is measured and what is estimated: NOTES.md here and research/watch3d/glashutte-original-seaq.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials (kit/materials.js: M.polished, M.brushed, M.satin, M.rhodium, M.crystal, ...). F: this
// watch's own (finish.js). report: plain data the part may add to; a check of its own that fails goes to
// report.warnings as a line starting with the part's name. frozen: the clock is pinned for a picture, so nothing may
// move by dt. Sizes come from dims.js (the head) and band.js (the bracelet), never from a part's own guess where two
// parts meet. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 the lower edge of the brushed flank, mm.
// The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names contain 'crystal', each
// hand is one child of the hands group, and the bracelet, clasp and back are left out by their names.
// The bezel part returns `ring` as well: the group that turns.
// For work on one part at a time: ?parts=case,bezel builds only those.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'glashutte-original-seaq',
  name: 'Glashütte Original SeaQ',
  label: '3D model of a Glashütte Original SeaQ dive watch in steel, with a blue sunray dial, large lumed numerals, a date at 3, a blue ceramic bezel, a three-link steel bracelet and a display caseback over the automatic movement, showing the current time. Drag to rotate.',
  hint: 'Drag to rotate. Click the bezel\'s toothed edge to turn it one minute, or drag it around. It only turns counterclockwise.',
  caption: 'After the Glashütte Original SeaQ, ref. 1-39-11-09-61-70.',
  // The kit's side view stands level with the middle of the bracelet, 13 mm behind the head, and so looks a little into
  // the case back. This one stands level with the case.
  views: { side: { dir: [1, 0.06, 0.1], dist: 182, target: [0, 0, -19] } },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],             // mid-case, lugs, crown
  ['bezel', () => import('./bezel.js'), 'buildBezel'],          // turning bezel, insert, box crystal, gasket
  ['dial', () => import('./dial.js'), 'buildDial'],             // dial, print, rehaut, applied markers, date
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./glass-back.js'), 'buildBack'],       // sapphire case back over calibre 39-11 (the closed one is in back.js)
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'], // end links and both halves
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

const CLICK = (2 * Math.PI) / D.bezelClicks;   // 3 degrees
const PRESS = 2;                               // clicks to a press: 6 degrees, one minute of the scale

function partsAsked() {
  try {
    // the page tidies its address before the watch is loaded, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('parts') || new URL(first).searchParams.get('parts');
    return v ? v.split(',').map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);

  const only = partsAsked();
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      console.error(err);
      report.warnings.push(`${name}: left out (${(err && err.message) || err})`);
    }
  }
  report.parts = Object.keys(built);

  // The bezel turns one way only, anticlockwise seen from the front, in 120 clicks of 3 degrees. Only its toothed edge
  // is taken hold of, so a drag that starts on the scale or the dial still turns the watch.
  // - A press on the edge, wherever it is, turns the bezel one minute of the scale (two clicks) anticlockwise.
  // - A drag that starts on the edge takes the bezel along, click by click, while it goes anticlockwise. Going back
  //   does nothing: the ratchet holds, and the bezel moves on from there when the drag turns forward again.
  // What is pressed is an unseen ring over the edge that stays put while the bezel turns under it. The stage tells a
  // watch only that a part was pressed and let go, not where the pointer is, so the watch listens for the pointer
  // itself while the edge is held, and stops when it is freed (dispose).
  const bezel = built.bezel;
  const canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
    if (bezel && bezel.ring) bezel.ring.rotation.z = shown;
  };

  // The angle about the watch's axis of the point of the bezel under the pointer: where the pointer's ray meets the
  // plane of the rim when the bezel is seen from in front, and the near wall of the teeth when it is seen from the
  // side. Returns [angle, which] or null when there is nothing to read (no camera yet).
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  const rimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -D.toothZ1);
  const angleAt = (ev) => {
    if (!cam) return null;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert());
    const o = ray.ray.origin, d = ray.ray.direction;
    if (Math.abs(d.z) >= 0.5) {
      return ray.ray.intersectPlane(rimPlane, point) ? [Math.atan2(point.y, point.x), 'rim'] : null;
    }
    const a = d.x * d.x + d.y * d.y, b = 2 * (o.x * d.x + o.y * d.y), c = o.x * o.x + o.y * o.y - D.toothR * D.toothR;
    const disc = b * b - 4 * a * c;
    if (a < 1e-9 || disc < 0) return null;
    const near = (-b - Math.sqrt(disc)) / (2 * a), t = near > 0 ? near : (-b + Math.sqrt(disc)) / (2 * a);
    return t > 0 ? [Math.atan2(o.y + t * d.y, o.x + t * d.x), 'wall'] : null;
  };
  // Runs after the stage's own listener has called down(), so the hold exists by now and gets its starting point.
  const onDown = (ev) => {
    if (!grab || grab.x !== null) return;
    grab.x = ev.clientX; grab.y = ev.clientY; grab.angle = angleAt(ev);
  };
  const onMove = (ev) => {
    if (!grab || grab.x === null) return;
    grab.far = Math.max(grab.far, Math.hypot(ev.clientX - grab.x, ev.clientY - grab.y));
    const at = angleAt(ev);
    // Only a move read the same way as the last one counts, so changing from rim to wall mid-drag cannot jump.
    if (at && grab.angle && at[1] === grab.angle[1]) {
      const d = at[0] - grab.angle[0];
      grab.turn = Math.max(0, grab.turn + Math.atan2(Math.sin(d), Math.cos(d)));   // the short way round; never back
      const steps = Math.floor(grab.turn / CLICK + 0.5);
      if (steps > 0) { clicks += steps; grab.turn -= steps * CLICK; grab.turned = true; }
    }
    grab.angle = at;
  };
  canvas.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);

  const press = [];
  if (bezel && bezel.ring) {
    const r = D.toothR + 0.3, z = D.toothZ1 + 0.1;
    const zone = new THREE.Mesh(lathe([[[r, D.toothZ0], [r, z]], [[r, z], [D.insertR1, z]]], { segs: 96 }), new THREE.MeshBasicMaterial({ visible: false }));
    zone.name = 'bezel edge';
    group.add(zone);
    press.push({
      object: zone,
      down() { grab = { turn: 0, turned: false, far: 0, x: null, y: null, angle: null }; },
      // Let go without having dragged: a plain press, one minute of the scale.
      up() { if (grab && !grab.turned && grab.far < 5) clicks += PRESS; grab = null; },
    });
  }

  const dispose = () => {
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  return { group, tick, press, dispose, report };
}
