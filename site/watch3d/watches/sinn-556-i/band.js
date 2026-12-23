// The Sinn 556 I's H-link bracelet as a chain in the side plane (y, z), mm: where every pin and link lies. bracelet.js
// and clasp.js build their metal on it. Figures and sources: research/watch3d/sinn-556-i.md.
//
// Two rigid pieces take turns. An H link holds two pins 6.9 apart; a centre piece sits in the cut-outs of two
// neighbouring H links and holds the pins between them, 3.0 apart. So the chain has two joints a pitch, 6.9 and 3.0
// apart in turn, and the kit's solver (one length, both halves alike) does not fit.
//
// The drape is found as a springy strip would hang: every joint wants to turn in proportion to the length of band it
// stands for, and the turns are changed as little as possible (least squares) until both halves meet the clasp, which
// hangs level. The clasp's place along the wrist comes out of that; it may sit off centre, as it does on the watch.
import { D } from './dims.js';

const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;

export const BAND = {
  links: [6, 6],          // [R] H links in each half, as sold: counted on WatchBuys' picture of the bracelet laid flat (seven centre pieces)
  pin0: [21.2, -0.69],    // [R] the spring bar itself: in the side picture the first centre piece turns about the lug hole
  heading0: -28,          // [E] deg: the way the end link points; its face falls away to the tip in the photographs
  spanH: 6.9,             // [R] an H link's two pins
  spanC: 3.0,             // [R] a centre piece's two pins
  lenH: 9.68,             // [R] an H link from end to end (9.55 to 9.7)
  lenC: 7.25,             // [R] a centre piece
  thickness: 2.7,         // [R] an H link (2.6 to 2.9)
  archR: 34,              // [R] the links are bowed along the band; the H link's middle line
  widthLug: 19.85, widthClasp: 17.8,   // [M] 20 at the lugs; [R] at the clasp, the same picture
  taperLength: 36,        // [R] it narrows over the first three links and then stays one width
  cut: 9.6,               // [R] width of the cut-outs in an H link
  centre: 9.35,           // [R] width of a centre piece
  bridge: 2.1,            // [R] the H's crossbar, along the band
  proud: 0.3,             // [R] a centre piece stands this much higher than the H links
  claspPins: 35.4,        // [R] the clasp's two end pins, along its arc: both lie under its cover, the adjustment drawn right in (clasp.js)
  claspR: 62,             // [E] the clasp's bow (its cover is plainly curved in the maker's picture)
  maxTurn: 15,            // deg at one pin
  maxKink: 10,            // deg between two H links, over the centre piece between them, less their own bow
};

const add = (p, h, d) => [p[0] + d * Math.cos(h), p[1] + d * Math.sin(h)];

/** Spans of one half from pin 0 to the clasp's pin, and each joint's share of the band's length. */
function layout(o, side) {
  const n = o.links[side], span = [];
  for (let i = 0; i < n; i++) span.push(o.spanC, o.spanH);
  span.push(o.spanC);
  // joints: at pin 0 (end link to the first centre piece), at each pin between, and at the clasp's pin
  const share = [o.spanC / 2 + 2.5];
  for (let i = 1; i < span.length; i++) share.push((span[i - 1] + span[i]) / 2);
  share.push(o.spanC / 2 + 3);
  return { span, share };
}

function chain(o, side, turns, span) {
  let h = o.heading0 * RAD, p = [...o.pin0];
  const pins = [p], heading = [];
  for (let i = 0; i < span.length; i++) { h -= turns[i]; p = add(p, h, span[i]); pins.push(p); heading.push(h); }
  return { pins, heading, end: h - turns[span.length] };
}

/** Solve A x = b (dense, small) by elimination with pivoting. */
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-14) throw new Error('bracelet loop cannot close: the equations have no answer');
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}

/**
 * Both halves and the clasp. The unknowns are every joint's turn and the clasp's middle (y0, z0). In each half's own
 * frame y points away from the watch; the 6 o'clock half is the mirror image (y -> -y).
 */
