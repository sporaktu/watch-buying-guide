// The steel folding clasp of the Overseas straps, closed. What shows is the cover on the long piece: three arms of a
// Maltese cross round a small loop that hooks into the strap's hole, the fourth arm being the strap itself, with the two
// side arms running on as legs past the strap's edges to a push-button each, over the hinge bar. On the wrist side lie
// the steel fork that ends the short piece and the folded blades, left plain.
// Shapes read off ablogtowatch-4520v-rubber-buckle-wrist-1.jpg and ablogtowatch-5500v-leather-buckle-1.jpg, scaled by the
// strap's width there. All positions come from strapband.js.
//
// Frame: (v, x, h): v along the loop from the cross's straight edge, positive towards 6 o'clock (away from the tail),
// x across, h outward from the loop.
import * as THREE from '../../vendor/three.module.js';
import { solveStrap, smooth } from './strapband.js';
import { Soup } from './strap.js';

const NECK = 1.95, FLARE = 5.5;       // [R] a side arm's size along the strap, at the middle and at its outer end
const ARM_NECK = 1.75, ARM_END = 4.05, NOTCH = 1.1; // [R] the single arm's half widths, and how deep its end is notched
const THICK = 1.05;                  // [E] the arms' height over the strap
const BUTTON_R = 1.15, BUTTON_OUT = 0.85; // [R]
const BLADES = [-4.5, 21];           // [E] where the folded blades lie, from the hinge bar

