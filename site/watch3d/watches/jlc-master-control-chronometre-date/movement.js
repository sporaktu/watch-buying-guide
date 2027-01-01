// Jaeger-LeCoultre's Calibre 899 as it shows through the sapphire back: the rhodium-plated bridges with their Geneva
// stripes, polished bevels, sunk rubies and gold-filled lettering; the circular-grained mainplate between and under
// them; the barrel's teeth and the winding wheels; the free-sprung balance under its cock, with the silicon escape
// wheel and pallet fork beside it; and the open-worked rotor in 22K pink gold with the JL emblem in its middle.
//
// Where things are comes from two pictures (research/watch3d/jlc-master-control-chronometre-date.md names them):
// JLC's press picture of the watch's back (press-back-orig.png, 70.2 px/mm, true to scale, its rotor hanging toward
// 6 o'clock and hiding the lower half) and JLC's render of the calibre alone (jlc-movement-899.jpg, its rotor turned
// away to the upper left so the lower half shows; it is taken a little from below, so what is read from it is good
// to 0.3 to 0.5 mm). Every position below is in millimetres from the rotor's bearing, x to the right and y up AS THE
// PRESS PICTURE SHOWS THE BACK: the crown on the left, 12 o'clock at the top. The parts are built facing +Z in a
// group turned half a turn about Y, which makes them read that way from behind, mirrored nowhere.
// Heights are in no picture: all are estimates, kept between the two figures dims.js gives (the bridges' face at
// D.movementZ, nothing nearer the glass than D.rotorZ) and layered as the pictures' shadows show: the rotor nearest
// the glass, then the striped bridges, then the lower bridges and the wheels, the mainplate, and the balance's well.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge } from '../../kit/geo.js';
import { arcLetters, letters } from '../../kit/type.js';
import { makeFinishes, plate, wheel, crossings, jewel, screw, domed, centred, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { emblemOutline } from './emblem.js';

// heights, toward the glass (the world's z is the negative of these)
const Z_FACE = -D.movementZ;      // the striped bridges' flat face
const Z_TOP = -D.rotorZ;          // nothing stands nearer the glass than this: the rotor's bearing screws do
const Z_LOW = Z_FACE - 0.3;       // the face of the lower bridges round the edge (estimate)
const Z_PLATE = Z_FACE - 0.8;     // the mainplate's grained face (estimate)
const Z_RIM = Z_FACE - 0.95;      // its plain outer rim, a step lower (estimate)
const Z_FLOOR = Z_FACE - 1.5;     // the floor of the balance's well (estimate)
const Z_BODY = Z_FACE - 2.3;      // how far the dark body runs toward the dial (it only has to be closed)
const Z_BALANCE = Z_FACE - 0.62;  // the balance rim's upper face, under the cock (estimate)
const ROTOR_Z0 = Z_FACE + 0.45, ROTOR_Z1 = Z_FACE + 0.75;   // the rotor's open-worked plate (estimate)
const WEIGHT_Z0 = Z_FACE + 0.15;  // the underside of its heavy rim, which swings over the lower bridges
const EDGE = D.movementR - 0.01;  // the plate's edge, just inside the wall back.js builds

// Geneva stripes: parallel to 12-6, 2.44 apart, a boundary 0.02 right of the bearing; the rotor's line up with the
// bridges' when it hangs at rest (measured on the press picture).
const STRIPE = 2.44, STRIPE_AT = [0.02, 0];

const B = [0.97, -6.72];          // the balance staff
const WELL_R = 4.7;               // the well the balance swings in
const BAL_R = 3.47;               // the balance rim
const ESC = [5.2, -4.5];          // the escape wheel, under the jewel in the lower right bridge's lobe
const FORK = [2.95, -6.2];        // the pallet fork's pivot
const BARREL = [-1.2, 5.4], BARREL_R = 5.9;   // the barrel, whose teeth show beyond the main bridge at the top
const W1 = [4.6, -0.85];          // the automatic winding's reduction wheel, in the opening right of the bearing
const FOURTH = [6.2, -2.7];       // the gilt train wheel whose teeth show beside the balance

// The rotor. JLC's picture shows gold out to 12.9 where the window's edge cuts it; 12.75 keeps it inside the plate.
const ROTOR_R = 12.75, ROTOR_FLAT = 11.0;   // its rim, and where the striped plate ends and the heavy rim's slope begins
const ROTOR_END = 6.7;            // each end of the heavy rim lies this many degrees below level: a span of 166.6
const HUB_R = 3.2, HUB_BORE = 2.42;
const WINDOW_R = 9.45;            // the outer edge of the two windows
const EMBLEM_W = 8.74, EMBLEM_Y = -5.9;   // the emblem: width over its arms' tips, and where its middle stands
const LINE = 0.16;                // the frosted line round every opening and round the emblem
const ROTOR_HALF = 13;            // half-extent of the rotor's painted canvas, mm

// the lettering on the main bridge, as measured: the wordmark's arc is not about the bearing
const WORD = { text: 'JAEGER-LECOULTRE', at: [0.04, -1.08], r: 9.4, from: -40, to: 27.4, cap: 0.75, tall: 1.15 };
const JEWELS = { text: 'THIRTY-TWO (32) JEWELS', r: 5.0, deg: -23.5, cap: 0.62, fit: 10.9 };
const BOX = { x0: -9.25, x1: -7.3, y0: -1.0, y1: -0.1, cap: 0.6 };
const SWISS = { at: [-8.25, -1.5], cap: 0.42 };

// rubies in polished sinks in the main bridge: centre, radius of the stone
const RUBIES = [[[-1.35, 6.35], 0.5], [[4.5, 5.7], 0.6], [[7.2, 4.7], 0.4], [[3.3, 2.5], 0.6], [[6.4, 2.2], 0.4], [[8.9, 1.7], 0.3]];
// slotted screws, polished steel as the pictures show them (none is blued): centre, head radius, the bridge whose
// counterbore it sits in (null: it stands on the plate), height of the head's top, slot angle from +X
const SCREWS = [
  [[-9.2, 1.3], 0.7, 'main', Z_FACE - 0.03, 88],
  [[6.75, 8.6], 0.75, 'arc', Z_LOW - 0.02, 20],
  [[10.5, 2.85], 0.75, 'arc', Z_LOW - 0.02, 25],
  [[7.25, -3.1], 0.6, 'right', Z_FACE - 0.03, -25],
  [[10.5, -1.0], 0.85, 'right', Z_FACE - 0.03, 78],
  [[10.3, -6.5], 0.7, 'right', Z_FACE - 0.03, 15],
  [[-5.6, -8.3], 0.75, 'cock', Z_FACE - 0.03, 40],
  [[-9.6, -5.85], 0.7, 'foot', Z_LOW - 0.02, 35],
  [[-7.8, 6.75], 0.72, 'blade', Z_LOW + 0.13, -30],
  [[-8.2, 8.75], 0.55, 'band', Z_LOW - 0.07, 60],
  [[-11.3, 4.65], 0.75, 'keyless', Z_LOW - 0.02, 10],
  [[-11.7, 2.75], 0.55, 'keyless', Z_LOW - 0.02, 70],
  [[-11.0, -1.45], 0.65, null, Z_PLATE + 0.18, 50],
  [[3.85, 11.95], 0.7, null, Z_RIM + 0.3, -15],
  [[12.3, -0.9], 0.6, null, Z_RIM + 0.42, 15],
  [[11.3, -5.8], 0.42, null, Z_RIM + 0.3, 20],
];

const AMPLITUDE = 2.4;            // the balance swings about 140 degrees either side of rest (estimate)
const SPIN = 20;                  // a push, radians a second, that takes the rotor round before it settles

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const shift = (pts, at) => pts.map(p => add(p, at));
const geo = (p, n, u) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
};

