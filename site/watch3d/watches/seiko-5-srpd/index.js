// Seiko 5 Sports SRPD51 (SRPD51K1): 42.5 mm steel, blue sunray dial with day and date, blue one-way bezel, calibre 4R36
// behind a glass back, three-row steel bracelet; and its four sisters in other colours. The watch for the shared stage
// (../../kit/stage.js). The steel is built once; what has a colour (bezel, dial, hands) is built again for each version.
// What is measured and what is estimated: NOTES.md here and research/watch3d/seiko-5-srpd.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report, look }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials (kit/materials.js: M.polished, M.brushed, M.satin, M.rhodium, M.crystal, ...). F: this
// watch's own (finish.js). look: the colours of the version being built (models.js). report: plain data the part may add
// to; a check of its own that fails goes to report.warnings as a line starting with the part's name. frozen: the clock
// is pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head) and band.js (the bracelet),
// never from a part's own guess where two parts meet. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, mm.
// The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names contain 'crystal', each
// hand is one child of the hands group, and the bracelet, clasp and back are left out by their names.
// The bezel part returns `ring` as well: the group that turns.
// For work on one part at a time: ?parts=case,bezel builds only those (or window.W_ONLY = 'case,bezel').
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { paleStudio } from './room.js';
import { AXES, MODELS, modelOf } from './models.js';

