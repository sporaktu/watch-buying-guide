// The hands: hour and minute, black frames round pale panels, broad blunt tails, a plain metal cap; and the day hand at 9, a long
// wedge with a level grey back and black sides. The group 'hands' holds what the flat dial turns or switches (hour, minute and the
// display's running figures from lcd.js); the cap and the day hand stand outside it, since neither turns steadily.
// Each hand is drawn pointing at 12 and turned about Z. Outlines measured on Casio's front picture (81.75 pixels a mm in
// measure/hands.png) against the line drawing; the day hand on the drawing (84.6 a mm in measure/draw-dayhand.png).
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, lathe, roundPoly, TAU, DEG } from '../../kit/geo.js';
import { D } from './dims.js';

const STEP = 20;           // [M] the hour and minute hands move every 20 seconds
const EASE = 0.07;         // [E] the frames' cut edges
const HUB = 1.3;           // [R] the round of each hand under the cap
const PANEL = {            // [R] the pale panels: foot, shoulder, tip, half width
  hour: { foot: 1.95, shoulder: 6.0, tip: 7.35, half: 0.81 },
  minute: { foot: 2.25, shoulder: 10.72, tip: 11.55, half: 0.56 },
};
const DAY = { tip: 3.32, tail: 2.82, corner: 2.42, tipHalf: 0.47, tailHalf: 1.65, endHalf: 1.32, midTip: 0.32, midTail: 0.77, strip: [1.6, 3.24, 0.17], pinR: 0.42, sideZ: 5.86 };   // [D, R]

const mesh = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; };
const both = (right) => [...right, ...right.slice().reverse().filter(p => p[0] > 1e-6).map(([x, ...r]) => [-x, ...r])];

function pointer(h, panel, F, name) {
  const o = new THREE.Group(), x0 = 1.2, tail = h.tail;
  const a0 = -Math.acos(x0 / HUB), a1 = Math.atan2(Math.sqrt(HUB * HUB - h.half * h.half), h.half);
  const hub = Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return [HUB * Math.cos(a), HUB * Math.sin(a), 0]; });
  const right = [[0.82, -tail, 0.12], [D.tailHalf, -tail + 0.42, 0.12], [D.tailHalf, -1.0, 0.25], ...hub, [h.half, h.shoulder, 0.06], [0, h.tip, 0.03]];
  o.add(mesh(bevelPlate(roundPoly(both(right), 0, 4), h.z, h.z + h.t, EASE, { drop: EASE * 0.8, under: true }), F.hand, `${name} frame`));
  const p = both([[panel.half, panel.foot], [panel.half, panel.shoulder], [0, panel.tip]]);
  o.add(mesh(bevelPlate(roundPoly(p, 0.03, 3), h.z + h.t - 0.02, h.z + h.t + 0.014, 0.012), F.lume, `${name} panel`));
  o.name = name;
  return o;
}

/** Flat facets from corner lists, each a list of [x, y, z] anticlockwise from outside. */
function facets(list) {
  const P = [], U = [];
  for (const f of list) for (let i = 1; i < f.length - 1; i++) for (const v of [f[0], f[i], f[i + 1]]) { P.push(...v); U.push(v[0], v[1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}

function dayPointer(F) {
  const o = new THREE.Group(), w = DAY, z0 = D.dayHand.z, z1 = w.sideZ, z2 = D.dayHand.top;
  const foot = [[w.tipHalf, w.tip], [-w.tipHalf, w.tip], [-w.tailHalf, -w.corner], [-w.endHalf, -w.tail], [w.endHalf, -w.tail], [w.tailHalf, -w.corner]];       // anticlockwise from the tip
  const top = [[w.midTip, w.tip - 0.05], [-w.midTip, w.tip - 0.05], [-w.midTail, -w.tail + 0.05], [w.midTail, -w.tail + 0.05]];
  const lo = foot.map(p => [...p, z0]), hi = foot.map(p => [...p, z1]), t = top.map(p => [...p, z2]), walls = foot.map((_, i) => { const j = (i + 1) % 6; return [lo[i], hi[i], hi[j], lo[j]].reverse(); });
  o.add(mesh(facets([...walls, [hi[1], hi[2], t[2], t[1]], [hi[2], hi[3], t[2]], [hi[5], hi[0], t[0], t[3]], [hi[4], hi[5], t[3]], lo.slice().reverse()]), F.hand, 'day hand sides'));
  o.add(mesh(facets([t, [hi[0], hi[1], t[1], t[0]], [hi[3], hi[4], t[3], t[2]]]), F.dayHand, 'day hand top'));
  const [y0, y1, x] = w.strip; o.add(mesh(bevelPlate([[x * 0.85, y0], [x, y1], [-x, y1], [-x * 0.85, y0]], z2 - 0.01, z2 + 0.012, 0.006), F.white, 'day hand stripe'));
  const pin = mesh(lathe([[[w.pinR, z2 - 0.05], [w.pinR, z2 + 0.01], [w.pinR - 0.06, z2 + 0.05]], [[w.pinR - 0.06, z2 + 0.05], [0, z2 + 0.05]]], { segs: 40 }), F.dayHand, 'day hand pin'); o.add(pin);
  o.position.set(D.day.x, D.day.y, 0); o.name = 'day hand';
  return o;
}

export async function buildHands({ F, lcd }) {
  const group = new THREE.Group(); group.name = 'hands';
  const hour = pointer(D.hour, PANEL.hour, F, 'hour hand'), minute = pointer(D.minute, PANEL.minute, F, 'minute hand');

  // the cap: a plain satin disc with a small pin standing in a ring [R]
  const metal = new THREE.MeshPhysicalMaterial({ color: '#a9b0b3', metalness: 1, roughness: 0.34 }); metal.name = 'ga2100 cap';
  const c = D.capR, z = D.capTop, cap = mesh(lathe([[[c, D.hour.z], [c, z - 0.26]], [[c, z - 0.26], [c - 0.1, z - 0.17]], [[c - 0.1, z - 0.17], [0.5, z - 0.17]], [[0.5, z - 0.17], [0.42, z - 0.22], [0.31, z - 0.2]], [[0.31, z - 0.2], [0.29, z - 0.06]], [[0.29, z - 0.06], [0.2, z - 0.01], [0, z]]], { segs: 64 }), metal, 'hands cap');
  const day = dayPointer(F);
  // The day hand jumps, and the flat dial can only turn a hand steadily: there it is seven still ones, each switched on for its own day.
  const days = D.dayAngles.map((a, i) => { const o = day.clone(); o.rotation.z = -a * DEG; o.name = `day hand ${'SMTWTFS'[i]}${i}`; o.visible = false; o.userData.shown = { of: 'day', on: '0000000'.slice(0, i) + '1' + '0000000'.slice(i + 1) }; return o; });
  group.add(...((lcd && lcd.pieces) || []), ...days, hour, minute, cap);      // the flat dial lays them on each other in this order: the cap last

  const tick = (date, dt, camera, state) => {
    const s = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000, t = state && state.flat ? s : Math.floor(s / STEP) * STEP;
    hour.rotation.z = -(t / 43200 % 1) * TAU; minute.rotation.z = -(t / 3600 % 1) * TAU;
    const n = date.getDay(), isFlat = !!(state && state.flat);
    day.rotation.z = -D.dayAngles[n] * DEG; day.visible = !isFlat; days.forEach((o, i) => { o.visible = isFlat && i === n; });
  };
  return { group, also: [day], tick };
}
