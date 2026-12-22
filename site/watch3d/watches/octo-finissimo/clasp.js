// The clasp: the last piece of each half, meeting at the seam under the wrist, and the butterfly folded inside.
// Outside each half is a link's ears, notch and satin band, a deep polished groove across the whole width, and a plain plate
// up to the seam; the plate on the 6 o'clock half carries BVLGARI, its letters' heads away from the seam and read towards
// the crown (Fratello s2-06: the case back under it shows which half is which; Monochrome wrist-7 agrees).
// Inside: two blades that meet over the seam, each with two cuts that end in a round hole, and beside them the arms of the
// forks (aBlogtoWatch s1-10, s1-15; the blue sister, same clasp). No engraving is seen in there, so it is left plain.
import * as THREE from '../../vendor/three.module.js';
import { rng, insetPoly } from '../../kit/geo.js';
import { BAND, solveBand } from './band.js';
import { wordmark } from './logo.js';
import { Steel, seat, addLink, widths, R, P, HAIR } from './links.js';

const SEAM = 0.11;                 // [R] half the open line between the two plates
const PLATE = 4.05, GROOVE = 0.75, DEEP = 0.42;   // [R] seam to groove, the groove's width; [E] its depth
const SCREW = { in: 1.15, r: 0.62 };              // [R] slotted pin in each flank, from the plate's end
const NAME = { cap: 1.4, width: 14.2, up: 2.1, deep: 0.06, slope: 0.04 };  // [R] BVLGARI: capital height, width, its middle from the plate's end; [E] how deep it is cut, and how far its walls lean in
// --- the blades. s: along the band from the seam; x across; heights over the band's inside line, mm ---
const RISE = [[0, 1.35], [3.2, 1.35], [5.6, 1.2], [8.2, 0.92], [11, 0.86], [13.5, 1.0], [15.6, 1.1], [17.2, 1.15]];   // [E] the wave seen in s1-15
const LEN = 17.2, THICK = 0.62;    // [R] seam to the fork's far end; [E]
const BLADE = 2.72, ARM = [2.8, 5.0], ARM_END = 0.16;   // [R] half width of the blade, the arms beside it, their ends short of the seam
const CUT = { x: 1.3, hole: 6.3, turn: 2.7, out: 1.35, w: 0.26, r: 0.43 };   // [R] the cuts: distance from the middle, the hole's s, where the curve starts and where it leaves the blade

/** Straight between the points, eased at them. */
const wave = (s) => { let i = 0; while (i < RISE.length - 2 && s > RISE[i + 1][0]) i++; const [a, u] = RISE[i], [b, v] = RISE[i + 1], t = Math.min(1, Math.max(0, (s - a) / (b - a))); return u + (v - u) * t * t * (3 - 2 * t); };

/**
 * The true outline of letters drawn as overlapping pieces: closed runs of points, anticlockwise round the ink and clockwise
 * round a counter. Each piece is first swollen by a hair of its own, so that no two edges lie on one another.
 */
function inkOf(pieces) {
  const area = (l) => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
  const rings = pieces.map(({ outer }, i) => insetPoly(area(outer) > 0 ? outer : outer.slice().reverse(), -0.002 - 0.0007 * (i % 7)));
  const inside = (l, [x, y]) => l.reduce((c, p, i) => { const q = l[(i + 1) % l.length]; return (p[1] > y) !== (q[1] > y) && x < p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) ? !c : c; }, false);
  const key = (p) => p.map(v => Math.round(v * 1e6)).join(), next = new Map();
  rings.forEach((l, i) => l.forEach((a, k) => {
    const b = l[(k + 1) % l.length], dx = b[0] - a[0], dy = b[1] - a[1], cuts = [[0, a], [1, b]];
    rings.forEach((m, j) => j !== i && m.forEach((c, n) => {
      const d = m[(n + 1) % m.length], ex = d[0] - c[0], ey = d[1] - c[1], w = dx * ey - dy * ex; if (Math.abs(w) < 1e-12) return;
      const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / w, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / w;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push([t, [a[0] + dx * t, a[1] + dy * t]]);
    }));
    cuts.sort((p, q) => p[0] - q[0]);
    for (let n = 0; n + 1 < cuts.length; n++) { const p = cuts[n][1], q = cuts[n + 1][1], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (key(p) !== key(q) && !rings.some((m, j) => j !== i && inside(m, mid))) next.set(key(p), [p, key(q)]); }
  }));
  const out = [];
  while (next.size) {
    const run = []; let k = next.keys().next().value;
    while (next.has(k)) { const [p, to] = next.get(k); next.delete(k); if (!run.length || Math.hypot(p[0] - run[run.length - 1][0], p[1] - run[run.length - 1][1]) > 0.012) run.push(p); k = to; }
    if (run.length > 2 && Math.abs(area(run)) > 1e-3) out.push({ run, ink: area(run) > 0, has: (p) => inside(run, p) });
  }
  return out;
}

