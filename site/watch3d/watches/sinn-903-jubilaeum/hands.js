// The 903's hands: hour and minute as pencils of pale rhodium with a slot of solid lume, the chronograph's thin needle with
// its red arrow and its leaf-shaped tail, and three small black hands. One child of the group 'hands' for each, turning
// about its own origin; the centre pin stands still.
//
// Shapes read off Sinn's front picture, each hand straightened and enlarged to 105 to 150 px/mm about its own hub.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, polyArea, insetPoly, bevelPlate, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';
import { BEAT } from './chrono.js';

// How thick each hand is; the top faces are in dims.js.
const THICK = { hour: 0.22, minute: 0.22, chrono: 0.15, sub: 0.18 };

// Right-hand edges, [x, y] with the hand pointing up, from the hub to the tip. boss: the round of the hub.
const HOUR = { boss: 1.38, edge: [[0.26, 1.5], [0.54, 2.02], [0.535, 7.36], [0, D.hourLen]], slot: [0.3, 2.39, 7.05] };
const MINUTE = { boss: 1.07, edge: [[0.24, 1.62], [0.575, 2.06], [0.56, 11.42], [0, D.minuteLen]], slot: [0.3, 2.38, 11.02] };
const NEEDLE = { boss: 0.73, edge: [[0.135, 0.95], [0.115, 10.6]] };
const TAIL = [[0.125, -0.95], [0.12, -2.85], [0.18, -3.02], [0.275, -3.25], [0.32, -3.48], [0.305, -3.66], [0.2, -3.86], [0.06, -3.98], [0, -D.chronoTail]];
const ARROW = [[0, 10.18], [0.5, 10.2], [0.57, 10.25], [0.585, 10.33], [0.44, 10.85], [0.25, 11.5], [0.155, 11.78], [0.13, 11.95], [0.125, 12.5], [0.095, 12.6], [0, D.chronoLen]];
const SMALL = { boss: 0.61, edge: [[0.125, 0.75], [0.1, 3.72], [0.03, D.subHandLen]] };

/** The outline of a hub with a blade standing on it, anticlockwise from the blade's root on the right. below: a tail. */
function outline({ boss, edge }, below = null, n = 64) {
  const up = Math.acos(edge[0][0] / boss), pts = edge.map(p => p.slice());
  for (const [x, y] of edge.slice().reverse()) if (x > 1e-6) pts.push([-x, y]);
  if (!below) {
    for (let i = 0; i <= n; i++) { const a = Math.PI - up + (Math.PI + 2 * up) * i / n; pts.push([boss * Math.cos(a), boss * Math.sin(a)]); }
    return pts;
  }
  const dn = Math.acos(below[0][0] / boss), h = n / 2;
  for (let i = 0; i <= h; i++) { const a = Math.PI - up + (up + dn) * i / h; pts.push([boss * Math.cos(a), boss * Math.sin(a)]); }
  for (const [x, y] of below) if (x > 1e-6) pts.push([-x, y]);
  for (const [x, y] of below.slice().reverse()) pts.push([x, y]);
  for (let i = 0; i <= h; i++) { const a = -dn + (up + dn) * i / h; pts.push([boss * Math.cos(a), boss * Math.sin(a)]); }
  return pts;
}

/**
 * A hand's plate from z0 to z1 with a diamond-cut edge and, if slot is given, a rectangular opening for the lume whose
 * walls go down by `deep`. Flat shaded. Closed below.
 */
