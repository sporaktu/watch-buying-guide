// The Sellita SW220-1 as it shows through the Sinn 104's back: main plate, barrel and train bridges with their fine spiral
// lines, the crown and ratchet wheels, the balance with its spring under a cock with the regulator and the shock setting,
// the self-winding bridge with its two reversing wheels, and Sinn's gold rotor on its ball bearing.
//
// Where things are. The half above the rotor is read off the maker's square-on picture of the back (research/watch3d/
// sinn-104.md; 70.8 px/mm about the rotor's screw), good to about 0.1 mm. What the rotor covers there (ratchet wheel, the
// bridges round it, the lower edge of the self-winding bridge) is from the tilted assembly drawings in Sellita's technical
// document of the SW220-1, stretched back to a plan: good to about 0.4 mm, and built plainly. Colours of the rotor are from
// a photograph of this watch. No picture gives heights: all are estimates, kept under D.mvtBackZ and clear of the rotor.
//
// Built facing +Z in a group turned half a turn about Y: x is to the right, y up and h toward the viewer AS THE BACK IS
// SEEN with 12 up (the crown is then on the left). h = -z of the watch.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge, rng, gridGeo, polyArea, insetPoly } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { makeFinishes, plate, crossings, jewel, screw, domed, hairspring, beat, rotorSwing, ringPts, gearOutline, centred } from '../../kit/finishes.js';
import { D } from './dims.js';
import { script } from './script.js';
import { outlines, lineOf } from './back.js';

// ---- heights (all estimates)
const TOP = -D.mvtBackZ;                       // the rotor's screw: nothing stands nearer the glass
const DISC = [TOP - 0.31, TOP - 0.1];          // the rotor's inner disc, underside and top
const BAND = [TOP - 0.35, TOP - 0.17];         // the band round it, a step lower
const HEAVY = TOP - 1.15;                      // how deep the rotor's heavy rim hangs, outside the self-winding bridge
const AUTO = [TOP - 1.1, TOP - 0.45];          // the self-winding bridge
const GROOVE = AUTO[1] - 0.16;                 // the turned groove in it
const COCK = TOP - 0.97;                       // the balance cock
const BRIDGE = TOP - 1.35;                     // the striped bridges
const PLATE = TOP - 1.47;                      // the main plate's upper face
const WELL = TOP - 2.55;                       // the floor under the balance
const BODY = TOP - 4.5;                        // how far the closed body runs toward the dial

// ---- radii about the rotor's axis
const EDGE_R = D.mvtR - 0.06;                  // the plate's edge, just inside the case's holder
const RING_IN = 10.88, BAND_OUT = 10.32;       // the channel between the outer ring and the bridges inside it
const GROOVE_R = [5.8, 6.8];                   // the groove in the self-winding bridge
const ROTOR = { disc: 7.62, step: 9.86, bevel: 11.45, r: 12.2, hub: 4.07, heavyIn: 10.85 };
const RACE = 2.44, SCREW_R = 0.8;              // the bearing's toothed ring and the rotor's screw

const B = [-0.25, 6.4];                        // the balance staff
const CROWN = [-7.1, -0.95], CROWN_R = 3.3;    // the crown wheel
const RATCHET = [-2.93, -6.9], RATCHET_R = 3.6;
const REVERSERS = [[3.2, 3.1], [4.35, -0.95]]; // the two reversing wheels, mirror images across the line at AXIS
const AXIS = 15.9 * DEG;
const INDEX = [-4.9, 6.35];                    // the screw that sets the regulator

const STRIPE = 2.05, STRIPE_AT = 0.1;          // the stripes of the rotor's disc: width, and where one edge lies
const GOLD = 0xe2ba84;                         // the rotor's gold: hue from a photograph of this watch, lighter because the room takes some away
const AMPLITUDE = 2.4;                         // the balance swings about 137 degrees either side of rest

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; return o; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const shift = (pts, at) => pts.map(p => add(p, at));
const loose = g => (g.index ? g.toNonIndexed() : g);
/** One geometry of many, with only what every finish needs. */
function join(list) {
  return merge(list.map(loose).map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) g.deleteAttribute(k); return g; }));
}
/** Points on a circle about `at` between two clock angles (degrees clockwise from 12), whichever way that runs. */
function arcC(r, c0, c1, at = [0, 0], step = 2.5) {
  const n = Math.max(1, Math.ceil(Math.abs(c1 - c0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(add(at, polar(r, c0 + (c1 - c0) * i / n)));
  return out;
}
const hole = (at, r, n = 24) => ringPts(r, n, at[0], at[1]);
const flat = (outline, h) => plate(outline, { z0: h - 0.02, z1: h, bevel: 0 }).top;
const sector = (r0, r1, c0, c1, h, at) => flat([...arcC(r1, c0, c1, at), ...arcC(r0, c1, c0, at)], h);

/** A run of points with its corners cut, the ends left where they are. */
function eased(pts, times = 2) {
  let p = pts;
  for (let k = 0; k < times; k++) {
    const q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) for (const t of [0.25, 0.75]) q.push([p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]);
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
/** The same for a closed outline, all of it. */
const easedLoop = (pts, times = 2) => eased([...pts, pts[0]], times).slice(0, -1);
/** An outline without points that fall on the one before (where two runs meet). */
function tidy(pts, least = 0.02) {
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > least) out.push(p); }
  while (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= least) out.pop();
  return out;
}
/** What is left of a closed outline on the side of a line where n . p >= d. */
function cutBy(pts, n, d) {
  const out = [], side = p => n[0] * p[0] + n[1] * p[1] - d;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}
/** The outline of a bar along a run of points, `w` wide at each (one width or a list), with round ends. */
function bar(pts, w) {
  const n = pts.length, half = i => (Array.isArray(w) ? w[i] : w) / 2, L = [], R = [], T = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    T.push(t); L.push([p[0] - t[1] * half(i), p[1] + t[0] * half(i)]); R.push([p[0] + t[1] * half(i), p[1] - t[0] * half(i)]);
  });
  const cap = (c, t, h) => [1, 2, 3, 4, 5].map(k => { const f = Math.PI * k / 6; return [c[0] + h * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + h * (Math.sin(f) * t[1] - Math.cos(f) * t[0])]; });
  return [...R, ...cap(pts[n - 1], T[n - 1], half(n - 1)), ...L.reverse(), ...cap(pts[0], [-T[0][0], -T[0][1]], half(0))];
}
/** A rectangle w by h about `at`, turned by deg, its corners rounded. */
function block(at, w, h, deg, r = 0.08) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return roundPoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(p => [at[0] + p[0] * c - p[1] * s, at[1] + p[0] * s + p[1] * c]), r, 4);
}
/** Mirrored across the line through the axis at AXIS: the reversing wheels and their windows come in such a pair. */
const mirrored = pts => { const c = Math.cos(2 * AXIS), s = Math.sin(2 * AXIS); return pts.map(([x, y]) => [x * c + y * s, x * s - y * c]).reverse(); };

