// The Longines HydroConquest 42 mm of 2026 (ref. L3.788.4.96.6): what the stage needs to know about it, and the build that
// puts its parts together and turns its bezel.
//
// THE PART CONTRACT. Every part file exports one build function that takes { M, F, renderer, frozen, report } and returns
// { group, tick?, dispose? }. M is the kit's materials and F this watch's own (finish.js, its header lists them). Parts
// take their sizes from dims.js, the bracelet and the clasp from band.js, every letter and the winged hourglass from
// lettering.js. No part reads another part's file.
//   file         group      what is its own
//   case.js      case       mid-case, four lugs, both crown guards, the crown and its tube. Steel from the underside (z 0)
//                           to caseTop, plus the lug tips below 0. A dark floor closes the bore under the dial
//   bezel.js     bezel      the ring that turns (returned as `ring` too: a group holding rim, teeth, insert, print, capsule)
//                           and, outside that ring, the crystal (meshes named crystal...) and its gasket, which do not turn
//   dial.js      dial       plate, print, applied logo and markers, date window and disc, satin rehaut up to rehautZ
//   hands.js     hands      hour, minute and seconds hand, one child each; the centre pin is part of the seconds hand
//   back.js      back       everything below z = 0 inside backR: polished step, brushed cone with six notches, engraving
//   bracelet.js  bracelet   both end links and every H and centre piece of both halves, screws, dark fillers between rows.
//                           Fills report.bracelet. Runs in node without M, F or a canvas
//   clasp.js     clasp      everything between the last pins of the two halves: hinge pieces, cover, push pieces, blades
// WHERE TWO PARTS MEET, one of them sinks 0.2 mm or more into the other, hidden from every side. Whose job it is:
//   case / bezel      bezel.js: a skirt inside scoopR - 1 goes down to caseTop - 0.25. The 0.05 line between caseTop and
//                     bezelZ0 stays visible. The case's top is closed from r 16 out to its edge
//   bezel / rehaut    bezel.js: the gasket goes down to rehautZ - 0.2 just outside rehautR
//   dial / case       dial.js: the plate's edge and the rehaut's foot reach r 15.9 out of sight. case.js leaves the bore
//                     open inside r 16 from z 3.2 up, with a dark floor at z 3.2 (the date disc needs dialZ - dateSink)
//   case / back       back.js: its wall goes up to z = +0.3 inside the case; case.js closes its underside from backR - 0.4
//   lug / end link    bracelet.js: the end link's sides stop 0.03 short of the lugs (a real seam, dark behind it) and its
//                     inner end goes 0.25 into the case flank. Its top follows lugTop(y), topGap below it
//   crown / case      case.js, both
//   bracelet / clasp  clasp.js carries the last pin of each half in its hinge piece; bracelet.js stops at its last centre
//                     piece, whose far pin is that one
// THE BEZEL turns one way only, anticlockwise, in 120 clicks. The reader presses its toothed edge or drags it round.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'hydroconquest-2026',
  label: '3D model of a steel dive watch with a glossy navy blue dial, a rotating blue ceramic bezel, round, triangular and baton markers and a date at 3, on a steel bracelet of H-shaped links. Drag to rotate.',
  hint: 'Drag to rotate. Click the bezel\'s toothed edge to turn it, or drag it around. It only turns counterclockwise.',
  caption: 'After the Longines HydroConquest 42 mm, ref. L3.788.4.96.6.',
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

const CLICK = (2 * Math.PI) / D.bezelClicks;   // 3 degrees
const PRESS = 2;                               // clicks to a press: 6 degrees, one minute of the scale

// For work on one part at a time: ?parts=case,bezel builds only those. Without the parameter every part must build; one
// that fails is left out and reported, which fails the screenshot tool.
function partsAsked() {
  try {
    const v = new URLSearchParams(location.search).get('parts');
    return v ? v.split(',').map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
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
    } catch (e) {
      console.error(e);
      report.warnings.push(`${name}: left out (${(e && e.message) || e})`);
    }
  }

  const bezel = built.bezel, canvas = renderer.domElement;
  let clicks = 0, shown = 0, cam = null, grab = null;
  const tick = (date, dt, camera) => {
    if (camera) cam = camera;
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    const target = clicks * CLICK;
    shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
    if (bezel && bezel.ring) bezel.ring.rotation.z = shown;
  };

  // The angle about the watch's axis of the point of the bezel under the pointer: on the plane of the rim when the bezel is
  // seen from in front, on the near wall of its teeth when it is seen from the side. [angle, which], or null.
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
  // A drag turns the bezel with the pointer, click by click. Turned back, the ratchet holds it where it is.
  const onMove = (ev) => {
    if (!grab || grab.x === null) return;
    grab.far = Math.max(grab.far, Math.hypot(ev.clientX - grab.x, ev.clientY - grab.y));
    const at = angleAt(ev);
    if (at && grab.angle && at[1] === grab.angle[1]) {   // a move read the same way as the last one, so no jump
      const d = at[0] - grab.angle[0];
      grab.turn = Math.max(0, grab.turn + Math.atan2(Math.sin(d), Math.cos(d)));
      const steps = Math.floor(grab.turn / CLICK + 0.5);
      if (steps > 0) { grab.turned = true; clicks += steps; grab.turn -= steps * CLICK; }
    }
    grab.angle = at;
  };
  canvas.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);
  const dispose = () => {
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    for (const part of Object.values(built)) if (part.dispose) part.dispose();
    F.dispose();
  };

  // What the reader presses: an unseen ring over the teeth that stays put while the bezel turns under it.
  const press = [];
  if (bezel) {
    const r = D.bezelR + 0.3, zone = new THREE.Mesh(
      lathe([[[r, D.bezelZ0], [r, D.rimZ + 0.1]], [[r, D.rimZ + 0.1], [D.insertR1, D.rimZ + 0.1]]], { segs: 96 }),
      new THREE.MeshBasicMaterial({ visible: false }));
    zone.name = 'bezel edge';
    group.add(zone);
    press.push({
      object: zone,
      down() { grab = { turn: 0, turned: false, far: 0, x: null, y: null, angle: null }; },
      // Let go without having dragged: a plain press, one minute of the scale.
      up() { if (grab && !grab.turned && grab.far < 5) clicks += PRESS; grab = null; },
    });
  }

  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