/** Points round a circle about `at` from angle a0 to a1 (degrees anticlockwise from +X), whichever way that runs. */
function arcA(r, a0, a1, at = [0, 0], step = 2.5) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG; out.push([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]); }
  return out;
}

/** An outline without the points that fall on top of the one before (where two runs meet). */
function tidy(pts, least = 0.02) {
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > least) out.push(p); }
  while (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= least) out.pop();
  return out;
}

/** A run of points with its corners cut twice over, the ends left where they are. */
function eased(pts, times = 2) {
  let p = pts;
  for (let k = 0; k < times; k++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

/** The outline of a bar that follows a run of points, `w` wide (one width, or one for each point), with round ends. */
function ribbon(pts, w, cap = 5) {
  const n = pts.length, left = [], right = [], dir = [];
  const half = i => (Array.isArray(w) ? w[i] : w) / 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dir.push(t);
    left.push([pts[i][0] - t[1] * half(i), pts[i][1] + t[0] * half(i)]);
    right.push([pts[i][0] + t[1] * half(i), pts[i][1] - t[0] * half(i)]);
  }
  const out = [...right];
  const round = (c, t, h) => {
    for (let k = 1; k < cap; k++) {
      const f = Math.PI * k / cap;
      out.push([c[0] + h * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + h * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]);
    }
  };
  round(pts[n - 1], dir[n - 1], half(n - 1));
  out.push(...left.reverse());
  round(pts[0], [-dir[0][0], -dir[0][1]], half(0));
  return out;
}

/** A flat face at height z filling an outline, with UVs in millimetres. */
const flat = (outline, z) => plate(outline, { z0: z - 0.02, z1: z, bevel: 0 }).top;
const hole = (at, r, n = 24) => ringPts(r, n, at[0], at[1]);
const flatDisc = (r, n, z, at = [0, 0]) => flat(hole(at, r, n), z);

/**
 * Part of a body of revolution about +Z: the closed section `loop` ([radius, z] points, anticlockwise with the
 * radius to the right) swept from angle a0 to a1 (radians from +X), with its two ends closed. `pick` chooses the
 * section's faces (by index of their first point) that go in `named`; the rest, and the ends, go in `rest`.
 */
function swept(loop, a0, a1, n, pick) {
  const out = { named: [[], [], []], rest: [[], [], []] };
  const at = (p, a) => [p[0] * Math.cos(a), p[0] * Math.sin(a), p[1]];
  loop.forEach((p, k) => {
    const q = loop[(k + 1) % loop.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nr = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l, to = pick(k) ? out.named : out.rest;
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
      const n0 = [nr * Math.cos(t0), nr * Math.sin(t0), nz], n1 = [nr * Math.cos(t1), nr * Math.sin(t1), nz];
      const A = at(p, t0), Bq = at(q, t0), C = at(q, t1), E = at(p, t1);
      const put = (v, nn) => { to[0].push(...v); to[1].push(...nn); to[2].push(v[0], v[1]); };
      const ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const facing = (uy * vz - uz * vy) * (n0[0] + n1[0]) + (uz * vx - ux * vz) * (n0[1] + n1[1]) + (ux * vy - uy * vx) * 2 * nz > 0;
      if (facing) { put(A, n0); put(Bq, n0); put(C, n1); put(A, n0); put(C, n1); put(E, n1); }
      else { put(A, n0); put(C, n1); put(Bq, n0); put(A, n0); put(E, n1); put(C, n1); }
    }
  });
  for (const [a, sign] of [[a0, -1], [a1, 1]]) {
    const way = (a1 > a0 ? 1 : -1) * sign, nn = [-Math.sin(a) * way, Math.cos(a) * way, 0], to = out.rest;
    for (let k = 1; k < loop.length - 1; k++) {
      const a3 = at(loop[0], a), b3 = at(loop[k], a), c3 = at(loop[k + 1], a);
      const ux = b3[0] - a3[0], uy = b3[1] - a3[1], uz = b3[2] - a3[2], vx = c3[0] - a3[0], vy = c3[1] - a3[1], vz = c3[2] - a3[2];
      const facing = (uy * vz - uz * vy) * nn[0] + (uz * vx - ux * vz) * nn[1] > 0;
      for (const v of facing ? [a3, b3, c3] : [a3, c3, b3]) { to[0].push(...v); to[1].push(...nn); to[2].push(v[0], v[1]); }
    }
  }
  return { named: geo(...out.named), rest: geo(...out.rest) };
}

/** A white canvas in millimetres from its centre, +Y up, with marks painted on it: a colour map for parts whose UVs are mm. */
function painted(paint, half, aniso, size = 4096, ground = '#ffffff', colour = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  x.fillStyle = ground; x.fillRect(-half, -half, 2 * half, 2 * half);
  paint(x);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half));
  t.offset.set(0.5, 0.5);
  return t;
}

// ------------------------------------------------------------------------------------------ the wordmark's letters
// JAEGER-LECOULTRE is cut in the maker's own roman capitals: sturdy stems, short bracketed serifs, the J, the L and
// the C taller than the rest. Only Jost is bundled with the page, so the ten letters it needs are drawn here as this
// model's own outlines, each in a box `w` wide and 1 tall, +Y up, with fills that may overlap.