// ------------------------------------------------------------------------------------------ the outlines

/** The outer ring at the upper left, from the balance round to the split beside the crown wheel, bitten for a pocket. */
const ringLeft = () => tidy([
  ...arcC(EDGE_R, 279.6, 283.8),
  ...eased([[-12.36, 3.03], [-11.75, 3.15], [-11.3, 3.4], [-10.95, 3.78], [-10.65, 4.2], [-10.5, 4.65], [-10.5, 5.15], [-10.7, 5.72], [-11.36, 5.75]], 1).slice(1, -1),
  ...arcC(EDGE_R, 297.4, 325.4),
  ...eased([[-7.02, 9.95], [-6.6, 9.3], [-6.15, 8.82], [-5.84, 8.55]], 1),
  ...arcC(BAND_OUT + 0.02, 325.4, 283.5),
  [-10.12, 2.2], [-10.3, 2.07],
]);

/** The outer ring on the right: from its slanted end by the balance round under the rotor. */
const ringRight = () => tidy([
  [7.15, 8.1], [7.85, 8.9], ...arcC(EDGE_R, 42.5, 151), ...arcC(RING_IN, 152, 57.5), [8.6, 6.66],
]);

/** The self-winding bridge: the upper edge off the maker's picture, the lower from Sellita's drawing. Anticlockwise. */
const AUTO_EDGE = [
  ...eased([[8.38, 0], [8.2, 1.5], [7.9, 2.75], [7.4, 3.9], [6.8, 4.85], [6.05, 5.72], [5.2, 6.4]], 1), [4.98, 6.42],
  ...eased([[4.98, 6.42], [4, 6.14], [3.4, 5.87], [2.65, 5.68], [2.1, 5.45], [1.6, 5.13], [1.0, 4.72], [0.45, 4.4], [0, 4.32], [-1.5, 4.4], [-3, 4.46], [-5, 4.4], [-6.75, 4.26]], 1).slice(1),
  [-7.02, 4.08],
  ...eased([[-7.02, 4.08], [-7.35, 3.55], [-7.78, 2.65], [-8.12, 1.2], [-8.3, -0.2], [-8.2, -1.7], [-7.8, -3], [-7.1, -4.3], [-6.2, -5.45]], 1).slice(1),
  ...eased([[-6.2, -5.45], [-5.2, -5.65], [-4.2, -5.5], [-3.7, -5.1], [-2.9, -4.92], [-2.25, -5.3], [-1.95, -5.95], [-1.75, -6.75]], 2).slice(1),
  ...eased([[-1.75, -6.75], [0.3, -6.4], [1.9, -5.6], [3.6, -4.9]], 1).slice(1),
  ...eased([[3.6, -4.9], [4.6, -5.35], [5.9, -5.4], [6.9, -4.75], [7.7, -3.4], [8.2, -1.8], [8.38, 0]], 2).slice(1, -1),
];
/** How far that edge lies from the axis at an angle (radians from +X). */
function autoReach(a) {
  const d = [Math.cos(a), Math.sin(a)];
  for (let i = 0; i < AUTO_EDGE.length; i++) {
    const p = AUTO_EDGE[i], q = AUTO_EDGE[(i + 1) % AUTO_EDGE.length], cp = d[0] * p[1] - d[1] * p[0], cq = d[0] * q[1] - d[1] * q[0];
    if (cp <= 1e-9 && cq > -1e-9 && p[0] * d[0] + p[1] * d[1] > 0 && cq !== cp) { const t = -cp / (cq - cp); return Math.hypot(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); }
  }
  return 8.3;
}
/** The angles its pieces are drawn at: every two degrees and at each corner of the edge, between a0 and a1. */
function autoAngles(a0, a1) {
  const out = [a0, a1];
  for (let a = Math.ceil(a0 / DEG / 2) * 2; a * DEG < a1; a += 2) out.push(a * DEG);
  for (const p of AUTO_EDGE) for (const k of [-1, 0, 1]) { const a = Math.atan2(p[1], p[0]) + k * TAU; if (a > a0 && a < a1) out.push(a); }
  return out.sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 0.004);
}
const at = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

/** The crescent a reversing wheel shows in. */
const WINDOW = easedLoop(roundPoly([[2.62, 5.32, 0.1], [3.2, 5.42, 0.4], [4.15, 5.14, 0.6], [4.92, 4.58, 0.6], [5.38, 3.88, 0.6], [5.56, 3.15, 0.4], [5.5, 2.66, 0.1], [5.3, 2.62, 0.1], [4.86, 3.16, 0.5], [4.3, 3.84, 0.6], [3.6, 4.5, 0.6], [2.92, 4.95, 0.4]], 0.1, 4), 1);

/** The balance cock without its regulator bed (solid = true fills that in). */
function cockOutline(solid) {
  const bed = [
    ...eased([[-2.32, 7.15], [-4.4, 7.62], [-4.78, 7.56], [-4.92, 7.32], [-4.88, 7.06]], 1).slice(1),
    ...arcC(0.72, 0, -180, INDEX, 12),
    ...eased([[-4.88, 5.64], [-4.92, 5.38], [-4.78, 5.14], [-4.4, 5.08], [-2.32, 5.62]], 1).slice(0, -1),
  ];
  return tidy([
    [-5.62, 8.4], ...eased([[-5.62, 8.4], [-5.2, 8.27], [-4.6, 8.14], [-3.8, 8.1], [-3, 8.15], [-2.3, 8.32], [-1.7, 8.52], [-1.1, 8.72], [-0.3, 8.88], [0.4, 8.8], [0.98, 8.52]], 1).slice(1),
    ...arcC(2.2, 30, -70, B, 5), ...(solid ? [] : bed), ...arcC(2.2, -110, -142, B, 5),
    [-3, 4.52], [-5, 4.45], [-6.55, 4.4], ...arcC(0.98, 88, -85, [-7.6, 4.3], 10), [-8.9, 4.05], [-9.3, 3.98],
    ...arcC(10.02, 293.5, 325.6),
  ]).reverse();
}

