// The Overseas's two supplied straps as numbers: the loop a closed strap makes, where its two pieces run along it, how
// wide and thick they are, and where holes, keepers and the folding clasp sit. Pure maths (no three.js, no canvas), so
// node can check it. strap.js and strapclasp.js both build from solveStrap(look), which is how they meet.
//
// The loop is the steel bracelet's: same first point, same first heading, same wrist, same length, solved with the kit's
// chain solver at a 1 mm pitch. u runs along it from the 12 o'clock screw point (0) round to the 6 o'clock one (2 half).
// h is the height off it, away from the wrist. A strap's inside face lies at h = -DOWN all along, its outside at
// -DOWN + thickness, so at the case it is exactly as deep as a link.
//   short piece  u = START + s, s from its face against the 12 o'clock lugs to the hinge bar at uP
//   long piece   u = 2 half - START - s, from the 6 o'clock lugs under the cover's cross, over the hinge bar, and on
//                along the outside of the short piece, through both keepers, to its tip
// Each piece also has a tab, s from -TAB.len to 0, in the lug's slot.
// Sources: [R] read off the maker's flat pictures of the straps, each scaled by its own 23.2 at the lug end; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';
import { BAND, solveBand } from './band.js';

const RUBBER = {
  // half widths are read from the centre line (tab and holes) to the outer edge that nothing overlaps
  widths: [[0, 23.2], [9.7, 21.8], [18.1, 20.6], [26.5, 19.4], [34.9, 18.4], [43.3, 17.5], [49, 17.3], [89, 17.4], [92, 17.0], [95.4, 16.3], [98.8, 15.1], [102.1, 13.6], [105.5, 11.7], [108.9, 9.2], [111, 7.7]], // [R]
  lenLong: 111,                        // [R]
  thickLug: 3.45, thickEnd: 2.4,        // [E] brief
  holes: 8, hole0: 46.8, holePitch: 6.34, holeR: 0.91, pinHole: 4, // [R]; the hole in use [E]
  keepers: [9.2, 17.6], keeperW: 5.9, keeperT: 1.2,                 // [R] back from the hinge bar; thickness [E]
  corner: 0.12, tipCorner: 0.9,
};
const LEATHER = {
  widths: [[0, 23.2], [12.2, 22.2], [22.4, 21.2], [32.6, 20.4], [42.8, 19.6], [55, 18.6], [60, 18.5], [90, 18.4], [95.7, 18.1], [99.8, 17.6], [103.8, 16.7], [107.9, 15.2], [112, 13.0], [116, 10.5], [119, 8.0]], // [R]
  lenLong: 119,                        // [R]
  thickLug: 3.45, thickEnd: 2.2,        // [E] brief
  holes: 7, hole0: 53.5, holePitch: 7.0, holeR: 0.87, pinHole: 2,   // [R]; the hole in use [E]
  keepers: [11.6, 21.4], keeperW: 7, keeperT: 1.1,                  // [R], [E]
  corner: 0.7, tipCorner: 1.2,
};
export const SPECS = { rubber: RUBBER, leather: LEATHER };

export const COMMON = {
  start: 0.95,          // the face stands 0.06 off the lug's end face
  lean: 6 * DEG,        // and leans like it: the lug's face looks -50 deg, the strap leaves at -56
  down: BAND.thicknessDown,
  tabW: BAND.tabW, tabLen: BAND.tabBack + 0.8, tabFall: 0.45, tabDown: 1.05, // the bracelet's first tab, 0.15 shorter
  thinTo: 48,           // [E] full thickness for the first 8, then thinning to here
  gap: 0.12,            // [E] air between the short piece and the long one lying on it
  barAhead: 1.9,        // [R] from the hole in use to the straight edge of the cover's cross
  hinge: 6.8,           // [R] from that edge back to the hinge bar and the push-buttons
  frameEnd: 8.2,        // [R] and to the end of the cover's legs
  frameAir: 0.25,       // between strap and leg, each side
  leg: 1.35,            // [R] width of a leg
  armLen: 8.6,          // [R] the single arm, beyond the edge
};
// The slot's floor in the case (case.js SLOT_FLOOR, which is not exported): [|y|, z]
const SLOT_FLOOR = [[21.75, 4.0], [21.62, 3.45], [20.75, 3.0], [20.1, 2.2], [19.8, 1.1], [D.slotBackY, 0]];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
/** Through the points of a table without corners (monotone cubic). */
function curve(T) {
  const n = T.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    const v = clamp(x, T[0][0], T[n - 1][0]); let i = 0; while (i < n - 2 && v > T[i + 1][0]) i++;
    const w = T[i + 1][0] - T[i][0], t = (v - T[i][0]) / w, a = t * t * (3 - 2 * t), b = t * t * t;
    return T[i][1] * (1 - a) + T[i + 1][1] * a + w * (m[i] * (b - 2 * t * t + t) + m[i + 1] * (b - t * t));
  };
}