const K = 0.23, H = 0.115, S = 0.075;   // thick stroke, thin stroke, serif thickness, in cap heights
const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
/** A bracketed serif across the end of a stem that spans x0..x1: at height y, growing up (dir 1) or down (-1). */
function serif(x, x0, x1, y, dir, l = 0.1, r = 0.1) {
  const b = 0.075;
  x.beginPath();
  x.moveTo(x0 - l, y); x.lineTo(x1 + r, y); x.lineTo(x1 + r, y + dir * S * 0.75);
  x.quadraticCurveTo(x1 + 0.012, y + dir * S, x1, y + dir * (S + b));
  x.lineTo(x0, y + dir * (S + b));
  x.quadraticCurveTo(x0 - 0.012, y + dir * S, x0 - l, y + dir * S * 0.75);
  x.closePath(); x.fill();
}
function stem(x, x0, t, { y0 = 0, y1 = 1, foot = [0.1, 0.1], head = [0.1, 0.1] } = {}) {
  box(x, x0, y0, x0 + t, y1);
  if (foot) serif(x, x0, x0 + t, y0, 1, foot[0], foot[1]);
  if (head) serif(x, x0, x0 + t, y1, -1, head[0], head[1]);
}
const diag = (x, xa, ya, xb, yb, t) => poly(x, [[xa - t / 2, ya], [xa + t / 2, ya], [xb + t / 2, yb], [xb - t / 2, yb]]);
/** A thin arm from x0 to x1 whose lower edge is at y, ending in an upright beak `len` long (dir 1 up, -1 down). */
function arm(x, x0, x1, y, dir, len) {
  box(x, Math.min(x0, x1), y, Math.max(x0, x1), y + H);
  const e = Math.sign(x1 - x0), base = dir > 0 ? y : y + H;
  x.beginPath();
  x.moveTo(x1, base); x.lineTo(x1, base + dir * len); x.lineTo(x1 - e * 0.06, base + dir * len);
  x.quadraticCurveTo(x1 - e * 0.07, base + dir * (H + 0.01), x1 - e * 0.18, base + dir * H);
  x.lineTo(x1 - e * 0.18, base);
  x.closePath(); x.fill();
}
function bowl(x, xs, xc, rx, yb, yt, t = K) {
  const cy = (yb + yt) / 2, ry = (yt - yb) / 2;
  x.beginPath();
  x.moveTo(xs, yt); x.lineTo(xc, yt); x.ellipse(xc, cy, rx, ry, 0, Math.PI / 2, -Math.PI / 2, true); x.lineTo(xs, yb); x.closePath();
  x.moveTo(xs, yt - H); x.lineTo(xc, yt - H); x.ellipse(xc, cy, rx - t, ry - H, 0, Math.PI / 2, -Math.PI / 2, true); x.lineTo(xs, yb + H); x.closePath();
  x.fill('evenodd');
}
/** An open round (C, G): the ring from angle a0 round by the left to a1, thick at the sides and thin top and bottom. */
function round(x, cx, rx, a0, a1) {
  x.beginPath();
  x.ellipse(cx, 0.5, rx, 0.515, 0, a0, a1, false);
  x.ellipse(cx, 0.5, rx - K, 0.515 - H, 0, a1, a0, true);
  x.closePath(); x.fill();
}
const X0 = 0.14;
const GLYPH = {
  A: { w: 1.14, draw(x) {
    diag(x, 0.17, 0, 0.515, 1, H); diag(x, 0.95, 0, 0.55, 1, K * 1.08);
    box(x, 0.27, 0.3, 0.82, 0.3 + H);
    serif(x, 0.17 - H / 2, 0.17 + H / 2, 0, 1, 0.12, 0.12); serif(x, 0.95 - K * 0.54, 0.95 + K * 0.54, 0, 1, 0.1, 0.1);
  } },
  C: { w: 1.06, draw(x) {
    round(x, 0.53, 0.5, 0.7, TAU - 0.72);
    poly(x, [[0.85, 0.985], [0.93, 0.985], [0.93, 0.66], [0.875, 0.7]]);
  } },
  E: { w: 0.94, draw(x) {
    stem(x, X0, K, { foot: [0.1, 0], head: [0.1, 0] });
    arm(x, X0 + K - 0.01, 0.85, 1 - H, -1, 0.24); arm(x, X0 + K - 0.01, 0.88, 0, 1, 0.28);
    box(x, X0 + K - 0.01, 0.5 - H / 2, 0.6, 0.5 + H / 2); poly(x, [[0.54, 0.36], [0.61, 0.36], [0.61, 0.64], [0.54, 0.64]]);
  } },
  G: { w: 1.12, draw(x) {
    round(x, 0.53, 0.5, 0.7, TAU - 0.95);
    poly(x, [[0.85, 0.985], [0.93, 0.985], [0.93, 0.66], [0.875, 0.7]]);
    box(x, 0.79, 0.05, 0.79 + K, 0.42); serif(x, 0.79, 0.79 + K, 0.45, -1, 0.11, 0.11);
  } },
  J: { w: 0.84, draw(x) {
    stem(x, 0.46, K, { y0: 0.27, foot: null });
    // the hook: the lower half of a ring, ending in a ball
    x.beginPath();
    x.ellipse(0.36, 0.27, 0.3, 0.29, 0, Math.PI, TAU, false);
    x.ellipse(0.36, 0.27, 0.1, 0.29 - H, 0, TAU, Math.PI, true);
    x.closePath(); x.fill();
    x.beginPath(); x.arc(0.14, 0.3, 0.1, 0, TAU); x.fill();
  } },
  L: { w: 0.94, draw(x) {
    stem(x, X0, K, { foot: [0.1, 0] });
    arm(x, X0 + K - 0.01, 0.88, 0, 1, 0.3);
  } },
  O: { w: 1.14, draw(x) {
    x.beginPath();
    x.ellipse(0.57, 0.5, 0.52, 0.515, 0, 0, TAU, false); x.closePath();
    x.ellipse(0.57, 0.5, 0.52 - K, 0.515 - H, 0, 0, TAU, false); x.closePath();
    x.fill('evenodd');
  } },
  R: { w: 1.1, draw(x) {
    stem(x, X0, K, { head: [0.1, 0] });
    bowl(x, X0 + K - 0.01, 0.52, 0.36, 0.47, 1);
    diag(x, 0.57, 0.5, 0.92, 0, K * 1.18); serif(x, 0.92 - K * 0.59, 0.92 + K * 0.59, 0, 1, 0, 0.1);
  } },
  T: { w: 1.02, draw(x) {
    stem(x, 0.51 - K / 2, K, { head: null });
    arm(x, 0.5, 0.97, 1 - H, -1, 0.26); arm(x, 0.52, 0.05, 1 - H, -1, 0.26);
  } },
  U: { w: 1.08, draw(x) {
    const l0 = X0, l1 = X0 + K, r1 = 0.94, r0 = r1 - H, yj = 0.38;
    stem(x, l0, K, { y0: yj, foot: null }); stem(x, r0, H, { y0: yj, foot: null });
    x.beginPath();
    x.moveTo(l0, yj); x.ellipse((l0 + r1) / 2, yj, (r1 - l0) / 2, yj + 0.012, 0, Math.PI, TAU, false);
    x.lineTo(r0, yj); x.ellipse((l1 + r0) / 2, yj, (r0 - l1) / 2, yj + 0.012 - H, 0, TAU, Math.PI, true);
    x.closePath(); x.fill();
  } },
  '-': { w: 0.62, draw(x) { box(x, 0.1, 0.36, 0.52, 0.36 + H * 1.3); } },
};

/**
 * The wordmark on its arc: letters standing on one baseline, the J, the L and the C taller, their widths squeezed
 * by one factor so that the first and last letters' middles fall at the measured angles. Then the flourish under it.
 */
function drawWordmark(x) {
  const tall = new Set([0, 7, 9]), chars = [...WORD.text];   // J, L, C
  const size = chars.map((_, i) => (tall.has(i) ? WORD.tall : WORD.cap));
  const wide = chars.map((ch, i) => GLYPH[ch].w * size[i]);
  const base = WORD.r - WORD.cap / 2;                         // the baseline's radius
  const span = (WORD.to - WORD.from) * DEG * base;            // between the middles of the first and last letters
  const natural = wide.reduce((s, w) => s + w, 0) - wide[0] / 2 - wide[wide.length - 1] / 2;
  const squeeze = span / natural;
  let s = -wide[0] / 2 * squeeze;
  chars.forEach((ch, i) => {
    const mid = s + wide[i] * squeeze / 2, deg = WORD.from + mid / base / DEG, a = (90 - deg) * DEG;
    x.save();
    x.translate(WORD.at[0] + base * Math.cos(a), WORD.at[1] + base * Math.sin(a));
    x.rotate(-deg * DEG);
    x.scale(size[i] * squeeze, size[i]);
    x.translate(-GLYPH[ch].w / 2, 0);
    GLYPH[ch].draw(x);
    x.restore();
    s += wide[i] * squeeze;
  });
  // the flourish: a line swelling in its middle, with a curl at each end
  const run = eased([[-5.78, 5.32], [-5.3, 5.5], [-4.0, 6.3], [-2.5, 7.05], [0, 7.55], [2.5, 7.3], [3.55, 6.97], [4.0, 6.78]], 3);
  const w = run.map((_, i) => 0.07 + 0.13 * Math.sin(Math.PI * i / (run.length - 1)));
  poly(x, ribbon(run, w, 3));
  x.lineWidth = 0.075; x.lineCap = 'round';
  x.beginPath(); x.ellipse(-6.02, 5.44, 0.27, 0.17, 0.5, 0.3, TAU - 0.9); x.stroke();
  x.beginPath(); x.ellipse(4.27, 6.88, 0.27, 0.16, 0.2, Math.PI + 0.4, Math.PI - 0.8 + TAU); x.stroke();
}

