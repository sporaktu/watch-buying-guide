// The Tank's bands as numbers: where the bracelet's links and the strap run round the wrist. Pure maths (no three.js), so node loads
// and checks it. bracelet.js, clasp.js, strap.js and buckle.js all build from what is returned here, which is how they meet.
//
// Everything lies in the (y, z) plane: 12 o'clock is +y, out of the dial is +z, and an angle is counted from +y towards +z, so a band
// leaving the case at 12 has a heading a little below 0 and has turned to -180 degrees at the bottom of the wrist.
export const DEG = Math.PI / 180;

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** Points from `start` along lengths[k] at headings[k]. */
function walk(start, lengths, headings) {
  const pins = [start.slice()];
  lengths.forEach((l, k) => { const a = pins[k]; pins.push([a[0] + l * Math.cos(headings[k]), a[1] + l * Math.sin(headings[k])]); });
  return pins;
}

/**
 * The bracelet. It is made of H-shaped links (two polished side pads and the brushed bar between them) joined by polished centre plates;
 * each plate turns on a pin in either neighbour, so the chain is pin to pin: end piece, H, plate, H, plate ... to the middle H, which
 * lies level at the bottom. `spec`: { links (all H links round the loop, odd), pinH (between the two pins of an H), pinPlate (between the
 * two of a plate), end (case bar to the first pin), headings (degrees, of each H from the case to the middle one, read off the maker's
 * side picture) }. The headings are bent by one small smooth correction until the middle link lies on the centre line; `off` says by how
 * many degrees at most, and that is checked, so a wrong length or a wrong count cannot hide in it.
 */
export function solveBracelet(D, spec) {
  const n = (spec.links - 1) / 2, failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  need(Number.isInteger(n) && spec.headings.length === n + 1, `the bracelet gives ${spec.headings.length} headings for ${spec.links} links`);
  const run = (k) => {
    const H = spec.headings.map((d, i) => (d + k * Math.sin(Math.PI * (i + 0.5) / (n + 1)) * (i === n ? 0 : 1)) * DEG);
    const lengths = [spec.end], headings = [spec.endHeading !== undefined ? spec.endHeading * DEG : H[0]];
    for (let i = 0; i < n; i++) { lengths.push(spec.pinH, spec.pinPlate); headings.push(H[i], (H[i] + H[i + 1]) / 2); }
    lengths.push(spec.pinH / 2); headings.push(H[n]);
    return { H, lengths, headings, pins: walk([D.barY, D.barZ], lengths, headings) };
  };
  const miss = (k) => { const p = run(k).pins; return p[p.length - 1][0]; };
  let lo = -15, hi = 15; need(miss(lo) * miss(hi) < 0, `the bracelet cannot close: ${miss(lo).toFixed(1)} to ${miss(hi).toFixed(1)}`);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (miss(m) * miss(lo) <= 0) hi = m; else lo = m; }
  const off = (lo + hi) / 2, r = run(off), last = r.pins[r.pins.length - 1];
  need(Math.abs(off) <= 4, `the links had to be turned ${off.toFixed(1)} degrees from the picture to close`);
  need(Math.abs(last[0]) < 1e-6, 'the middle link is off the centre line');
  for (let i = 1; i < r.headings.length; i++) { const t = (r.headings[i] - r.headings[i - 1]) / DEG; need(t <= 1e-9 && t > -16, `pin ${i} turns ${t.toFixed(1)} degrees`); }

  /** A rigid piece's own frame: its middle P, the unit T along it (away from 12 on the 12 side) and N out from the wrist, all (y, z). */
  const frame = (a, b, th) => ({ P: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], T: [Math.cos(th), Math.sin(th)], N: [-Math.sin(th), Math.cos(th)], th });
  const mirror = (f) => ({ P: [-f.P[0], f.P[1]], T: [f.T[0], -f.T[1]], N: [-f.N[0], f.N[1]], th: -Math.PI * 2 - f.th });
  const half = { ends: [], links: [], plates: [] };
  half.ends.push(frame(r.pins[0], r.pins[1], r.headings[0]));
  for (let i = 0; i < n; i++) { half.links.push(frame(r.pins[1 + 2 * i], r.pins[2 + 2 * i], r.headings[1 + 2 * i])); half.plates.push(frame(r.pins[2 + 2 * i], r.pins[3 + 2 * i], r.headings[2 + 2 * i])); }
  const middle = { P: last, T: [-1, 0], N: [0, -1], th: -Math.PI };
  // in order round the wrist from 12 to 6: T always runs that way
  const links = [...half.links.map((f, i) => ({ ...f, side: 12, i })), { ...middle, side: 0, i: n }, ...half.links.map(mirror).reverse().map((f, k) => ({ ...f, side: 6, i: n - 1 - k }))];
  const plates = [...half.plates.map((f, i) => ({ ...f, side: 12, i })), ...half.plates.map(mirror).reverse().map((f, k) => ({ ...f, side: 6, i: n - 1 - k }))];
  const ends = [{ ...half.ends[0], side: 12 }, { ...mirror(half.ends[0]), side: 6 }];
  const summary = { off: +off.toFixed(2), links: links.length, plates: plates.length, widest: +(2 * Math.max(...r.pins.map((p) => p[0]))).toFixed(1), bottomZ: +last[1].toFixed(1) };
  return { spec, n, pins: r.pins, headings: r.headings, links, plates, ends, middle, failures, summary };
}

