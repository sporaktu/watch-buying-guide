// Three hands and the cap, solid 18 ct yellow gold, no lume (none on the maker's picture of -0017).
// Widths and hub radii were read from the maker's front picture (45.61 px to the mm).
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const BEAT = 8;                 // steps a second, 28,800 an hour
const BEVEL = 0.04, DROP = 0.018;
const SLOPE = 0.23;             // fall of each roof face, about 13 degrees: one side lit, the other dark
const STEP = 0.5;               // cuts along a blade, so the lens can bend it
// Thicknesses leave air between the hands inside the heights of dims.js.
const HOUR_T = 0.18, MIN_T = 0.16, SEC_T = 0.13;

// NOT IN DIMS: the batons taper, and are wider than hourW 0.81 and minuteW 0.62. Full widths.
const HOUR = { tailEnd: 1.33, hub: 1.17, tip: 0.87 };
const MIN = { tailEnd: 1.18, hub: 1.02, tip: 0.76 };
// NOT IN DIMS: seconds needle width at the hub and tip, and its counterweight tail.
const SEC = { hub: 0.40, tip: 0.16, tail0: 0.45, tail1: 0.48 };
// NOT IN DIMS: the seconds hub (hubR 0.83 measures 0.76), the collars under it, and the small stepped cap.
const SEC_HUB = 0.76, HOUR_COLLAR = 1.03, MIN_COLLAR = 0.9, CAP_R = 0.2, PIN_R = 0.12, POST_R = 0.45;

/**
 * A hand with a lengthwise ridge at z1. `pts` is [y, full width] from tail to tip. Each long side is one
 * plane, falling from the ridge; the ends are square; a hairline bevel runs round the edge.
 */