export function buildClasp({ F, report = {} }) {
  const group = new THREE.Group(), { L, line } = solveBand(), n = BAND.segments, K = new Steel(), A = L.pins[n], end = BAND.head - SEAM;
  const ink = inkOf(wordmark(NAME.cap, { width: NAME.width })), on = ([u, v]) => [u, end - NAME.up - v], r = rng(103297);
  const g1 = BAND.head - SEAM - PLATE, w = widths(n);
  for (const sy of [1, -1]) {
    K.place(seat(A, L.headHeading, sy), [r() * 9, r() * 9]);
    addLink(K, w, { clasp: { end, groove: [g1 - GROOVE, g1, DEEP], cut: sy < 0 ? ink.filter(l => l.ink).map(l => l.run.map(on)) : [] }, pins: [{ y: end - SCREW.in, z: 0, r: SCREW.r, slotted: true }] });
  }
  // the floor of the open line at the seam: a dark sheet let into both plates
  const x9 = BAND.widthClasp / 2 - 0.1, z9 = L.seam[1];
  K.place(null);
  for (const [z, n9] of [[z9 - 0.1, -1], [z9 + 0.1, 1]]) K.dark.face([[-x9, -0.5, z], [x9, -0.5, z], [x9, 0.5, z], [-x9, 0.5, z]], [0, 0, n9]);

  // --- BVLGARI, cut in: the plate is open along the letters' outline, and its walls lean down to a grey floor. They lean only a
  // little in their normals and carry their light in their greys (over 1 is brighter than the plate): true mirrors this small
  // broke into dashes. Those at a letter's foot are the bright line of the photographs, those at its head are in shade ---
  K.place(seat(A, L.headHeading, -1), [r() * 9, r() * 9]);
  const low = (l) => insetPoly(l.run, NAME.slope).map(on).map(([x, y]) => [x, y, R - NAME.deep]), level = (l) => l.run.map(on).map(([x, y]) => [x, y, R]);
  for (const l of ink) {
    const a = level(l), b = low(l), holes = l.ink ? ink.filter(q => !q.ink && l.has(q.run[0])) : [];
    if (l.ink) K.satin.face(b, [0, 0, 1], [0, 1, 0], { holes: holes.map(low), g: 0.45 });
    else K.satin.face(a, [0, 0, 1], [0, 1, 0]);                                                            // the island inside a letter
    l.run.forEach((p, i) => {
      const j = (i + 1) % l.run.length, q = l.run[j], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nu = -(q[1] - p[1]) / d, nv = (q[0] - p[0]) / d;   // the way into the ink
      K.satin.face([a[i], a[j], b[j], b[i]], [nu * 0.2, -nv * 0.2, 1], [0, 1, 0], { g: 0.3 + 1.3 * Math.min(1, Math.max(0, 0.45 + 0.9 * nv - 0.4 * nu)) });
    });
  }

  // --- the folded blades ---
  const B = new Steel(), base = (s) => {                                  // the band's inside line at s, and the way in to the wrist
    if (s <= BAND.head) {                                                 // level, then easing into the first joint's lean
      const q = line(n), t = Math.min(1, Math.max(0, (s - 3) / (BAND.head - 3))), a = Math.atan2(-q.N[0], -q.N[1]) * t * t * (3 - 2 * t);
      return [s + Math.sin(a) * R, L.seam[1] + Math.cos(a) * R, Math.sin(a), Math.cos(a)];
    }
    const q = line(n - (s - BAND.head) / P);
    return [q.P[0] - q.N[0] * R, q.P[1] - q.N[1] * R, -q.N[0], -q.N[1]];
  };
  const spine = (s, d = 0) => { const [y, z, a, b] = base(s), h = wave(s) - d; return [y + a * h, z + b * h]; };
  const lean = (s) => { const a = spine(Math.max(0, s - 0.05)), b = spine(s + 0.05), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return s < 0.06 ? [0, 1] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  /** A strip of sheet from s0 to s1 between x = a(s) and b(s), its face towards the wrist, with sides, ends and back. */
  const sheet = (S, s0, s1, a, b, { lift = 0, thick = THICK, shade = 1, steps = 44 } = {}) => {
    const run = Array.from({ length: steps + 1 }, (_, i) => s0 + (s1 - s0) * i / steps), pt = (x, s, d) => [x, ...spine(s, d - lift)];
    S.grid(run.map(s => [a(s), b(s)].map(x => ({ p: pt(x, s, 0), n: [0, ...lean(s)], uv: [s, x], g: shade }))));
    if (!thick) return;
    S.grid(run.map(s => [a(s), b(s)].map(x => ({ p: pt(x, s, thick), n: [0, ...lean(s).map(v => -v)], uv: [s, x], g: 0.35 }))));
    for (const [x, m] of [[a, -1], [b, 1]]) S.grid(run.map(s => [0, thick].map(d => ({ p: pt(x(s), s, d), n: [m, 0, 0], uv: [s, d], g: d ? 0.4 : 0.9 }))));
    for (const [s, m] of [[s0, -1], [s1, 1]]) { const [u, v] = lean(s); S.face([pt(a(s), s, 0), pt(b(s), s, 0), pt(b(s), s, thick), pt(a(s), s, thick)], [0, m * v, -m * u], [1, 0, 0], { g: 0.6 }); }
  };
  const line3 = (S, s0, s1, x) => sheet(S, s0, s1, (s) => x(s) - HAIR / 2, (s) => x(s) + HAIR / 2, { lift: 0.012, thick: 0 });   // the eased edge of a blade
  for (const sy of [1, -1]) {
    B.place({ p: ([x, y, z]) => [x, sy * y, z], n: ([x, y, z]) => [x, sy * y, z] }, [r() * 9, r() * 9]);
    const { satin: S, bright: W, dark: N } = B;
    sheet(S, 0, LEN, () => -BLADE, () => BLADE);
    sheet(N, 0.02, LEN - 0.2, () => -ARM[1] + 0.3, () => ARM[1] - 0.3, { lift: -THICK * 0.6, thick: 0 });              // the floor under the open lines
    for (const m of [1, -1]) {
      const inner = (s) => ARM[0] + (s < 1.1 ? 1.1 - Math.sqrt(Math.max(0, 1.21 - (1.1 - s) ** 2)) : 0), lo = (s) => Math.min(m * inner(s), m * ARM[1]), hi = (s) => Math.max(m * inner(s), m * ARM[1]);
      sheet(S, ARM_END, LEN, lo, hi, { steps: 60 });
      line3(W, ARM_END, LEN, () => m * (ARM[1] - 0.05)); line3(W, 1.2, LEN, () => m * (ARM[0] + 0.05)); line3(W, 1.4, LEN, () => m * (BLADE - 0.05));
      // a cut: in from the blade's edge near the seam, round, and along to its hole
      const c = CUT, path = [...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI / 2; return [BLADE + 0.05 - (BLADE + 0.05 - c.x) * Math.sin(a), c.turn - (c.turn - c.out) * Math.cos(a)]; }), ...Array.from({ length: 12 }, (_, i) => [c.x, c.turn + (c.hole - c.turn) * (i + 1) / 12])];
      const up = 0.012, flatAt = (x, s) => ({ p: [m * x, ...spine(s, -up)], n: [0, ...lean(s)] });
      N.grid(path.map(([x, s], i) => {
        const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (q[1] - p[1]) / l * c.w / 2, b = -(q[0] - p[0]) / l * c.w / 2;
        return [flatAt(x + a, s + b), flatAt(x - a, s - b)];
      }));
      N.grid([0, 1].map(k => Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return flatAt(c.x + k * c.r * Math.cos(a), c.hole + k * c.r * Math.sin(a)); })));
      W.grid([c.r, c.r + HAIR].map(q => Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return flatAt(c.x + q * Math.cos(a), c.hole + q * Math.sin(a)); })));
    }
    // the hinge at the fork's far end: a round bar across, under the blades' ends
    const [y, z] = spine(LEN - 0.05, 0.55);
    S.turned([[0, -ARM[1], 0, -1], [0.56, -ARM[1], 0, -1], [0.56, -ARM[1], 1, 0], [0.56, ARM[1], 1, 0], [0.56, ARM[1], 0, 1], [0, ARM[1], 0, 1]], 22, { axis: 'x', at: [0, y, z] });
  }
  K.into(group, F, 'clasp');
  for (const [f, m, t] of [[B.satin, F.brushedAO, 'satin'], [B.bright, F.polishedAO, 'polished'], [B.dark, F.shadow, 'cuts']]) group.add(f.mesh(m, `clasp blades ${t}`));

  // The blades must lie clear of the links' inside, corner by corner of the band.
  let room = Infinity;
  for (let s = 0; s <= LEN; s += 0.2) { const [y, z] = spine(s, THICK); for (const p of L.pins) room = Math.min(room, Math.hypot(y - p[0], z - p[1]) - R); }
  if (room < 0.05) (report.warnings = report.warnings || []).push(`clasp: a blade comes within ${room.toFixed(2)} of a link`);
  report.clasp = { bladeClear: +room.toFixed(2) };
  return { group };
}