/** Everything engraved on the main bridge, in the gold that fills it. */
function drawLettering(x) {
  x.fillStyle = x.strokeStyle = `#${COL.gilt.toString(16).padStart(6, '0')}`;
  drawWordmark(x);
  arcLetters(x, JEWELS.text, JEWELS.r, JEWELS.deg, JEWELS.cap, { weight: 400, fit: JEWELS.fit });
  x.lineWidth = 0.06; x.lineJoin = 'miter';
  x.strokeRect(BOX.x0, BOX.y0, BOX.x1 - BOX.x0, BOX.y1 - BOX.y0);
  x.save(); x.translate((BOX.x0 + BOX.x1) / 2, (BOX.y0 + BOX.y1) / 2); letters(x, '899', BOX.cap, { weight: 400, tracking: 0.1 }); x.restore();
  x.save(); x.translate(SWISS.at[0], SWISS.at[1]); letters(x, 'SWISS', SWISS.cap, { weight: 500, tracking: 0.18 }); x.restore();
}

// ------------------------------------------------------------------------------------------ the outlines

/**
 * The main bridge, which carries the lettering: round the upper half, bitten where a wheel's teeth show at the upper
 * right, lobed round its screw at the left, cut round the balance's well below, and ending along a straight edge
 * right of the bearing. Where it runs under the rotor's hub its edge is in no picture.
 */
function mainBridge() {
  return tidy([
    [9.6, 1.15],
    ...arcA(10.0, 7, 41.8),
    ...eased([[7.3, 6.3], [6.6, 6.35], [6.0, 6.6], [5.65, 7.2], [5.55, 8.05]], 2),
    ...arcA(9.47, 55.5, 144),
    [-7.8, 5.0], [-8.05, 4.55],
    ...arcA(9.47, 152.5, 167.5),
    ...arcA(1.0, 100, 205, [-9.2, 1.3], 10),
    ...eased([[-9.95, -0.5], [-9.8, -2.2], [-9.5, -3.7], [-9.3, -4.3]], 1),
    [-8.2, -6.2], [-7.9, -6.3], [-3.75, -5.95],
    ...arcA(WELL_R, 170, 64, B, 3),
    ...arcA(2.4, 225.7, 128, W1, 6),
    [3.12, 1.1],
  ]);
}

/** The plain-grained bridge outside it at the upper right, a step lower, ending in a point near 12 o'clock. */
const arcBridge = () => tidy([...arcA(11.7, 6, 76), [1.9, 11.35], ...arcA(10.08, 69, 6)]);

/** The striped bridge at the lower right, over the train: lobed round the escape wheel's jewel. */
function rightBridge() {
  return tidy([
    [8.3, 0.35],
    ...eased([[8.3, 0.35], [8.35, -0.6], [7.9, -1.25], [7.0, -1.3], [6.6, -1.6], [6.2, -2.4], [5.9, -2.95], [5.75, -3.6]], 1).slice(1),
    ...arcA(1.05, 60, 285, ESC, 12),
    ...eased([[5.55, -6.3], [5.3, -7.3], [5.6, -7.95], [6.6, -7.5], [7.6, -7.7], [8.0, -8.72]], 1),
    ...arcA(11.7, -47.3, 1.7),
  ]);
}

/** The balance cock: a point at the left, widening to a round end over the balance, lobed round its screw. */
function cockOutline() {
  return tidy([
    [-7.25, -7.15], [-6.55, -7.93],
    ...arcA(0.95, 160, 320, [-5.6, -8.3], 12),
    [-2.3, -9.55], [0.3, -8.4],
    ...arcA(1.65, -112, 148, B, 8),
  ]);
}

/** The grained bridge at the lower left, a step lower, and the foot it is screwed down by. */
const lowBridge = () => tidy([[-9.45, -7.55], [-6.9, -7.7], [-4.9, -9.0], [-2.7, -10.25], ...arcA(12.1, 248.7, 218.6)]);
const lowFoot = () => roundPoly([[-10.6, -5.0], [-9.38, -4.34], [-8.28, -6.24], [-8.3, -6.7], [-10.2, -6.6]], 0.15, 3);

/** The opening in the mainplate for the balance, let out at the upper right for the escape wheel. */
function wellOutline(r = WELL_R - 0.05, r2 = 1.75) {
  const out = [], e = [ESC[0] - B[0], ESC[1] - B[1]];
  for (let i = 0; i < 120; i++) {
    const a = TAU * i / 120, c = Math.cos(a), s = Math.sin(a), along = c * e[0] + s * e[1], off = e[0] * e[0] + e[1] * e[1] - along * along;
    const reach = along > 0 && off < r2 * r2 ? Math.max(r, along + Math.sqrt(r2 * r2 - off)) : r;
    out.push([B[0] + reach * c, B[1] + reach * s]);
  }
  return out;
}

// the emblem, where it stands in the rotor
const emblem = () => shift(emblemOutline(EMBLEM_W, 8), [0, EMBLEM_Y]);

/**
 * One of the rotor's two windows (side 1 is the right one): under the rotor's arm, inside the rim, and round the
 * emblem's bar, stem and arm on its inner side.
 */
function rotorWindow(side) {
  const e = emblemOutline(EMBLEM_W, 8).slice(11, 24).map(p => [p[0], p[1] + EMBLEM_Y]);   // the arm's end, its upper edge, the stem, the bar's end
  const pts = [
    [3.3, -1.6, 0.25], [8.3, -2.95, 0.5],
    ...arcA(WINDOW_R, -23, -57).map((p, i) => [p[0], p[1], i ? 0 : 0.45]),
    ...e.map((p, i) => [p[0], p[1], i === 0 || i === 1 || i >= 10 ? 0.05 : 0]),
    [1.78, -3.2, 0.1], [3.0, -1.78, 0.2],
  ];
  return tidy(roundPoly(pts.map(p => [p[0] * side, p[1], p[2]]), 0, 4), 0.01);
}

/** The slot under the emblem, through which the movement shows. */
const rotorSlot = () => roundPoly([[-3.6, -8.52], [3.7, -8.52], [3.7, -9.02], [-3.6, -9.02]], 0.24, 5);

/** The rotor's striped plate: the round middle, an arm sloping down to each side, and the half disc inside the heavy rim. */
function rotorOutline() {
  const sh = Math.asin(0.55 / HUB_R) / DEG, end = Math.asin(1.65 / ROTOR_FLAT) / DEG;
  return tidy([...arcA(HUB_R, sh, 180 - sh, [0, 0], 4), [-10, -1.9], ...arcA(ROTOR_FLAT, 180 + end, 360 - end, [0, 0], 1.5), [10, -1.9]]);
}

/**
 * The rotor's Côtes de Genève as the eye reads them: each band shades from one edge to the other, and the cutter's
 * scratches cross it on a slant that turns over from band to band, so the plate reads as soft chevrons. Painted
 * darker over the ground (the canvas only multiplies here); `depth` 0..1 is how strongly.
 */
function paintWeave(x, depth) {
  const grey = v => { const n = Math.round(255 * v); return `rgb(${n},${n},${n})`; };
  const PITCH = 0.1, SLOPE = Math.tan(34 * DEG), R = ROTOR_HALF;
  x.save();
  x.globalCompositeOperation = 'multiply';
  for (let k = -6; k <= 6; k++) {
    const x0 = STRIPE_AT[0] + k * STRIPE, x1 = x0 + STRIPE, odd = ((k % 2) + 2) % 2;
    const g = x.createLinearGradient(x0, 0, x1, 0);
    const lo = 1 - depth * (odd ? 0.38 : 0.52), hi = 1 - depth * (odd ? 0 : 0.2);
    g.addColorStop(0, grey(odd ? lo : hi)); g.addColorStop(1, grey(odd ? hi : lo));
    x.fillStyle = g; x.fillRect(x0, -R, STRIPE, 2 * R);
    x.save();
    x.beginPath(); x.rect(x0, -R, STRIPE, 2 * R); x.clip();
    x.strokeStyle = grey(1 - depth * 0.3); x.lineWidth = PITCH * 0.42; x.lineCap = 'butt';
    const rise = STRIPE * SLOPE * (odd ? 1 : -1), step = PITCH * Math.hypot(1, SLOPE);
    x.beginPath();
    for (let y = -R - Math.abs(rise); y < R + Math.abs(rise); y += step) { x.moveTo(x0, y); x.lineTo(x1, y + rise); }
    x.stroke();
    x.restore();
    // the ridge between two bands
    x.fillStyle = grey(1 - depth * 0.35); x.fillRect(x0 - 0.03, -R, 0.06, 2 * R);
  }
  x.restore();
}