/** The well the balance swings in: round, let out on the right to a second edge. */
function wellOutline() {
  const reach = [[-60, 5.62], [-25, 6.2], [-6, 6.39], [5, 6.53], [13.5, 6.43], [23, 5.95], [38, 5.88], [50, 5.9], [60, 6.05], [72, 5.75], [90, 5.62], [300, 5.62]], out = [];
  for (let a = -60; a < 300; a += 3) {
    const i = reach.findIndex(p => p[0] > a), p = reach[i - 1], q = reach[i], t = (a - p[0]) / (q[0] - p[0]), e = t * t * (3 - 2 * t);
    out.push(add(B, at(p[1] + (q[1] - p[1]) * e, a * DEG)));
  }
  return easedLoop(out, 1);
}

/** The rotor's inner disc: the lower half, the round middle, and the small hollow where they meet. */
const discOutline = () => {
  const y = -0.42, out = [], a0 = Math.asin(-y / ROTOR.disc);
  for (let i = 0; i <= 90; i++) out.push(at(ROTOR.disc, Math.PI + a0 + (Math.PI - 2 * a0) * i / 90));
  const c = [ROTOR.hub + 0.3, y + 0.32], h = Math.atan2(c[1], c[0]);   // the hollow's centre, and where it leaves the hub
  for (let i = 0; i <= 6; i++) { const t = -Math.PI / 2 - (Math.PI / 2 + h) * i / 6; out.push([c[0] + 0.32 * Math.cos(t), c[1] + 0.32 * Math.sin(t)]); }
  for (let i = 1; i < 60; i++) out.push(at(ROTOR.hub, h + (Math.PI - 2 * h) * i / 60));
  for (let i = 6; i >= 0; i--) { const t = -Math.PI / 2 - (Math.PI / 2 + h) * i / 6; out.push([-c[0] - 0.32 * Math.cos(t), c[1] + 0.32 * Math.sin(t)]); }
  return tidy(out);
};

