// Tudor's hybrid strap, black leather on rubber (Black Bay Pro, M79470-0003 and -0006), as numbers: the loop the closed strap makes, where its
// two pieces run on it, how wide and thick they are, and where the clasp, the keepers, the holes and the stitches sit. Pure maths, loads in node.
// hybrid-strap.js builds from it, and hands folding-clasp.js its line.
//
// A watch hands over a `size` (watches/black-bay-pro-opaline/strapsize.js):
//   D { lugGap, wallR (the case wall between the lugs), backR, backEdgeR, backZ }, lugTop(y), lugUnder(y), own('hybrid', 'HYBRID', {...}), part(make)
//
// u mm runs along the loop from the 12 o'clock bar (0) under the wrist (half) to the 6 o'clock bar (2 half); h off that line, away from the wrist.
//   long piece   u = s, from the 12 o'clock bar through the clasp and over the short piece's end, through both keepers, to its tip
//   short piece  u = 2 half - s, from the 6 o'clock bar to the clasp's hinge. It carries the keepers and the clasp
// The clasp's own measure is a = u - uClasp, 0 at the lettered bar's lower edge (folding-clasp.js).
//
// Marks: [R] measured: front = M79470-0003.png (19.1 px a mm), band = m79470-0003_bracelet-or-strap-closed.png (28.4), flat = tudor_gallery-06.jpg, the
// whole open strap (4.86 on the original). The short piece reads 52 from bar to clasp on two of them. [E] estimate: nothing published gives a thickness.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { CLASP } from './folding-clasp.js';

