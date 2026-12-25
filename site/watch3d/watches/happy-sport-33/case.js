// The Happy Sport's mid-case: a round polished band and four lugs that flow out of it in one body, the scoop and the well round the crown,
// the upright round wall between the lugs, the four faceted studs through the lugs and the two bars between them.
//
// How the body is made. Seen from the crown the case has one outer face, upright and plain, inside a closed ridge that runs along the top of
// the flank, round the stud and back along its foot. Outside that ridge a bevel goes all the way round to the crest: the outer slope of the
// band, the bevel of the lug, the round of its end and the dark chamfer under the flank are one strip. So each quarter is one sheet from the
// middle of the band's top over the lug's end to the middle of its foot (u, 0 to 6), and across it (v) the flat top, a soft turn at the
// crest and the bevel to the ridge; the flank fills the ridge. Highlights run unbroken from band into lug. Lines are splines, never tables.
// Tricks: the well round the crown is cut out of the finished sheets, and its wall grows from the cut's own edge, so it cannot gape.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, TAU, DEG } from '../../kit/geo.js';
import { D, curve } from './dims.js';

const { studY: SY, studZ: SZ, lugEndR: NOSE, caseTop: TOP } = D, FULL = D.caseR;
// NOT IN DIMS: the outline from y 8.2 on, [R] the silhouette of 278608-3002_01, both sides and both ends, with the camera's shift taken out.
// It leaves the circle earlier and more softly than D.outline (up to 0.1 inside it from y 8 to 10.6).
const OUT0 = 8.2, OUTLINE = [[9.2, 13.64], [10.2, 12.875], [11, 12.275], [11.8, 11.81], [12.8, 11.37], [14, 10.98], [15.4, 10.72], [16.8, 10.57], [18.3, 10.45]];
const RIDGE = NOSE - 1;                  // NOT IN DIMS: [R] side: the ridge goes round the stud 1.84 from its middle, the bevel outside it 1.0 high
const LOW = 0.85;                        // NOT IN DIMS (flankLow 0.88): [R] side: the flank's foot
const CREST = [D.bezelR, 15.6];          // NOT IN DIMS: the crest on the band, above (just under the bezel's edge) and below ([R] back: the chamfer is 0.9 wide)
// the crest's line from above on the lug, [y, x]: [R] front, where the lug's flat top turns into its bevel; [R] back, the edge of the underside
const CREST_UP = [[9.4, 12.2], [10.4, 11.45], [11.75, 10.6], [13, 10.12], [14.5, 9.84], [16.2, D.lugTopX], [19, D.lugTopX]];
const CREST_LOW = [[9.6, 12.28], [10.69, 11.41], [12.22, 10.63], [13.74, 10.12], [15.4, 9.83], [16.6, D.lugTopX], [19, D.lugTopX]];
const EDGE = 0.1, FILLET = 0.45;         // [R] the inner edges' small round; the corner where a lug meets the wall between the lugs

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
/** y -> x through [[y, x], ...], smooth to the second derivative, starting at slope s0 and ending flat in curvature. */
function spline(pts, s0) {
  const n = pts.length, h = [], a = [], b = [], c = [], d = [];
  for (let i = 0; i < n - 1; i++) h.push(pts[i + 1][0] - pts[i][0]);
  const g = (i) => (pts[i + 1][1] - pts[i][1]) / h[i];
  for (let i = 0; i < n; i++) { a[i] = i ? h[i - 1] : 0; c[i] = i < n - 1 ? h[i] : 0; b[i] = i === n - 1 ? 1 : 2 * (a[i] + c[i]); d[i] = i === n - 1 ? 0 : 6 * (g(i) - (i ? g(i - 1) : s0)); if (i === n - 1) a[i] = 0; }
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
  const m = Array(n); m[n - 1] = d[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = (d[i] - c[i] * m[i + 1]) / b[i];
  return (y) => {
    let i = 0; while (i < n - 2 && y > pts[i + 1][0]) i++;
    const t = y - pts[i][0], k = h[i], [, p] = pts[i], [, q] = pts[i + 1];
    return p + t * ((q - p) / k - k * (2 * m[i] + m[i + 1]) / 6) + t * t * m[i] / 2 + t * t * t * (m[i + 1] - m[i]) / (6 * k);
  };
}
/** The band's circle up to y0, then a spline that leaves it without a corner. */
const along = (r, y0, pts) => { const x0 = Math.sqrt(r * r - y0 * y0), f = spline([[y0, x0], ...pts], -y0 / x0); return (y) => (y <= y0 ? Math.sqrt(r * r - y * y) : f(y)); };
const PHI = Math.asin(OUT0 / FULL), outX = along(FULL, OUT0, OUTLINE), upX = along(CREST[0], CREST[0] * Math.sin(PHI), CREST_UP), lowX = along(CREST[1], CREST[1] * Math.sin(PHI), CREST_LOW);

/** Seen from the side: level at z until y0, then one easy bend into the round of radius r about the stud, which it meets at angle a. */
function flow(z, y0, r, a) {
  const e = [SY + r * Math.cos(a), SZ + r * Math.sin(a)], s = Math.sign(a), t = [-s * Math.sin(a), s * Math.cos(a)], back = (z - e[1]) / t[1], k = 0.6;
  const P = [[y0, z], [y0 + k * (e[0] + back * t[0] - y0), z], [e[0] + k * back * t[0], e[1] + k * back * t[1]], e];
  const at = (q, j) => { const w = 1 - q; return w * w * w * P[0][j] + 3 * w * w * q * P[1][j] + 3 * w * q * q * P[2][j] + q * q * q * P[3][j]; };
  return { end: e[0], z(y) { if (y <= y0) return z; let lo = 0, hi = 1.05; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (at(m, 0) < y) lo = m; else hi = m; } return at(lo, 1); } };
}
// [R] side, 278608-3002_05: the crest and the ridge over the lug, the ridge and the crest under it, and where each goes over into its round
const A = { crest: 60 * DEG, ridge: 60 * DEG, low: -135 * DEG, under: -115 * DEG };
const crestZ = flow(TOP, 13, NOSE, A.crest), ridgeZ = flow(D.flankTop, 10.5, RIDGE, A.ridge), footZ = flow(LOW, 13.2, RIDGE, A.low), underZ = flow(0, 12.1, NOSE, A.under);
/** The upper and lower side: the lug's sink, but between the lugs the case stays level. */
const top = (x, y) => lerp(TOP, crestZ.z(y), smooth(6.6, D.lugIn, x)), bottom = (x, y) => underZ.z(y) * smooth(6.6, D.lugIn, x);

