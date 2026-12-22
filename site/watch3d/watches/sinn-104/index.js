// The Sinn 104 St Sa I W on its H-link quick-adjust bracelet: what the stage needs to know about it, and the build that
// assembles its parts and drives them. Each part is its own file and takes its sizes from dims.js (band.js for the bracelet).
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, renderer, frozen, report })   (buildBracelet must not be async: it also runs in node)
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js). Never change a shared one: clone it.
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line of text for every check of its own that fails
//   returns { group, tick?(date, dt, camera), dispose?() }. The group is in the watch's axes and is not moved.
//
//   case.js      mid-case with its flank, four lugs, crown guards, the screwed crown with its S; hollow inside r 17 so that the
//                movement shows from behind, with a dark holder ring from there in to D.mvtR; the gap ring under the bezel.
//   bezel.js     returns also `ring`, the group that turns: toothed ring, its three screws, insert with print and triangle.
//                Fixed: the polished ring round the crystal, and the crystal (meshes named 'crystal...').
//   dial.js      plate, print, day and date with their window, the wall between dial and crystal.
//   hands.js     group 'hands', one child per hand ('hour', 'minute', 'second'), each turned only by rotation.z.
//   back.js      the screwed back ring with its engraving and key holes, and the back crystal (named 'crystal back').
//   movement.js  the SW220-1 seen through it, built facing +Z inside a group turned half round about Y.
//   bracelet.js  end links, links, pads, screws. Exports BRACELET and fills report.bracelet from solveBand().
//   clasp.js     everything between the last pads of the two halves: cover, buttons, slide, blades.
// A part that fails to load or build is left out and named in report.warnings, so that the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'sinn-104',
  label: '3D model of a polished steel pilot\'s watch with a white dial, black syringe hands, day and date, a black countdown bezel and an H-link steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s toothed edge to turn it a click, or drag the edge round.',
  caption: 'After the Sinn 104 St Sa I W on the H-link quick-adjust bracelet.',
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

const CLICK = (2 * Math.PI) / 60;   // a minute a click, both ways

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);
  // For looking at a part by itself: ?parts=back,movement builds only those. Read from the address the page was opened with.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;

  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.split(',').includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }

  // The bezel turns both ways, a minute a click, and only its toothed edge is taken hold of, so a drag that starts on the
  // insert or the dial still turns the watch. A press turns it one click: clockwise on the 3 o'clock side, back on the
  // 9 o'clock side. A drag along the edge turns it with the pointer. What is pressed are two unseen half-rings that stay put
  // while the bezel turns under them. The stage tells a watch only that a part was pressed, not where the pointer is, so
  // the pointer is followed here while the edge is held.
  const canvas = renderer.domElement;
  report.bezel = { clicks: 0 };   // minutes turned, anticlockwise positive: for the behaviour check
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    const target = clicks * CLICK;
    report.bezel.clicks = clicks;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 18);
    if (built.bezel) built.bezel.ring.rotation.z = shown;
  };

  // The angle round the watch of the point of the bezel under the pointer: on the plane of its rim seen from in front, on the
  // near wall of the teeth seen from the side. Returns [angle, which] or null.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  const rim = new THREE.Plane(new THREE.Vector3(0, 0, 1), -D.bezelZ[1]);
  const angleAt = (ev) => {
    const r = canvas.getBoundingClientRect();
    if (!cam || !r.width || !r.height) return null;
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    ray.ray.applyMatrix4(inverse.copy(group.matrixWorld).invert());
    const o = ray.ray.origin, d = ray.ray.direction;
    if (Math.abs(d.z) >= 0.5) return ray.ray.intersectPlane(rim, point) ? [Math.atan2(point.y, point.x), 'rim'] : null;
    const a = d.x * d.x + d.y * d.y, b = 2 * (o.x * d.x + o.y * d.y), c = o.x * o.x + o.y * o.y - D.bezelR * D.bezelR, disc = b * b - 4 * a * c;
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
    // Only a move read the same way as the last one counts, so changing from rim to wall in mid-drag cannot jump.
    if (at && grab.angle && at[1] === grab.angle[1]) {
      const d = at[0] - grab.angle[0];
      grab.turn += Math.atan2(Math.sin(d), Math.cos(d));
      const steps = Math.round(grab.turn / CLICK);
      if (steps !== 0) grab.turned = true;
      clicks = grab.from + steps;
    }
    grab.angle = at;
  };
  canvas.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);

  const press = [], unseen = new THREE.MeshBasicMaterial({ visible: false }), R = D.bezelR + 0.3, top = D.bezelZ[1] + 0.05;
  const edge = [[[R, D.bezelZ[0]], [R, top]], [[R, top], [D.insertR[1], top]]];
  for (const [name, phi0, step] of built.bezel ? [['bezel edge, 3 o\'clock side', -Math.PI / 2, -1], ['bezel edge, 9 o\'clock side', Math.PI / 2, 1]] : []) {
    const zone = new THREE.Mesh(lathe(edge, { segs: 48, phi0, phiLen: Math.PI }), unseen);
    zone.name = name;
    group.add(zone);
    press.push({
      object: zone,
      down() { grab = { step, from: clicks, turn: 0, turned: false, far: 0, x: null, y: null, angle: null }; },
      up() { if (grab && !grab.turned && grab.far < 5) clicks = grab.from + grab.step; grab = null; },   // a plain press: one click
    });
  }

  const dispose = () => {
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    for (const part of Object.values(built)) if (part.dispose) part.dispose();
    F.dispose();
  };
  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
