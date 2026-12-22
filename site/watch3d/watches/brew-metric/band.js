// The Metric's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link is
// drawn. bracelet.js and clasp.js both build from solveBand().
//
// How the real one is made (the maker's two pictures with the clasp open, Time+Tide's side picture, the spare links):
//   - every link is one plate across the whole width, its top arched along the band, with a polished facet down each side;
//   - a pin crosses each link near its end towards the watch. The link before it reaches that pin with a tongue 6 mm wide, under
//     the plate: so from the wrist side one sees three rows laid like bricks, the tongues half a link behind the plates;
//   - pin 0 is held by a tongue on the bar between the lugs; the last link's tongue is held inside the clasp;
//   - 11 links a side, as sold. The clasp's cover is bent to the wrist.
import { checkLoop, DEG } from '../../kit/loop.js';

export { DEG };

export const BAND = {
  segments: 11,                 // [R] links a side: counted on three pictures, both sides alike
  pitch: 6.0,                   // [R] pin to pin, 5.88 to 6.1 on ten pairs
  near: 1.1, far: 4.7,          // [R] the plate runs from `near` before its own pin to `far` after it: 5.8, and 0.2 to the next
  thicknessUp: 1.2, thicknessDown: 1.15,   // [R] the top at the far end, and the wrist face, from the line of the pins: 2.35 thick
  nearDrop: 0.215,               // [R] the top lies this much lower at the end towards the watch (0.89 to 1.03 there, 1.22 to 1.34 at the
                                // other): so two plates come flush when the band bends round the wrist
  arch: 0.16,                   // [R] how far the top stands over the straight line between its two ends
  facet: [0.48, 0.50],          // [R]/[E] the polished side facet at the crown: in from the flank, down from the top. Flat, so it narrows with the arch
  cornerNear: 0.45, cornerFar: 0.9,        // [R] the rounds at the wrist face, towards the watch and away from it
  cornerTop: 0.12,              // [R] the plate's upper ends: crisp
  tongue: 6.0, tongueGap: 0.06, // [R] the middle row's width; [E] its play in the plates' channel
  tongueNear: 1.9, tongueFar: 7.7, tongueTop: 0.35,   // [R] a tongue runs from here to here from its own link's pin; [E] its hidden upper face
  widths: [26.2, 23.0, 20.3, 18.0, 16.6, 15.9],       // [R] at the joints before links 1, 2, 3 ... then parallel; each link's sides are straight
  pin0: [22.24, 0.4],           // [R] the first pin: triangulated on both sides, 22.24 and 22.06
  heading0: -40 * DEG,          // [R] the first link's direction in the side photograph
  cover: 33, coverW: 17,        // [R] the clasp's cover, along the bend and across
  coverR: 50,                   // [R] the radius of its outer face: 2.55 of bend over 31.8 in the side photograph
  coverUp: 1.75,                // [R]/[E] its outer face from the line of the pins: 0.55 proud of the links
  coverWall: 4.7,               // [R] the height of its side walls on the photograph
  coverLow: 1.2,                // how far below the links' wrist face they may come as built: 4.7 would give 1.80, too deep into the wrist
  reach: 0.3,                   // [R] the first plate's upper end comes this much nearer the case: the gap there is 0.89 on retro-01, 1.26 without
  inside12: 2.2, inside6: 1.0,  // [R]/[E] how far inside the cover the last pin of each half lies
  maxTurn: 21 * DEG,            // [E] a joint turns less than this
  // the drape: how the turn is shared out along a half (kit/loop.js words)
  peak: 0.2, spread: 0.45, peak2: 0.7, spread2: 0.2, second: 0, base: 1,
};
export const pinRadius = (o = BAND) => o.coverR - o.coverUp;        // of the line of the pins through the cover

/** The band's width at s along it from pin 0. */
export function widthAt(s, o = BAND) {
  const w = o.widths, t = Math.max(0, (s + o.near + (o.pitch - o.near - o.far) / 2) / o.pitch), k = Math.min(w.length - 1, Math.floor(t));
  return k >= w.length - 1 ? w[w.length - 1] : w[k] + (w[k + 1] - w[k]) * (t - k);
}
/** Height of a plate's top over the line of its pins at y along it: the arch. */
export const archAt = (y, o = BAND) => { const t = (y + o.near) / (o.far + o.near); return o.thicknessUp - o.nearDrop * (1 - t) + 4 * o.arch * t * (1 - t); };

