// The head's steel and glass: the mid-case and its four lugs, the screwed-down crown, the box crystal, the ring and
// gasket it stands on, the dark inside of the case, and the reference engraved under a lug.
//
// Each side of the case is swept along the lug-top curve in even steps of its length. At every step there are three
// points: E on the edge of the brushed top, T under it on the mirror flank (the polished bevel lies between them) and
// B on the underside straight below T. The flank's normals come from the smooth plan outline, never from its facets,
// so reflections run down it without steps.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { D, lugTop, lugSlope, lugUnder, underLugTop, flankX } from './dims.js';
import { rose } from './emblem.js';

const FLUTES = D.crownFlutes;
// The crown's section: x from the watch's axis, r the radius; the cones' slopes and the tube are estimates.
const CROWN = { valleyR: D.crownValleyR, backX: D.crownBackX, backK: 1.05, frontX: D.crownFrontX, frontK: 1.75, discR: D.crownDiscR, discX: D.crownDiscX, tubeR: 2.45, roseD: D.roseD };
const BEVEL_Y0 = D.bevelY0, BEVEL_Y1 = D.bevelY1;
const BEVEL_K = 0.75;         // [E] the bevel drops this much for each mm of its width
const TIP_EASE = 0.3;         // [R] the brushed top's edge draws in this much more over the last 2.4 mm of the lug
const FOOT = 0.09;            // [E] polished edge between the flank and the underside
const STEP = 0.2;             // spacing along the lug-top curve
const FLANK_ROUGH = 0.12;     // [E] see body()
const NF = 24;                // steps up the flank
const GRAIN = 40 * DEG;       // [R] the lug tops' grain leans this far off the watch's length (maker-front, 12/crown lug)
const WALL_R = 19.0;          // [E] round case wall under the bezel and between the lugs
const TOP_IN_R = 16.9;        // the case top is carried in to here under the bezel
const FLOOR_Z = 0.3;          // floor of the dark inside
const SHOULDER_R = 0.45;      // [E] round between the crystal's wall and its dome
const GLASS = { outer: 0.09, inner: 0.04, wallBody: [0.14, 0.3], domeBody: [0, 0.08] };
const REFERENCE = { text: '7939G1A0', deg: -42.5, r: 19.15, tilt: 9 * DEG, cap: 0.9, length: 5.4 };   // [R] back-bracelet-1.jpg

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** A surface through rows of points, turned to face `out(p)`. `normal(i, j, p)` replaces the computed normals. */
function sheet(rows, uv, out, { normal = null, color = null, closedI = false } = {}) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i % rows.length][j], i, j); o[0] = t[0]; o[1] = t[1]; },
    { flip, closedI, color: color ? (i, j, o) => { o[0] = o[1] = o[2] = color(rows[i][j]); } : null });
  let g = make(false), sum = 0;
  const P = g.attributes.position, N = g.attributes.normal;
  for (let k = 0; k < P.count; k++) { const d = out([P.getX(k), P.getY(k), P.getZ(k)]); sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k); }
  if (sum < 0) { g.dispose(); g = make(true); }
  if (normal) {
    const M = g.attributes.normal, w = rows[0].length;
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < w; j++) { const n = normal(i, j, rows[i][j]), l = Math.hypot(...n); M.setXYZ(i * w + j, n[0] / l, n[1] / l, n[2] / l); }
  }
  return g;
}

// ---- mid-case and lugs ----

