// The GMT-Master II in every version (models.js): what the stage needs to know about it, and the build that assembles its parts,
// changes them when another version is chosen, and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeMetals } from './metals.js';
import { METALS, axes, crownSide, models } from './models.js';

export const about = {
  id: 'gmt-master-ii',
  label: '3D model of a watch with a 24-hour bezel in two colours, a magnified date and a metal bracelet. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s toothed edge to turn it a click, or drag the edge round.',
  caption: 'After the Rolex GMT-Master II, ref. 126710BLRO.',
  options: { axes, models },
};

// name, loader, the function the file exports, and what of a version the part depends on: it is built again only when that changes.
// Loaders are spelled out so the browser resolves each address itself.
const JUBILEE = { bracelet: [() => import('./bracelet.js'), 'buildBracelet'], clasp: [() => import('./clasp.js'), 'buildClasp'] };
const OYSTER = { bracelet: [() => import('./oyster.js'), 'buildBracelet'], clasp: [() => import('./oyster-clasp.js'), 'buildClasp'] };
const band = (m) => `${m.bracelet} ${m.material}`;
const PARTS = [
  ['case', () => [() => import('./case.js'), 'buildCase'], (m) => `${crownSide(m)} ${m.material}`],
  ['bezel', () => [() => import('./bezel.js'), 'buildBezel'], (m) => `${m.bezel} ${METALS[m.material].gold}`],
  ['dial', () => [() => import('./dial.js'), 'buildDial'], (m) => `${m.dial} ${m.bezel} ${m.material}`],
  ['hands', () => [() => import('./hands.js'), 'buildHands'], (m) => `${m.bezel} ${METALS[m.material].gold}`],
  ['back', () => [() => import('./back.js'), 'buildBack'], (m) => METALS[m.material].body],
  ['bracelet', (m) => (m.bracelet === 'oyster' ? OYSTER : JUBILEE).bracelet, band],
  ['clasp', (m) => (m.bracelet === 'oyster' ? OYSTER : JUBILEE).clasp, band],
];

