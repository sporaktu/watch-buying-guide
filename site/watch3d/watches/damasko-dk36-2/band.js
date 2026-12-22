// Damasko's ice-hardened steel bracelet as a chain in the side plane (y, z), mm: where every pin and bar lies. bracelet.js
// and clasp.js build their metal on it. Figures and sources: research/watch3d/damasko-dk36-2.md.
//
// Every bar, outer or centre, is a plain capsule with two holes, and the rows are laid like bricks: an outer bar holds
// pins 0 and 1, a centre bar 1 and 2, the next outer bar 2 and 3. So there is a joint at every pin, two to a link, and
// the two halves have different numbers of links. The kit's solver (one length, both halves alike) does not fit.
//
// The drape is that of an even spring: each joint wants its share of the whole turn by the length of band it stands for,
// and the shares are changed as little as possible (least squares) until both halves meet the clasp, which hangs level.
// Where the clasp comes to lie along the wrist follows from that.
import { D } from './dims.js';

const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;

export const BAND = {
  // [R] the maker's pictures of this bracelet with the 35 mm clasp: 6 outer and 5 centre bars in the half the clasp's
  // blade holds, 7 and 7 in the half its slide holds. [E] the first is taken to be the 12 o'clock half.
  bars: [11, 14],
  pin0: [25.5, -1.75],    // [E] the end link's own pin, past the lugs' tips
  heading0: -44,          // [E] deg: the way the end link points, down the slope of the lugs' tops
  first: 3.5,             // [R] the first outer bar is shorter: its two pins
  span: 4.2,              // [R] every other bar's two pins; a link is 8.4 long
  gap: 0.25,              // [R] between two bars of one row
  thickness: 3.6,         // [M] "thickness links: 3.60 mm"
  width: 20.0,            // [M] 20 mm; [R] no taper: as wide at the clasp as at the lugs
  rowOuter: 6.25, rowCentre: 7.2,     // [R] 0.313 and 0.36 of the width; what is left is the two hairlines
  claspLength: 35,        // [M] "35 mm length"
  claspWidth: 23.4,       // [R] the maker's picture from the wrist side
  claspR: 46,             // [R] the bow of its cover, within 6
  claspIn: [0.5, 1.0],    // [R] how far inside the cover's ends the blade's pin and the slide's pin lie
  tilt: 3,                // [E] deg: how far the clasp hangs from level; with 6 and 7 links it settles a little to the 12 o'clock side
  maxTurn: 18,            // deg at one pin; the sharpest is where the blade takes over from the last bar
};
/** How far a bar's end stands past its pin. */
export const OVER = (BAND.span - BAND.gap) / 2;

/** One half's pin distances and, for every joint from pin 0 to the clasp's pin, the length of band it stands for. */
function layout(o, side) {
  const span = Array.from({ length: o.bars[side] }, (_, i) => (i ? o.span : o.first));
  const share = [span[0] / 2 + 1.5];
  for (let i = 1; i < span.length; i++) share.push((span[i - 1] + span[i]) / 2);
  share.push(o.span / 2 + 3);
  return { span, share };
}
/** Pins and headings of one half for a list of turns (radians, all to the same hand). y counts away from the watch. */
function lay(o, span, turns) {
  let h = o.heading0 * RAD, p = [...o.pin0];
  const pins = [p], heading = [];
  span.forEach((d, i) => { h -= turns[i]; p = [p[0] + d * Math.cos(h), p[1] + d * Math.sin(h)]; pins.push(p); heading.push(h); });
  return { pins, heading, end: h - turns[span.length] };
}
/** Gauss with pivoting, for the small dense system below. */
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]), x = Array(n).fill(0);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-14) throw new Error('bracelet loop cannot close: the equations have no answer');
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
/** The clasp's two end pins as angles on its bow, from its middle: the blade's (12 o'clock) and the slide's. */
export const claspEnds = (o = BAND) => o.claspIn.map(d => (o.claspLength / 2 - d) / o.claspR);