// beside the crown the flank's ridge dips and its foot with it. [R] side: 3.42 at y 2.6, 3.82 at 3.7, 4.12 at 4.9, 4.3 at 6.2
const near = (y) => { const d = Math.max(0, Math.abs(y) - 1.6); return Math.exp(-d * d / (d + 1) / 1.95); };
// the scoop over the crown, plain between two clear edges. [R] side of 6013 and 3010: they run from 4.2 to either side at the bezel to 1.0 at the crown's top. f: from the crest (0) to the ridge (1)
const scoopW = (f) => 0.7 + 4.1 * Math.max(0, 1 - f) ** 1.6, scoopD = (f) => 0.05 + 0.75 * f * (1 - f);

// the inner edge from above: the wall between the lugs, a fillet, the lug's inner face. path(t): [x, y, the way into the metal], from the middle
// of the wall (0) by the wall's end (1) to the fillet's (2) and on up the lug
const FC = [D.lugIn - FILLET, Math.sqrt((D.lugCutR + FILLET) ** 2 - (D.lugIn - FILLET) ** 2)], A0 = Math.atan2(FC[0], FC[1]);
const path = (t) => {
  if (t > 2) return [D.lugIn, FC[1] + t - 2, 1, 0];
  const a = t <= 1 ? A0 * t : lerp(Math.PI * 1.5 - A0, TAU, t - 1), k = t <= 1 ? [Math.sin(a), Math.cos(a)] : [Math.cos(a), Math.sin(a)];
  return t <= 1 ? [D.lugCutR * k[0], D.lugCutR * k[1], -k[0], -k[1]] : [FC[0] + FILLET * k[0], FC[1] + FILLET * k[1], ...k];
};
const RING = D.lugCutR - EDGE, ARC = [RING * (Math.PI / 2 - A0 - PHI), (FILLET + EDGE) * (Math.PI / 2 + A0)];     // the edge's own line from the band to the fillet's end: a ring, then the fillet
const AHEAD = 1.4;                       // the edge runs ahead of the crest, or the flat's lines would cross at the fillet
const inner = (q) => { const l = (1 - (1 - q) ** AHEAD) * (ARC[0] + ARC[1]); if (l < ARC[0]) { const a = PHI + l / RING; return [RING * Math.cos(a), RING * Math.sin(a)]; } const [x, y, mx, my] = path(1 + (l - ARC[0]) / ARC[1]); return [x + mx * EDGE, y + my * EDGE]; };