const CLICK = (2 * Math.PI) / D.bezelClicks;

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned). model: the version
 *  to wear, one of models (models.js); the first when none is given. */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] }, base = checkDims().map(f => `dims: ${f}`);
  // Night (kit/stage.js, Lume): Chromalight, Rolex's blue, in the markers and the hour, minute, seconds and 24-hour
  // hands; not the bezel (NOTES.md, Lume). dial.js and hands.js clone M.lume for these, and the clones keep the tag.
  M.lume.userData.lume = { color: '#3a8cff', strength: 1 };
  const metals = makeMetals(M, renderer);

  // What a part made is freed when it is taken off. The kit's materials and the metals stay: other parts wear them.
  const kept = new Set();
  for (const v of Object.values(M)) {
    if (v && v.isTexture) kept.add(v);
    if (v && v.isMaterial) { kept.add(v); for (const t of Object.values(v)) if (t && t.isTexture) kept.add(t); }
  }
  const release = (slot) => {
    if (slot.part.dispose) slot.part.dispose();
    slot.part.group.removeFromParent();
    const gone = new Set(), drop = (x) => { if (!gone.has(x)) { gone.add(x); x.dispose(); } };
    slot.part.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (kept.has(m) || metals.shared.has(m) || gone.has(m)) continue;
        // not a room it mirrors (a render target): that is the display case's or the metals', or goes with the part that made it
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture && !kept.has(t)) drop(t);
        drop(m);
      }
    });
  };

  const make = async ([name, from, keyOf], m) => {
    const [load, fn] = from(m), own = { warnings: [] };
    const mod = await load();
    const part = await mod[fn]({ ...metals.of(m), renderer, frozen, report: own, model: m });
    if (!part || !part.group) throw new Error(`gmt-master-ii: ${name} built nothing`);
    return { name, key: keyOf(m), part, own };
  };
  const slots = [];          // one for each of PARTS, in that order, which is also the order they stand in the group
  let wears = null, asked = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, ...slots.map(s => s.own));
    report.warnings = [...base, ...slots.flatMap(s => s.own.warnings)];
    report.model = wears.ref;
    report.parts = slots.map(s => s.name);
  };
  const find = (ref) => models.find(m => m.ref === (ref && ref.ref ? ref.ref : ref));
  /** Puts the watch in another version. False when it is not one of models, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = find(ref);
    if (!m) return false;
    const ticket = ++asked;
    const todo = PARTS.map((spec, i) => [i, spec]).filter(([i, spec]) => !(slots[i] && slots[i].key === spec[2](m)));
    // Start the bezel first so its texture worker overlaps the other parts; results still land in PARTS order.
    const jobs = new Map();
    const bezelJob = todo.find(([, spec]) => spec[0] === 'bezel');
    if (bezelJob) jobs.set(bezelJob[0], make(bezelJob[1], m));
    for (const [i, spec] of todo) if (!jobs.has(i)) jobs.set(i, make(spec, m));
    const settled = await Promise.allSettled(todo.map(async ([i]) => [i, await jobs.get(i)]));
    const next = [], failed = [];
    for (const r of settled) if (r.status === 'fulfilled') next.push(r.value); else failed.push(r.reason);
    if (failed.length) { for (const [, slot] of next) release(slot); throw failed[0]; }
    if (ticket !== asked || disposed) { for (const [, slot] of next) release(slot); return false; }
    for (const [i, slot] of next) {
      const old = slots[i], at = old ? group.children.indexOf(old.part.group) : i;
      if (old) release(old);
      group.add(slot.part.group);
      group.children.splice(at, 0, group.children.pop());
      slots[i] = slot;
    }
    wears = m;
    account();
    return true;
  };
  await setModel(find(model) || models[0]);
  const part = (name) => slots[PARTS.findIndex(p => p[0] === name)].part;

  // The bezel turns both ways in 24 clicks, an hour on its scale each, and only its toothed edge is taken hold of,
  // so a drag that starts on the insert or the dial still turns the watch.
  // - A press on the edge turns it one click: clockwise on the 3 o'clock side of the watch, back on the 9 o'clock side.
  // - A drag that starts on the edge turns the bezel with the pointer, click by click, as a thumb on the teeth would.
  // The parts pressed are two unseen half-rings over the edge that stay put while the bezel turns under them. The
  // stage tells a watch only that a part was pressed and let go, not where the pointer is, so the watch listens for
  // the pointer itself while the edge is held, and stops when it is freed (dispose).
  const canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const s of slots) if (s.part.tick) s.part.tick(date, dt, camera);
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
    part('bezel').ring.rotation.z = shown;
  };

  // The angle about the watch's axis of the point of the bezel under the pointer: where the pointer's ray meets the
  // plane of the rim when the bezel is seen from in front, and the near wall of the teeth when it is seen from the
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
      grab.turn += Math.atan2(Math.sin(d), Math.cos(d));   // the short way round
      const steps = Math.round(grab.turn / CLICK);
      if (steps !== 0) grab.turned = true;
      clicks = grab.from + steps;   // rotation about +Z is anticlockwise from the front, as the angle is
    }
    grab.angle = at;
  };
  canvas.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);
  const dispose = () => {
    disposed = true; asked++;
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    for (const s of slots) if (s.part.dispose) s.part.dispose();
    metals.dispose();
  };

  const press = [];
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const edge = [[[D.toothR + 0.3, D.toothZ0], [D.toothR + 0.3, D.rimZ + 0.05]], [[D.toothR + 0.3, D.rimZ + 0.05], [D.rimR - 0.45, D.rimZ + 0.05]]];
  for (const [name, phi0, step] of [['bezel edge, 3 o\'clock side', -Math.PI / 2, -1], ['bezel edge, 9 o\'clock side', Math.PI / 2, 1]]) {
    const zone = new THREE.Mesh(lathe(edge, { segs: 48, phi0, phiLen: Math.PI }), unseen);
    zone.name = name;
    group.add(zone);
    press.push({
      object: zone,
      down() { grab = { step, from: clicks, turn: 0, turned: false, far: 0, x: null, y: null, angle: null }; },
      // Let go without having dragged: a plain press, one click.
      up() { if (grab && !grab.turned && grab.far < 5) clicks = grab.from + grab.step; grab = null; },
    });
  }

  return { group, tick, press, dispose, report, setModel, get model() { return wears.ref; } };
}