/**
 * Solve one strap. `over` replaces figures of its spec or of COMMON (for the checks). Returns
 *   at(u, h) -> [y, z];  frame(u) -> { y, z, ty, tz, ny, nz }
 *   half, uP (hinge bar), uBar (the cross's straight edge), uHole, uTip
 *   width(s), thick(s), top(s) (h of the outside before any lift), lift(u) (how far the long piece is raised)
 *   short / long: { len, uOf(s) };  holes [s ...];  keepers [{ u, w, t, fixed, x, h0, h1 }] inner half width and heights
 */
export function solveStrap(look = 'rubber', over = {}) {
  const o = { ...COMMON, ...(SPECS[look] || RUBBER), ...over };
  if (!(o.pinHole >= 0 && o.pinHole < o.holes)) throw new Error('the clasp is pinned through a hole that is not there');
  const band = solveBand().L;
  const total = band.length, N = Math.floor(total - BAND.head + 0.5);
  const L = solveLoop({ ...BAND, pitch: 1, segments: N, head: total - N, ...(over.loop || {}), ...(over.heading0 ? { heading0: over.heading0 } : {}) }, { pin0: band.pins[0] });
  const half = L.length, mids = L.heading.map((h, k) => (k ? (L.heading[k - 1] + h) / 2 : h));
  mids.push((L.heading[N - 1] - Math.PI) / 2);
  const frame = (u) => {
    const flip = u > half, v = flip ? 2 * half - u : u;
    let y, z, th;
    if (v <= 0) { th = over.heading0 ?? BAND.heading0; y = L.pins[0][0] + v * Math.cos(th); z = L.pins[0][1] + v * Math.sin(th); }
    else if (v >= N) { y = L.pins[N][0] - (v - N); z = L.pins[N][1]; th = mids[N] + (-Math.PI - mids[N]) * clamp((v - N) / 1); }
    else { const k = Math.floor(v), f = v - k, a = L.pins[k], b = L.pins[k + 1]; y = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; th = mids[k] + (mids[k + 1] - mids[k]) * f; }
    const c = Math.cos(th), s = Math.sin(th);
    return flip ? { y: -y, z, ty: c, tz: -s, ny: s, nz: c } : { y, z, ty: c, tz: s, ny: -s, nz: c };
  };
  const at = (u, h) => { const p = frame(u); return [p.y + p.ny * h, p.z + p.nz * h]; };
  const w0 = curve(o.widths);
  const thick = (s) => o.thickLug + (o.thickEnd - o.thickLug) * smooth((s - 8) / (o.thinTo - 8));
  const top = (s) => -o.down + thick(s) - (s < 0 ? o.tabFall * (s / o.tabLen) ** 2 : 0);

  const holes = Array.from({ length: o.holes }, (_, i) => o.hole0 + i * o.holePitch);
  const uLong = (s) => 2 * half - o.start - s, uShort = (s) => o.start + s;
  const uHole = uLong(holes[o.pinHole]), uBar = uHole + o.barAhead, uP = uBar - o.hinge, uTip = uLong(o.lenLong);
  const lenShort = uP - o.start;
  // the long piece climbs under the cover and is level on the short piece by the hinge bar
  const lift = (u) => (thick(Math.min(u - o.start, lenShort)) + o.gap) * (1 - smooth((u - uP - 0.8) / (uBar + 3.2 - uP - 0.8)));
  const width = (s) => w0(s);
  const keepers = o.keepers.map((back, i) => {
    const u = uP - back, sL = 2 * half - o.start - u;
    return { u, w: o.keeperW, t: o.keeperT, fixed: i === 0, x: Math.max(width(u - o.start), width(sL)) / 2 + 0.2, h0: -o.down - 0.12, h1: lift(u) + top(sL) + 0.15 };
  });
  return { look, o, L, half, frame, at, width, thick, top, lift, holes, keepers, uHole, uBar, uP, uTip, lenShort,
    frameIn: Math.max(width(holes[o.pinHole] - 6), width(holes[o.pinHole] + 8)) / 2 + o.frameAir,
    short: { len: lenShort, uOf: uShort }, long: { len: o.lenLong, uOf: uLong }, bandLength: band.length };
}