// how far the crest has come along the lug when the ridge has done t of its way: it starts at the ridge's own pace, so the bevel's lines do not turn at the joint
const run = (up) => { const r = CREST[up ? 0 : 1], y0 = r * Math.sin(PHI), all = (up ? crestZ : underZ).end - y0; return { y0, a: r / FULL * ((up ? ridgeZ : footZ).end - OUT0), all }; }, RUN = [run(false), run(true)];
const crestY = (t, up) => { const { y0, a, all } = RUN[+up]; return y0 + a * t + (all - a) * t * t; };
const crestT = (y, up) => { const { y0, a, all } = RUN[+up], b = all - a; return (-a + Math.sqrt(a * a + 4 * b * (y - y0))) / (2 * b); };
/** The three lines of a quarter at u: { i: the flat's inner end, c: crest, g: ridge }. crown: the side with the crown. */
function lines(u, crown) {
  const up = u <= 3, k = up ? u : 6 - u, dip = (y) => (crown ? near(y) : 0);
  if (k <= 1) {
    const a = k * PHI, s = Math.sin(a), c = Math.cos(a), r = CREST[up ? 0 : 1], y = FULL * s;
    return { i: [RING * c, RING * s, up ? TOP : 0], c: [r * c, r * s, up ? TOP : 0], g: [FULL * c, y, up ? D.flankTop - 1.4 * dip(y) : LOW - 0.62 * dip(y)] };
  }
  if (k <= 2) {
    const t = k - 1, cz = up ? crestZ : underZ, gz = up ? ridgeZ : footZ, yc = crestY(t, up), yg = lerp(OUT0, gz.end, t), end = crestT(FC[1], up), [X, Y] = t < end ? inner(t / end) : [D.lugIn + EDGE, yc];
    return { i: [X, Y, (up ? top : bottom)(X, Y)], c: [(up ? upX : lowX)(yc), yc, cz.z(yc)], g: [outX(yg), yg, gz.z(yg) - (up ? 1.4 : 0.62) * dip(yg)] };
  }
  const t = 3 - k, a = (up ? A.crest : A.under) * t, b = (up ? A.ridge : A.low) * t, yc = SY + NOSE * Math.cos(a), zc = SZ + NOSE * Math.sin(a), yg = SY + RIDGE * Math.cos(b);
  return { i: [D.lugIn + EDGE, yc, zc], c: [D.lugTopX, yc, zc], g: [outX(yg), yg, SZ + RIDGE * Math.sin(b)] };
}

const US = 0.36;                         // the share of the band's stations that lie in the scoop
/** A point of a quarter's body: v 0 to 1 the flat, 1 to 2 the bevel. */
function body(u, v, crown) {
  const f = clamp(v - 1); let w = u, wu = 0;
  if (crown && u < 1) { wu = Math.asin(scoopW(f) / 16) / PHI; w = u < US ? wu * u / US : lerp(wu, 1, (u - US) / (1 - US)); }
  const { i, c, g } = lines(w, crown), k = Math.abs(3 - u), up = smooth(3.6, 2.6, u), soft = lerp(0.08, lerp(0.25, 0.13, smooth(0.9, 1.6, 3 - k)), up);
  const wide = Math.hypot(c[0] - i[0], c[1] - i[1], c[2] - i[2]), fall = Math.hypot(g[0] - c[0], g[1] - c[1], g[2] - c[2]);
  const flat = (t) => { const p = mix(i, c, t); if (u > 1 && u < 5 && k > 1 - 1e-9) p[2] = (u < 3 ? top : bottom)(p[0], p[1]); return p; };
  const bow = lerp(lerp(0.09, 0.05, smooth(1, 2, 3 - k)), 0.03, 1 - up), dir = [g[0] - c[0], g[1] - c[1], g[2] - c[2]];
  // square to the bevel and to the crest's own direction, outwards
  const e = 2e-3, c0 = lines(w - e, crown).c, c1 = lines(w + e, crown).c, d = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]];
  const n = [dir[1] * d[2] - dir[2] * d[1], dir[2] * d[0] - dir[0] * d[2], dir[0] * d[1] - dir[1] * d[0]], l = Math.hypot(...n), out = n.map((x) => x / l);
  const bevel = (t) => { const b = bow * 4 * t * (1 - t), p = mix(c, g, t); return [p[0] + out[0] * b, p[1] + out[1] * b, p[2] + out[2] * b]; };
  const ta = 1 - Math.min(0.9, soft / wide), tb = soft / fall;
  let p;
  if (v <= ta) p = flat(v); else if (v >= 1 + tb) p = bevel(f);
  else { const q = (v - ta) / (1 + tb - ta), a = flat(ta), b = bevel(tb); p = mix(mix(a, c, q), mix(c, b, q), q); }
  if (wu && Math.abs(w) < wu) { const d = scoopD(f) * smooth(1, 0.74, Math.abs(w / wu)) * smooth(0, 0.12, f), r = Math.hypot(p[0], p[1]); p[0] -= d * p[0] / r; p[1] -= d * p[1] / r; }
  return p;
}
/** The flank between the two ridges, v 0 above to 1 below. */
function flank(u, v, crown) {
  const a = body(u, 2, crown), b = lines(6 - u, crown).g, y = lerp(a[1], b[1], v);
  return [outX(Math.abs(y)), y, lerp(a[2], b[2], v)];
}