/** The frosted lines on the rotor: round both windows and the slot, round the emblem, and down the middle of its stem. */
function paintRotor(x, ink, weave = 0) {
  if (weave) paintWeave(x, weave);
  x.strokeStyle = ink; x.lineJoin = 'round'; x.lineCap = 'butt';
  const trace = (pts, w) => { x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.stroke(); };
  // a line drawn along an opening's edge loses its outer half to the opening and a little more to the bevel
  for (const side of [1, -1]) trace(rotorWindow(side), 2 * LINE + 0.14);
  trace(rotorSlot(), 2 * LINE + 0.14);
  trace(emblem(), LINE);
  x.lineWidth = LINE * 0.8;
  x.beginPath(); x.moveTo(0, EMBLEM_Y + 2.1); x.lineTo(0, EMBLEM_Y - 2.25); x.stroke();
}

// ---------------------------------------------------------------------------------------------- the build

/** How many triangles a group holds, how far from its axis it reaches and how near the glass it comes. */
function measure(group, frame) {
  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  let triangles = 0, reach = 0, low = Infinity, high = -Infinity;
  frame.updateWorldMatrix(true, true);
  inv.copy(frame.matrixWorld).invert();
  group.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      reach = Math.max(reach, Math.hypot(v.x, v.y)); low = Math.min(low, v.z); high = Math.max(high, v.z);
    }
  });
  return { triangles, reach, low, high };
}

/** The tallest thing under the rotor's plate and under its heavy rim (the bearing's middle apart), in `frame`. */
function clearance(parts, frame) {
  const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(frame.matrixWorld).invert();
  let plateZ = -Infinity, rimZ = -Infinity;
  for (const part of parts) part.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      const r = Math.hypot(v.x, v.y);
      if (r < HUB_BORE) continue;
      if (r < ROTOR_FLAT - 0.06) plateZ = Math.max(plateZ, v.z); else if (r < ROTOR_R + 0.05) rimZ = Math.max(rimZ, v.z);
    }
  });
  return { plateZ, rimZ };
}