const rounded = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/**
 * A plate's side profile [y, z] in its own frame (y along it from its pin, z out of the band), closed, anticlockwise seen from
 * +x: wrist face, far end, arched top, near end. low: the height of its lower face (the thin middle over the tongue has another).
 */
export function plateProfile(o = BAND, { low = -o.thicknessDown, rNear = o.cornerNear, rFar = o.cornerFar, n = 6, nTop = 16 } = {}) {
  const a = -o.near, b = o.far, q = o.cornerTop, H = Math.PI / 2, zb = archAt(b, o), za = archAt(a, o), pts = [];
  pts.push(...rounded(a + rNear, low + rNear, rNear, 2 * H, 3 * H, n), ...rounded(b - rFar, low + rFar, rFar, 3 * H, 4 * H, n), ...rounded(b - q, zb - q, q, 0, H, 4));
  for (let i = 1; i < nTop; i++) { const y = b - q + (a - b + 2 * q) * i / nTop; pts.push([y, archAt(y, o)]); }
  pts.push(...rounded(a + q, za - q, q, H, 2 * H, 4));
  return pts;
}
/** A tongue's side profile, in the frame of the link it belongs to. */
export function tongueProfile(o = BAND, n = 6) {
  const a = o.tongueNear, b = o.tongueFar, low = -o.thicknessDown, top = o.tongueTop, H = Math.PI / 2, r = o.cornerNear, R = o.cornerFar, q = 0.3;
  return [...rounded(a + r, low + r, r, 2 * H, 3 * H, n), ...rounded(b - R, low + R, R, 3 * H, 4 * H, n), ...rounded(b - q, top - q, q, 0, H, n), ...rounded(a + q, top - q, q, H, 2 * H, n)];
}
export const place = (poly, origin, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c]); };

/** One half from pin 0 to the last pin, for a given strength of the bend round the side of the wrist. end: the heading inside the clasp. */
function chain(n, end, bump, o) {
  const total = end - o.heading0, w = [];
  for (let k = 1; k <= n; k++) { const u = (k - 0.5) / n; w.push(Math.max(0.02, o.base + bump * Math.exp(-(((u - o.peak) / o.spread) ** 2)) + o.second * Math.exp(-(((u - o.peak2) / o.spread2) ** 2)))); }
  const sum = w.reduce((a, b) => a + b, 0), turns = w.map(v => v / sum * total), pins = [[...o.pin0]], heading = [];
  let th = o.heading0;
  for (let k = 0; k < n; k++) { heading.push(th); const p = pins[k]; pins.push([p[0] + o.pitch * Math.cos(th), p[1] + o.pitch * Math.sin(th)]); th += turns[k]; }
  return { pins, heading, turns };
}

/**
 * Both halves: { up, down, shift, seamZ, failures, summary }. up is the 12 o'clock half and down the 6 o'clock half, each
 * { pins, heading, turns, n } in the (y, z) plane with y counted away from the middle on its own side (turn `down` half a turn
 * about z to place it). The cover is level: the middle of its pin line is at y = shift towards 12, z = seamZ, its centre of bend
 * pinRadius() above that.
 */