/** A sheet over the stations us, vs with true normals (small steps, not the grid's). s: [1 or -1, 1 or -1], the quarter it is for. */
function sheet(point, us, vs, s, { cut = null, turn = false } = {}) {
  const at = (u, v) => { const p = point(u, v); return [p[0] * s[0], p[1] * s[1], p[2]]; }, e = 2e-3, sg = s[0] * s[1] * (turn ? -1 : 1);
  const u0 = us[0], u1 = us[us.length - 1], v0 = vs[0], v1 = vs[vs.length - 1], P = [], N = [];
  for (const u of us) for (const v of vs) {
    const a = at(u0 === 0 ? u - e : Math.max(u0, u - e), v), b = at(Math.min(u1, u + e), v), c = at(u, Math.max(v0, v - e)), d = at(u, Math.min(v1, v + e));
    const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = sg * Math.hypot(...n) || 1;
    P.push(at(u, v)); N.push([n[0] / l, n[1] / l, n[2] / l]);
  }
  const w = vs.length, tris = [], F3 = (a, b, c) => tris.push(sg > 0 ? [a, b, c] : [a, c, b]);
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; F3(a, a + w, a + w + 1); F3(a, a + w + 1, a + 1); }
  const pos = [], nor = [], put = (p, n) => { pos.push(...p); nor.push(...n); };
  for (const t of tris) {
    const V = t.map((k) => ({ p: P[k], n: N[k], g: cut ? cut.keep(P[k]) : 1 }));
    if (V.every((q) => q.g >= 0)) { for (const q of V) put(q.p, q.n); continue; }
    if (V.every((q) => q.g < 0)) continue;
    const poly = [], rim = [];
    for (let k = 0; k < 3; k++) {
      const a = V[k], b = V[(k + 1) % 3]; if (a.g >= 0) poly.push(a);
      if ((a.g < 0) !== (b.g < 0)) {
        let lo = 0, hi = 1; const low = a.g >= 0; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if ((cut.keep(mix(a.p, b.p, m)) >= 0) === low) lo = m; else hi = m; }
        const n = mix(a.n, b.n, lo), l = Math.hypot(...n), c = { p: mix(a.p, b.p, lo), n: n.map((x) => x / l), out: a.g >= 0 }; poly.push(c); rim.push(c);
      }
    }
    for (let k = 1; k < poly.length - 1; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) put(q.p, q.n);
    if (rim.length === 2) cut.rim.push(rim[0].out ? [rim[0].p, rim[1].p] : [rim[1].p, rim[0].p]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), join = (...l) => [...new Set(l.flat().map((x) => +x.toFixed(6)))].sort((a, b) => a - b);