export function solveChain(o = BAND) {
  const lay = [0, 1].map(s => layout(o, s)), n0 = lay[0].share.length, n1 = lay[1].share.length, n = n0 + n1;
  const total = Math.PI + o.heading0 * RAD, phi = o.claspPins / 2 / o.claspR;   // the clasp's end stands phi off level
  const len = lay.flatMap(l => l.share), k0 = lay.map(l => (total - phi) / l.share.reduce((a, b) => a + b, 0));
  const want = [...lay[0].share.map(v => v * k0[0]), ...lay[1].share.map(v => v * k0[1])];
  const endY = o.claspR * Math.sin(phi), endZ = o.claspR * (1 - Math.cos(phi));
  let th = [...want], y0 = 0, z0 = -40;
  // the six conditions: each half's last pin on the clasp's pin, and its heading the clasp's
  const miss = (t, y, z) => [0, 1].flatMap(s => {
    const c = chain(o, s, s ? t.slice(n0) : t.slice(0, n0), lay[s].span), e = c.pins[c.pins.length - 1];
    return [e[0] - ((s ? -y : y) + endY), e[1] - (z + endZ), c.end - (-Math.PI + phi)];
  });
  for (let it = 0; it < 60; it++) {
    const f = miss(th, y0, z0), m = n + 2, J = f.map(() => Array(m).fill(0)), e = 1e-6;
    for (let j = 0; j < m; j++) {
      const t = [...th]; let y = y0, z = z0;
      if (j < n) t[j] += e; else if (j === n) y += e; else z += e;
      miss(t, y, z).forEach((v, i) => { J[i][j] = (v - f[i]) / e; });
    }
    // least change of the turns from what each joint wants, with the conditions held (a Lagrange system)
    const N = m + 6, A = Array.from({ length: N }, () => Array(N).fill(0)), b = Array(N).fill(0);
    for (let j = 0; j < n; j++) { A[j][j] = 1 / len[j]; b[j] = (want[j] - th[j]) / len[j]; }
    A[n][n] = A[n + 1][n + 1] = 1e-9;
    for (let i = 0; i < 6; i++) { for (let j = 0; j < m; j++) A[m + i][j] = A[j][m + i] = J[i][j]; b[m + i] = -f[i]; }
    const d = solve(A, b), step = Math.min(1, 0.5 / Math.max(1e-9, ...d.slice(0, n).map(Math.abs)), 12 / Math.max(1e-9, Math.abs(d[n]), Math.abs(d[n + 1])));
    for (let j = 0; j < n; j++) th[j] += step * d[j];
    y0 += step * d[n]; z0 += step * d[n + 1];
    if (step === 1 && Math.max(...d.slice(0, m).map(Math.abs)) < 1e-10) break;
  }
  const left = Math.max(...miss(th, y0, z0).map(Math.abs));
  if (!(left < 1e-6)) throw new Error(`bracelet loop cannot close: it misses by ${left.toExponential(1)}`);
  const halves = [0, 1].map(s => {
    const turns = s ? th.slice(n0) : th.slice(0, n0), c = chain(o, s, turns, lay[s].span), pieces = [];
    let along = 0;
    lay[s].span.forEach((d, i) => {
      pieces.push({ kind: i % 2 ? 'H' : 'C', a: c.pins[i], b: c.pins[i + 1], h: c.heading[i], s: along + d / 2 });
      along += d;
    });
    return { side: s, turns, pins: c.pins, pieces, length: along };
  });
  return { halves, clasp: { y: y0, z: z0, R: o.claspR, phi } };
}

/** The bracelet's width at a distance s along the band from pin 0. */
export function widthAt(s, o = BAND) {
  const t = Math.min(1, Math.max(0, s / o.taperLength)), e = 0.5 * t + 0.5 * t * t * (3 - 2 * t);
  return o.widthLug + (o.widthClasp - o.widthLug) * e;
}

/** How far a bowed link's middle line stands above the line through its two pins, at y from its middle. */
export const bow = (y, span, R = BAND.archR) => Math.sqrt(R * R - y * y) - Math.sqrt(R * R - span * span / 4);

/** Solves the chain and checks it. Returns { L, failures, summary }; L is null when the chain cannot close. */
export function solveBand(o = BAND) {
  const failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  let L = null;
  try { L = solveChain(o); } catch (e) { failures.push(e.message); }
  const summary = { failures, pin0: [...o.pin0], widthAtLug: widthAt(0, o), widthAtClasp: widthAt(1e3, o) };
  need(o.widthLug <= 2 * D.lugIn - 0.1, 'the end link does not fit between the lugs');
  need(Math.hypot(o.pin0[0] - D.barY, o.pin0[1] - D.barZ) < 1.6, 'pin 0 is not beside the spring bar in dims.js');
  const seam = o.spanH + o.spanC - o.lenH, room = (o.spanH - o.bridge) / 2 - (o.lenC - o.spanC) / 2;
  need(seam >= 0.1 && seam <= 0.6, `two H links stand ${seam.toFixed(2)} apart, not 0.1 to 0.6`);
  need(room >= 0.1 && room <= 0.6, `a centre piece has ${room.toFixed(2)} of room in its cut-out, not 0.1 to 0.6`);
  if (!L) return { L, failures, summary };
  let maxTurn = 0, maxKink = 0, length = 2 * o.pin0[0] + o.claspPins;
  for (const H of L.halves) {
    const name = H.side ? "6 o'clock" : "12 o'clock";
    length += H.length;
    H.pieces.forEach((p, i) => {
      const d = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), w = p.kind === 'H' ? o.spanH : o.spanC;
      need(Math.abs(d - w) < 1e-6, `${name}: pins ${i} and ${i + 1} are ${d.toFixed(3)} apart, not ${w}`);
      need(p.b[1] + o.thickness / 2 < D.backZ || p.b[0] - o.thickness / 2 > D.flankR, `${name}: pin ${i + 1} is inside the case`);
    });
    H.turns.forEach((t, i) => {
      maxTurn = Math.max(maxTurn, t * DEG);
      need(t > 0, `${name}: joint ${i} bends backwards`);
      need(t * DEG <= o.maxTurn, `${name}: joint ${i} turns ${(t * DEG).toFixed(1)} deg, over ${o.maxTurn}`);
    });
    // Smoothness: two neighbouring H links meet over the two joints of the centre piece between them, and each is bowed.
    const hs = H.pieces.filter(p => p.kind === 'H'), own = 2 * Math.asin(o.lenH / 2 / o.archR) * DEG;
    hs.slice(1).forEach((p, i) => {
      const kink = (hs[i].h - p.h) * DEG - own;
      maxKink = Math.max(maxKink, Math.abs(kink));
      need(Math.abs(kink) <= o.maxKink, `${name}: H links ${i + 1} and ${i + 2} meet at ${kink.toFixed(1)} deg, over ${o.maxKink}`);
    });
  }
  need(Math.abs(L.clasp.y) <= 9, `the clasp sits ${L.clasp.y.toFixed(1)} off centre`);
  Object.assign(summary, {
    seam: [L.clasp.y, L.clasp.z], pins: L.halves.map(H => H.pins.length), links: [...o.links],
    length, maxTurnDeg: maxTurn, maxKinkDeg: maxKink,
  });
  return { L, failures, summary };
}