/** Everything that must hold, for one look. Returns { failures, summary }. */
export function checkStrap(look = 'rubber', over = {}) {
  const S = solveStrap(look, over), { o, half, at, lift, top, thick, uP, uBar, uTip, holes, keepers } = S, bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  bad.push(...checkLoop(S.L));
  need(Math.abs(half - S.bandLength) < 0.05, `the loop is ${(2 * half).toFixed(1)} long, the bracelet ${(2 * S.bandLength).toFixed(1)}`);
  // the lug
  const c = at(o.start, top(0)), off = Math.hypot(c[0] - D.lugY, c[1] - D.lugTipTop);
  need(off < 0.12, `the outside starts ${off.toFixed(2)} from the lug's top edge`);
  need(Math.abs(S.width(0) - BAND.widthLug) < 0.05, `the end is ${S.width(0).toFixed(2)} wide, the lugs ${BAND.widthLug}`);
  need(o.tabW <= D.slotW - 0.08, `the tab (${o.tabW}) touches the slot's side walls (${D.slotW})`);
  let clear = 9;
  for (let i = 0; i <= 10; i++) {   // the tab's end face against the slot's floor
    const h = -o.tabDown + (top(-o.tabLen) + o.tabDown) * i / 10, [y, z] = at(o.start - o.tabLen, h);
    for (let k = 1; k < SLOT_FLOOR.length; k++) {
      const [a, b] = [SLOT_FLOOR[k - 1], SLOT_FLOOR[k]];
      if (z <= a[1] && z >= b[1]) clear = Math.min(clear, y - (b[0] + (a[0] - b[0]) * (z - b[1]) / (a[1] - b[1])));
    }
  }
  need(clear > 0.04, `the tab runs ${(-clear).toFixed(2)} into the slot's floor`);
  // case back and the strap itself
  let back = 99, own = 9, bend = 99;
  for (let u = o.start; u <= 2 * half - o.start; u += 0.5) {
    const s = Math.min(u, 2 * half - u) - o.start;
    if (s < 30) for (const h of [-o.down - 0.5 * (s < 4), top(s)]) {   // to the back's ring, 18.6 in radius, from its face to the mid-case
      const [y, z] = at(u, h); back = Math.min(back, Math.hypot(Math.max(0, Math.abs(y) - 18.6), Math.max(0, D.backZ - z, z)));
    }
    const a = S.frame(u - 0.5), b = S.frame(u + 0.5), turn = Math.abs(Math.atan2(a.ty * b.tz - a.tz * b.ty, a.ty * b.ty + a.tz * b.tz));
    if (turn > 1e-6) bend = Math.min(bend, 1 / turn);
    if (u >= uTip && u <= uP) own = Math.min(own, lift(u) - thick(u - o.start));
  }
  need(back > 0.25, `the strap comes within ${back.toFixed(2)} of the case back`);
  need(own > 0.05, `the long piece lies ${(-own).toFixed(2)} inside the short one`);
  need(bend > 3 * o.down, `the strap bends to a radius of ${bend.toFixed(1)}`);
  // holes, keepers, clasp
  need(holes[holes.length - 1] < o.lenLong - 14, 'the last hole is in the tip');
  need(holes[0] > 40, 'the first hole is in the thick part');
  need(Math.abs(uBar - half) < 12, `the clasp sits ${(uBar - half).toFixed(1)} from the bottom of the wrist`);
  const tilt = Math.abs(Math.asin(S.frame(uP / 2 + (uBar + o.armLen) / 2).tz)) / DEG;
  need(tilt < 15, `the clasp is tipped ${tilt.toFixed(0)} deg under the wrist`);
  keepers.forEach((k, i) => need(uTip < k.u - k.w / 2 - 1.5, `the tip does not pass through keeper ${i + 1}`));
  need(keepers[0].u + keepers[0].w / 2 < uBar - o.frameEnd - 0.2, 'the fixed keeper touches the cover');
  need(keepers[1].u + keepers[1].w / 2 < keepers[0].u - keepers[0].w / 2 - 0.2, 'the keepers touch');
  need(uTip > 12, 'the tip reaches the lugs');
  const n = (v) => +v.toFixed(2);
  return { failures: bad, solved: S, summary: { look, failures: bad, loop: n(2 * half), shortPiece: n(S.lenShort), longPiece: o.lenLong, hinge: n(uP), cross: n(uBar), bottom: n(half), tip: n(uTip), tabClear: n(clear), backClear: n(back), lapClear: n(own), minBend: n(bend), clipTiltDeg: n(tilt), overlap: n(uP - uTip) } };
}