export default (size) => {
  const { D, lugTop, lugUnder, own } = size;
  const HYBRID = own('hybrid', 'HYBRID', {
    pitch: 1, segments: 69, head: 14, heading0: -40 * DEG,     // [E] half = 83: a loop for a 193 mm wrist, the one the site shows
    bar: [21.2, 0.9], barR: 0.9,           // [E] the spring bar
    reach: 2.45,                           // [R] front: the straight end stands this far inside the bar, 18.4 from the middle; ours 18.8, clear of the wall
    widths: [[0, 19.4], [3, 19.3], [10, 18.6], [20, 17.6], [28, 16.4], [36, 15.95], [200, 15.9]],     // [R] front, both halves
    ledge: 0.85,                           // [R] band: the rubber shows this wide beside the leather...
    step: 0.35, skin: 0.95,                // [E] ...and this much lower; the leather's thickness
    down: 1.6,                             // [E] the inside face under the line
    thickBar: 3.4, thickLug: 3.9, thickEnd: 2.4, padRise: 5, padFlat: 10, padEnd: 42, crown: [0.3, 0.08],      // [E] padded behind the lugs
    clasp: 62,                             // [R] front and flat: the bar's lower edge is this far from the 6 o'clock bar
    lap: 0.15,                             // [E] air between the pieces
    ramp: [-43, -27.5],                    // [E] a where the long piece climbs over the blades
    tip: 38,                               // [E] a of the tip. Tudor's piece is 122 long and would end inside the keepers on this loop; ours is 142
    tail: 16, tailHalf: 5.0, tailR: 1.6,   // [R] flat, band: it narrows over this length to this half width
    keepers: [[18.5, 25.3], [25.5, 32.25]], keeperHalf: 10.35, keeperT: 1.5,     // [R] band: from, to; half their width; [E] thickness
    holes: [10.6, -12.7, -18.5, -24.3], holeR: 0.75,        // [R] band: 5.83 apart, 1.5 across. Seven in all; the three under the clasp are left out
    stitch: { inset: 2.05, pitch: 3.0, len: 2.75, r: 0.27, from: 1.5, inner: 3.6, innerA: [-24.3, 10.4] },   // [R] band and front
  });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
  /** Through the points of a table without corners (monotone cubic). */
  const curve = (T) => {
    const n = T.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return (x) => {
      const v = clamp(x, T[0][0], T[n - 1][0]); let i = 0; while (i < n - 2 && v > T[i + 1][0]) i++;
      const w = T[i + 1][0] - T[i][0], t = (v - T[i][0]) / w, a = t * t * (3 - 2 * t), b = t * t * t;
      return T[i][1] * (1 - a) + T[i + 1][1] * a + w * (m[i] * (b - 2 * t * t + t) + m[i + 1] * (b - t * t));
    };
  };

  /** Solve the strap. o may carry changed figures, to see the check fail. */
  function solveHybrid(o = HYBRID) {
    const L = solveLoop({ pitch: o.pitch, segments: o.segments, head: o.head, heading0: o.heading0, peak: 0.8, spread: 0.5, second: 0, base: 0.6, widthLug: 19, widthClasp: 16, taperLength: 50 }, { pin0: o.bar });
    const N = o.segments, half = L.length, mids = L.heading.map((h, k) => (k ? (L.heading[k - 1] + h) / 2 : h));
    mids.push((L.heading[N - 1] - Math.PI) / 2);
    // behind the bar the line levels out, so that the straight end stands upright against the case
    const back = [[L.pins[0][0], L.pins[0][1], o.heading0]], nb = 40;
    for (let k = 1; k <= nb; k++) { const [y, z] = back[k - 1], th = o.heading0 * (1 - smooth(k / nb)) - 3 * DEG * smooth(k / nb), d = o.reach / nb; back.push([y - Math.cos(th) * d, z - Math.sin(th) * d, th]); }
    const frame = (u) => {
      const flip = u > half, v = flip ? 2 * half - u : u;
      let y, z, th;
      if (v <= 0) { const q = clamp(-v / o.reach) * nb, k = Math.min(nb - 1, Math.floor(q)), f = q - k, a = back[k], b = back[k + 1]; y = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; th = a[2] + (b[2] - a[2]) * f; }
      else if (v >= N) { y = L.pins[N][0] - (v - N); z = L.pins[N][1]; th = mids[N] + (-Math.PI - mids[N]) * clamp(v - N); }
      else { const k = Math.floor(v), f = v - k, a = L.pins[k], b = L.pins[k + 1]; y = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; th = mids[k] + (mids[k + 1] - mids[k]) * f; }
      const c = Math.cos(th), s = Math.sin(th);
      return flip ? { y: -y, z, ty: c, tz: -s, ny: s, nz: c } : { y, z, ty: c, tz: s, ny: -s, nz: c };
    };
    const at = (u, h) => { const p = frame(u); return [p.y + p.ny * h, p.z + p.nz * h]; };
    const width = curve(o.widths), uClasp = 2 * half - o.clasp, lenLong = uClasp + o.tip, lenShort = o.clasp - CLASP.end;
    const thick = (s) => (s < o.padRise ? o.thickBar + (o.thickLug - o.thickBar) * smooth(s / o.padRise) : o.thickLug + (o.thickEnd - o.thickLug) * smooth((s - o.padFlat) / (o.padEnd - o.padFlat)));
    const top = (s) => thick(s) - o.down, crown = (s) => o.crown[0] + (o.crown[1] - o.crown[0]) * smooth((s - 4) / 34);
    /** How far the long piece is raised off the line at u: over the blades, then over the short piece. */
    const lift = (u) => { const a = u - uClasp; return (thick(Math.min(o.clasp - CLASP.end, 2 * half - Math.max(u, uClasp + CLASP.end))) + o.lap + crown(o.clasp - Math.max(a, CLASP.end))) * smooth((a - o.ramp[0]) / (o.ramp[1] - o.ramp[0])); };
    /** Half the width at s; the long piece narrows to its tip, with rounded corners. */
    const halfAt = (s, long) => {
      const w = width(s) / 2, d = lenLong - s;
      if (!long || d >= o.tail) return w;
      const v = w + (o.tailHalf - w) * (1 - Math.max(0, d) / o.tail), r = o.tailR;
      return d < r ? v - r + Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : v;
    };
    const low = lift(uClasp), claspTop = low + top(uClasp) + o.down + crown(uClasp);
    const place = (a, h) => at(uClasp + a, h - o.down);

    // --- what must hold ---
    const failures = [...checkLoop(L)], need = (ok, text) => { if (!ok) failures.push(text); }, n2 = (v) => v.toFixed(2);
    need(o.widths[0][1] <= D.lugGap - 0.2 && o.widths[0][1] >= D.lugGap - 1, `${o.widths[0][1]} wide between lugs ${D.lugGap} apart`);
    let wall = Infinity, clear = Infinity, own = Infinity, bend = Infinity, over = Infinity;
    for (let u = -o.reach; u <= 40; u += 0.25) for (const h of [-o.down, top(Math.max(0, u)) + crown(0)]) {
      const [y, z] = at(u, h);
      wall = Math.min(wall, y - D.wallR);
      const ey = D.backEdgeR - D.backR, ez = D.backZ, l = Math.hypot(ey, ez);       // the case back's cone and flat face
      clear = Math.min(clear, Math.max(D.backZ - z, z, ((y - D.backR) * -ez + z * ey) / l));
      if (h > 0 && u < 0.4) over = Math.min(over, lugTop(Math.min(y, 23)) - z);
    }
    need(wall >= 0.03 && wall < 0.6, `the strap's end stands ${n2(wall)} from the case wall`);
    need(clear > 0.02, `the strap comes within ${n2(clear)} of the case back`);
    need(over > 0.1, `the strap's end lies only ${n2(over)} under the lug tops`);
    need(o.bar[1] - o.barR > lugUnder(o.bar[0]) + 0.6 && o.bar[1] + o.barR < lugTop(o.bar[0]) - 0.6, 'the spring bar has too little lug round it');
    need(o.down - o.barR > 0.4 && top(0) - o.barR > 0.4, 'the spring bar shows through the strap');
    for (let u = 0.5; u <= 2 * half; u += 0.5) {
      const p = frame(u - 0.5), q = frame(u + 0.5), turn = Math.abs(Math.atan2(p.ty * q.tz - p.tz * q.ty, p.ty * q.ty + p.tz * q.tz));
      if (turn > 1e-6) bend = Math.min(bend, 1 / turn);
      if (u >= 2 * half - lenShort && u <= lenLong) own = Math.min(own, lift(u) - thick(2 * half - u) - crown(2 * half - u));
    }
    need(own > 0.05, `the long piece lies ${n2(-own)} inside the short one`);
    need(bend > 3 * o.down, `the strap bends to a radius of ${n2(bend)}`);
    for (let a = CLASP.far; a <= CLASP.end; a += 0.5) if (lift(uClasp + a) < CLASP.room - 0.1) { failures.push(`the clasp's blades run into the strap at ${a.toFixed(1)}`); break; }
    need(o.tip > o.keepers[1][1] + 2, 'the tip does not pass through both keepers');
    need(o.keepers[0][0] > CLASP.frame + 1 && o.keepers[1][0] > o.keepers[0][1], 'the keepers touch each other or the clasp');
    need(2 * half - lenLong > 14, 'the tip reaches the lugs');
    const r2 = (v) => +v.toFixed(2);
    return { o, L, half, frame, at, width, halfAt, thick, top, crown, lift, uClasp, lenLong, lenShort, low, claspTop, place, failures,
      summary: { half: r2(half), long: r2(lenLong), short: r2(lenShort), wall: r2(wall), backClear: r2(clear), underLugTop: r2(over), lap: r2(own), minBend: r2(bend), claspLow: r2(low), claspTop: r2(claspTop), bottom: r2(at(half, -o.down)[1]), failures } };
  }
  return { HYBRID, solveHybrid };
};