function roofed(pts, z0, z1, warn) {
  const ys = [pts[0][0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1][0], b = pts[i][0], n = Math.ceil((b - a) / STEP);
    for (let k = 1; k <= n; k++) ys.push(a + (b - a) * k / n);
  }
  const half = y => {
    let i = 1;
    while (i < pts.length - 1 && y > pts[i][0]) i++;
    const [a, wa] = pts[i - 1], [b, wb] = pts[i];
    return (wa + (wb - wa) * (y - a) / (b - a)) / 2;
  };
  const first = ys[0], last = ys[ys.length - 1], n = ys.length;
  const clamp = y => Math.min(last - BEVEL, Math.max(first + BEVEL, y));
  const roofZ = x => z1 - SLOPE * Math.abs(x);
  const out = (x, y) => [x, y, roofZ(x) - DROP];
  const inn = (x, y) => [x, y, roofZ(x)];
  const low = p => [p[0], p[1], z0];

  // the edge and the inner edge, anticlockwise from above: right side, tip, left side, tail
  const O = [], I = [];
  for (const y of ys) { O.push(out(half(y), y)); I.push(inn(half(clamp(y)) - BEVEL, clamp(y))); }
  O.push(out(0, last)); I.push(inn(0, last - BEVEL));
  for (const y of [...ys].reverse()) { O.push(out(-half(y), y)); I.push(inn(-half(clamp(y)) + BEVEL, clamp(y))); }
  O.push(out(0, first)); I.push(inn(0, first + BEVEL));
  if (O.some(p => p[2] < z0)) warn(`a roof with its ridge at ${z1} falls below its underside`);

  const P = [];
  const quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < O.length; i++) {
    const j = (i + 1) % O.length;
    quad(low(O[i]), low(O[j]), O[j], O[i]);
    quad(O[i], O[j], I[j], I[i]);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = clamp(ys[i]), b = clamp(ys[i + 1]);
    const wa = half(a) - BEVEL, wb = half(b) - BEVEL;
    quad(inn(0, a), inn(wa, a), inn(wb, b), inn(0, b));
    quad(inn(-wa, a), inn(0, a), inn(0, b), inn(-wb, b));
    const u = half(ys[i]), v = half(ys[i + 1]);
    quad([-u, ys[i], z0], [-v, ys[i + 1], z0], [v, ys[i + 1], z0], [u, ys[i], z0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
  g.computeVertexNormals();
  return g;
}

/** A closed round disc with chamfered edges, top and bottom. */
function disc(r, z0, z1, c = 0.035, segs = 48) {
  return lathe([
    [[0, z0], [r - c, z0]], [[r - c, z0], [r, z0 + c]], [[r, z0 + c], [r, z1 - c]],
    [[r, z1 - c], [r - c, z1]], [[r - c, z1], [0, z1]],
  ], { segs });
}

const join = list => merge(list.map(g => (g.index ? g.toNonIndexed() : g)));

export function buildHands({ F, report }) {
  const warn = text => (report.warnings ||= []).push(`hands: ${text}`);
  const group = new THREE.Group();
  const mesh = (geo, mat, name, to = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;   // the key lamp draws their shadow on the dial
    to.add(m);
    return m;
  };
  const hand = name => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };

  const hourZ0 = D.hourZ - HOUR_T, minZ0 = D.minuteZ - MIN_T, secZ0 = D.secondsZ - SEC_T;
  const h = hand('hour'), m = hand('minute'), s = hand('seconds');
  mesh(roofed([[-D.hourTail, HOUR.tailEnd], [0, HOUR.hub], [D.hourLen, HOUR.tip]], hourZ0, D.hourZ, warn),
    F.goldHand, 'hour hand', h);
  mesh(roofed([[-D.minuteTail, MIN.tailEnd], [0, MIN.hub], [D.minuteLen, MIN.tip]], minZ0, D.minuteZ, warn),
    F.goldHand, 'minute hand', m);

  // the seconds hand's hub and the stepped cap turn with it
  const hubTop = D.secondsZ + 0.025, capStep = hubTop + 0.07;
  mesh(join([
    roofed([[-D.secondsTail, SEC.tail1], [-0.9, SEC.tail0], [0, SEC.hub], [D.secondsLen, SEC.tip]], secZ0, D.secondsZ, warn),
    disc(SEC_HUB, secZ0 - 0.02, hubTop),
    disc(CAP_R, hubTop - 0.02, capStep, 0.03, 32),
    lathe([
      [[PIN_R, capStep - 0.02], [PIN_R, D.capZ - 0.03]], [[PIN_R, D.capZ - 0.03], [PIN_R - 0.03, D.capZ]],
      [[PIN_R - 0.03, D.capZ], [0.05, D.capZ]], [[0.05, D.capZ], [0, D.capZ - 0.03]],
    ], { segs: 32 }),
  ]), F.goldHand, 'seconds hand and cap', s);

  // round, so they stand still: the two collars and the post that closes the view between the hands
  const hourCollarTop = D.hourZ + 0.02, minCollarTop = D.minuteZ + 0.02;
  mesh(join([
    disc(HOUR_COLLAR, hourZ0 - 0.015, hourCollarTop),
    disc(MIN_COLLAR, minZ0 - 0.015, minCollarTop),
    lathe([[[POST_R, D.dialZ - 0.05], [POST_R, secZ0]]], { segs: 32 }),
  ]), F.gold, 'hand collars and post');

  if (minZ0 <= 7.3) warn(`the minute hand's underside is at ${minZ0.toFixed(3)}, under 7.3`);
  if (minZ0 - D.hourZ < 0.03 || secZ0 - D.minuteZ < 0.03 || minZ0 - 0.015 <= hourCollarTop || secZ0 - 0.02 <= minCollarTop) {
    warn(`the stack is out of order at z ${[D.hourZ, D.minuteZ, D.secondsZ].join(', ')}`);
  }
  if (D.capZ >= 7.9) warn(`the seconds hand and cap reach ${D.capZ}`);

  const step = x => Math.floor(x * BEAT + 1e-6) / BEAT;
  const tick = date => {
    const sec = step(date.getSeconds() + date.getMilliseconds() / 1000);
    const min = date.getMinutes() + sec / 60;
    const hr = date.getHours() % 12 + min / 60;
    h.rotation.z = -hr * 30 * DEG;
    m.rotation.z = -min * 6 * DEG;
    s.rotation.z = -sec * 6 * DEG;
    const r4 = x => Math.round(x * 1e4) / 1e4;
    report.hands = { hour: r4(hr * 30), minute: r4(min * 6), seconds: r4(sec * 6) };
  };

  return { group, tick, hands: { hour: h, minute: m, second: s } };
}