// The lug tip's outer corner in plan: an arc of D.lugCornerR touching the flank's line and the tip.
const CORNER = (() => {
  const l = Math.hypot(1, D.lugSplay), cy = D.lugTipY - D.lugCornerR;
  return { cx: flankX(cy) - D.lugCornerR * l, cy, from: cy + (D.lugCornerR * D.lugSplay) / l };
})();
/** The flank's x at y >= 0, tip corner included. */
function planX(y) {
  if (y <= CORNER.from) return flankX(y);
  return CORNER.cx + Math.sqrt(Math.max(0, D.lugCornerR * D.lugCornerR - (y - CORNER.cy) * (y - CORNER.cy)));
}
const planSlope = (y) => { const h = 1e-3, a = Math.max(0, y - h); return y < h ? 0 : (planX(y + h) - planX(a)) / (y + h - a); };
const bevelW = (y) => D.bevelRoot + (D.bevelTip - D.bevelRoot) * clamp01((y - BEVEL_Y0) / (BEVEL_Y1 - BEVEL_Y0));

/** The stations along half a side, from the middle to the tip: { y, s, E, T, B, foot }, all for x > 0, y >= 0. */
function stations() {
  const fine = 4000, len = [0];
  for (let i = 1; i <= fine; i++) {
    const a = D.lugTipY * (i - 1) / fine, b = D.lugTipY * i / fine;
    len.push(len[i - 1] + Math.hypot(b - a, lugTop(b) - lugTop(a)));
  }
  const total = len[fine], n = Math.round(total / STEP), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = total * i / n;
    while (k < fine - 1 && len[k + 1] < s) k++;
    const y = i === n ? D.lugTipY : D.lugTipY * (k + (s - len[k]) / (len[k + 1] - len[k])) / fine;
    const w = bevelW(y), u = underLugTop(y, BEVEL_K * w), ty = Math.max(0, u[0]), zu = lugUnder(ty), tz = Math.max(u[1], zu + 1e-3);
    out.push({ y, s, w,
      E: [flankX(y) - w - TIP_EASE * smooth((y - D.lugTipY + 2.4) / 2.4), y, lugTop(y)],
      T: [planX(ty), ty, tz], zu, foot: Math.min(FOOT, (tz - zu) * 0.5) });
  }
  return out;
}