// --- the well round the crown: round at its sides, cut straight across the top behind the crown. NOT IN DIMS (crownWellR 3.05): [R] side: 2.45 from the crown's axis above it, 3.4 at the upper corners, 3.15 beside it; back: in to 15.3 from the watch's middle
const WELL = 15.3, wellR = (y, z) => { const h = z - D.crownZ, l = Math.hypot(y, h) || 1, a = Math.acos(h / l) / DEG, side = D.crownWellR + 0.08 + 0.27 * Math.exp(-(((a - 48) / 20) ** 2)); return h > 0 ? Math.min(side, 2.45 * l / h) : side; };
const makeWell = () => ({ rim: [], keep: (p) => Math.max(Math.hypot(p[1], p[2] - D.crownZ) - wellR(p[1], p[2]), WELL - p[0]) });
function wellWall(rim) {
  const pos = [], nor = [], n = (p) => { const l = Math.hypot(p[1], p[2] - D.crownZ); return [0, -p[1] / l, -(p[2] - D.crownZ) / l]; }, put = (p, q) => { pos.push(...p); nor.push(...q); };
  // three corners, turned so that they face the way their normals do
  const tri = (...t) => { const [a, b, c] = t.map((q) => q[0]), w = [1, 2, 0].map((i, k) => (b[i] - a[i]) * (c[[2, 0, 1][k]] - a[[2, 0, 1][k]]) - (b[[2, 0, 1][k]] - a[[2, 0, 1][k]]) * (c[i] - a[i])), m = t[0][1]; for (const q of w[0] * m[0] + w[1] * m[1] + w[2] * m[2] > 0 ? t : [t[0], t[2], t[1]]) put(...q); };
  for (const [a, b] of rim) {
    if (a[0] < WELL + 0.004 && b[0] < WELL + 0.004) continue;
    const c = [WELL - 0.05, a[1], a[2]], d = [WELL - 0.05, b[1], b[2]], na = n(a), nb = n(b);
    tri([a, na], [b, nb], [c, na]); tri([b, nb], [d, nb], [c, na]);
  }
  const S = 144, X = [1, 0, 0], ring = (k) => { const t = TAU * k / S, y = Math.sin(t), z = Math.cos(t), low = z < 0 ? D.crownZ / -z : 9, q = Math.min(wellR(y, D.crownZ + z) + 0.3, low); return [[WELL, q * y, D.crownZ + q * z], X]; };
  for (let k = 0; k < S; k++) { tri([[WELL, 0, D.crownZ], X], ring(k), ring(k + 1)); }
  const g = new THREE.BufferGeometry(), shade = [];
  for (let k = 0; k < pos.length; k += 3) { const f = 0.14 + 0.6 * smooth(WELL, WELL + 1.2, pos[k]); shade.push(f, f, f); }      // darker the deeper, as between two mirrors
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  return g;
}

const kU = 1 + crestT(FC[1], true), kL = 5 - crestT(FC[1], false);        // the stations where the fillet ends, and those along it, the same on every sheet
const ROUNDS = steps(0, 1, 10).flatMap((q) => { const f = 1 - (ARC[1] * (1 - q) / (ARC[0] + ARC[1])) ** (1 / AHEAD); return [1 + (kU - 1) * f, 5 - (5 - kL) * f]; });
/** The inner side of a quarter: the lug's inner face with its rounded edge, the fillet, and half the wall between the lugs. */
function inside(s, us) {
  const loop = us.filter((u) => u >= kU - 1e-6 && u <= kL + 1e-6), out = [], e = 1e-3;
  const normal = (u) => { const a = lines(u - e).c, b = lines(u + e).c, l = Math.hypot(b[1] - a[1], b[2] - a[2]); return [-(b[2] - a[2]) / l, (b[1] - a[1]) / l]; };
  const edge = (u, q) => { const { i } = lines(u), n = normal(u), t = q * 90 * DEG, k = EDGE * (1 - Math.cos(t)); return [D.lugIn + EDGE * (1 - Math.sin(t)), i[1] - n[0] * k, i[2] - n[1] * k]; };
  out.push(sheet(edge, loop, steps(0, 1, 4), s));
  const n = 40; out.push(sheet((t, q) => mix(edge(lerp(kU, 3, t), 1), edge(lerp(kL, 3, t), 1), q), steps(0, 0.998, n), [0, 0.5, 1], s));
  const ts = join(steps(0, 1, 22), steps(1, 2, 10), 2.15), base = (t, k) => { const [x, y, mx, my] = path(t), X = x + mx * k, Y = y + my * k; return [X, Y]; };
  const rim = (t, q, up) => { const g = q * 90 * DEG, [X, Y] = base(t, EDGE * (1 - Math.sin(g))), k = EDGE * (1 - Math.cos(g)); return [X, Y, up ? top(X, Y) - k : bottom(X, Y) + k]; };
  out.push(sheet((t, q) => mix(rim(t, 1, true), rim(t, 1, false), q), ts, [0, 0.5, 1], s), sheet((t, q) => rim(t, q, true), ts, steps(0, 1, 3), s), sheet((t, q) => rim(t, q, false), ts, steps(0, 1, 3), s, { turn: true }));
  // the flats inside the edge's ring, in to the bezel's seat and the back's
  const flat = (up) => (t, q) => { const k = lerp(RING, up ? 15 : 14.7, q), x = k * Math.sin(t), y = k * Math.cos(t); return [x, y, (up ? top : bottom)(x, y)]; };
  const tf = join(steps(0, A0, 22), steps(A0, Math.PI / 2, 40)); out.push(sheet(flat(false), tf, [0, 0.5, 1], s), sheet(flat(true), tf, [0, 1], s, { turn: true }));
  return out;
}