/** Both halves and the clasp: the unknowns are every joint's turn and the clasp's middle (y, z). */
export function solveChain(o = BAND) {
  const L = [0, 1].map(s => layout(o, s)), n0 = L[0].share.length, n = n0 + L[1].share.length, phi = claspEnds(o), R = o.claspR, tilt = o.tilt * RAD;
  const share = [...L[0].share, ...L[1].share], sum = L.map(l => l.share.reduce((a, b) => a + b, 0));
  const want = share.map((v, j) => { const s = j < n0 ? 0 : 1; return v / sum[s] * (Math.PI + o.heading0 * RAD - phi[s] - (s ? -1 : 1) * tilt); });
  const half = (x, s) => lay(o, L[s].span, s ? x.slice(n0, n) : x.slice(0, n0));
  // six conditions: each half's last pin is the clasp's, and it arrives along the clasp's bow
  const miss = (x) => [0, 1].flatMap(s => {
    const c = half(x, s), e = c.pins[c.pins.length - 1], y = s ? -x[n] : x[n];
    const a = phi[s] + (s ? -1 : 1) * tilt;
    return [e[0] - y - R * Math.sin(a), e[1] - x[n + 1] - R * (1 - Math.cos(a)), c.end + Math.PI - a];
  });
  let x = [...want, 0, -44];
  const m = n + 2, e = 1e-6;
  for (let it = 0; it < 80; it++) {
    const f = miss(x), J = f.map(() => Array(m));
    for (let j = 0; j < m; j++) { const q = [...x]; q[j] += e; miss(q).forEach((v, i) => { J[i][j] = (v - f[i]) / e; }); }
    const A = Array.from({ length: m + 6 }, () => Array(m + 6).fill(0)), b = Array(m + 6).fill(0);
    for (let j = 0; j < m; j++) { A[j][j] = j < n ? 1 / share[j] : 1e-9; if (j < n) b[j] = (want[j] - x[j]) / share[j]; }
    for (let i = 0; i < 6; i++) { for (let j = 0; j < m; j++) A[m + i][j] = A[j][m + i] = J[i][j]; b[m + i] = -f[i]; }
    const d = solve(A, b).slice(0, m), big = Math.max(...d.map((v, j) => Math.abs(v) * (j < n ? 3 : 0.1))), k = Math.min(1, 1 / big);
    x = x.map((v, j) => v + k * d[j]);
    if (k === 1 && Math.max(...d.map(Math.abs)) < 1e-11) break;
  }
  const left = Math.max(...miss(x).map(Math.abs));
  if (!(left < 1e-6)) throw new Error(`bracelet loop cannot close: it misses by ${left.toExponential(1)}`);
  const halves = [0, 1].map(s => {
    const c = half(x, s), turns = s ? x.slice(n0, n) : x.slice(0, n0);
    let along = 0;
    const bars = L[s].span.map((d, i) => {
      const a = c.pins[i], b = c.pins[i + 1], bar = { row: i % 2 ? 'centre' : 'outer', a, b, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], heading: c.heading[i], span: d, s: along + d / 2 };
      along += d; return bar;
    });
    return { side: s, turns, pins: c.pins, heading: c.heading, end: c.end, bars, length: along };
  });
  return { halves, clasp: { y: x[n], z: x[n + 1], R, phi, tilt } };
}

/** Solves the chain and checks it. Returns { L, failures, summary }; L is null when the chain cannot close. */
export function solveBand(o = BAND) {
  const failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  let L = null;
  try { L = solveChain(o); } catch (e) { failures.push(e.message); }
  const summary = { failures, pin0: [...o.pin0], widthAtLug: o.width, widthAtClasp: o.width };
  need(o.width <= 2 * D.lugIn - 0.05, 'the end link does not fit between the lugs');
  need(o.pin0[0] > D.lugTip && o.pin0[0] - D.lugTip < 3, 'the end link\'s pin is not just past the lugs\' tips');
  need(o.bars[0] % 2 === 1 && o.bars[1] % 2 === 0, 'the blade must follow an outer bar and the slide a centre bar');
  need(2 * o.rowOuter + o.rowCentre <= o.width - 0.1, 'the three rows are wider than the bracelet');
  if (!L) return { L, failures, summary };
  let maxTurn = 0, length = 2 * o.pin0[0] + o.claspLength - o.claspIn[0] - o.claspIn[1];
  for (const H of L.halves) {
    const name = H.side ? "6 o'clock" : "12 o'clock";
    length += H.length;
    H.bars.forEach((b, i) => {
      const d = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]);
      need(Math.abs(d - b.span) < 1e-6, `${name}: pins ${i} and ${i + 1} are ${d.toFixed(3)} apart, not ${b.span}`);
      need(b.b[1] + o.thickness / 2 < D.backZ || b.b[0] - o.thickness / 2 > D.lugTip - 0.2, `${name}: pin ${i + 1} is inside the case`);
    });
    H.turns.forEach((t, i) => {
      maxTurn = Math.max(maxTurn, t * DEG);
      need(t > 0, `${name}: joint ${i} bends backwards`);
      need(t * DEG <= o.maxTurn, `${name}: joint ${i} turns ${(t * DEG).toFixed(1)} deg, over ${o.maxTurn}`);
    });
  }
  need(Math.abs(L.clasp.y) <= 12, `the clasp sits ${L.clasp.y.toFixed(1)} off centre`);
  Object.assign(summary, { seam: [L.clasp.y, L.clasp.z], pins: L.halves.map(H => H.pins.length), links: [...o.bars], length, maxTurnDeg: maxTurn });
  return { L, failures, summary };
}