function plate(poly, z0, z1, bevel, slot = null, deep = 0.09) {
  if (!slot) return bevelPlate(poly, z0, z1, bevel, { under: true });
  const P = [], U = [];
  const tri = (...v) => { for (const p of v) { P.push(...p); U.push(p[0], p[1]); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const out = polyArea(poly) < 0 ? poly.slice().reverse() : poly, top = insetPoly(out, bevel), n = out.length, zs = z1 - bevel;
  for (let i = 0; i < n; i++) {
    const p = out[i], q = out[(i + 1) % n], s = top[i], t = top[(i + 1) % n];
    quad([...p, z0], [...q, z0], [...q, zs], [...p, zs]);
    quad([...p, zs], [...q, zs], [...t, z1], [...s, z1]);
  }
  const [w, y0, y1] = slot, hole = [[-w, y0], [-w, y1], [w, y1], [w, y0]];     // clockwise: its walls face into it
  for (let i = 0; i < 4; i++) { const p = hole[i], q = hole[(i + 1) % 4]; quad([...p, z1 - deep], [...q, z1 - deep], [...q, z1], [...p, z1]); }
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const cap = (contour, holes, z, up) => {
    const all = [...contour, ...holes.flat()];
    for (const f of THREE.ShapeUtils.triangulateShape(v2(contour), holes.map(v2))) {
      const [a, b, c] = f.map(i => all[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
      if (ccw === up) tri([...a, z], [...b, z], [...c, z]); else tri([...a, z], [...c, z], [...b, z]);
    }
  };
  cap(top, [hole], z1, true);
  cap(out, [], z0, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** The lume in a slot: a flat bar let in 0.02 under the hand's top, its sides hidden under the frame. */
const inlay = ([w, y0, y1], z) => bevelPlate([[-w - 0.02, y0 - 0.02], [w + 0.02, y0 - 0.02], [w + 0.02, y1 + 0.02], [-w - 0.02, y1 + 0.02]], z - 0.08, z - 0.02);

/** The triangles of a flat-shaded plate that look straight up (top), or all the others. */
function part(g, top) {
  const p = g.attributes.position.array, out = {}, keep = [];
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if ((nz > 0.999 * Math.hypot(nx, ny, nz)) === top) keep.push(i / 9);
  }
  for (const [name, a] of Object.entries(g.attributes)) {
    const k = a.itemSize * 3, q = new Float32Array(keep.length * k);
    keep.forEach((t, j) => q.set(a.array.subarray(t * k, t * k + k), j * k));
    out[name] = new THREE.BufferAttribute(q, a.itemSize);
  }
  const r = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(out)) r.setAttribute(name, a);
  return r;
}

const mirrored = (right) => [...right, ...right.slice().reverse().filter(p => p[0] > 1e-6).map(([x, y]) => [-x, y])];
const turned = (runs, segs = 56) => lathe(runs, { segs });

export function buildHands({ F, chrono, frozen, report }) {
  const group = new THREE.Group(), hands = {};
  group.name = 'hands';
  let triangles = 0;
  const child = (name, x = 0, y = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, 0); group.add(g); hands[name] = g; return g; };
  const mesh = (into, name, geometry, material) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = name; m.castShadow = m.receiveShadow = true;
    triangles += (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3;
    into.add(m);
  };

  // The hands' faces are the same pale satin from every side on the photographs, their cut edges polished.
  const metal = (into, name, g) => { mesh(into, `${name}, face`, part(g, true), F.hand); mesh(into, `${name}, edges`, part(g, false), F.handEdge); };

  const hour = child('hour');
  metal(hour, 'hour hand', plate(outline(HOUR), D.hourZ - THICK.hour, D.hourZ, 0.05, HOUR.slot));
  mesh(hour, 'hour lume', inlay(HOUR.slot, D.hourZ), F.lume);
  const minute = child('minute');
  metal(minute, 'minute hand', plate(outline(MINUTE), D.minuteZ - THICK.minute, D.minuteZ, 0.05, MINUTE.slot));
  mesh(minute, 'minute lume', inlay(MINUTE.slot, D.minuteZ), F.lume);
  const sweep = child('chronograph seconds');
  metal(sweep, 'chronograph needle', plate(outline(NEEDLE, TAIL), D.chronoZ - THICK.chrono, D.chronoZ, 0.03));
  mesh(sweep, 'red arrow', plate(mirrored(ARROW), D.chronoZ - THICK.chrono - 0.03, D.chronoZ + 0.07, 0.06), F.red);

  // --- the three small hands: black, on a black hub with a rounded cap whose middle is drilled for a bright pin
  const z = D.subHandZ, c = D.subCapZ, small = [];
  for (const [name, x, y] of [['small seconds', -D.subX, 0], ['30-minute counter', D.subX, 0], ['12-hour counter', 0, D.subY]]) {
    const g = child(name, x, y);
    small.push(g);
    mesh(g, `${name} hand`, plate(outline(SMALL, null, 48), z - THICK.sub, z, 0.045), F.black);
    mesh(g, `${name} hub`, turned([
      [[0.3, D.dialZ - D.subDrop - 0.02], [0.3, z - THICK.sub + 0.02]],
      [[0.37, z - 0.02], [0.37, c - 0.06], [0.36, c - 0.03], [0.33, c - 0.01]], [[0.24, c], [0.17, c]], [[0.17, c], [0.13, c - 0.07], [0, c - 0.07]],
    ], 40), F.black);
    mesh(g, `${name} ring`, turned([[[0.33, c - 0.01], [0.24, c]]], 40), F.rhodium);
    mesh(g, `${name} pin`, turned([[[0.075, c - 0.08], [0.075, c - 0.045], [0.05, c - 0.025], [0, c - 0.02]]], 20), F.rhodium);
  }

  // --- the centre: the pipes between the hands, and the pin with its drilled middle
  const pin = child('centre pin'), t = D.capZ;
  mesh(pin, 'centre pipes', turned([[[0.95, D.dialZ - 0.02], [0.95, D.hourZ - THICK.hour + 0.02]], [[0.8, D.hourZ - 0.02], [0.8, D.minuteZ - THICK.minute + 0.02]], [[0.5, D.minuteZ - 0.02], [0.5, D.chronoZ - THICK.chrono + 0.02]]], 48), F.rhodium);
  mesh(pin, 'centre pin', turned([[[0.28, D.chronoZ - 0.02], [0.28, t - 0.07], [0.26, t - 0.025], [0.215, t]], [[0.215, t], [0.17, t]], [[0.17, t], [0.1, t - 0.1], [0, t - 0.13]]], 40), F.rhodium);

  // --- own checks: air between the layers, and the budget
  const stack = [['the sub-dials', D.dialZ - D.subDrop, D.dialZ], ['the small hands', z - THICK.sub, c], ['the hour hand', D.hourZ - THICK.hour, D.hourZ], ['the minute hand', D.minuteZ - THICK.minute, D.minuteZ],
    ['the chronograph hand', D.chronoZ - THICK.chrono - 0.03, D.chronoZ + 0.07]];
  for (let i = 1; i < stack.length; i++) {
    const air = stack[i][1] - stack[i - 1][2];
    if (air < 0.1) report.warnings.push(`hands: only ${air.toFixed(2)} mm between ${stack[i - 1][0]} and ${stack[i][0]}`);
  }
  if (D.hourZ - THICK.hour - D.markerTop < 0.1) report.warnings.push('hands: the hour hand does not clear the lume bars');
  if (triangles > 20000) report.warnings.push(`hands: ${triangles} triangles, over 20,000`);

  const turn = (g, deg) => { g.rotation.z = -deg * TAU / 360; };
  const shown = {};
  const tick = (date) => {
    // The movement beats eight times a second and the hands stand still between beats.
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT + 1e-6) / BEAT;
    const m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
    const at = frozen ? { seconds: 0, minutes: 0, hours: 0 } : chrono.read();
    turn(hour, shown.hour = h * 30);
    turn(minute, shown.minute = m * 6);
    turn(small[0], shown.seconds = s * 6);
    turn(small[1], shown.counter30 = at.minutes);
    turn(small[2], shown.counter12 = at.hours);
    turn(sweep, shown.chrono = at.seconds);
  };
  report.hands = { triangles, degrees: shown };
  return { group, tick };
}