/** A stud: a round head with eight flats cut slantwise into its shoulder. Counted on 278608-3002_05: eight, one 9 degrees off the bar's line. */
function stud(turn) {
  const R = 1.62, X0 = D.studX0 - 0.3, X1 = 11.78, SOFT = 0.03;      // NOT IN DIMS: [R] front 151 px across at 46.3 px/mm; it stands out to 11.78
  const c = new THREE.CatmullRomCurve3([[X0, R], [10.8, R], [11, 1.61], [11.25, 1.56], [11.5, 1.46], [11.65, 1.36], [11.74, 1.27], [X1, 1.17]].map(([x, r]) => new THREE.Vector3(x, r, 0)), false, 'centripetal').getPoints(160).map((p) => [p.x, p.y]);
  const cut = (r, x, phi) => { const w = TAU / D.studFlats, a = (((phi - turn) % w) + 1.5 * w) % w - w / 2, f = (R - 0.44 * (x - 10.84)) / Math.cos(a), h = Math.max(0, SOFT - Math.abs(r - f)) / SOFT; return Math.min(r, f) - h * h * SOFT / 4; };
  const xs = [X0, 10.6, ...steps(10.8, X1, 13)];
  return merge([lathe([xs.map((x) => [curve(c, x), x])], { segs: 128, mod: (r, z, phi) => [cut(r, z, phi), z] }), lathe([[[1.175, X1], [1.15, X1 + 0.012], [0.6, X1 + 0.03], [0, X1 + 0.035]]], { segs: 64 })]);
}

function buildCase({ metals, model, report }) {
  const group = new THREE.Group(), { body: steel, trim } = metals(model), well = makeWell(); group.name = 'case';
  const add = (list, mat, name) => { const m = new THREE.Mesh(merge(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const rest = join(steps(1, 2, 26), ROUNDS, steps(2, 3, 12), steps(3, 4, 16), steps(4, 5, 22)), v = join([0, 0.5, 0.75, 0.86, 0.93], steps(0.96, 1.4, 11), steps(1.4, 2, 6)), parts = [];
  for (const x of [1, -1]) for (const y of [1, -1]) {
    const crown = x > 0, us = join(crown ? [...steps(0, US * 0.7, 6), ...steps(US * 0.7, US, 14), ...steps(US, 1, 34)] : steps(0, 1, 22), rest, steps(5, 6, crown ? 34 : 22)), cut = crown ? well : null, s = [x, y];
    parts.push(sheet((u, w) => body(u, w, crown), us, v, s, { cut, turn: true }), sheet((u, w) => flank(u, w, crown), us.filter((u) => u <= 2.9999).concat(2.9999), [0, 0.33, 0.67, 1], s, { cut, turn: true }), ...inside(s, us));
  }
  add(parts, steel.polished, 'case'); add([wellWall(well.rim)], steel.polishedAO, 'crown well');

  const turn = [[1, 1, 9], [1, -1, 24], [-1, 1, 14], [-1, -1, 3]], studs = [], bars = [];
  for (const [x, y, a] of turn) { const g = stud(a * DEG); g.rotateY(Math.PI / 2); if (x < 0) g.rotateZ(Math.PI); g.translate(0, y * SY, SZ); studs.push(g); }
  for (const y of [1, -1]) { const g = lathe([[[0.6, -8.2], [0.6, -7.4]], [[0.6, -7.4], [0.72, -7.4]], [[0.72, -7.4], [0.72, 7.4]], [[0.72, 7.4], [0.6, 7.4]], [[0.6, 7.4], [0.6, 8.2]]], { segs: 32 }); g.rotateY(Math.PI / 2); g.translate(0, y * SY, SZ); bars.push(g); }
  add(studs, trim.polished, 'studs'); add(bars, steel.polished, 'spring bars');
  const triangles = group.children.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  if (report) { report.case = { triangles }; if (triangles > 60000) report.warnings.push(`case: ${triangles} triangles, over 60000`); }
  return { group };
}
export default { buildCase };
