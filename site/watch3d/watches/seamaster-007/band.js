// The mesh (Milanese) bracelet as numbers: where every coil of wire lies, the two halves, the free end tucked under the
// 12 o'clock half, and the clasp's frame. Pure maths (no three.js, no canvas), so it loads in node and the loop is
// checked before a wire is drawn. bracelet.js (mesh, end bars, eyelets) and clasp.js both build from solveBand().
//
// The mesh is a chain of coils: each coil is a flattened spiral of wire that runs across the band, and turns into its
// neighbours. A coil is rigid, so one coil is one link of kit/loop.js, 1.22 mm long; coils of even and odd number are half
// a turn apart, which is why the ovals of neighbouring columns stand half a step apart.
//
// The clasp folds: the 12 o'clock half ends in a bar held between the clasp's arms, while the long 6 o'clock half runs in
// under the cover, is held by an eyelet, and its free end lies against the wrist, inside the folding blade. So the 6
// o'clock half reaches the clasp nearer the wrist than the other, and the two halves are solved one by one.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { checkBand } from '../../kit/knuckle.js';
import { D, WEAVE, CLASP, EYELETS } from './dims.js';

const BAR = 2.8;          // [R] from the spring bar's axis to the end bar's outer edge, where the mesh starts
const HEAD0 = -30 * DEG;  // [E] how far the end bars lean down on the wrist

/** Written figures, mm. [R] read off pictures, see the research file; the eyelets, being round, gave the true pitch. */
export const BAND = {
  pitch: 1.22,             // [R] coil to coil: 2.44 between ovals of one column
  segments: 46,            // [E] coils of the 12 o'clock half from its end bar to the clasp's flat part
  segmentsLong: 45,        // [E] the same for the 6 o'clock half
  head: 8.5,               // [R] the flat part: from the last bending coil to the middle of the clasp
  headLong: 7.1,           // set so that the 6 o'clock half meets the clasp `step` nearer the wrist
  step: 1.9,               // [R] how much nearer
  pin0: [D.springBarY + BAR * Math.cos(HEAD0), D.springBarZ + BAR * Math.sin(HEAD0)],
  heading0: HEAD0,
  maxTurn: 9 * DEG,        // [R] coils turn freely; the tightest bend in the clasp photographs is about this per coil
  widthLug: 19.7,          // [R] end bar and mesh between the lugs
  widthClasp: 17,          // [P]
  taperLength: 52, taperOffset: 0, taperLinear: 1,   // [R] an even taper from the lugs to the clasp
  tailCoils: 27,           // [R] coils of the free end that lie inside the 12 o'clock half (about 32 mm, 13 cells counted)
  tailGap: 4.55,           // [E] from the outer mesh's middle to the free end's: two half meshes, the blade and air
  peak: 0.24, spread: 0.28, second: 0.35, peak2: 0.8, spread2: 0.14, base: 0.4,  // [E] the drape: it hangs deep enough that
                           // the eyelet under the clasp lies below the middle of the largest wrist (230 round) it is worn on
};
/** The name the loop check looks for. */
export const BRACELET = BAND;

export const bandWidth = (s, o = BAND) => widthAt(s, o);

const solveHalf = (o, segments, head) => solveLoop({ ...o, segments, head }, { pin0: o.pin0 });

/** The free end's middle line: from the 6 o'clock half's flat part, inward under the clasp's bar, then alongside the 12
 *  o'clock half at tailGap. Returns coils like coilsOf()'s, evenly spaced. All in the watch's own (y, z). */
function tailCoils(A, B, o) {
  const pts = [], zA = A.seam[1], zB = B.seam[1];
  pts.push([-o.headLong, zB]);
  for (let y = -o.headLong + 1; y <= -5; y += 1) pts.push([y, zB]);
  // eased step inward between y = -5 and y = +5
  for (let k = 1; k <= 20; k++) { const t = k / 20, e = t * t * (3 - 2 * t); pts.push([-5 + 10 * t, zB + (zA + o.tailGap - zB) * e]); }
  // then the 12 o'clock half's inner side, walking back from the clasp
  for (let k = A.pins.length - 1; k > 4; k--) {
    const h = A.heading[Math.min(k, A.heading.length - 1)], hh = k < A.heading.length ? (h + A.heading[k - 1]) / 2 : A.headHeading;
    const p = [A.pins[k][0] + Math.sin(hh) * o.tailGap, A.pins[k][1] - Math.cos(hh) * o.tailGap];
    if (p[0] > 5.4) pts.push(p);
  }
  // sample at the pitch
  const out = []; let need = o.pitch / 2, last = pts[0];
  for (let i = 1; i < pts.length; i++) {
    let a = last, b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (d >= need) {
      const t = need / d, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      out.push(p); a = p; d = Math.hypot(b[0] - a[0], b[1] - a[1]); need = o.pitch;
    }
    need -= d; last = b;
  }
  return out;
}

/**
 * Every coil of the bracelet, in the watch's frame: [{ y, z, heading, width, odd, half, s, eyelet }].
 *   y, z      the coil's middle; heading  direction along the band away from the lug, in the (y, z) plane, radians
 *   width     the band's full width there; odd  which of the two phases
 *   half      '12', '6' (outer mesh) or 'tail' (the 6 o'clock half's free end inside)
 *   s         mm along the mesh from its end bar; eyelet  the offset in coils (-1, 0, 1) from an eyelet's middle, or null
 */