/**
 * The strap, on one closed curve measured by u in mm: u = 0 at the 12 o'clock bar, u = half at the bottom of the wrist, 2 half at the 6
 * o'clock bar. The short piece runs from 12 to the buckle's bar at uP and folds round it; the long piece comes from 6 by its own
 * s = 2 half - u, climbs through the buckle and lies on the outside of the short piece, under the two loops.
 * `spec.shape` is the curve as [u, heading in degrees] rows, read off the maker's side picture and bent like the bracelet to close.
 */
export function solveStrap(D, spec) {
  const o = spec, failures = [], need = (ok, text) => { if (!ok) failures.push(text); }, half = o.half, N = Math.round(half), step = half / N;
  const headingAt = (u) => { const t = o.shape; if (u <= t[0][0]) return t[0][1]; let i = 0; while (i < t.length - 2 && u > t[i + 1][0]) i++; const f = clamp01((u - t[i][0]) / (t[i + 1][0] - t[i][0])); return t[i][1] + (t[i + 1][1] - t[i][1]) * f; };
  // the table's corners are rounded over a few mm, so that the strap has no kinks
  const soft = (u) => { let s = 0, w = 0; for (let k = -6; k <= 6; k++) { const g = Math.exp(-((k / 3.2) ** 2)); s += g * headingAt(Math.max(0, Math.min(half, u + k))); w += g; } return s / w; };
  const run = (k) => { const th = Array.from({ length: N }, (_, i) => { const u = (i + 0.5) * step; return (soft(u) + k * Math.sin(Math.PI * u / half)) * DEG; }); return { th, pins: walk([D.barY, D.barZ], th.map(() => step), th) }; };
  const miss = (k) => { const p = run(k).pins; return p[N][0]; };
  let lo = -25, hi = 25; need(miss(lo) * miss(hi) < 0, `the strap cannot close: ${miss(lo).toFixed(1)} to ${miss(hi).toFixed(1)}`);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (miss(m) * miss(lo) <= 0) hi = m; else lo = m; }
  const off = (lo + hi) / 2, { th, pins } = run(off);
  need(Math.abs(off) <= 5, `the strap had to be turned ${off.toFixed(1)} degrees from the picture to close`);
  const dir = pins.map((_, k) => (k === 0 ? th[0] : k === N ? -Math.PI : (th[k - 1] + th[k]) / 2));
  const side = (u) => {
    if (u < 0) { const c = Math.cos(dir[0]), s = Math.sin(dir[0]); return { P: [pins[0][0] + u * c, pins[0][1] + u * s], th: dir[0] }; }
    const k = Math.min(N - 1, Math.floor(u / step)), f = u / step - k, a = pins[k], b = pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  const loop = (u) => { const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th); return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] }; };

  /** Full width at s from its bar, before the tip; the long piece's half width with its tip; the faces above and below the line. */
  const width = (s) => o.width + (o.end - o.width) * smooth(Math.max(0, s - o.taper0) / (o.taper - o.taper0));
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (o.long - o.tip)) / o.tip; return t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - t * t, 0.62); };
  const faces = (s) => { const e = smooth((s - o.pad0) / (o.pad1 - o.pad0)); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };
  const uP = o.uP, sP = 2 * half - uP;
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under, overP = o.foldR + o.gap + faces(sP).under, from = sP - o.frame1 - 2;
  /** How far the long piece is lifted off the curve at its s: none, up over the buckle's bar, then on the short piece. */
  const lift = (s) => (s <= from ? 0 : s <= sP ? overP * smooth((s - from) / (sP - from)) : onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 7)));
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    let Nn = [T[1], -T[0]]; if (Nn[0] * q.N[0] + Nn[1] * q.N[1] < 0) Nn = [-Nn[0], -Nn[1]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: Nn };
  };
  const holeS = Array.from({ length: o.holes }, (_, k) => sP - o.holeAt + (k - o.inUse) * o.holePitch);

  need(width(0) <= 2 * D.innerX - 0.1, 'the strap is wider than the gap between the brancards');
  need(sP + o.loops[o.loops.length - 1] + o.loopW <= o.long, 'the long piece does not reach through the loops');
  need(holeS[holeS.length - 1] <= o.long - o.tip + 1, 'the last hole is in the tip');
  need(holeS[0] > 12, 'the first hole is too near the case');
  const a0 = loop(uP), a1 = loop(uP + o.frame1), bend = Math.abs((a1.P[0] - a0.P[0]) * a0.N[0] + (a1.P[1] - a0.P[1]) * a0.N[1]);
  // the buckle is curved itself: by about 0.8 over its length in the maker's side pictures, by 1.1 on the 16.5 mm one (`bendMax`)
  need(bend < (o.bendMax || 1), `the strap bends ${bend.toFixed(2)} mm away under the buckle`);
  for (let u = 3; u < half; u += 1) { const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under; if (y < D.backY && h > D.backZ) failures.push(`the strap runs into the case back at u ${u}`); }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2));
  const summary = { off: +off.toFixed(2), half, buckleAt: at(uP), bottomZ: at(half)[1], widest: +(2 * Math.max(...pins.map((p) => p[0]))).toFixed(1), overlap: +(o.long - sP).toFixed(1), bend: +bend.toFixed(2) };
  return { o, half, width, longHalf, faces, loop, lift, shortLine: loop, longLine, uP, sP, holeS, failures, summary };
}