export async function buildMovement({ M, F: WF, renderer, frozen, report }) {
  const warn = line => report.warnings.push(`movement: ${line}`);
  await Promise.all([400, 500].map(w => document.fonts.load(`${w} 40px Jost`).catch(() => null)));
  if (!document.fonts.check('400 40px Jost')) warn('Jost is not loaded, the lettering fell back to another face');

  const F = makeFinishes(M);
  const aniso = M.maxAniso || renderer.capabilities.getMaxAnisotropy();
  const group = new THREE.Group();
  group.name = 'Calibre 899';
  // everything is built as the picture shows it and turned to face the back
  const mv = new THREE.Group();
  mv.name = 'movement, as seen from behind';
  mv.rotation.set(0, Math.PI, 0);
  group.add(mv);

  // ---- the materials
  const lettering = painted(drawLettering, D.movementR, aniso);
  const band = { width: STRIPE, angle: 90 * DEG, centre: STRIPE_AT };
  // rhodium bridges, the lettering cut into them and filled with gold
  const stripes = F.stripes({ ...band, dish: 0.32, tone: 0.2, color: 0xe3e2df, roughness: 0.3, map: lettering, engrave: 0.04 });
  const perlage = F.perlage({ pitch: 1.05, color: 0xd2d3d6 });
  const rimSatin = new THREE.MeshPhysicalMaterial({ color: 0xb9bbbf, metalness: 1, roughness: 0.45 });
  const brushed = F.brushed({ angle: 55 * DEG, color: 0xd4d5d8 });                 // the lower bridges at the upper right and left
  const lowGrain = F.grain({ color: 0xd0d1d4, fine: 0.05 });                       // the lower left bridge, grained about the centre
  const frost = new THREE.MeshPhysicalMaterial({ color: 0xa4a6aa, metalness: 1, roughness: 0.62 });   // keyless works
  const floor = F.grain({ color: 0x8f9195, centre: B, roughness: 0.4 });           // the well's floor, darker
  const steel = F.brushed({ angle: 20 * DEG, color: 0xdfe0e3, roughness: 0.24 });
  const wheelSteel = F.grain({ ownCentre: true, color: 0xb9bbbf, roughness: 0.32 });
  const sunSteel = F.sunburst({ rays: 700, color: 0xcdcfd2, roughness: 0.3 });     // the bearing's middle
  const snail = F.snail({ centre: BARREL, color: 0xa7a9ad, arms: 10, twist: 0.3 });
  const gilt = F.grain({ ownCentre: true, color: 0xd8ad72, roughness: 0.32 });     // the train wheel and the balance: yellower than the rotor
  const giltEdge = new THREE.MeshPhysicalMaterial({ color: 0xd8ad72, metalness: 1, roughness: 0.16 });
  const silicon = new THREE.MeshPhysicalMaterial({ color: 0x6b5a8c, metalness: 0.45, roughness: 0.28 });   // escape wheel and fork: violet
  const ruby = F.ruby.clone();
  ruby.color.set(0x8a4458); ruby.emissive.set(0x2c0e18); ruby.emissiveIntensity = 0.3;   // the pictures show the stones a dull purple-red
  // the rotor: pink gold, striped in line with the bridges
  // The frosted lines are paler than the gold round them, which engraving cannot be (ink only darkens). So the
  // metal is given the lines' pale tone, and the map tints everything else back down to the rotor's pink gold; a
  // second map makes the lines matt.
  const pale = new THREE.Color(0xfbe9dc), tint = new THREE.Color(COL.pinkGold);
  tint.setRGB(tint.r / pale.r, tint.g / pale.g, tint.b / pale.b);
  const rotorLines = painted(x => paintRotor(x, '#ffffff', 1), ROTOR_HALF, aniso, 4096, `#${tint.getHexString()}`);
  const rotorMatt = painted(x => paintRotor(x, '#ffffff'), ROTOR_HALF, aniso, 2048, '#6e6e6e', false);
  const rotorStripes = F.stripes({ ...band, dish: 0.22, tone: 0.16, color: pale.getHex(), roughness: 0.74, map: rotorLines, tint: true });
  rotorStripes.roughnessMap = rotorMatt;
  const rotorRim = F.sunburst({ rays: 1500, color: COL.pinkGold, roughness: 0.56 });   // the heavy rim's slope, brushed outward

  const still = {};
  const mats = {
    stripes, perlage, rimSatin, brushed, lowGrain, frost, floor, steel, wheelSteel, sunSteel, snail, gilt, giltEdge, silicon, ruby,
    polished: F.polished, pink: WF.pinkGold, shadow: WF.shadow, dark: M.dark,
  };
  const to = (key, ...geos) => { (still[key] ||= []).push(...geos); };
  const put = (part, top, edge = 'polished') => { to(top, part.top); to(edge, part.edge); return part; };
  const fix = (at, r, z1, deg, z0 = z1 - 0.35) => { const s = screw(at, r, z0, z1, deg, { slot: 0.13 }); to('polished', s.head); to('shadow', s.slot); };
  const pin = (at, r, z1, z0 = z1 - 0.3) => { const p = plate(hole(at, r, 20), { z0, z1, bevel: Math.min(0.06, r * 0.3) }); to('polished', domed(p.top, at, r, 0.35), p.edge); };
  const bores = name => SCREWS.filter(s => s[2] === name).map(([at, r]) => hole(at, r + 0.09, 32));
  // a wheel standing still: its grain turns about its own middle
  const wheelAt = (at, opts, top, edge = 'polished') => {
    const w = wheel(opts);
    w.top.translate(at[0], at[1], 0); w.edge.translate(at[0], at[1], 0);
    to(top, centred(w.top, at)); to(edge, w.edge);
  };
  const discAt = (at, r, z0, z1, top, bevel = 0.04) => { const p = plate(hole(at, r, 40), { z0, z1, bevel }); to(top, centred(p.top, at)); to('polished', p.edge); };

  // ---- the dark body, the mainplate with its perlage, its plain rim, and the floor of the well
  {
    const body = new THREE.CylinderGeometry(EDGE - 0.03, EDGE - 0.03, Z_FLOOR - 0.02 - Z_BODY, 96);
    body.rotateX(Math.PI / 2);
    body.translate(0, 0, (Z_FLOOR - 0.02 + Z_BODY) / 2);
    to('dark', body);
    put(plate(ringPts(12.25, 160), { holes: [wellOutline(), hole(BARREL, BARREL_R + 0.1, 96)], z0: Z_FLOOR - 0.05, z1: Z_PLATE, bevel: 0.05 }), 'perlage');
    put(plate(ringPts(EDGE, 180), { holes: [ringPts(12.1, 160)], z0: Z_FLOOR - 0.05, z1: Z_RIM, bevel: 0.03 }), 'rimSatin');
    to('floor', flat(wellOutline(WELL_R + 0.1, 1.9), Z_FLOOR));
    to('dark', flatDisc(BARREL_R + 0.3, 72, Z_FLOOR, BARREL));
    // holes in the plate: the big one under the lower right bridge's tip, and two threaded ones in the rim
    to('shadow', flatDisc(0.85, 28, Z_PLATE + 0.012, [6.9, -9.5]), flatDisc(0.4, 20, Z_RIM + 0.012, [12.3, -3.2]), flatDisc(0.4, 20, Z_RIM + 0.012, [11.9, -4.8]));
    to('polished', plate(hole([6.9, -9.5], 0.98, 32), { holes: [hole([6.9, -9.5], 0.84, 28)], z0: Z_PLATE - 0.1, z1: Z_PLATE + 0.02, bevel: 0, holeBevel: 0.05 }).edge);
    // the small polished plate at the right edge, with its screw and two pins
    put(plate(roundPoly([[11.78, 0.3], [12.85, 0.3], [12.95, -2.3], [11.78, -2.3]], 0.2, 4), { z0: Z_RIM - 0.05, z1: Z_RIM + 0.4, bevel: 0.06 }), 'steel');
    pin([12.3, -0.15], 0.22, Z_RIM + 0.44); pin([12.3, -1.7], 0.22, Z_RIM + 0.44);
  }

  // ---- the barrel under the main bridge: its drum and the fine teeth that show beyond the bridge at the top
  {
    const teeth = plate(shift(gearOutline(BARREL_R, 132, 0.34), BARREL), { holes: [hole(BARREL, BARREL_R - 0.7, 96)], z0: Z_FACE - 0.95, z1: Z_FACE - 0.5, bevel: 0 });
    const drum = plate(hole(BARREL, BARREL_R - 0.6, 96), { z0: Z_FACE - 1.4, z1: Z_FACE - 0.45, bevel: 0.05 });
    to('wheelSteel', centred(teeth.top, BARREL)); to('snail', drum.top); to('polished', teeth.edge, drum.edge);
  }

  // ---- the wheels that show: the winding train right of the bearing and in the bridge's bite, the gilt train wheel
  wheelAt([4.5, 5.7], { r: 2.42, teeth: 60, depth: 0.2, spokes: 0, z0: Z_FACE - 0.42, z1: Z_FACE - 0.33 }, 'wheelSteel');
  wheelAt([6.4, 2.2], { r: 1.85, teeth: 44, depth: 0.2, spokes: 0, z0: Z_FACE - 0.44, z1: Z_FACE - 0.34 }, 'wheelSteel');
  wheelAt(FOURTH, { r: 3.05, teeth: 80, depth: 0.17, spokes: 4, spokeW: 0.4, hub: 0.6, rim: 0.4, z0: Z_FACE - 0.7, z1: Z_FACE - 0.6 }, 'gilt', 'giltEdge');
  discAt([7.5, -0.3], 0.85, Z_PLATE - 0.1, Z_FACE - 0.08, 'wheelSteel', 0.07);   // a grained post in the same opening
  to('shadow', flat(roundPoly([[2.6, 1.0], [8.2, 1.0], [8.2, -1.2], [6.9, -1.25], [5.9, -2.9], [3.2, -2.6]], 0.3, 3), Z_PLATE + 0.012));

  // ---- the main bridge, with what is set in it
  {
    const click = [8.2, 2.85], stone = [-4.4, -4.4], dome = [-3.3, -2.6];
    put(plate(mainBridge(), {
      holes: [...RUBIES.map(([at, r]) => hole(at, r + 0.02, 32)), ...bores('main'), hole(click, 0.62, 28), hole(stone, 0.3, 20), hole(dome, 0.8, 32)],
      z0: Z_FACE - 0.3, z1: Z_FACE, bevel: 0.08, holeBevel: 0.1,
    }), 'stripes');
    for (const [at, r] of RUBIES) {
      const j = jewel(at, r, Z_FACE - 0.1, { segs: 28 });
      to('ruby', j.stone); to('polished', j.pivot);
    }
    // the click showing in its round hole, a clear stone in a sink, a polished dome, and two polished pins
    to('shadow', flatDisc(0.66, 24, Z_FACE - 0.29, click));
    put(plate([[7.75, 2.75], [8.3, 2.95], [8.35, 2.62], [8.05, 2.6], [8.0, 2.45], [7.7, 2.5]], { z0: Z_FACE - 0.4, z1: Z_FACE - 0.2, bevel: 0.03 }), 'steel');
    pin(stone, 0.26, Z_FACE - 0.12); pin(dome, 0.76, Z_FACE - 0.04, Z_FACE - 0.3);
    pin([-6.75, 2.6], 0.27, Z_FACE + 0.03); pin([-6.6, 0.1], 0.27, Z_FACE + 0.03);
  }

  // ---- the other bridges
  put(plate(arcBridge(), { holes: bores('arc'), z0: Z_PLATE - 0.05, z1: Z_LOW, bevel: 0.06, holeBevel: 0.06 }), 'brushed');
  put(plate(ribbon([[11.55, 3.0], [11.3, 4.2], [10.75, 5.4]], [0.2, 0.16, 0.1]), { z0: Z_LOW - 0.02, z1: Z_LOW + 0.08, bevel: 0.02 }), 'steel');   // a spring finger on it
  put(plate(rightBridge(), { holes: [hole(ESC, 0.47, 28), ...bores('right')], z0: Z_FACE - 0.3, z1: Z_FACE, bevel: 0.11, holeBevel: 0.1 }), 'stripes');
  { const j = jewel(ESC, 0.45, Z_FACE - 0.1, { segs: 28 }); to('ruby', j.stone); to('polished', j.pivot); }
  put(plate(cockOutline(), { holes: [hole(B, 0.62, 32), ...bores('cock')], z0: Z_FACE - 0.38, z1: Z_FACE, bevel: 0.09, holeBevel: 0.08 }), 'stripes');
  put(plate(lowBridge(), { z0: Z_PLATE - 0.05, z1: Z_LOW, bevel: 0.07 }), 'lowGrain');
  put(plate(lowFoot(), { holes: bores('foot'), z0: Z_PLATE - 0.05, z1: Z_LOW, bevel: 0.05, holeBevel: 0.06 }), 'lowGrain');
  pin([-7.6, -8.2], 0.25, Z_LOW + 0.03); pin([-4.4, -10.2], 0.25, Z_LOW + 0.03);
  // upper left: the blade over the barrel's teeth, the band outside it, and the frosted plate over the keyless works
  put(plate(tidy([...arcA(11.45, 121.5, 146), ...arcA(9.62, 146, 127), [-6.05, 9.85]]), { holes: bores('blade'), z0: Z_FACE - 0.44, z1: Z_LOW + 0.15, bevel: 0.05, holeBevel: 0.06 }), 'brushed');
  put(plate(tidy([...arcA(12.7, 125, 145), ...arcA(11.5, 145, 125)]), { holes: bores('band'), z0: Z_PLATE - 0.05, z1: Z_LOW - 0.05, bevel: 0.05, holeBevel: 0.06 }), 'brushed');
  pin([-7.35, 9.55], 0.22, Z_LOW - 0.02); pin([-9.05, 7.95], 0.22, Z_LOW - 0.02);
  put(plate(tidy([...arcA(12.6, 148, 178), ...arcA(9.62, 178, 170), ...arcA(1.15, 185, 85, [-9.2, 1.3], 12), ...arcA(9.62, 166, 148)]), {
    holes: [hole([-8.6, 3.5], 0.5, 24), ...bores('keyless')], z0: Z_PLATE - 0.05, z1: Z_LOW, bevel: 0.04, holeBevel: 0.05,
  }), 'frost');
  to('shadow', flatDisc(0.56, 24, Z_PLATE + 0.012, [-8.6, 3.5]));
  pin([-11.9, 1.9], 0.3, Z_LOW + 0.02);
  for (const [at, r, , z1, deg] of SCREWS) fix(at, r, z1, deg);

  // ---- over the balance: the stud carrier, the shock setting's gold chaton, its spring and the cap jewel
  {
    const z0 = Z_FACE - 0.02, top = Z_FACE + 0.1, studAt = [2.6, -8.65];
    put(plate(hole(B, 1.32, 48), { holes: [hole(B, 0.97, 36)], z0, z1: top, bevel: 0.04 }), 'steel');
    const dir = [studAt[0] - B[0], studAt[1] - B[1]], l = Math.hypot(dir[0], dir[1]);
    put(plate(ribbon([add(B, [dir[0] / l * 1.2, dir[1] / l * 1.2]), studAt], [0.75, 0.8], 6), { holes: [hole(studAt, 0.36, 20)], z0: Z_FACE - 0.5, z1: top - 0.02, bevel: 0.04, holeBevel: 0.03 }), 'steel');
    fix(studAt, 0.32, top + 0.02, 65, Z_FACE - 0.4);
    pin(add(studAt, [-0.75, -0.2]), 0.14, top - 0.02, Z_FACE - 0.6);   // the stud itself, holding the spring's outer end
    put(plate(hole(B, 0.95, 40), { holes: [hole(B, 0.55, 28)], z0, z1: top + 0.06, bevel: 0.07 }), 'giltEdge', 'giltEdge');
    const lyre = [];
    for (let i = 0; i < 64; i++) { const a = TAU * i / 64, r = 0.5 + 0.2 * Math.cos(2 * (a - 0.6)); lyre.push(add(B, [r * Math.cos(a), r * Math.sin(a)])); }
    put(plate(lyre, { holes: [hole(B, 0.33, 20)], z0: top - 0.1, z1: top + 0.08, bevel: 0.03, holeBevel: 0.02 }), 'giltEdge', 'giltEdge');
    const j = jewel(B, 0.4, top + 0.09, { segs: 24 });
    to('ruby', j.stone); to('polished', j.pivot);
    // the pallet fork's small cock, with its jewel
    put(plate(ribbon([[3.0, -6.2], [3.9, -7.0], [4.5, -7.9]], [0.75, 0.55, 0.6], 5), { holes: [hole(FORK, 0.2, 16)], z0: Z_PLATE - 0.05, z1: Z_BALANCE - 0.32, bevel: 0.04, holeBevel: 0.03 }), 'steel');
    to('ruby', jewel(FORK, 0.19, Z_BALANCE - 0.33, { pivot: false, segs: 16 }).stone);
  }

  // ---- the middle of the rotor's bearing, which three screws hold to the bridge: it stays while the rotor turns
  {
    const at = [[-0.6, 0.5], [0.65, 0.42], [0, -0.72]];
    const core = plate(ringPts(1.75, 64), { holes: [...at.map(p => hole(p, 0.5, 24)), ringPts(0.2, 16)], z0: Z_FACE - 0.05, z1: Z_TOP - 0.12, bevel: 0.06, holeBevel: 0.03 });
    put(core, 'sunSteel');
    to('wheelSteel', centred(flat(ringPts(HUB_BORE - 0.02, 64), Z_TOP - 0.3), [0, 0]));
    for (let k = 0; k < 9; k++) {
      const a = (17 + 40 * k) * DEG, ball = new THREE.SphereGeometry(0.12, 12, 8);
      ball.translate(1.94 * Math.cos(a), 1.94 * Math.sin(a), Z_TOP - 0.3);
      to('polished', ball);
    }
    at.forEach((p, k) => fix(p, 0.43, Z_TOP, [12, 100, 62][k], Z_FACE + 0.3));
    to('ruby', jewel([0, 0], 0.2, Z_TOP - 0.16, { pivot: false, segs: 16 }).stone);
  }

  // ---- the still meshes
  const fixed = new THREE.Group();
  fixed.name = 'plates and bridges';
  for (const [key, list] of Object.entries(still)) if (list.length) fixed.add(mesh(merge(list.map(loose)), mats[key], `movement-${key}`));
  mv.add(fixed);

  // ---- the balance: a free-sprung wheel with one bar across it and four gold weights inside its rim
  const balance = new THREE.Group();
  balance.name = 'balance';
  balance.position.set(B[0], B[1], 0);
  {
    const phase = 100 * DEG, z1 = Z_BALANCE, z0 = z1 - 0.25;
    const rim = plate(ringPts(BAL_R, 96), { holes: crossings(0.55, BAL_R - 0.3, 2, 0.45, { phase, steps: 44 }), z0, z1, bevel: 0.05 });
    const tops = [centred(rim.top, [0, 0])], edges = [rim.edge];
    for (let k = 0; k < 4; k++) {
      // a weight: a block against the inside of the rim, with the head of its screw toward the staff
      const a = phase + (45 + 90 * k) * DEG, c = Math.cos(a), s = Math.sin(a);
      const blk = plate([[-0.3, -0.24], [0.02, -0.24], [0.02, 0.24], [-0.3, 0.24], [-0.3, 0.09], [-0.52, 0.09], [-0.52, -0.09], [-0.3, -0.09]]
        .map(p => [(BAL_R - 0.27 + p[0]) * c - p[1] * s, (BAL_R - 0.27 + p[0]) * s + p[1] * c]), { z0: z0 + 0.02, z1: z1 + 0.04, bevel: 0.03 });
      edges.push(blk.top, blk.edge);
    }
    const staff = plate(ringPts(0.3, 20), { z0, z1: z1 + 0.2, bevel: 0.04 });
    edges.push(staff.top, staff.edge);
    balance.add(mesh(tops[0], gilt, 'balance wheel'), mesh(merge(edges.map(loose)), giltEdge, 'balance-edges'));
  }
  const spring = hairspring({ r0: 0.42, r1: 1.95, turns: 11, width: 0.04, height: 0.1, z: Z_BALANCE + 0.05, segs: 40 });
  spring.position.set(B[0], B[1], 0);
  mv.add(balance, spring);

  // ---- the escapement: the silicon escape wheel and the pallet fork, low in the well
  const escape = new THREE.Group(), fork = new THREE.Group();
  escape.name = 'escape wheel'; fork.name = 'pallet fork';
  escape.position.set(ESC[0], ESC[1], 0); fork.position.set(FORK[0], FORK[1], 0);
  {
    const z1 = Z_BALANCE - 0.42;
    const w = wheel({ r: 1.4, teeth: 20, depth: 0.42, club: true, rim: 0.12, hub: 0.3, spokes: 4, spokeW: 0.16, z0: z1 - 0.1, z1, bevel: 0.01 });
    escape.add(mesh(merge([w.top, w.edge]), silicon, 'escape wheel'));
    // the fork, pointing at the balance staff, its two pallets reaching toward the escape wheel
    const toB = Math.atan2(B[1] - FORK[1], B[0] - FORK[0]), toE = Math.atan2(ESC[1] - FORK[1], ESC[0] - FORK[0]);
    const at = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
    const pieces = [
      plate(ribbon([[0, 0], at(toB, 1.25)], [0.4, 0.22], 4), { z0: z1 - 0.12, z1: z1 - 0.02, bevel: 0.01 }),
      plate(ribbon([at(toE - 0.95, 1.15), [0, 0], at(toE + 0.95, 1.15)], [0.2, 0.42, 0.2], 4), { z0: z1 - 0.12, z1: z1 - 0.02, bevel: 0.01 }),
      plate(ribbon([at(toB - 0.2, 1.2), at(toB - 0.16, 1.55)], 0.1, 3), { z0: z1 - 0.12, z1: z1 - 0.02, bevel: 0 }),
      plate(ribbon([at(toB + 0.2, 1.2), at(toB + 0.16, 1.55)], 0.1, 3), { z0: z1 - 0.12, z1: z1 - 0.02, bevel: 0 }),
    ];
    fork.add(mesh(merge(pieces.flatMap(p => [p.top, p.edge])), silicon, 'pallet fork'));
  }
  mv.add(escape, fork);

  // ---- the winding's reduction wheel in its opening: a steel wheel with a plain grained cap over a wider one
  const winder = new THREE.Group();
  winder.name = 'winding wheel';
  winder.position.set(W1[0], W1[1], 0);
  {
    const low = wheel({ r: 2.1, teeth: 48, depth: 0.2, spokes: 0, z0: Z_FACE - 0.6, z1: Z_FACE - 0.48 });
    const up = wheel({ r: 1.55, teeth: 32, depth: 0.24, spokes: 0, z0: Z_FACE - 0.5, z1: Z_FACE - 0.22 });
    const cap = plate(ringPts(1.05, 48), { z0: Z_FACE - 0.3, z1: Z_FACE - 0.1, bevel: 0.05 });
    winder.add(
      mesh(centred(merge([low.top, up.top, cap.top]), [0, 0]), wheelSteel, 'winding wheel'),
      mesh(merge([low.edge, up.edge, cap.edge]), F.polished, 'winding wheel-edges'),
    );
  }
  mv.add(winder);

  // ---- the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  {
    const body = plate(rotorOutline(), { holes: [rotorWindow(1), rotorWindow(-1), rotorSlot(), ringPts(HUB_BORE, 72)], z0: ROTOR_Z0, z1: ROTOR_Z1, bevel: 0.07, holeBevel: 0.07 });
    // the heavy rim: thick where it meets the plate, sloping away to a polished bevel at its edge, and hanging
    // below the plate behind
    const rim = swept([
      [ROTOR_FLAT - 0.06, WEIGHT_Z0], [ROTOR_R, WEIGHT_Z0], [ROTOR_R, ROTOR_Z0 - 0.12], [ROTOR_R - 0.24, ROTOR_Z0 + 0.06], [ROTOR_FLAT + 0.04, ROTOR_Z1 + 0.04], [ROTOR_FLAT - 0.06, ROTOR_Z1 - 0.01],
    ], (180 + ROTOR_END) * DEG, (360 - ROTOR_END) * DEG, 150, k => k === 3);
    // the round middle: a polished ring, crowned, with the bearing's steel outer race inside it
    const hub = plate(ringPts(HUB_R, 96), { holes: [ringPts(HUB_BORE, 72)], z0: ROTOR_Z0, z1: Z_TOP - 0.1, bevel: 0.14 });
    const race = plate(ringPts(HUB_BORE + 0.02, 72), { holes: [ringPts(2.12, 64)], z0: ROTOR_Z0, z1: Z_TOP - 0.14, bevel: 0.02, holeBevel: 0.05 });
    rotor.add(
      mesh(body.top, rotorStripes, 'rotor'),
      mesh(rim.named, rotorRim, 'rotor-rim'),
      mesh(merge([body.edge, rim.rest, domed(hub.top, [0, 0], HUB_R, 0.25), hub.edge]), WF.pinkGold, 'rotor-polished'),
      mesh(merge([race.top, race.edge]), F.polished, 'rotor bearing'),
    );
  }
  mv.add(rotor);

  // ---- the checks
  group.updateWorldMatrix(true, true);
  const size = measure(group, group);
  // in the group's own frame the glass is toward -z: `low` is the face nearest it
  if (size.reach > D.movementR + 1e-4) warn(`reaches ${size.reach.toFixed(3)} mm from the axis, outside movementR ${D.movementR}`);
  if (size.low < D.rotorZ - 1e-4) warn(`comes down to z ${size.low.toFixed(3)}, lower than rotorZ ${D.rotorZ}`);
  // the rotor goes all the way round: nothing it passes over may stand as high as its underside
  const gap = clearance([fixed, balance, spring, escape, fork, winder], mv);
  if (gap.plateZ > ROTOR_Z0 - 0.02) warn(`something under the rotor stands ${gap.plateZ.toFixed(3)} high, and its plate passes at ${ROTOR_Z0.toFixed(3)}`);
  if (gap.rimZ > WEIGHT_Z0 - 0.01) warn(`something under the rotor's rim stands ${gap.rimZ.toFixed(3)} high, and the rim passes at ${WEIGHT_Z0.toFixed(3)}`);
  report.movement = {
    triangles: Math.round(size.triangles), reach: +size.reach.toFixed(3), lowestZ: +size.low.toFixed(3), highestZ: +size.high.toFixed(3),
    bridgeZ: -Z_FACE, rotorR: ROTOR_R, rotorSpan: 180 - 2 * ROTOR_END, balance: B, stripe: STRIPE,
    underRotor: +gap.plateZ.toFixed(3), underRim: +gap.rimZ.toFixed(3), spin: SPIN,
    lettering: [WORD.text, JEWELS.text, '899', 'SWISS'],
  };

  // ---- the motion
  // The rotor is built hanging toward 6 o'clock as the press picture has it, its stripes in line with the bridges':
  // that is the pose when the time is frozen, and where the swing settles in a back view with 12 up.
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 30, drag: 1.6, rotor, clear: 238, bare: [] });
  const tick = (date, dt, camera) => {
    // the escapement keeps the clock's time: 4 Hz, the escape wheel let through half a tooth a beat
    const b = beat(date, 4);
    balance.rotation.z = AMPLITUDE * b.swing;
    spring.userData.wind(AMPLITUDE * b.swing);
    escape.rotation.z = -((b.beats % 40) - 1 + b.step) * TAU / 40;
    fork.rotation.z = (b.beats % 2 ? 1 : -1) * 0.1 * (2 * b.step - 1);
    // the rotor hangs toward whatever is down on the screen, and turns the winding wheel as it goes
    const a = hang.step(dt, camera, mv, frozen);
    rotor.rotation.z = a;
    winder.rotation.z = -1.6 * a;
  };
  /** Push the rotor (radians a second), to see what it covers. */
  const spin = (v = SPIN) => { if (!frozen) hang.kick(v); };
  const dispose = () => { lettering.dispose(); rotorLines.dispose(); rotorMatt.dispose(); };

  return { group, tick, spin, dispose, moving: { balance, hairspring: spring, rotor, winder, escape, fork } };
}
