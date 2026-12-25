// The Grand Seiko Evolution 9 Spring Drive U.F.A. "Ushio 300 Diver", SLGB023 (blue) and SLGB025 (green): what the stage needs
// to know about it, and the build that assembles its parts and drives them. The two are one watch in two colors.
//
// THE PART CONTRACT. Every part file exports one function,
//   build<Part>({ M, F, renderer, frozen, report, look }) -> { group, tick?(date, dt, camera), recolor?(look), dispose?() }
// M is the kit's materials, F this watch's own (finish.js), look the version being built (models.js), report plain data the
// part may add to; a check of its own that fails goes to report.warnings as a line starting with the part's name. frozen: the
// clock is pinned for a picture, so nothing may move by dt. Units are mm, the dial faces +Z, 12 o'clock is +Y, 3 o'clock is
// +X, z = 0 is the lower edge of the mid-case. Shared sizes come from dims.js (band.js for the bracelet) and are never
// repeated in a part file.
//   recolor(look), for the parts that have a version's color (bezel, dial), is async: it makes the new materials and maps
//   without touching what is shown, and gives { apply(), drop() }. apply() hangs them on the meshes in place of the old ones
//   and frees those; drop() frees the new ones, when another version was asked for meanwhile. New materials, never a
//   changed color on an old one: the stage dresses materials for the display case and the night.
//
// WHICH FILE BUILDS WHICH METAL, so nothing is made twice or left out:
//   case.js      mid-case with flank, polished facets, brushed tops, lugs with their drilled holes, crown guards, the slope
//                under the flank down to z = 0; the crown with its raised GS; the dark inside under the dial and bezel.
//   bezel.js     the turning ring with its 30 blocks, the ceramic insert, its scale, numerals, triangle and pip; the
//                metal seat and the crystal. `ring` is the group that turns; the crystal does not.
//   dial.js      the wave dial, the flange with its minute track, the wall above it, markers, GS, print, the power reserve.
//   hands.js     hour, minute and seconds hands, one child each, and the cap. The seconds hand GLIDES.
//   back.js      the solid screwed back with its engraving, notches and lion medallion. Everything below z = 0.
//   bracelet.js  both end links and the seven links of each half.
//   clasp.js     the cover with its GS lock lever and buttons, the end piece, the short link, the blades.
//   emblem.js    no part: the outlines of GS, the blackletter name and the lion, for whoever needs them.
// The flat still (site/watch3d/flat.js) reads the groups by name: glass is meshes whose names contain 'crystal', each hand is
// one child of the hands group; bracelet, clasp and back are left out by their names.
// For work on one part at a time: ?parts=case,bezel builds only those.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { AXES, MODELS, modelOf } from './models.js';