const mix = (a, b, t) => a + (b - a) * t;
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** A rounded rectangle as a ring: centre (cx, cy), half sizes, corner radius; [across, up] pairs. */
function section(cx, cy, a, b, r, n = 4) {
  const P = [];
  for (const [sx, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2; P.push([cx + sx * (a - r) + r * Math.cos(t), cy + sy * (b - r) + r * Math.sin(t)]); }
  return P;
}

export function buildStrapClasp({ M, F, report, look = 'rubber' }) {
  const S = solveStrap(look), { o, half, uBar, uP } = S, group = new THREE.Group();
  group.name = 'strapclasp';
  const at = (v, x, h) => { const p = S.at(uBar + v, h); return [-x, p[0], p[1]]; };   // the long piece's own x
  const topOf = (v) => { const u = uBar + v; return S.lift(u) + S.top(2 * half - o.start - u); };
  const base = (v) => topOf(v) + 0.06;
  const xIn = S.frameIn, xOut = xIn + o.leg, vHinge = uP - uBar, hHinge = -0.25;
  const shine = new Soup(), satin = new Soup();

  /** An arm: a pillow over a grid (a along it, b -1..1 across), closed by a wall below its rim. */
  const arm = (na, nb, plan, crown, droop) => {
    const P = (a, b) => { const [v, x] = plan(a, b); return [v, x, base(v) + crown(a, b) - droop(x)]; };
    const rows = span(0, 1, na).map(a => span(-1, 1, nb).map(b => at(...P(a, b))));
    const up = (a, b) => { const [v, x, h] = P(a, b); return sub(at(v, x, h + 1), at(v, x, h)); };
    shine.sheet(rows, (i, j) => up(i / na, 2 * j / nb - 1));
    const rim = [...span(-1, 1, nb).map(b => [0, b]), ...span(0, 1, na).slice(1).map(a => [a, 1]), ...span(1, -1, nb).slice(1).map(b => [1, b]), ...span(1, 0, na).slice(1, -1).map(a => [a, -1])];
    const [cv, cx] = plan(0.5, 0), c = at(cv, cx, base(cv));
    // one wall per side, so its corners stay sharp
    const sides = [rim.slice(0, nb + 1), rim.slice(nb, nb + na + 1), rim.slice(nb + na, 2 * nb + na + 1), [...rim.slice(2 * nb + na), rim[0]]];
    for (const side of sides) {
      const w = [0, 1].map(k => side.map(([a, b]) => { const [v, x, h] = P(a, b); return at(v, x, k ? base(v) - 0.12 - droop(x) : h); }));
      shine.sheet(w, (i, j) => sub(w[i][j], c));
    }
    const floor = span(0, 1, na).map(a => span(-1, 1, nb).map(b => { const [v, x] = plan(a, b); return at(v, x, base(v) - 0.12 - droop(x)); }));
    shine.sheet(floor, (i, j) => up(i / na, 2 * j / nb - 1).map(q => -q));
  };
  // a steep bevel at the rim, then a nearly level pillow that is highest along the arm's middle
  const pillow = (b) => { const e = 1 - Math.abs(b); return Math.min(1, e / 0.16) ** 0.6 * 0.62 + 0.38 * (1 - b * b); };
  const droop = (x) => 1.15 * Math.max(0, (Math.abs(x) - xIn + 2.2) / (o.leg + 2.2)) ** 2;
  for (const m of [1, -1]) arm(26, 14, (a, b) => {
    const x = mix(0.55, xOut, a), t = Math.max(0, (x - 1.3) / (xOut - 1.3)), v1 = NECK + (FLARE - NECK) * t ** 1.15;
    return [v1 * (b + 1) / 2, m * x];
  }, (a, b) => THICK * pillow(b) * (a > 0.96 ? 1 - ((a - 0.96) / 0.04) * 0.3 : 1), droop);
  arm(22, 18, (a, b) => {
    const w = mix(ARM_NECK, ARM_END, a ** 1.35), reach = o.armLen - NOTCH * (1 - Math.abs(b));
    return [0.35 + (reach - 0.35) * a, w * b];
  }, (a, b) => (THICK + 0.05) * pillow(b) * (a > 0.94 ? 1 - ((a - 0.94) / 0.06) ** 2 * 0.55 : 1), () => 0);

  // the legs, from under the side arms down to the hinge
  for (const m of [1, -1]) {
    const rings = span(FLARE - 0.7, vHinge - 1.4, 26).map((v) => {
      const t = smooth((v - vHinge) / -vHinge), top = v > 0 ? base(v) - 0.95 : mix(hHinge + 1.3, base(0) - 0.95, t), end = Math.max(0, (vHinge - v) / 1.4), deep = mix(2.5, 1.7, t), e = Math.sqrt(Math.max(0.04, 1 - end * end));
      return section(m * (xIn + o.leg / 2), end > 0 ? hHinge : top - deep / 2, o.leg / 2, (deep / 2) * e, Math.min(0.28, deep / 2 * e), 4).map(([x, h]) => at(v, x, h));
    });
    shine.loft(rings);
    // push-button: a collar, a stem and a low dome
    const disc = [[0, 0.02], [0, BUTTON_R + 0.0], [0.12, BUTTON_R], [0.12, BUTTON_R - 0.18], [BUTTON_OUT - 0.2, BUTTON_R - 0.18], [BUTTON_OUT - 0.06, BUTTON_R - 0.3], [BUTTON_OUT, BUTTON_R - 0.6], [BUTTON_OUT + 0.05, 0.02]];
    for (let k = 1; k < disc.length; k++) {
      const rows = [disc[k - 1], disc[k]].map(([d, r]) => Array.from({ length: 28 }, (_, j) => { const t = j / 28 * 2 * Math.PI; return at(vHinge + r * Math.cos(t), m * (xOut - 0.02 + d), hHinge + r * Math.sin(t)); }));
      const [a, b] = [disc[k - 1], disc[k]], dx = b[1] - a[1], dy = b[0] - a[0], c = at(vHinge, m * xOut, hHinge), side = sub(at(vHinge, m * (xOut + 1), hHinge), c);
      shine.sheet(rows, (i, j) => { const q = sub(rows[i][j], at(vHinge, m * (xOut - 0.02 + [a, b][i][0]), hHinge)), l = Math.hypot(...q) || 1; return q.map((v, n) => dy * v / l - dx * side[n]); }, { closed: true });
    }
  }
  // the loop at the cross's middle, over its edge and down into the hole
  const hook = [[1.25, 0.6], [1.1, 1.05], [0.75, 1.36], [0.25, 1.5], [-0.3, 1.42], [-0.85, 1.12], [-1.3, 0.75], [-1.62, 0.1], [-1.85, -0.8], [-1.9, -1.8]];
  shine.loft(hook.map(([v, h], i) => {
    const a = hook[Math.max(0, i - 1)], b = hook[Math.min(hook.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nv = -(b[1] - a[1]) / l, nh = (b[0] - a[0]) / l, w = mix(1.0, 0.68, smooth((0.4 - v) / 1.6));
    return section(0, 0, w, 0.3, 0.2, 3).map(([x, q]) => at(v + nv * q, x, base(v) + h + nh * q));
  }));

  // on the wrist side: the fork that ends the short piece, two half tubes on the hinge line with a gap for the blades' stud
  const w = S.width(S.lenShort) / 2, bar = (soup, vs, x0, x1, h0, h1, r = 0.15) => soup.loft(vs.map(v => section((x0 + x1) / 2, (h0 + h1) / 2, (x1 - x0) / 2, (h1 - h0) / 2, Math.min(r, (h1 - h0) / 2.1), 3).map(([x, h]) => at(v, x, h))));
  for (const m of [1, -1]) {
    const x0 = 1.35, x1 = w - 0.15, tube = [x0, x0 + 0.12, x1 - 0.12, x1].map((x, i) => Array.from({ length: 24 }, (_, j) => { const t = j / 24 * 2 * Math.PI, r = i % 3 ? 1.12 : 1.0; return at(vHinge + r * Math.cos(t), m * x, hHinge - 0.1 + r * Math.sin(t)); }));
    satin.loft(tube);
    const arms = [m * x0, m * x1].sort((a, b) => a - b);
    bar(satin, span(vHinge - (look === 'rubber' ? 2.6 : 1.9), vHinge - 0.4, 3), ...arms, -o.down - 0.18, -o.down + 0.5);
  }
  if (look === 'rubber') bar(satin, span(vHinge - 5.6, vHinge - 2.4, 4), -(w - 0.9), w - 0.9, -o.down - 0.18, -o.down + 0.4);

  // the blades, folded flat between strap and wrist: an outer frame of two rails and a narrower plate within it
  const under = -o.down - 0.32, V = span(vHinge + BLADES[0], vHinge + BLADES[1], 26), rail = w - 1.0;
  for (const m of [1, -1]) bar(shine, V, ...[m * rail, m * (rail - 1.9)].sort((a, b) => a - b), under - 1.0, under, 0.22);
  for (const v of [V[0], V[V.length - 1]]) shine.loft([-rail - 0.25, -rail - 0.1, rail + 0.1, rail + 0.25].map((x, i) => Array.from({ length: 18 }, (_, j) => { const t = j / 18 * 2 * Math.PI, r = i % 3 ? 0.62 : 0.5; return at(v + r * Math.cos(t), x, under - 0.6 + r * Math.sin(t)); })));
  const inner = span(vHinge + 0.5, vHinge + BLADES[1] - 0.2, 20);
  for (const m of [1, -1]) bar(satin, inner, ...[m * (rail - 2.15), m * 1.9].sort((a, b) => a - b), under - 0.85, under - 0.1, 0.18);
  for (const [a, b] of [[vHinge + 0.5, vHinge + 4], [vHinge + BLADES[1] - 4, vHinge + BLADES[1] - 0.2]]) bar(satin, span(a, b, 4), -2.1, 2.1, under - 0.84, under - 0.11, 0.18);

  const own = [], spare = (c) => { const m = new THREE.MeshPhysicalMaterial(c); own.push(m); return m; };
  const meshes = [shine.mesh((M && M.polished) || spare({ color: 0xc8cacc, metalness: 1, roughness: 0.06 }), 'strapclasp-polished'), satin.mesh((F && F.lever) || spare({ color: 0x8d9094, metalness: 1, roughness: 0.5 }), 'strapclasp-blasted')];
  meshes[0].receiveShadow = false;      // the lamps' shadow map draws steps on a mirror
  meshes.forEach(m => group.add(m));

  if (report) {
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...checkClasp(S, base, xIn).map(f => `strapclasp: ${f}`));
    report.strapClasp = { cross: +uBar.toFixed(2), width: +(2 * xOut).toFixed(2), triangles: shine.triangles + satin.triangles, drawCalls: meshes.length };
  }
  return { group };
}

/** What the cover and blades must clear; the strap's own checks are strapband.js's. */
export function checkClasp(S, base, xIn) {
  const { o, half, uBar, uP } = S, bad = [];
  for (let v = -o.frameEnd; v <= FLARE; v += 0.5) {
    const s = 2 * half - o.start - uBar - v, w = Math.max(S.width(s), uBar + v < uP ? S.width(uBar + v - o.start) : 0) / 2;
    if (w > xIn - 0.1) { bad.push(`the strap (${(2 * w).toFixed(2)}) does not fit between the cover's legs (${(2 * xIn).toFixed(2)})`); break; }
  }
  for (let v = 0; v <= o.armLen; v += 0.5) if (base(v) < S.lift(uBar + v) + S.top(2 * half - o.start - uBar - v)) { bad.push('the cross cuts into the strap'); break; }
  const k = S.keepers[0];
  if (uP + BLADES[0] - 0.7 < k.u + k.w / 2) bad.push('the blades run into the fixed keeper');
  const last = S.frame(uP + BLADES[1]);
  if (last.nz > -0.6) bad.push('the blades reach round the side of the wrist');
  return bad;
}