function side(sx, half, shade) {
  const turn = (p, sy) => [sx * p[0], sy * p[1], p[2]];
  // Both halves in one run, tip to tip, so nothing is seamed at 3 and 9 o'clock.
  const run = half.slice(1).reverse().map(q => [q, 1]).concat(half.map(q => [q, -1]));
  const plan = (sy, ty) => { const m = planSlope(ty), l = Math.hypot(1, m); return [sx / l, -sy * m / l]; };
  const uvSide = (p) => [p[1] / BRUSH_TILE, p[2] / BRUSH_TILE];
  const outward = (p) => [sx, 0.3 * Math.sign(p[1]), 0];
  const T = BRUSH_TILE;

  const flank = sheet(run.map(([q, sy]) => {
    const row = [], z0 = q.zu + q.foot;
    for (let j = 0; j <= NF; j++) row.push(turn([q.T[0], q.T[1], z0 + (q.T[2] - z0) * (j / NF)], sy));
    return row;
  }), uvSide, outward, { normal: (i, j) => { const [q, sy] = run[i], n = plan(sy, q.T[1]); return [n[0], n[1], 0.02 * (2 * j / NF - 1)]; }, color: shade });

  const bevel = sheet(run.map(([q, sy]) => [0, 0.5, 1].map(f => turn(q.T.map((v, m) => v + (q.E[m] - v) * f), sy))),
    uvSide, (p) => [sx, 0.3 * Math.sign(p[1]), 1], { color: () => 1 });

  const below = (q, sy) => { const m = planSlope(q.T[1]), l = Math.hypot(1, m); return turn([q.T[0] - q.foot / l, q.T[1] + q.foot * m / l, q.zu], sy); };
  const foot = sheet(run.map(([q, sy]) => [below(q, sy), turn([q.T[0], q.T[1], q.zu + q.foot], sy)]), uvSide, (p) => [sx, 0, -1], { color: () => 1 });

  // The brushed top, grain leaning from the lug's inner tip to its outer root on all four lugs.
  const inX = D.lugGap / 2, inner = (R, y) => Math.max(inX, Math.sqrt(Math.max(0, R * R - y * y)));
  const cg = Math.cos(GRAIN), sg = Math.sin(GRAIN), K = 4;
  const across = (a, e) => { const row = []; for (let k = 0; k <= K; k++) row.push([a[0] + (e[0] - a[0]) * k / K, a[1] + (e[1] - a[1]) * k / K, a[2] + (e[2] - a[2]) * k / K]); return row; };
  const top = [1, -1].map(sy => sheet(
    half.map(q => across([sx * inner(TOP_IN_R, q.y), sy * q.y, q.E[2]], turn(q.E, sy))),
    (p, i) => { const x = Math.abs(p[0]), s = half[i].s; return [(s * cg - x * sg) / T, (s * sg + x * cg) / T]; },
    () => [0, 0, 1], { normal: (i) => [0, -sy * lugSlope(half[i].y), 1] }));

  const under = sheet(run.map(([q, sy]) => { const b = below(q, sy); return across([sx * inner(D.backR - 0.4, b[1]), b[1], q.zu], b); }).map((row, i) => {
    // the first and last rows close the underside to the tip's own edge
    if (i > 0 && i < run.length - 1) return row;
    const [q, sy] = run[i];
    return across([sx * inX, sy * q.y, lugUnder(q.y)], turn([q.E[0], q.E[1], lugUnder(q.y)], sy));
  }), (p) => [p[1] / T, p[0] / T], () => [0, 0, -1],
  { normal: (i, j, p) => { const h = 0.01; return [0, (lugUnder(p[1] + h) - lugUnder(p[1] - h)) / (2 * h), -1]; } });

  // The lugs' inner faces, against the end links.
  const y0 = Math.sqrt(Math.pow(D.backR - 0.4, 2) - inX * inX) - 0.3, faces = [1, -1].map(sy => sheet(
    half.filter(q => q.y > y0).map(q => across([sx * inX, sy * q.y, lugUnder(q.y)], [sx * inX, sy * q.y, q.E[2]])),
    uvSide, () => [-sx, 0, 0], { normal: () => [-sx, 0, 0] }));
  return { polished: merge([flank, bevel, foot]), top: merge(top), under, faces: merge(faces) };
}