export const about = {
  id: 'gs-ushio',
  label: '3D model of a titanium dive watch with a rippled dial like the surface of the sea, broad luminous markers and hands, a power reserve gauge at 8, a ceramic diving bezel that turns and a three-link titanium bracelet, showing the current time. Drag to rotate.',
  hint: 'Drag to rotate. Click the bezel\'s notched edge to turn it one minute, or drag it around. It only turns counterclockwise.',
  caption: 'After the Grand Seiko Evolution 9 Spring Drive U.F.A. Ushio 300 Diver.',
  options: { axes: AXES, models: MODELS },
  // The kit's directions, moved so that the whole watch, its bracelet and clasp included, is in every view (worked out from
  // the parts' own corners). The side view stands level with the case.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 172, target: [-2.8, 6.4, -10.9] },
    front: { dir: [0, 0, 1], dist: 166, target: [1.6, 0, 2] },
    side: { dir: [1, 0.06, 0.03], dist: 182, target: [0.2, 0, -24.7] },
    back: { dir: [0.6, 0.1, -0.79], dist: 175, target: [-7.7, -1.9, -14.1] },
    clasp: { dir: [0.12, -0.16, -1], dist: 170, target: [2.7, 0, -29.7] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 165, target: [0.9, -6.4, -21.3] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

const CLICK = (2 * Math.PI) / 120;   // [P] 120 clicks, 3 degrees each
const PRESS = 2;                     // clicks to a press: one minute of the scale

function partsAsked() {
  // the page tidies its address before the watch is loaded, so the address it was opened with is asked
  const opened = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.name;
  const v = opened && opened.includes('?') ? new URL(opened).searchParams.get('parts') : null;
  return v ? v.split(',').map((s) => s.trim()).filter(Boolean) : null;
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. model: the version to wear, the blue one when none
 *  is asked for. */
export async function build({ M, renderer, frozen = false, model = null }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map((f) => `dims: ${f}`) };
  const F = makeFinish(M, renderer), only = partsAsked(), built = {};
  let look = modelOf(model && model.ref);
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report, look });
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
  report.model = look.ref;

  let asked = 0, disposed = false;
  /** Puts the watch in the other version; false when there is none of that name or a later wish has overtaken this one. */
  const setModel = async (to) => {
    const next = MODELS.find((m) => m.ref === ((to && to.ref) || to));
    if (!next) return false;
    const ticket = ++asked;
    if (next === look) return true;
    const made = await Promise.all(Object.values(built).filter((p) => p.recolor).map((p) => p.recolor(next)));
    if (ticket !== asked || disposed) { for (const m of made) m.drop(); return false; }
    for (const m of made) m.apply();
    look = next;
    report.model = look.ref;
    return true;
  };

  // The bezel turns one way only, anticlockwise seen from the front, in 120 clicks. Only its notched edge is taken hold of,
  // so a drag that starts on the scale or the dial still turns the watch. A press turns it one minute; a drag takes it along
  // click by click while it goes anticlockwise, and going back does nothing: the ratchet holds. The stage tells a watch only
  // that a part was pressed and let go, so the watch listens for the pointer itself while the edge is held.
  const canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
    if (built.bezel && built.bezel.ring) built.bezel.ring.rotation.z = shown;
  };

  // The angle about the watch's axis of the point of the bezel under the pointer: on the plane of its top when it is seen from
  // in front, on the near wall of its edge when seen from the side. [angle, which], or null when there is nothing to read.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  const top = new THREE.Plane(new THREE.Vector3(0, 0, 1), -D.bezelZ1);
  const angleAt = (ev) => {
    if (!cam) return null;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert());
    const o = ray.ray.origin, d = ray.ray.direction;
    if (Math.abs(d.z) >= 0.5) return ray.ray.intersectPlane(top, point) ? [Math.atan2(point.y, point.x), 'top'] : null;
    const a = d.x * d.x + d.y * d.y, b = 2 * (o.x * d.x + o.y * d.y), c = o.x * o.x + o.y * o.y - D.bezelR * D.bezelR, disc = b * b - 4 * a * c;
    if (a < 1e-9 || disc < 0) return null;
    const near = (-b - Math.sqrt(disc)) / (2 * a), t = near > 0 ? near : (-b + Math.sqrt(disc)) / (2 * a);
    return t > 0 ? [Math.atan2(o.y + t * d.y, o.x + t * d.x), 'wall'] : null;
  };
  const onDown = (ev) => {      // runs after the stage's own listener has called down(), so the hold exists by now
    if (!grab || grab.x !== null) return;
    grab.x = ev.clientX; grab.y = ev.clientY; grab.angle = angleAt(ev);
  };
  const onMove = (ev) => {
    if (!grab || grab.x === null) return;
    grab.far = Math.max(grab.far, Math.hypot(ev.clientX - grab.x, ev.clientY - grab.y));
    const at = angleAt(ev);
    if (at && grab.angle && at[1] === grab.angle[1]) {      // only a move read the same way as the last counts
      const d = at[0] - grab.angle[0];
      grab.turn = Math.max(0, grab.turn + Math.atan2(Math.sin(d), Math.cos(d)));
      const steps = Math.floor(grab.turn / CLICK + 0.5);
      if (steps > 0) { clicks += steps; grab.turn -= steps * CLICK; grab.turned = true; }
    }
    grab.angle = at;
  };
  canvas.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);

  const press = [];
  if (built.bezel && built.bezel.ring) {
    const r = D.bezelR + 0.25, z = D.bezelZ1 + 0.1;
    const zone = new THREE.Mesh(lathe([[[r, D.bezelZ0], [r, z]], [[r, z], [D.insertR1, z]]], { segs: 96 }), new THREE.MeshBasicMaterial({ visible: false }));
    zone.name = 'bezel edge';
    group.add(zone);
    press.push({
      object: zone,
      down() { grab = { turn: 0, turned: false, far: 0, x: null, y: null, angle: null }; },
      up() { if (grab && !grab.turned && grab.far < 5) clicks += PRESS; grab = null; },
    });
  }

  const dispose = () => {
    disposed = true; asked++;
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch { /* free the rest */ } }
    F.dispose();
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  return { group, tick, press, dispose, report, setModel, get model() { return look.ref; } };
}
