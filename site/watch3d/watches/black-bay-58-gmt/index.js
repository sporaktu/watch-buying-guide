// The Black Bay 58 GMT: what the stage needs to know about it, and the build that assembles its parts and drives them.
//
// Part contract. Every part file exports one function, `buildX({ M, F, renderer, frozen, report })`, returning
// { group, tick?(date, dt, camera), ... }. M is the kit's materials, F this watch's own (finish.js). Units are mm, the
// dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, z = 0 is the underside of the mid-case. Shared sizes come from
// dims.js (band.js for the bracelet) and are never repeated or changed in a part file.
//
// Which file builds which steel, so nothing is made twice or left out:
//   case.js     mid-case, lugs, crown with its rose, crystal, the ring it stands on and its gasket, the dark inner wall
//               under the dial. Everything from z = 0 up to the bezel's underside.
//   bezel.js    what turns: toothed wall, polished rim, insert with its print, the steel wall beside the crystal.
//               Returns `ring`, the object index.js turns.
//   dial.js     dial with its print, applied markers, date window and disc, the polished rehaut up to rehautZ.
//   hands.js    GMT, hour, minute and seconds hands, one child each, and the centre stack.
//   back.js     the screwed case back: everything below z = 0 inside backR. The lugs' undersides and what is engraved
//               on them belong to case.js.
//   bracelet.js both end links and all 13 links with their rivets, up to the last pin of each half.
//   clasp.js    the T-fit clasp between those two pins: cover, end piece with the catch, blades, spring bars.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'black-bay-58-gmt',
  label: '3D model of a steel watch with a black and burgundy 24-hour bezel, a black dial and gilt snowflake hands, on a steel bracelet with rivet heads. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s toothed edge to turn it a click, or drag the edge round.',
  caption: 'After the Tudor Black Bay 58 GMT, ref. M7939G1A0NRU-0001.',
  // The kit's opening view looks through the loop at the wrist side of the closed clasp, beside the case at 3 o'clock.
  // This one, 13 degrees round and 14 up, keeps the clasp behind the head.
  views: { hero: { dir: [0.218, 0.242, 0.945], dist: 172, target: [0, 0, -9] } },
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
  const F = makeFinish(M, renderer);   // tags the lume for the night view, so before any part clones it

  // For looking at a part by itself (the case back without the bracelet in the way): ?parts=case,back builds only those.
  // The page tidies its address before a watch is built, so the address it was opened with is read instead.
  const opened = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.name || globalThis.location?.href;
  const asked = opened ? new URL(opened).searchParams.get('parts') : null;
  const only = asked ? asked.split(',') : null;

  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    const mod = await load();
    const part = await mod[fn]({ M, F, renderer, frozen, report });
    if (!part || !part.group) throw new Error(`black-bay-58-gmt: ${name} built nothing`);
    part.group.name = name;
    group.add(part.group);
    built[name] = part;
  }

  // The bezel turns both ways in 48 clicks, half an hour on its scale each, and only its toothed edge is taken hold of,
  // so a drag that starts on the insert or the dial still turns the watch.
  // - A press on the edge turns it one click: clockwise on the 3 o'clock side of the watch, back on the 9 o'clock side.
  // - A drag that starts on the edge turns the bezel with the pointer, click by click, as a thumb on the teeth would.
  // The parts pressed are two unseen half-rings over the edge that stay put while the bezel turns under them. The
  // stage tells a watch only that a part was pressed and let go, not where the pointer is, so the watch listens for
  // the pointer itself while the edge is held, and stops when it is freed (dispose).
  const ring = built.bezel ? built.bezel.ring : null;
  if (built.bezel && !ring) report.warnings.push('bezel: no ring to turn');
  const canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 18);
    if (ring) ring.rotation.z = shown;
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
    if (Math.abs(d.z) >= 0.5) return ray.ray.intersectPlane(rimPlane, point) ? [Math.atan2(point.y, point.x), 'rim'] : null;
    const a = d.x * d.x + d.y * d.y, b = 2 * (o.x * d.x + o.y * d.y), c = o.x * o.x + o.y * o.y - D.bezelR * D.bezelR;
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
  globalThis.addEventListener('pointermove', onMove);
  const dispose = () => {
    canvas.removeEventListener('pointerdown', onDown, true);
    globalThis.removeEventListener('pointermove', onMove);
    F.dispose();
  };

  const press = [];
  if (ring) {
    const unseen = new THREE.MeshBasicMaterial({ visible: false }), out = D.bezelR + 0.3, top = D.rimZ + 0.06;
    const edge = [[[out, D.bezelZ0], [out, top]], [[out, top], [D.rimR - 0.35, top]]];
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
  }

  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
