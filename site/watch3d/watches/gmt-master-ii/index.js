// The GMT-Master II: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';

export const about = {
  id: 'gmt-master-ii',
  label: '3D model of a steel watch with a red and blue 24-hour bezel on a five-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s toothed edge to turn it a click, or drag the edge round.',
  caption: 'After the Rolex GMT-Master II, ref. 126710BLRO.',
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

const CLICK = (2 * Math.PI) / D.bezelClicks;

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  // Night (kit/stage.js, Lume): Chromalight, Rolex's blue, in the markers and the hour, minute, seconds and 24-hour
  // hands; not the bezel (NOTES.md, Lume). dial.js and hands.js clone M.lume for these, and the clones keep the tag.
  M.lume.userData.lume = { color: '#3a8cff', strength: 1 };

  const built = {};
  for (const [name, load, fn] of PARTS) {
    const mod = await load();
    const part = await mod[fn]({ M, renderer, frozen, report });
    if (!part || !part.group) throw new Error(`gmt-master-ii: ${name} built nothing`);
    group.add(part.group);
    built[name] = part;
  }

  // The bezel turns both ways in 24 clicks, an hour on its scale each, and only its toothed edge is taken hold of,
  // so a drag that starts on the insert or the dial still turns the watch.
  // - A press on the edge turns it one click: clockwise on the 3 o'clock side of the watch, back on the 9 o'clock side.
  // - A drag that starts on the edge turns the bezel with the pointer, click by click, as a thumb on the teeth would.
  // The parts pressed are two unseen half-rings over the edge that stay put while the bezel turns under them. The
  // stage tells a watch only that a part was pressed and let go, not where the pointer is, so the watch listens for
  // the pointer itself while the edge is held, and stops when it is freed (dispose).
  const bezel = built.bezel;
  const canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
    bezel.ring.rotation.z = shown;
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
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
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

  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