export function solveBand(o = BAND) {
  const failures = [], R = pinRadius(o), n = o.segments;
  const ends = [o.inside12, o.inside6].map(d => (o.cover / 2 - d) / o.coverR);       // the angle of each last pin from the cover's middle
  // The chain must end over its pin of the cover; `bump` is found for that by bisection.
  const half = (angle, shift) => {
    const want = shift + R * Math.sin(angle), f = (b) => chain(n, -Math.PI + angle, b, o).pins[n][0] - want;
    let lo = -0.25, hi = 40; const flo = f(lo);
    if (flo * f(hi) > 0) throw new Error(`bracelet loop cannot close: ${n} links end ${flo.toFixed(1)} to ${f(hi).toFixed(1)} from the clasp`);
    for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (f(m) * flo <= 0) hi = m; else lo = m; }
    const L = chain(n, -Math.PI + angle, (lo + hi) / 2, o);
    return { ...L, n, bump: (lo + hi) / 2, miss: L.pins[n][0] - want, seam: L.pins[n][1] - R * (1 - Math.cos(angle)), angle };
  };
  // The two pins lie differently in the cover, so it sits off the middle by just as much as makes both halves end at one height.
  const diff = (c) => half(ends[0], c).seam - half(ends[1], -c).seam;
  let lo = -3, hi = 3; const dlo = diff(lo);
  if (dlo * diff(hi) > 0) throw new Error('bracelet loop cannot close: the two halves do not meet at one height');
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (diff(m) * dlo <= 0) hi = m; else lo = m; }
  const shift = (lo + hi) / 2, up = half(ends[0], shift), down = half(ends[1], -shift);
  const need = (ok, t) => { if (!ok) failures.push(t); };
  for (const [name, H] of [['12', up], ['6', down]]) failures.push(...checkLoop({ opts: o, pins: H.pins, turns: H.turns, seam: [H.miss, H.seam], headHeading: -Math.PI }).map(f => `${name} o'clock half: ${f}`));
  need(n === BAND.segments, `${n} links a side, not ${BAND.segments}`);
  need(Math.abs(up.seam - down.seam) < 0.01, `the cover is not level: ${up.seam.toFixed(3)} and ${down.seam.toFixed(3)}`);
  // Two neighbouring links must not touch at the loop's own angles, nor their tongues; and their tops must follow on without a step.
  let clear = 9, step = 0;
  const dist = (P, Q) => { let d = 9; for (const p of P) for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1))); d = Math.min(d, Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy)); } return d; };
  const plate = plateProfile(o), tongue = tongueProfile(o);
  for (const H of [up, down]) for (let k = 1; k < n; k++) {
    for (const prof of [plate, tongue]) { const A = place(prof, H.pins[k - 1], H.heading[k - 1]), B = place(prof, H.pins[k], H.heading[k]); clear = Math.min(clear, dist(A, B), dist(B, A)); }
    const mid = (H.heading[k - 1] + H.heading[k]) / 2, a = place([[o.far, archAt(o.far, o)]], H.pins[k - 1], H.heading[k - 1])[0], b = place([[-o.near, archAt(-o.near, o)]], H.pins[k], H.heading[k])[0];
    step = Math.max(step, Math.abs((b[1] - a[1]) * Math.cos(mid) - (b[0] - a[0]) * Math.sin(mid)));
  }
  need(clear >= 0.08, `two links come within ${clear.toFixed(3)} at a joint, under 0.08`);
  need(step <= 0.06, `the tops of two links step ${step.toFixed(3)} at a joint, over 0.06`);
  // slim and rounded, never a block: length to thickness as measured
  const slim = (o.near + o.far) / (o.thicknessUp + o.thicknessDown);
  need(slim > 2.3 && slim < 2.65, `a link is ${slim.toFixed(2)} times as long as thick; the real one is 2.47`);
  const r = (v, d = 2) => +v.toFixed(d), all = [...up.pins, ...down.pins];
  const summary = { failures, links: 2 * n, pin0: [...o.pin0], pins: all.length, seam: [r(up.miss, 4), r(up.seam)], shift: r(shift),
    length: r(2 * o.pin0[0] + 2 * n * o.pitch + R * (ends[0] + ends[1]), 1), maxTurnDeg: r(Math.max(...up.turns.concat(down.turns).map(Math.abs)) / DEG, 1),
    widthAtLug: widthAt(0, o), widthAtClasp: widthAt(60, o), widest: r(Math.max(...all.map(p => p[0]))), clear: r(clear, 3), step: r(step, 3) };
  return { up, down, shift, seamZ: up.seam, failures, summary };
}
/** A point of the cover: `s` along it from its middle (towards 12), `out` from the line of the pins, away from the wrist. */
export function coverAt(B, s, out, o = BAND) {
  const a = s / o.coverR, R = pinRadius(o) + out;
  return [B.shift + R * Math.sin(a), B.seamZ + pinRadius(o) - R * Math.cos(a)];
}