export const about = {
  id: 'seiko-5-srpd',
  name: 'Seiko 5 Sports SRPD',
  crystal: 'mineral',      // Hardlex, a hardened mineral glass
  label: '3D model of a Seiko 5 Sports SRPD dive-style watch in steel, with a sunray dial, large round lume plots, the day and date at 3, a rotating bezel, a crown at 4, a three-link steel bracelet and a display caseback over the automatic movement, showing the current time. Drag to rotate.',
  hint: 'Drag to rotate. Click the bezel\'s ribbed edge to turn it one minute, or drag it around. It only turns counterclockwise.',
  caption: 'After the Seiko 5 Sports SRPD, 42.5 mm.',
  options: { axes: AXES, models: MODELS },
  // The kit's own views cut the bracelet and the clasp off at the picture's edge. These keep its directions and hold the whole watch,
  // with a fortieth of the picture to spare (worked out from the bracelet's and the clasp's own corners). The side view also stands
  // level with the case: the kit's stands level with the middle of the bracelet and so looks a little into the case back.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 181, target: [-3.2, 6.4, -10.7] },
    front: { dir: [0, 0, 1], dist: 170, target: [1.2, 0, 2] },
    side: { dir: [1, 0.06, 0.1], dist: 203, target: [0, 0, -23.1] },
    back: { dir: [0.6, 0.1, -0.79], dist: 214, target: [-4.9, -1.2, -11.8] },
    clasp: { dir: [0.12, -0.16, -1], dist: 191, target: [3.4, -1.4, -29.1] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 165, target: [-0.5, -6.4, -19.4] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],             // mid-case, lugs, crown guards, crown
  ['back', () => import('./back.js'), 'buildBack'],             // screwed glass back; it brings in movement.js
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'], // end links and both halves
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const COLOURED = [
  ['bezel', () => import('./bezel.js'), 'buildBezel'],          // turning bezel, insert, crystal, gasket
  ['dial', () => import('./dial.js'), 'buildDial'],             // dial, print, chapter ring, markers, day and date
  ['hands', () => import('./hands.js'), 'buildHands'],
];

const CLICK = (2 * Math.PI) / D.bezelClicks;   // 3 degrees
const PRESS = 2;                               // clicks to a press: 6 degrees, one minute of the scale

function partsAsked() {
  try {
    if (typeof window !== 'undefined' && window.W_ONLY) return String(window.W_ONLY).split(',');
    // the page tidies its address before the watch is loaded, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('parts') || new URL(first).searchParams.get('parts');
    return v ? v.split(',').map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned).
 *  model: the version to wear, one of models.js; the blue one when none is asked for. */
export async function build({ M, renderer, frozen = false, model = null }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };

  const only = partsAsked();
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const make = async (parts, F, look, report) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      if (only && !only.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, renderer, frozen, report, look });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = name;
        built[name] = part;
      } catch (err) {
        console.error(err);
        report.warnings.push(`${name}: left out (${(err && err.message) || err})`);
      }
    }
    return built;
  };
  // A version's coloured parts with the materials made for them, freed together when another version is put on. What
  // they borrow from the kit (M) stays, the other parts use it.
  const dress = async (look) => {
    const own = { warnings: [] }, F = makeFinish(M, look);
    return { look, own, F, parts: await make(COLOURED, F, look, own) };
  };
  const freeMaterials = (F) => { for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose(); };
  const undress = (v) => {
    const gone = new Set();
    for (const p of Object.values(v.parts)) {
      p.group.removeFromParent();
      p.group.traverse(o => { if (o.geometry && !gone.has(o.geometry)) { gone.add(o.geometry); o.geometry.dispose(); } });
      if (p.dispose) p.dispose();
    }
    freeMaterials(v.F);
  };
  const room = paleStudio(renderer);
  for (const m of [M.polished, M.polishedAO]) m.envMap = room.texture;     // before any part copies them
  const steelF = makeFinish(M, MODELS[0]), steel = await make(PARTS, steelF, MODELS[0], report);
  const base = { ...report }, fixed = report.warnings;
  let worn = null, built = { ...steel }, asked = 0, disposed = false;
  /** Puts the watch in another version; false when there is none of that name or a later wish has overtaken this one. */
  const setModel = async (to) => {
    const look = MODELS.find(m => m.ref === ((to && to.ref) || to));
    if (!look) return false;
    const ticket = ++asked;
    if (worn && worn.look === look) return true;
    const next = await dress(look);
    if (ticket !== asked || disposed) { undress(next); return false; }
    if (worn) undress(worn);
    worn = next;
    built = { ...steel, ...next.parts };
    for (const p of Object.values(built)) if (!p.group.parent) group.add(p.group);
    // the same report object, with this version's entries in place of the last one's
    for (const k of Object.keys(report)) delete report[k];
    Object.assign(report, base, next.own, { warnings: [...fixed, ...next.own.warnings], model: look.ref, parts: Object.keys(built) });
    return true;
  };
  await setModel(modelOf(model && model.ref));

  // The bezel turns one way only, anticlockwise seen from the front, in 120 clicks of 3 degrees. Only its ribbed edge
  // is taken hold of, so a drag that starts on the scale or the dial still turns the watch.
  // - A press on the edge, wherever it is, turns the bezel one minute of the scale (two clicks) anticlockwise.
  // - A drag that starts on the edge takes the bezel along, click by click, while it goes anticlockwise. Going back
  //   does nothing: the ratchet holds, and the bezel moves on from there when the drag turns forward again.
  // What is pressed is an unseen ring over the edge that stays put while the bezel turns under it. The stage tells a
  // watch only that a part was pressed and let go, not where the pointer is, so the watch listens for the pointer
  // itself while the edge is held, and stops when it is freed (dispose).
  const canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    if (worn.own.date) report.date = worn.own.date;                              // what the window shows now
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
    if (built.bezel && built.bezel.ring) built.bezel.ring.rotation.z = shown;   // a new version's bezel stands where the last one's was turned
  };

  // The angle about the watch's axis of the point of the bezel under the pointer: where the pointer's ray meets the
  // plane of the rim when the bezel is seen from in front, and the near wall of the ribs when it is seen from the
  // side. Returns [angle, which] or null when there is nothing to read (no camera yet).
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  const rimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -D.rimZ);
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
    const a = d.x * d.x + d.y * d.y, b = 2 * (o.x * d.x + o.y * d.y), c = o.x * o.x + o.y * o.y - D.ribR * D.ribR;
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
  if (built.bezel && built.bezel.ring) {
    const r = D.ribR + 0.3, z = D.rimZ + 0.1;
    const zone = new THREE.Mesh(lathe([[[r, D.skirtZ0], [r, z]], [[r, z], [D.insertR1, z]]], { segs: 96 }), new THREE.MeshBasicMaterial({ visible: false }));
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
    disposed = true; asked++;
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    room.dispose();
    freeMaterials(steelF); if (worn) freeMaterials(worn.F);
  };
  return { group, tick, press, dispose, report, setModel, get model() { return worn.look.ref; } };
}