/** A turned surface under the line y = -0.3: a run of [r, h] from the outside in, over the rotor's lower half. */
function halfTurned(run, n = 120, y = 0.3) {
  return loose(gridGeo(run.length, n + 1, (i, j, out) => {
    const [r, h] = run[i], a0 = Math.PI + Math.asin(y / r), a = a0 + (TAU + Math.PI - 2 * a0) * j / n;
    out[0] = r * Math.cos(a); out[1] = r * Math.sin(a); out[2] = h;
  }, (i, j, out) => { out[0] = i; out[1] = j; }, { flip: true }));
}
/** The two flat ends of that surface's section, a closed run of [r, h]. */
function halfEnds(section, y = 0.3) {
  const P = [], N = [], U = [];
  for (const side of [-1, 1]) for (const f of THREE.ShapeUtils.triangulateShape(section.map(p => new THREE.Vector2(...p)), [])) {
    const [a, b, c] = f.map(i => [side * Math.sqrt(section[i][0] ** 2 - y * y), -y, section[i][1]]);
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    for (const v of up ? [a, b, c] : [a, c, b]) { P.push(...v); N.push(0, 1, 0); U.push(v[0], v[2]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/** The grain of a blasted face: every grain leans its own way. A normal map that tiles every 5 mm. */
function blastedGrain(aniso, size = 256) {
  const rnd = rng(2204), d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const a = rnd() * TAU, s = Math.sqrt(rnd()) * 0.8;
    d.set([127.5 + 127.5 * Math.cos(a) * s, 127.5 + 127.5 * Math.sin(a) * s, 127.5 + 127.5 * Math.sqrt(1 - s * s), 255], i * 4);
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.2, 0.2);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------- the build

export function buildMovement({ M, F: W, frozen, report }) {
  const warn = line => report.warnings.push(`movement: ${line}`);
  const F = makeFinishes(M), group = new THREE.Group(), mv = new THREE.Group();
  mv.name = 'SW220-1, as seen from behind';
  mv.rotation.y = Math.PI;
  group.add(mv);

  // ---- the finishes
  const grain = blastedGrain(M.maxAniso || 1);
  const blasted = (color, roughness, lean = 0.12) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, normalMap: grain, normalScale: new THREE.Vector2(lean, lean) });
  const metal = (color, roughness) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness });
  const mats = {
    // the fine lines on the outer bridges run at a steady 37 degrees to the circle, eight to the millimetre (measured)
    spiral: F.snail({ arms: 314, twist: 6.65, dish: 0.3, tone: 0.2, color: 0xcfcccb, roughness: 0.3 }),
    rays: F.sunburst({ rays: 280, relief: 0.32, tone: 0.42, color: 0xd6d3d2, roughness: 0.28 }),
    cock: F.brushed({ angle: 118 * DEG, fine: 0.075, relief: 0.26, tone: 0.42, color: 0xcfccca, roughness: 0.3 }),
    frost: blasted(0x98938f, 0.52, 0.09), well: blasted(0x7f7a77, 0.55, 0.09), pallet: blasted(0x5f5957, 0.5, 0.14), bed: metal(0xbdbab8, 0.34),
    steel: F.grain({ ownCentre: true, color: 0xc4c2c0, roughness: 0.26 }), dark: F.grain({ ownCentre: true, color: 0x7d7672, roughness: 0.3 }),
    regulator: metal(0x8f8a88, 0.16), setting: F.grain({ ownCentre: true, fine: 0.03, color: 0xe0dccf, roughness: 0.24 }), polished: F.polished, slot: metal(0x8f8a84, 0.4),
    blued: new THREE.MeshPhysicalMaterial({ color: 0x1b2c4e, metalness: 1, roughness: 0.2, clearcoat: 0.3, clearcoatRoughness: 0.1 }),
    gold: metal(0xe3b868, 0.27), gilt: F.grain({ ownCentre: true, color: 0xd9ac55, roughness: 0.32 }), copper: metal(0xb77b5c, 0.3), brass: metal(0x5d3f20, 0.45),
    ruby: F.ruby.clone(), shadow: F.shadow, mark: metal(0x7a7573, 0.5),
  };
  mats.ruby.color.set(0x7c0b3f); mats.ruby.emissive.set(0x3d0424);   // the photographs show a deep purplish pink
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const CENTRED = new Set(['steel', 'dark', 'gilt', 'setting']);
  const lay = (g, key, c = [0, 0]) => { still[key].push(CENTRED.has(key) ? centred(loose(g), c) : g); };
  /** A flat part: its face in one finish, its walls and bevels polished. */
  const put = (outline, h0, h1, key, { holes = [], bevel = 0.05, holeBevel, edge = 'polished', c } = {}) => {
    const p = plate(tidy(outline, 0.004), { holes, z0: h0, z1: h1, bevel, holeBevel: holeBevel ?? bevel });
    lay(p.top, key, c); lay(p.edge, edge);
  };
  /** A slotted screw standing in a collar, the turned rim of its hole. */
  const fix = (p, r, h1, deg, key = 'blued', rim = 0.15) => {
    const s = screw(p, r, h1 - 0.3, h1, deg, { slot: 0.15 });
    lay(s.head, key); lay(s.slot, 'slot');
    if (!rim) return;
    put(hole(p, r + rim, 40), h1 - 0.35, h1 - 0.045, 'steel', { holes: [hole(p, r + 0.035, 36)], bevel: 0.03, c: p });
    lay(flat(hole(p, r + 0.06, 32), h1 - 0.2), 'shadow');
  };
  const pin = (p, r, h, key = 'polished', ring = 0, dome = 0.07) => {   // dome below 0: a shallow dish
    const g = plate(hole(p, r, 22), { z0: h - 0.3, z1: h, bevel: r * 0.18 });
    lay(domed(g.top, p, r, dome), key); lay(g.edge, 'polished');
    if (ring) put(hole(p, r + ring, 28), h - 0.3, h - 0.02, 'shadow', { holes: [hole(p, r + 0.01, 24)], bevel: 0.02 });
  };
  const stone = (p, r, h) => { const j = jewel(p, r, h, { segs: 28 }); lay(j.stone, 'ruby'); lay(j.pivot, 'polished'); };

  // ---- the closed body, the main plate and the well
  const bodyGeo = new THREE.CylinderGeometry(EDGE_R - 0.02, EDGE_R - 0.02, WELL - 0.35 - BODY, 120).rotateX(Math.PI / 2).translate(0, 0, (WELL - 0.35 + BODY) / 2);
  lay(bodyGeo, 'shadow');
  const slotForStem = [[-10.5, -1.1], [-9.72, -1.1], [-9.72, 1.35], [-10.5, 1.35]];
  put(ringPts(EDGE_R, 200), WELL - 0.4, PLATE, 'frost', { holes: [wellOutline(), slotForStem, hole(CROWN, 2.2, 48)], bevel: 0.05 });
  const CAVE = [-3.9, 8.55];   // the opening in the well's floor, with brass at the bottom
  put(tidy(insetPoly(wellOutline(), -0.1)), WELL - 0.3, WELL, 'well', { holes: [hole(CAVE, 1.0, 40)], bevel: 0, holeBevel: 0.05 });
  lay(flat(hole(CAVE, 1.05, 32), WELL - 0.26), 'brass');
  lay(flat(cutBy(hole(CAVE, 1.04, 40), [-0.5, 0.87], 0.87 * 9.0 + 0.5 * 4.3), WELL - 0.2), 'shadow');
  // the well's floor is cut in steps: their edges are the faint curves seen past the balance
  put([...eased([[-2.1, 11.2], [-2.35, 10.5], [-2.55, 9.8], [-2.72, 9], [-2.85, 8]], 1), [-2.85, 5], ...arcC(5.5, -100, -20, B, 6)], WELL - 0.2, WELL + 0.14, 'well', { holes: [hole(CAVE, 1.02, 40)], bevel: 0.05 });
  put([...arcC(5.55, 62, 118, B, 6), ...arcC(4.4, 118, 62, B, 6)].map(p => [p[0] + 0.55, p[1] - 0.1]), WELL - 0.2, WELL + 0.5, 'well', { bevel: 0.06 });
  put(hole([0.1, 7.2], 3.15, 90), WELL - 0.2, WELL + 0.08, 'well', { bevel: 0.05 });

  // ---- the pallet bridge under the balance, its pin and its screw
  put(eased([[-2.45, 8.45], [-2.0, 8.95], [-1.3, 9.35], [-0.5, 9.5], [0.6, 9.52], [1.45, 9.72], [1.85, 9.35], [3.0, 9.0], [3.95, 8.72], [4.36, 8.3], [4.32, 7.85], [3.7, 7.15], [3.1, 6.3], [2.6, 5.2], [1, 4.2], [-1.4, 4.6], [-2.45, 6.4]], 3), WELL + 0.05, WELL + 0.42, 'pallet', { bevel: 0.05 });
  pin([3.72, 8.05], 0.33, WELL + 0.46, 'slot', 0.12);
  fix([2.35, 6.75], 0.5, WELL + 0.52, 80, 'blued', 0.1);

  // ---- the outer ring, the channel's bright lip, and what stands on them
  put(ringLeft(), PLATE - 0.3, BRIDGE, 'spiral');
  put([...arcC(EDGE_R, 278.9, 214.5), ...arcC(BAND_OUT + 0.1, 214.5, 278.6)], PLATE - 0.3, BRIDGE, 'spiral');
  put([...arcC(EDGE_R, 213.9, 151.8), ...arcC(RING_IN, 151.8, 213.9)], PLATE - 0.3, BRIDGE, 'spiral');
  put(ringRight(), PLATE - 0.3, BRIDGE, 'spiral');
  put([...arcC(10.76, 57.5, 150), ...arcC(10.62, 150, 57.5)], PLATE - 0.1, PLATE + 0.07, 'bed', { bevel: 0.05 });
  put(hole([7.3, 8.05], 1.1, 48), PLATE - 0.1, PLATE + 0.035, 'frost', { bevel: 0.03 });
  for (const p of [[-7.15, 8.7], [-11.05, 2.75]]) pin(p, 0.27, BRIDGE + 0.015, 'slot', 0.035);
  pin([8.8, 7.38], 0.25, BRIDGE + 0.015, 'slot', 0.05);
  pin([-11.52, 3.68], 0.42, PLATE + 0.06, 'copper', 0.05);
  // the large steel screw at the right, sunk in a dark round bay
  lay(flat(hole([10.6, 5.3], 1.12, 48).map(([x, y]) => { const k = Math.min(1, EDGE_R / Math.hypot(x, y)); return [x * k, y * k]; }), BRIDGE + 0.012), 'dark', [10.6, 5.3]);
  fix([10.6, 5.3], 0.68, BRIDGE + 0.07, 70, 'polished', 0.14);
  // the calibre's name on the plate's rim over the balance, its tops toward the middle as in the pictures
  for (const { x, strokes } of lineOf('SW220-1', 0.52, 0.04, 3.1)) {
    const c = 6 - x / 12.05 / DEG, [px, py] = polar(12.05, c), co = -Math.cos(c * DEG), si = -Math.sin(c * DEG);
    const loops = outlines(strokes, 0.04, 0.02).map(l => l.map(([a, b]) => [px + a * co + b * si, py - a * si + b * co]));
    const inner = loops.filter(l => polyArea(l) < 0);
    loops.filter(l => polyArea(l) > 0).forEach((l, i) => lay(plate(l, { holes: i ? [] : inner, z0: PLATE, z1: PLATE + 0.012, bevel: 0 }).top, 'mark'));
  }

  // ---- the train bridge, whose striped edge shows round the right of the self-winding bridge
  put(tidy([[6.85, 7.75], [8.85, 5.6], ...arcC(BAND_OUT, 59, 156.5), [1.45, -7.0], [1.2, -4], [3, 0], [4.6, 3.9], [5.6, 4.9], [6.15, 5.62], [6.38, 6.2]]), PLATE - 0.3, BRIDGE, 'spiral');
  fix([7.35, 5.9], 0.6, BRIDGE + 0.14, 48, 'blued', 0.18);
  pin([8.33, 4.13], 0.46, BRIDGE + 0.014, 'bed', 0, -0.2);
  stone([4.1, -6.9], 0.5, BRIDGE + 0.02);
  pin([6.2, -8.1], 0.25, BRIDGE + 0.015, 'slot', 0.035);

  // ---- the barrel bridge: the striped corner beside the cock's screw, and its body round the ratchet wheel
  const notch = (c0, c1) => arcC(3.52, c0, c1, CROWN, 6);
  put(tidy([[-9.42, 3.72], [-8.35, 3.74], [-7.75, 3.2], ...notch(-14, -44), [-10.06, 1.55]]), PLATE - 0.3, BRIDGE, 'spiral');
  put(tidy([...arcC(BAND_OUT, 160.2, 250), ...notch(225, 115), [-0.5, -3.8], [1.0, -5.4], [1.08, -7.05]]), PLATE - 0.3, BRIDGE, 'spiral');
  // the click beside the crown wheel, and its pin
  put(eased([[-9.5, 2.45], [-8.6, 2.75], [-7.8, 2.3], [-7.9, 1.2], [-9, 0.9], [-9.75, 1.3], [-9.5, 2.45]], 1), PLATE - 0.1, PLATE + 0.03, 'bed', { bevel: 0.03 });
  pin([-8.25, 2.42], 0.17, BRIDGE + 0.06, 'shadow', 0.06);

  // ---- the crown wheel with its turned ring and its screwed cover, the winding pinion below it
  {
    const h = BRIDGE + 0.14;
    lay(flat(hole(CROWN, CROWN_R + 0.16, 60), PLATE + 0.012), 'shadow');
    put(shift(gearOutline(CROWN_R, 28, 0.52, { phase: 0.06 }), CROWN), PLATE + 0.03, h, 'dark', { bevel: 0, c: CROWN });
    put(hole(CROWN, 2.52, 72), h - 0.05, h + 0.06, 'dark', { holes: [hole(CROWN, 1.94, 60)], bevel: 0.05, c: CROWN });
    put(hole(CROWN, 1.88, 60), h - 0.05, h + 0.04, 'steel', { bevel: 0.05, c: CROWN });
    lay(flat(bar([add(CROWN, [-0.8, 0.16]), add(CROWN, [0.8, -0.16])], 0.2), h + 0.052), 'shadow');
    const p = plate(gearOutline(0.92, 15, 0.26), { z0: 0, z1: 0.66, bevel: 0 });
    for (const [g, key] of [[p.top, 'dark'], [p.edge, 'dark']]) lay(g.rotateY(Math.PI / 2).translate(-10.44, 0, -D.crownZ), key, [-10.4, 0]);
  }

  // ---- the ratchet wheel with its screw, and the reduction wheel that drives it from under the self-winding bridge
  {
    const h = HEAVY - 0.05;
    put(shift(gearOutline(RATCHET_R, 60, 0.26), RATCHET), h - 0.1, h, 'gilt', { bevel: 0, edge: 'gold', c: RATCHET });
    fix(RATCHET, 0.68, h + 0.16, 24, 'polished', 0);
    put(shift(gearOutline(3.3, 66, 0.2), [1.15, -4.95]), AUTO[0] - 0.12, AUTO[0] - 0.02, 'gilt', { bevel: 0, edge: 'gold', c: [1.15, -4.95] });
  }

  // ---- the balance cock, the bed the regulator lies in, and its three screws
  put(cockOutline(false), PLATE - 0.1, COCK, 'cock', { bevel: 0.05 });
  put(cockOutline(true), PLATE - 0.1, COCK - 0.1, 'bed', { bevel: 0 });
  put(hole(B, 2.2, 72), COCK - 0.36, COCK - 0.1, 'bed', { bevel: 0.04 });
  fix([-7.97, 6.2], 0.58, COCK + 0.05, -62, 'blued', 0.13);
  fix([-7.6, 4.3], 0.6, COCK - 0.02, -17, 'blued', 0.12);
  for (let k = 0; k < 7; k++) {   // the scale beside the regulator's screw, and its plus and minus
    const a = (112 + 22.7 * k) * DEG;
    lay(flat(bar([add(INDEX, at(0.8, a)), add(INDEX, at(k % 3 ? 1.0 : 1.1, a))], 0.07), COCK + 0.012), 'mark');
  }
  for (const [text, y] of [['+', 7.5], ['-', 5.15]]) {
    const [{ strokes }] = lineOf(text, 0.72, 0.04, 0.4);
    const turned = strokes.map(s => s.map(([a, b]) => [-5.86 - b, y + a]));   // read from the crown's side, as the minus shows
    for (const l of outlines(turned, 0.045, 0.02)) lay(flat(l, COCK + 0.012), 'mark');
  }

  // ---- the regulator, the stud and the shock setting
  {
    const h = COCK + 0.17;
    put(hole(B, 2.02, 80), COCK - 0.12, h, 'regulator', { holes: [hole(B, 1.72, 72)], bevel: 0.05 });
    // its tail, forked round the setting screw: one outline, the upper half mirrored below
    const tail = [
      ...eased([[-1.86, 0.62], [-2.12, 0.42], [-2.5, 0.39], [-2.95, 0.47], [-4.6, 0.99]], 1), [-4.78, 0.98], [-4.87, 0.88], [-4.84, 0.76], [-4.7, 0.68],
      ...eased([[-4.7, 0.68], [-3.6, 0.36], [-3.2, 0.2], [-3.08, 0]], 1).slice(1),
    ];
    put([...tail, ...tail.slice(0, -1).reverse().map(([x, y]) => [x, -y])].map(([x, y]) => [x, y + INDEX[1]]), COCK - 0.08, h - 0.05, 'regulator', { bevel: 0.05 });
    put(tidy([...arcC(0.6, -20, -160, INDEX, 10), [-3.45, 6.08], [-3.22, 6.24], [-3.17, 6.35], [-3.22, 6.46], [-3.45, 6.62]]), COCK - 0.09, COCK - 0.03, 'bed', { bevel: 0.03 });
    fix(INDEX, 0.47, COCK + 0.1, 2, 'slot', 0.07);
    // the stud on its carrier, reaching over the spring
    for (const d of [-0.2, 0.2]) put(bar([add(B, at(1.95, (30 + d * 24) * DEG)), [2.12 - d * 0.5, 7.52 + d * 0.7]], 0.17), COCK - 0.05, h - 0.04, 'regulator', { bevel: 0.03 });
    put(block([2.4, 7.78], 0.96, 1.02, -30, 0.1), COCK - 0.3, h, 'regulator', { holes: [block([2.38, 7.78], 0.6, 0.66, -30, 0.06)], bevel: 0.05 });
    put(block([2.38, 7.78], 0.56, 0.62, -30, 0.05), COCK - 0.3, h - 0.03, 'dark', { bevel: 0.03, c: [2.38, 7.78] });
    pin([2.38, 7.78], 0.13, h);
    put(block([2.18, 5.95], 0.55, 0.2, -78, 0.04), COCK - 0.3, h - 0.06, 'regulator', { bevel: 0.03 });   // the regulator's pins
    // the setting: a turned steel cup, a gilt lyre spring across it, the cap jewel in the middle
    const f = h + 0.03;
    put(hole(B, 1.69, 72), COCK - 0.1, f, 'setting', { holes: [hole(B, 1.05, 56)], bevel: 0.09, holeBevel: 0.05, c: B });
    lay(flat(hole(B, 1.1, 48), f - 0.1), 'setting', B);
    const lyre = [], ARM = 107 * DEG;
    for (let k = 0; k < 96; k++) {   // round the stone, drawn in at the two sides between its arms
      const a = TAU * k / 96, away = Math.abs(Math.sin(a - ARM));
      lyre.push(add(B, at(0.9 - 0.2 * Math.max(0, away - 0.72) / 0.28, a)));
    }
    put(lyre, f - 0.06, f + 0.04, 'gold', { holes: [hole(B, 0.6, 40)], bevel: 0.05, holeBevel: 0.03 });
    for (const s of [0, Math.PI]) {
      const d = at(1, ARM + s), q = (r, w) => [B[0] + d[0] * r - d[1] * w, B[1] + d[1] * r + d[0] * w];
      put([q(0.78, -0.24), q(1.5, -0.22), q(1.54, 0), q(1.5, 0.22), q(0.78, 0.24)], f - 0.03, f + 0.035, 'gold', { bevel: 0.04 });
    }
    stone(B, 0.6, f + 0.05);
  }

  // ---- the self-winding bridge: a grooved base, and on it the rayed middle and the striped rim, both polished at the edge
  {
    const all = autoAngles(0, TAU).slice(0, -1), GROOVED = [-102 * DEG + TAU, 191 * DEG];   // where the groove stops: below, the two run together
    const inGroove = a => { const b = ((a % TAU) + TAU) % TAU; return b > GROOVED[0] || b < GROOVED[1]; };
    const base = all.map(a => at(autoReach(a) - 0.02, a));
    put(base, AUTO[0], GROOVE, 'bed', { holes: [WINDOW, mirrored(WINDOW)], bevel: 0.02, holeBevel: 0.04 });
    // the thin ridge left standing in the groove on the left, two lines in every picture
    put([...arcC(6.55, -96, -46), ...arcC(6.38, -46, -96)], GROOVE - 0.05, GROOVE + 0.07, 'bed', { bevel: 0.03 });
    const mid = [];
    all.forEach((a, i) => {
      const r = autoReach(a), was = inGroove(all[(i + all.length - 1) % all.length]), is = inGroove(a);
      if (was !== is) mid.push(at(is ? r : Math.min(r, GROOVE_R[0]), a));
      mid.push(at(is ? Math.min(r, GROOVE_R[0]) : r, a));
    });
    put(mid, GROOVE - 0.05, AUTO[1], 'rays', { bevel: 0.05 });
    // the rim: wherever the bridge reaches past the groove
    let run = [];
    const from = GROOVED[0] - TAU + 0.012, close = () => {
      if (run.length > 4) put(tidy([...run.map(a => at(autoReach(a), a)), ...run.slice().reverse().map(a => at(GROOVE_R[1], a))]), GROOVE - 0.05, AUTO[1], 'spiral', { bevel: 0.05 });
      run = [];
    };
    for (const a of autoAngles(from, GROOVED[1] - 0.012)) { if (autoReach(a) > GROOVE_R[1] + 0.12) run.push(a); else close(); }
    close();
    for (const p of REVERSERS) lay(flat(hole(p, 2.5, 40), AUTO[0] + 0.01), 'shadow');
    fix([7.55, 0.5], 0.62, AUTO[1] + 0.05, -48, 'blued', 0.12);
    fix([-4.5, 3.05], 0.6, AUTO[1] + 0.05, -17);
    fix([-7.1, -0.4], 0.66, AUTO[1] + 0.05, 88, 'blued', 0.12);
    for (const p of REVERSERS) { stone(p, 0.27, AUTO[1] + 0.03); put(hole(p, 0.36, 32), AUTO[1] - 0.1, AUTO[1] + 0.02, 'steel', { holes: [hole(p, 0.27, 28)], bevel: 0.02, c: p }); }
    stone([3.8, -4.2], 0.3, AUTO[1] + 0.03);
    for (const p of [[5.5, 5.15], mirrored([[5.5, 5.15]])[0]]) pin(p, 0.21, AUTO[1] + 0.015, 'slot', 0.07);
    // the round spring washer between the windows, and the hollow pin on it
    put(hole([5.98, 1.72], 0.66, 40), GROOVE - 0.05, GROOVE + 0.06, 'steel', { bevel: 0.03, c: [5.98, 1.72] });
    put(hole([6.42, 1.84], 0.34, 32), GROOVE, AUTO[1] + 0.06, 'steel', { holes: [hole([6.42, 1.84], 0.16, 20)], bevel: 0.05, c: [6.42, 1.84] });
    lay(flat(hole([6.42, 1.84], 0.17, 20), GROOVE + 0.1), 'shadow');
  }

  // ---- the bearing's fixed middle: the inner race and the rotor's blued screw
  {
    put(ringPts(1.42, 64), DISC[1] - 0.05, TOP - 0.05, 'steel', { holes: [ringPts(SCREW_R + 0.18, 48)], bevel: 0.05 });
    put(ringPts(SCREW_R + 0.14, 48), DISC[1] - 0.05, TOP - 0.04, 'steel', { holes: [ringPts(SCREW_R + 0.03, 44)], bevel: 0.03 });
    lay(flat(ringPts(1.9, 56), DISC[1] + 0.012), 'shadow');
    fix([0, 0], SCREW_R, TOP, -50, 'blued', 0);
  }
  const fixed = new THREE.Group();
  fixed.name = 'plates and bridges';
  for (const [key, list] of Object.entries(still)) if (list.length) fixed.add(mesh(join(list), mats[key], `movement ${key}`));
  mv.add(fixed);

  // ---- the balance: a gilt wheel on three arms that widen to the rim, and its spring
  const balance = new THREE.Group();
  balance.name = 'balance';
  balance.position.set(B[0], B[1], 0);
  {
    const R = 5.24, h = COCK - 0.64, rim = plate(ringPts(R, 140), { holes: [ringPts(4.84, 130)], z0: h - 0.38, z1: h, bevel: 0.04 });
    const tops = [rim.top], edges = [rim.edge];
    for (const deg of [70, 190, 310]) {
      const d = at(1, deg * DEG), q = ([r, w]) => [d[0] * r - d[1] * w, d[1] * r + d[0] * w];
      const side = eased([[0.4, 0.17], [2.6, 0.19], [4.0, 0.3], [4.9, 0.62]], 2);
      const arm = plate([...side.map(([r, w]) => [r, -w]), ...side.slice().reverse()].map(q), { holes: [hole(q([4.42, -0.3]), 0.07, 10)], z0: h - 0.22, z1: h - 0.08, bevel: 0.03 });
      tops.push(arm.top); edges.push(arm.edge);
    }
    const hub = plate(ringPts(0.62, 28), { z0: h - 0.24, z1: h - 0.04, bevel: 0.04 });
    tops.push(hub.top); edges.push(hub.edge);
    balance.add(mesh(centred(join(tops), [0, 0]), mats.gilt, 'balance wheel'), mesh(join(edges), mats.gold, 'balance edges'));
  }
  const spring = hairspring({ r0: 0.55, r1: 2.95, turns: 13, width: 0.04, height: 0.11, z: COCK - 0.56, color: 0xa7a5a6, segs: 44 });
  spring.position.set(B[0], B[1], 0);
  mv.add(balance, spring);

  // ---- the reversing wheels: a coppery toothed ring with a gilt pinion ring on it, seen through the windows
  const reversers = REVERSERS.map((p, k) => {
    const g = new THREE.Group(), lower = plate(gearOutline(2.28, 38, 0.3), { z0: AUTO[0] + 0.03, z1: AUTO[0] + 0.2, bevel: 0 });
    const upper = plate(gearOutline(1.84, 30, 0.24, { phase: 0.1 }), { holes: crossings(0.6, 1.2, 4, 0.4), z0: AUTO[0] + 0.2, z1: AUTO[0] + 0.33, bevel: 0 });
    g.name = `reversing wheel ${k + 1}`;
    g.position.set(p[0], p[1], 0);
    g.add(mesh(join([lower.top, lower.edge, upper.edge]), mats.copper, `${g.name}, copper`), mesh(centred(loose(upper.top), [0, 0]), mats.gilt, `${g.name}, gilt`));
    mv.add(g);
    return g;
  });

  // ---- the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const striped = F.brushed({ angle: 106 * DEG, fine: 0.03, relief: 0.14, tone: 0.3, color: GOLD, roughness: 0.4 });
  const sunray = F.sunburst({ rays: 1100, relief: 0.14, tone: 0.3, color: GOLD, roughness: 0.36 });
  const goldEdge = metal(GOLD, 0.28);
  // the script is black lacquer standing in a cut; its rounded edge catches a line of light, as in the photographs
  const lacquer = W.black.clone();
  lacquer.roughness = 0.2; lacquer.clearcoat = 0.7; lacquer.clearcoatRoughness = 0.08;
  {
    const outline = discOutline(), body = plate(outline, { z0: DISC[0], z1: DISC[1], bevel: 0.05 });
    // Stripes: each is a shallow trough, so its two sides mirror different parts of the room and the line between two of them
    // is a crease. The face is cut at the lines and the normals lean across each strip.
    const face = insetPoly(outline, 0.05), strips = [];
    for (let k = -4; k <= 3; k++) {
      const x0 = STRIPE_AT + STRIPE * k, piece = cutBy(cutBy(face, [1, 0], x0), [-1, 0], -(x0 + STRIPE));
      if (piece.length < 3) continue;
      const g = flat(tidy(piece, 0.003), DISC[1]), p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { const x = -0.085 * ((p.getX(i) - x0) / STRIPE * 2 - 1), l = Math.hypot(x, 1); n.setXYZ(i, x / l, 0, 1 / l); }
      strips.push(g);
    }
    const { disc, step, bevel, r, heavyIn } = ROTOR, h = BAND[1];
    const band = halfTurned([[step, h - 0.02], [disc - 0.2, h]]), rim = halfTurned([[bevel, h - 0.17], [step, h - 0.02]]);
    const under = [[disc - 0.2, BAND[0]], [heavyIn, BAND[0]], [heavyIn, HEAVY], [r, HEAVY], [r, h - 0.56], [r - 0.05, h - 0.5], [bevel, h - 0.17], [step, h - 0.02], [disc - 0.2, h]];
    rotor.add(
      mesh(join(strips), striped, 'rotor disc'), mesh(join([band, rim]), sunray, 'rotor rim'),
      mesh(join([body.edge, halfTurned([[r - 0.05, h - 0.5], [bevel, h - 0.17]]), halfTurned([[r, h - 0.56], [r - 0.05, h - 0.5]]), halfTurned([[r, HEAVY], [r, h - 0.56]]),
        halfTurned([[heavyIn, HEAVY], [r, HEAVY]]), halfTurned([[heavyIn, BAND[0]], [heavyIn, HEAVY]]), halfEnds(under)]), goldEdge, 'rotor edges'),
    );
    const sinn = script('sinn', 5.79).map(({ pts }) => { const l = pts.map(([x, y]) => [x - 0.27, y - 5.05]); return plate(polyArea(l) < 0 ? l.reverse() : l, { z0: DISC[1] - 0.02, z1: DISC[1] + 0.045, bevel: 0.045 }); });
    rotor.add(mesh(join(sinn.flatMap(s => [s.top, s.edge])), lacquer, 'rotor script'));
    // the bearing's outer race: a flat steel ring with fine teeth in a dark gap, and the five balls
    const race = plate(gearOutline(RACE + 0.03, 46, 0.09), { holes: [ringPts(1.74, 64)], z0: DISC[1] - 0.05, z1: TOP - 0.045, bevel: 0, holeBevel: 0.05 });
    const balls = [0, 1, 2, 3, 4].map(k => { const [x, y] = polar(1.58, 72 * k + 4); return loose(new THREE.SphereGeometry(0.13, 14, 10).translate(x, y, TOP - 0.17)); });
    rotor.add(mesh(centred(loose(race.top), [0, 0]), F.grain({ ownCentre: true, color: 0xa39d97, roughness: 0.34 }), 'rotor bearing'),
      mesh(join([race.edge, ...balls]), F.polished, 'rotor bearing, polished'), mesh(join([flat([...arcC(RACE + 0.075, 0, 360).slice(0, -1)], DISC[1] + 0.006)]), F.shadow, 'rotor bearing, gap'));
  }
  mv.add(rotor);

  // ---- the checks
  group.updateWorldMatrix(true, true);
  const v = new THREE.Vector3(), toMv = new THREE.Matrix4(), inv = new THREE.Matrix4().copy(mv.matrixWorld).invert();
  const size = { triangles: 0, reach: 0, top: -Infinity, underDisc: -Infinity, underRim: -Infinity };
  mv.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, turns = rotor.getObjectById(o.id);
    size.triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    toMv.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(toMv);
      const r = Math.hypot(v.x, v.y);
      if (!Number.isFinite(r + v.z)) { warn(`${o.name} has a point that is not a number`); break; }
      size.reach = Math.max(size.reach, r); size.top = Math.max(size.top, v.z);
      if (turns || r < RACE) continue;
      if (r < ROTOR.heavyIn - 0.03) size.underDisc = Math.max(size.underDisc, v.z); else if (r < ROTOR.r) size.underRim = Math.max(size.underRim, v.z);
    }
  });
  if (size.reach > D.mvtR) warn(`reaches ${size.reach.toFixed(2)} mm from the axis, past ${D.mvtR}`);
  if (size.top > TOP + 1e-4) warn(`comes ${(size.top - TOP).toFixed(3)} mm nearer the glass than dims.js allows`);
  if (size.underDisc > BAND[0] - 0.01) warn(`something stands at h ${size.underDisc.toFixed(3)} where the rotor passes at ${BAND[0].toFixed(3)}`);
  if (size.underRim > HEAVY - 0.01) warn(`something stands at h ${size.underRim.toFixed(3)} where the rotor's rim passes at ${HEAVY.toFixed(3)}`);
  report.movement = { triangles: Math.round(size.triangles), reach: +size.reach.toFixed(2), top: +size.top.toFixed(3), underDisc: +size.underDisc.toFixed(3), underRim: +size.underRim.toFixed(3) };

  // ---- the motion: at rest the heavy half hangs toward 6 o'clock, the script upright, as the maker shows it
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 30, drag: 1.6 });
  const tick = (date, dt, camera) => {
    const swing = frozen ? 0 : AMPLITUDE * beat(date, 4).swing;
    balance.rotation.z = swing;
    spring.userData.wind(swing);
    const a = hang.step(dt, camera, mv, frozen);
    rotor.rotation.z = a;
    reversers[0].rotation.z = -1.07 * a; reversers[1].rotation.z = 1.07 * a;   // geared to the toothed ring: 2.44 to 2.28
  };
  const dispose = () => { grain.dispose(); for (const m of [...Object.values(mats), striped, sunray, goldEdge, lacquer]) if (m !== F.polished) m.dispose(); };
  return { group, tick, dispose };
}