function body(M, report, checks) {
  const half = stations();
  for (let i = 1; i < half.length; i++) if (half[i].T[1] < half[i - 1].T[1] - 1e-6) { report.warnings.push(`case: the flank's edge folds back at y ${half[i].y.toFixed(1)}`); break; }
  const end = half[half.length - 1].E[0] - D.lugGap / 2;
  checks.lugTopWidthAtTip = +end.toFixed(3);
  if (!(end > 0.6)) report.warnings.push(`case: the brushed top is only ${end.toFixed(2)} mm wide at the lug's tip`);
  // A little contact shade on the flank round the crown: the studio's reflections cannot show the crown itself.
  const shade = (p) => { const d = Math.max(0, Math.hypot(p[1], p[2] - D.crownZ) - D.crownR + 0.2); return 1 - 0.6 * Math.exp(-(d * d) / 0.5); };
  const right = side(1, half, shade), left = side(-1, half, () => 1);

  const wall = lathe([[[WALL_R - 0.15, 0.02], [WALL_R, 0.17], [WALL_R, D.caseTop - 0.02]], [[WALL_R, D.caseTop - 0.02], [TOP_IN_R, D.caseTop - 0.02]]], { segs: 200 });
  const hx = D.lugGap / 2 + 0.1, floors = [1, -1].map(sy => {
    const rows = [];
    for (let j = 0; j <= 40; j++) { const x = -hx + 2 * hx * j / 40; rows.push([D.backR - 0.4, WALL_R - 0.14].map(r => [x, sy * Math.sqrt(r * r - x * x), 0.02])); }
    return sheet(rows, (p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE], () => [0, 0, -1]);
  });
  // The flank is so nearly flat that it magnifies the studio map until its pixels show as ragged edges: a touch softer.
  const mirror = M.polishedAO.clone();
  mirror.name = 'flankMirror'; mirror.roughness = FLANK_ROUGH;
  const dark = M.dark.clone();
  dark.name = 'caseInside'; dark.side = THREE.DoubleSide;
  const inside = lathe([[[0, FLOOR_Z], [D.backR, FLOOR_Z]], [[TOP_IN_R, FLOOR_Z], [TOP_IN_R, D.seatZ - 0.02]]], { segs: 96 });
  return [
    part(merge([right.polished, left.polished]), mirror, 'case flanks and bevels'),
    part(merge([right.top, left.top]), M.brushed, 'lug tops'),
    part(merge([right.under, left.under, ...floors]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(wall, M.satin, 'case wall'),
    part(inside, dark, 'case inside', { cast: false }),
  ];
}

/** The reference engraved under the 9 o'clock side's lug at 12, read from the back. The serial opposite is left off. */
function engraving(M, renderer) {
  const { text, deg, r, tilt, cap, length } = REFERENCE, half = length / 2 + 0.3;
  const { c, x } = mmCanvas(1024, half);
  x.fillStyle = '#fff';
  x.save(); x.scale(0.8, 1); letters(x, text, cap, { weight: 400, fit: length / 0.8 }); x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = M.maxAniso || (renderer ? renderer.capabilities.getMaxAnisotropy() : 1);
  // along: the way it reads, from the tip towards the middle; up: away from the case back.
  const a = deg * DEG, cx = r * Math.sin(a), cy = r * Math.cos(a), t = Math.atan2(Math.sin(a), -Math.cos(a)) - tilt;
  const along = [Math.cos(t), Math.sin(t)], up = [Math.sin(t), -Math.cos(t)], rows = [], h = cap / 2 + 0.12;
  for (let i = 0; i <= 24; i++) {
    const row = [];
    for (let j = 0; j <= 4; j++) {
      const u = half * (2 * i / 24 - 1), v = h * (2 * j / 4 - 1), px = cx + along[0] * u + up[0] * v, py = cy + along[1] * u + up[1] * v;
      row.push([px, py, lugUnder(py) - 0.02]);
    }
    rows.push(row);
  }
  const g = sheet(rows, (p, i, j) => [i / 24, 0.5 + (h * (2 * j / 4 - 1)) / (2 * half)], () => [0, 0, -1]);
  const mat = new THREE.MeshStandardMaterial({ name: 'engraving', color: 0x26272a, metalness: 0.2, roughness: 0.8, alphaMap: tex, transparent: true, depthWrite: false });
  return part(g, mat, 'lug engraving', { cast: false });
}

// ---- crown ----

/** Crown, built along +Z with z the distance from the watch's axis, then laid along +X. One row of V flutes, cut off
 *  by a cone at each end; the zigzag where cone meets flute is worked out, not left to the mesh. */
function crown(M) {
  const R = D.crownR, { valleyR, backX, backK, frontX, frontK, discR, discX, tubeR, roseD } = CROWN;
  const pitch = TAU / FLUTES, land = 0.05, K = 5, P = [], N = [], U = [], C = [];
  const point = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
  const front = (r) => frontX + (R - r) / frontK, back = (r) => backX + (R - r) / backK;
  const tri = (a, b, c, na, nb, nc) => {
    for (const [p, n] of [[a, na], [b, nb], [c, nc]]) {
      P.push(...p); N.push(...n); U.push(p[1] / BRUSH_TILE, p[2] / BRUSH_TILE);
      const q = clamp01((Math.hypot(p[0], p[1]) - valleyR) / (R - valleyR)); C.push(...Array(3).fill(p[2] > frontX + 0.35 && q < 0.02 ? 1 : 0.45 + 0.55 * q));
    }
  };
  const quad = (a, b, c, d, na, nb, nc, nd) => { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); };
  const cone = (a, k, sz) => { const l = Math.hypot(1, 1 / k); return [Math.cos(a) / l / k, Math.sin(a) / l / k, sz / l]; };
  for (let f = 0; f < FLUTES; f++) {
    const a0 = f * pitch, half = pitch / 2;
    // the flute's two flat faces, valley at a0, crests half a pitch away; then the narrow land on the crest
    for (const s of [-1, 1]) {
      const v = [valleyR * Math.cos(a0), valleyR * Math.sin(a0)], ca = a0 + s * (half - land / 2 / R), c = [R * Math.cos(ca), R * Math.sin(ca)];
      let n = [c[1] - v[1], -(c[0] - v[0])]; const l = Math.hypot(...n); n = [n[0] / l, n[1] / l, 0];
      if (n[0] * Math.cos(a0) + n[1] * Math.sin(a0) < 0) n = [-n[0], -n[1], 0];
      const col = [];
      for (let k = 0; k <= K; k++) { const x = v[0] + (c[0] - v[0]) * k / K, y = v[1] + (c[1] - v[1]) * k / K; col.push([x, y, Math.hypot(x, y), Math.atan2(y, x)]); }
      const order = (p, q, r, t, ...ns) => { if (s > 0) quad(p, q, r, t, ...ns); else quad(q, p, t, r, ns[1], ns[0], ns[3], ns[2]); };
      for (let k = 0; k < K; k++) {
        const p = col[k], q = col[k + 1];
        order([p[0], p[1], back(p[2])], [q[0], q[1], back(q[2])], [q[0], q[1], front(q[2])], [p[0], p[1], front(p[2])], n, n, n, n);
        const np = cone(p[3], frontK, 1), nq = cone(q[3], frontK, 1), bp = cone(p[3], backK, -1), bq = cone(q[3], backK, -1);
        order([p[0], p[1], front(p[2])], [q[0], q[1], front(q[2])], point(discR, q[3], front(discR)), point(discR, p[3], front(discR)), np, nq, nq, np);
        order(point(tubeR, p[3], back(tubeR)), point(tubeR, q[3], back(tubeR)), [q[0], q[1], back(q[2])], [p[0], p[1], back(p[2])], bp, bq, bq, bp);
      }
    }
    const b0 = a0 + half - land / 2 / R, b1 = a0 + half + land / 2 / R, m0 = [Math.cos(b0), Math.sin(b0), 0], m1 = [Math.cos(b1), Math.sin(b1), 0];
    quad(point(R, b0, backX), point(R, b1, backX), point(R, b1, frontX), point(R, b0, frontX), m0, m1, m1, m0);
    const c0 = cone(b0, frontK, 1), c1 = cone(b1, frontK, 1), d0 = cone(b0, backK, -1), d1 = cone(b1, backK, -1);
    quad(point(R, b0, frontX), point(R, b1, frontX), point(discR, b1, front(discR)), point(discR, b0, front(discR)), c0, c1, c1, c0);
    quad(point(tubeR, b0, back(tubeR)), point(tubeR, b1, back(tubeR)), point(R, b1, backX), point(R, b0, backX), d0, d1, d1, d0);
  }
  const knurl = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) knurl.setAttribute(name, new THREE.Float32BufferAttribute(list, size));

  // The polished end stands about half a millimetre above the foot of the flutes (close-up photo): the cone runs up into
  // it in a hollow curve, then come a softened edge and a very slightly domed disc.
  const HOLLOW = 0.17, hollow = [];
  for (let k = 0; k <= 10; k++) {
    const t = k / 10, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, r0 = discR + HOLLOW;
    hollow.push([a * r0 + (b + c) * discR, a * (front(r0) + 0.004) + b * (front(discR) + 0.004) + c * discX]);
  }
  const edgeR = discR - 0.05, domeZ = (r) => discX + 0.03 + (D.crownX1 - 0.07 - discX - 0.03) * (1 - (r / edgeR) * (r / edgeR));
  const dome = [];
  for (let k = 0; k <= 14; k++) { const r = edgeR * (1 - k / 14); dome.push([r, domeZ(r)]); }
  const disc = lathe([hollow, [[discR, discX], [edgeR + 0.015, discX + 0.018], [edgeR, discX + 0.03]], dome], { segs: 160 });
  const tube = lathe([[[tubeR, 18.7], [tubeR, back(tubeR) + 0.05]]], { segs: 80 });

  // The rose in relief: a lobe towards the dial once the crown is laid along +X. Lines are rounded ridges.
  const drawn = rose(roseD, 0.036, 24), turn = ([x, y]) => [-y, x], RISE = 0.055;
  const zAt = (p, h) => [p[0], p[1], domeZ(Math.hypot(p[0], p[1])) + h];
  const line = (A, B, closed) => sheet(A.map((a, i) => {
    const p = turn(a), q = turn(B[i]);
    return [0, 0.2, 0.5, 0.8, 1].map(f => zAt([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], -0.01 + (RISE + 0.01) * Math.sin(Math.PI * f)));
  }), (p) => [p[0], p[1]], () => [0, 0, 1], { closedI: closed });
  const relief = [line(drawn.rim.outer, drawn.rim.inner, true), line(drawn.heart.outer, drawn.heart.inner, true)];
  for (const d of drawn.dashes) { const n = d.length / 2; relief.push(line(d.slice(0, n), d.slice(n).reverse(), false)); }
  relief.push(lathe([[0, 1, 2, 3, 4, 5, 6].map(k => { const t = (k / 6) * 90 * DEG, r = 0.05 * roseD * Math.cos(t); return [r, domeZ(r) - 0.01 + 0.09 * Math.sin(t)]; })], { segs: 28 }));
  const spikes = [];
  for (const th of drawn.thorns) {
    const pts = th.map(turn), mid = zAt([pts[2][0] * 0.82, pts[2][1] * 0.82], RISE * 1.25);
    pts.push([pts[2][0] * 0.64, pts[2][1] * 0.64]);              // the short point on the inside, as on the crown
    const ccw = pts[0][0] * pts[2][1] - pts[0][1] * pts[2][0] > 0;
    for (let i = 0; i < pts.length; i++) { const a = zAt(pts[i], -0.01), b = zAt(pts[(i + 1) % pts.length], -0.01); spikes.push(...(ccw ? [a, b, mid] : [b, a, mid])); }
  }
  const star = new THREE.BufferGeometry();
  star.setAttribute('position', new THREE.Float32BufferAttribute(spikes.flat(), 3));
  star.setAttribute('uv', new THREE.Float32BufferAttribute(spikes.flatMap(p => [p[0], p[1]]), 2));
  star.computeVertexNormals();

  const g = new THREE.Group();
  g.name = 'crown';
  // softer and lifted, so that from the front the flutes alternate bright and grey as on the maker's picture
  const flutePolish = M.polishedAO.clone(); flutePolish.name = 'crown flutes'; flutePolish.roughness = 0.17; flutePolish.envMapIntensity = 1.5 * M.polishedAO.envMapIntensity;
  g.add(part(knurl, flutePolish, 'crown flutes'), part(disc, M.polished, 'crown end'), part(tube, M.gasket, 'crown gap'),
    part(merge(relief), M.polished, 'crown rose', { cast: false }), part(star, M.polished, 'crown rose thorns', { cast: false }));
  g.rotation.y = Math.PI / 2;
  g.position.set(0, 0, D.crownZ);
  return g;
}