export function coilsOf(S) {
  const { A, B, o } = S, out = [], p = o.pitch;
  const eye = (n) => { const first = Math.round(EYELETS.first / p), k = Math.round((n - first) / EYELETS.every), d = n - first - k * EYELETS.every;
    return k >= 0 && k < EYELETS.count && Math.abs(d) <= 1 ? d : null; };
  const half = (L, name, sign, flat) => {
    let n = 0;
    for (let k = 0; k < L.opts.segments; k++, n++) {
      const a = L.pins[k], b = L.pins[k + 1], s = (n + 0.5) * p;
      out.push({ y: sign * (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, heading: sign > 0 ? L.heading[k] : Math.PI - L.heading[k], width: bandWidth(s, o), odd: n % 2 === 1, half: name, s, eyelet: name === '6' ? eye(n) : null });
    }
    const last = L.pins[L.pins.length - 1];
    for (let k = 0; k < flat; k++, n++) {
      const s = (n + 0.5) * p;
      out.push({ y: sign * (last[0] - (k + 0.5) * p), z: last[1], heading: sign > 0 ? Math.PI : 0, width: bandWidth(s, o), odd: n % 2 === 1, half: name, s, eyelet: name === '6' ? eye(n) : null });
    }
    return n;
  };
  half(A, '12', 1, S.flatA);
  let n = half(B, '6', -1, 0);
  const T = S.tail;
  T.forEach((q, i) => {
    const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)], s = (n + 0.5) * p;
    out.push({ y: q[0], z: q[1], heading: Math.atan2(b[1] - a[1], b[0] - a[0]), width: bandWidth(s, o), odd: n % 2 === 1, half: 'tail', s, eyelet: eye(n) });
    n++;
  });
  return out;
}

/** Side profile of one coil's ground faces for checkBand: a flat slab, in the coil's own (along, up) frame. */
const SLAB = [[-0.85, -WEAVE.half], [0.85, -WEAVE.half], [0.85, WEAVE.half], [-0.85, WEAVE.half]];

/** Solve both halves and check them. Returns { A, B, tail, o, clasp, failures, summary }; A and B are kit/loop.js's
 *  solutions of the 12 and the 6 o'clock half, both with y positive; clasp = { zA, zB } the heights of the two meshes. */
export function solveBand(o = BAND) {
  const A = solveHalf(o, o.segments, o.head), B = solveHalf(o, o.segmentsLong, o.headLong);
  const failures = [...checkLoop(A).map(f => `12 o'clock half: ${f}`), ...checkLoop(B).map(f => `6 o'clock half: ${f}`)];
  const zA = A.seam[1], zB = B.seam[1];
  if (Math.abs(zB - zA - o.step) > 0.06) failures.push(`the 6 o'clock half meets the clasp ${(zB - zA).toFixed(2)} nearer the wrist, not ${o.step}`);
  if (o.widthLug > D.lugGap - 0.2) failures.push('the end bar is wider than the gap between the lugs');
  if (o.widthClasp > 2 * CLASP.armIn - 0.3) failures.push('the mesh is wider than the space between the clasp\'s arms');
  for (const [name, L] of [['12', A], ['6', B]]) {
    L.pins.forEach((q, k) => { if (q[1] + WEAVE.half > D.backZ && q[0] - WEAVE.half < D.caseEndR) failures.push(`coil ${k} of the ${name} o'clock half sits inside the case`); });
    // the mesh must not touch the lugs' lower tips
    if (q0(L) < D.lugTipY - 0.6) failures.push(`the ${name} o'clock mesh starts inside the lugs`);
  }
  const at = A.s[A.opts.segments];
  if (bandWidth(at, o) > o.widthClasp + 0.05) failures.push('the taper is not spent before the clasp');
  const flatA = Math.max(0, Math.floor((o.head - CLASP.barY1) / o.pitch + 0.35));
  const tail = tailCoils(A, B, o).slice(0, Math.ceil((o.headLong + 5) / o.pitch) + o.tailCoils);
  const S = { A, B, tail, flatA, o, clasp: { zA, zB }, failures };
  // smoothness of the outer face, coil by coil, on the placed slabs
  for (const [name, L] of [['12', A], ['6', B]]) {
    const place = (k) => { const a = L.pins[k], b = L.pins[k + 1], h = L.heading[k], c = Math.cos(h), s = Math.sin(h), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return SLAB.map(([u, v]) => [m[0] + u * c - v * s, m[1] + u * s + v * c]); };
    const all = [...Array(L.opts.segments).keys()].map(place);
    const r = checkBand(L, { outer: all.filter((_, k) => k % 2 === 0), centre: all.filter((_, k) => k % 2 === 1), thickness: 2 * WEAVE.half });
    S[`smooth${name}`] = { ripple: r.ripple.worst, step: r.step, mismatch: r.mismatch };
    failures.push(...r.failures.map(f => `${name} o'clock half: ${f}`));
  }
  S.summary = {
    failures,
    pin0: o.pin0.map(v => +v.toFixed(3)),
    seam: A.seam.map(v => +v.toFixed(4)), seamLong: B.seam.map(v => +v.toFixed(4)),
    pins: o.segments + o.segmentsLong + 2,
    links: o.segments + o.segmentsLong,
    coils: coilsOf(S).length,
    length: +(A.length + B.length).toFixed(1),
    maxTurnDeg: +(Math.max(...A.turns, ...B.turns.map(Math.abs), ...A.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(at, o).toFixed(2),
    lastPin: A.pins[o.segments].map(v => +v.toFixed(3)),
    widest: +Math.max(...A.pins.map(q => q[0])).toFixed(2),
    smooth: { 12: S.smooth12, 6: S.smooth6 },
  };
  return S;
}
const q0 = (L) => L.pins[0][0] + WEAVE.half * Math.sin(Math.abs(L.heading[0]));