// ---- crystal ----

// The kit's glass only adds reflections, so it cannot be seen against the pale page. This gives it a faint grey-blue
// body, strongest where the surface turns away from the eye and `floor` where it faces it.
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x76838c) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

function crystal(M, checks) {
  const R = D.glassR, rs = SHOULDER_R;
  // The dome is a sphere that leaves the shoulder's round without a crease.
  let phi = 85 * DEG, re = 0, Rs = 0;
  for (let it = 0; it < 6; it++) {
    re = R - rs + rs * Math.cos(phi);
    const h = D.glassTop - (D.glassEdgeZ + rs * Math.sin(phi));
    Rs = (re * re + h * h) / (2 * h);
    phi = Math.PI / 2 - Math.asin(re / Rs);
  }
  const wall = [0, 0.33, 0.66, 1].map(k => [R, D.seatZ + (D.glassEdgeZ - 0.1 - D.seatZ) * k]), shoulder = [], dome = [];
  for (let k = 0; k <= 12; k++) { const t = phi * (k / 12); shoulder.push([R - rs + rs * Math.cos(t), D.glassEdgeZ + rs * Math.sin(t)]); }
  for (let k = 1; k <= 18; k++) { const r = re * (1 - Math.pow(k / 18, 0.85)); dome.push([r, D.glassTop - Rs + Math.sqrt(Rs * Rs - r * r)]); }
  const shell = lathe([wall.concat(shoulder, dome)], { segs: 220 });
  const u0 = D.glassTop - D.glassThick, uR = D.seatR0 - 0.3, uEdge = D.seatZ + 0.22, under = [];
  for (let k = 0; k <= 12; k++) { const r = uR * Math.pow(k / 12, 0.9); under.push([r, u0 - (u0 - uEdge) * (r / uR) * (r / uR)]); }
  for (let k = 1; k <= 6; k++) { const t = (80 * DEG) * (k / 6); under.push([uR + 0.3 * Math.sin(t), uEdge - 0.22 * (1 - Math.cos(t))]); }
  const wallBody = lathe([wall.concat(shoulder).map(p => [p[0] - 0.02, p[1]])], { segs: 220 });
  const domeBody = lathe([dome.map(p => [p[0], p[1] - 0.01])], { segs: 120 });
  const outerMat = M.crystal.clone(), innerMat = M.crystalInner.clone();   // own copies: other parts share M
  outerMat.roughness = innerMat.roughness = 0.1;   // hides the studio map's pixels, as on the flank
  outerMat.specularIntensity = GLASS.outer; innerMat.specularIntensity = GLASS.inner;
  const g = new THREE.Group(), opt = { cast: false, receive: false };
  g.name = 'crystal';
  [[shell, outerMat, 'crystal', 20], [lathe([under], { segs: 160 }), innerMat, 'crystal underside', 19],
    [wallBody, glassBody(...GLASS.wallBody), 'crystal wall body', 18], [domeBody, glassBody(...GLASS.domeBody), 'crystal dome body', 18]]
    .forEach(([geo, mat, name, order]) => { const m = part(geo, mat, name, opt); m.renderOrder = order; g.add(m); });
  checks.crystalOverBezel = +(D.glassTop - D.insertZ0).toFixed(2);
  return g;
}

/** The polished ring the crystal's wall stands on, and the black gasket at its inner edge, down behind the rehaut. */
function seat(M) {
  const gR = D.seatR0 + 0.12;
  return [
    part(lathe([[[D.bezelInnerR + 0.2, D.seatZ], [gR, D.seatZ]]], { segs: 200 }), M.polished, 'crystal seat'),
    part(lathe([[[gR, D.seatZ - 0.012], [D.seatR0, D.seatZ - 0.012]], [[D.seatR0, D.seatZ - 0.012], [D.seatR0, D.rehautZ - 0.15]]], { segs: 200 }), M.gasket, 'crystal gasket', { cast: false }),
  ];
}

export function buildCase({ M, renderer, report }) {
  const group = new THREE.Group(), checks = {};
  group.name = 'head';
  group.add(...body(M, report, checks), engraving(M, renderer), crown(M), crystal(M, checks), ...seat(M));
  checks.flutes = FLUTES;
  report.case = checks;
  return { group };
}
