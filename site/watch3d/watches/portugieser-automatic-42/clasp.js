// The steel folding clasp under the wrist, closed. Everything one can see from outside is measured on Watch Advice's picture of it
// (wa-clasp.jpg, 18.3 px/mm): the D-shaped cover with its two ears, the slot, the medallion and the push buttons at the strap's sides.
// No picture shows it open or from its edge, so all heights, the blades, the hinges and the pin are estimates, kept plain. The
// blades carry no engraving: none is confirmed.
// Drawn in a frame of its own on the straight run under the wrist: x across the strap, y along it from the cover's curved end
// (band.js's uEnd) towards the hinge bar P, z outward from the loop's centre line. Seen from outside with y up it is the picture.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, arc, merge, xform, roundPoly, insetPoly } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { solveStrap, STRAP } from './band.js';
import { neverBlack } from './case.js';

// NOT IN DIMS: the cover's outline, from Watch Advice's picture. Each level is a closed line round the cover at one depth: `end` the
// curved end's middle, `c` its corners, `e` the ears' outer corners, `xi` the ears' inner sides, `ys` the straight edge between them.
// Band.js has coverLen 16.8; it is 16.0 to the straight edge and 17.35 to the ears' tips.
const FACE = { end: 0.67, c: [10.53, 3.89], e: [10.53, 16.78], xi: 9.0, ys: 15.43 };       // where the brushed face stops
const EDGE = { end: 0.6, c: [10.6, 3.85], e: [10.6, 16.85], xi: 8.93, ys: 15.5 };         // the polished facets' upper line
const KNEE = { end: 0.25, c: [10.95, 3.675], e: [10.675, 17.35], xi: 8.82, ys: 16.0 };    // foot of the straight edge's facet
const LIP = { end: 0, c: [11.2, 3.55], e: [10.73, 17.35], xi: 8.8, ys: 16.0 };            // foot of the others
const UNDER = { end: 0.1, c: [11.1, 3.6], e: [10.63, 17.25], xi: 8.9, ys: 15.9 };
const KNEE_DEEP = 0.5;                                              // [E]
const SLOT = { hw: 8.95, y0: 7.05, y1: 14.18, r: 0.9, fillet: 0.6 };    // NOT IN DIMS
const MEDAL_Y = 6.26, MEDAL_R = 4.22, GROUND_R = 3.87;              // NOT IN DIMS: the medallion's centre, its foot and its frosted ground
const BOSS_R = 4.8;                                                 // NOT IN DIMS: the round of the cover that carries it
const PROUD = 0.42;                                                 // [E] the medallion stands this far over the cover
const SAG = 0.32;                                                   // [E] the face falls this much from its middle to its ends
const BUTTON = { y0: 18.34, y1: 25.0, in: 9.14, out0: 10.52, out1: 10.1, z0: -0.7, z1: 2.75 };   // NOT IN DIMS: y and x; z is [E]
// [E] all below: the inside
const WIDE = { hw: 7.4, z1: -0.1 }, NARROW = { hw: 4.6, z0: 0.0 };  // the blade on the wrist, and the one folded on it
const FAR = { y: -0.3, z: -0.06, r: 0.76 };                         // the hinge between them
const ROLL = { r: 0.5, z: -0.5, mid: 4.6 };                          // the barrels at the wide blade's end by P
const NEAR = { y: 15.4, z: 0.4, r: 0.36 };                          // the pin the cover turns on, between its two cheeks
const CHEEK = { in: 9.16, out: 10.45, y0: 13.9, y1: 16.9 };
const PIN_R = 0.66;
const STEP = 1.1;                                                   // corners no further apart along the strap: the wrist view bends the clasp

const lerp = (a, b, t) => a + (b - a) * t;
const part = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = `strap short, clasp ${name}`; m.castShadow = m.receiveShadow = true; return m; };

/** The cover's outline at one level, anticlockwise from its left corner. Every level has the same number of points. */
function outline({ end, c, e, xi, ys }) {
  const h = c[1] - end, R = (c[0] ** 2 + h * h) / (2 * h), a = Math.asin(c[0] / R), n = 30, bow = [];
  for (let k = 1; k < n; k++) { const t = lerp(-a, a, k / n); bow.push([R * Math.sin(t), end + R - R * Math.cos(t), 0]); }
  return roundPoly([[-c[0], c[1], 0.12], ...bow, [c[0], c[1], 0.12], [e[0], e[1], 0.14], [xi, e[1], 0.12], [xi, ys, 0.15],
    [-xi, ys, 0.15], [-xi, e[1], 0.12], [-e[0], e[1], 0.14]], 0.1, 5);
}

/** The slot's outline drawn in by d, clockwise: the steel is on the left of travel, as it is for the outline. */
function slot(d) {
  const hw = SLOT.hw - d, y0 = SLOT.y0 + d, y1 = SLOT.y1 - d, r = SLOT.r - d, f = SLOT.fillet - d, B = BOSS_R + d;
  const cy = y0 + f, cx = Math.sqrt((B + f) ** 2 - (cy - MEDAL_Y) ** 2), p = Math.atan2(cy - MEDAL_Y, cx), H = Math.PI / 2;
  return [...arc(cx, cy, f, p + Math.PI, 3 * H, 6), ...arc(hw - r, y0 + r, r, -H, 0, 8), ...arc(hw - r, y1 - r, r, 0, H, 8),
    ...arc(r - hw, y1 - r, r, H, 2 * H, 8), ...arc(r - hw, y0 + r, r, 2 * H, 3 * H, 8), ...arc(-cx, cy, f, -H, -p, 6),
    ...arc(0, MEDAL_Y, B, Math.PI - p, p, 40).slice(1, -1)].reverse();
}

/** Puts a corner into every level wherever the first one crosses a line y = k * STEP, so that strips and faces share their corners. */
function cutAcross(levels) {
  const n = levels[0].length, out = levels.map(() => []);
  for (let i = 0; i < n; i++) {
    const a = levels[0][i][1], b = levels[0][(i + 1) % n][1], cuts = [0];
    for (let k = Math.ceil(Math.min(a, b) / STEP); k * STEP < Math.max(a, b); k++) if (Math.abs(k * STEP - a) > 1e-3 && Math.abs(k * STEP - b) > 1e-3) cuts.push((k * STEP - a) / (b - a));
    cuts.sort((p, q) => p - q);
    levels.forEach((l, j) => { const p = l[i], q = l[(i + 1) % n]; for (const t of cuts) out[j].push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]); });
  }
  return out;
}

/** A closed strip through rows of points [x, y, z], one row a level, listed from the top down with the steel on the left of travel. */
function strip(rows, flip = true) {
  const n = rows[0].length, run = [0];
  for (let i = 1; i <= n; i++) { const a = rows[0][i - 1], b = rows[0][i % n]; run.push(run[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  return gridGeo(n, rows.length, (i, j, out) => { const p = rows[j][i]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = run[i] / BRUSH_TILE; out[1] = j * 0.02; }, { closedI: true, flip });
}
const at = (line, z) => line.map(([x, y]) => [x, y, typeof z === 'function' ? z(y) : z]);

/** A flat or gently bowed face inside `line`, cut across every STEP, its grain along y. slope(y): dz/dy. */
function sheet(line, holes, z, { down = false, slope = null } = {}) {
  const V = [...line, ...holes.flat()], two = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
  const P = [], N = [], U = [], index = [], seen = new Map();
  const corner = ([x, y]) => {
    const k = `${Math.round(x * 2e4)},${Math.round(y * 2e4)}`;
    if (!seen.has(k)) {
      seen.set(k, P.length / 3);
      const s = slope ? slope(y) : 0, l = Math.hypot(1, s) * (down ? -1 : 1);
      P.push(x, y, typeof z === 'function' ? z(y) : z); N.push(0, -s / l, 1 / l); U.push(y / BRUSH_TILE, x / BRUSH_TILE);
    }
    return seen.get(k);
  };
  const clip = (poly, y, above) => {
    const out = [], side = (p) => { const d = (p[1] - y) * (above ? 1 : -1); return Math.abs(d) < 2e-4 ? 0 : d; };
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = side(p), b = side(q); if (a >= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([lerp(p[0], q[0], t), y]); } });
    return out;
  };
  for (const t of THREE.ShapeUtils.triangulateShape(two(line), holes.map(two))) {
    const tri = t.map((i) => V[i]), ys = tri.map((p) => p[1]);
    for (let k = Math.floor(Math.min(...ys) / STEP + 1e-6); k * STEP < Math.max(...ys) - 1e-6; k++) {
      const poly = clip(clip(tri, k * STEP, true), (k + 1) * STEP, false);
      for (let i = 1; i + 1 < poly.length; i++) {
        const [a, b, c] = [poly[0], poly[i], poly[i + 1]], area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(area) < 1e-9) continue;
        const [i0, i1, i2] = [corner(a), corner(b), corner(c)];
        if ((area > 0) !== down) index.push(i0, i1, i2); else index.push(i0, i2, i1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(index);
  return g;
}

/** A blade: satin faces, polished edges with a facet of `b` above and below. */
function blade(line, z0, z1, b) {
  const [full, small] = cutAcross([line, insetPoly(line, b)]);
  return { faces: [sheet(small, [], z1), sheet(small, [], z0, { down: true })], edges: [strip([at(small, z1), at(full, z1 - b)]), strip([at(full, z1 - b), at(full, z0 + b)]), strip([at(full, z0 + b), at(small, z0)])] };
}

/** The same thing on the other side of the strap. */
function mirrored(g) {
  const m = g.clone(), p = m.attributes.position, n = m.attributes.normal, ix = m.index;
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  return m;
}
const both = (g) => [g, mirrored(g)];

/** A round bar across the strap, from x0 to x1 about (y, z), its ends eased. */
const bar = (r, x0, x1, y, z, segs = 28, e = 0.1, part_ = {}) => xform(lathe([[[0, x0], [r - e, x0]], [[r - e, x0], [r, x0 + e]], [[r, x0 + e], [r, x1 - e]], [[r, x1 - e], [r - e, x1]], [[r - e, x1], [0, x1]]], { segs, ...part_ }), { ry: Math.PI / 2, t: [0, y, z] });

// ------------------------------------------------------------------------------------------ the medallion's drawing
// Letters as strokes, one unit tall from y = 0, with the widths they have on the picture.
const W = 0.125, h = W / 2;
const LETTERS = {
  P: [0.62, (x) => { x.moveTo(h, 0); x.lineTo(h, 1 - h); x.lineTo(0.34, 1 - h); x.bezierCurveTo(0.65, 1 - h, 0.65, 0.45, 0.34, 0.45); x.lineTo(h, 0.45); }],
  R: [0.7, (x) => { x.moveTo(h, 0); x.lineTo(h, 1 - h); x.lineTo(0.37, 1 - h); x.bezierCurveTo(0.69, 1 - h, 0.69, 0.47, 0.37, 0.47); x.lineTo(h, 0.47); x.moveTo(0.36, 0.47); x.lineTo(0.63, 0); }],
  O: [0.92, (x) => { x.ellipse(0.46, 0.5, 0.46 - h, 0.51 - h, 0, 0, TAU); }],
  B: [0.68, (x) => { x.moveTo(0.36, 0.53); x.lineTo(h, 0.53); x.lineTo(h, 1 - h); x.lineTo(0.35, 1 - h); x.bezierCurveTo(0.62, 1 - h, 0.62, 0.53, 0.35, 0.53); x.bezierCurveTo(0.7, 0.53, 0.7, h, 0.36, h); x.lineTo(h, h); x.lineTo(h, 0.53); }],
  U: [0.72, (x) => { x.moveTo(h, 1); x.lineTo(h, 0.36); x.bezierCurveTo(h, -0.05, 0.72 - h, -0.05, 0.72 - h, 0.36); x.lineTo(0.72 - h, 1); }],
  S: [0.66, (x) => { x.moveTo(0.585, 0.74); x.bezierCurveTo(0.56, 1.0, 0.09, 1.02, 0.09, 0.735); x.bezierCurveTo(0.09, 0.46, 0.6, 0.58, 0.6, 0.27); x.bezierCurveTo(0.6, -0.03, 0.07, -0.02, 0.063, 0.29); }],
  C: [0.84, (x) => { x.ellipse(0.46, 0.5, 0.46 - h, 0.51 - h, 0, 0.72, TAU - 0.72); }],
  A: [0.8, (x) => { x.moveTo(0.045, 0); x.lineTo(0.4, 0.97); x.lineTo(0.755, 0); x.moveTo(0.17, 0.3); x.lineTo(0.63, 0.3); }],
  F: [0.58, (x) => { x.moveTo(h, 0); x.lineTo(h, 1 - h); x.lineTo(0.58, 1 - h); x.moveTo(h, 0.5); x.lineTo(0.52, 0.5); }],
  I: [W, (x) => { x.moveTo(h, 0); x.lineTo(h, 1); }],
};
const CAP = 0.79, TEXT_R = 3.11;                                    // NOT IN DIMS, like every figure of the drawing
const PROBUS = [['P', -50.5], ['R', -29.6], ['O', -9], ['B', 10.6], ['U', 31.1], ['S', 52.1]];
const SCAFUSIA = [['S', 239.4], ['C', 219.2], ['A', 202.4], ['F', 187.1], ['U', 168.6], ['S', 150.1], ['I', 136.3], ['A', 123.2]];

/** The serif I, W and C of the lens, one unit tall from y = 0 and 2.75 wide. */
function drawIWC(x) {
  const poly = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const serif = (cx, y, w, stem, up, deep = 0.13) => {
    const s = up ? 1 : -1;
    x.beginPath(); x.moveTo(cx - w, y); x.lineTo(cx + w, y); x.lineTo(cx + w, y - s * 0.035);
    x.quadraticCurveTo(cx + stem, y - s * 0.05, cx + stem, y - s * deep); x.lineTo(cx - stem, y - s * deep);
    x.quadraticCurveTo(cx - stem, y - s * 0.05, cx - w, y - s * 0.035); x.closePath(); x.fill();
  };
  const stroke = (x0, y0, x1, y1, w) => poly([x0 - w, y0], [x0 + w, y0], [x1 + w, y1], [x1 - w, y1]);
  poly([0.09, 0.03], [0.235, 0.03], [0.235, 0.97], [0.09, 0.97]);
  serif(0.163, 1, 0.163, 0.0725, true); serif(0.163, 0, 0.163, 0.0725, false);
  stroke(0.655, 0.99, 0.925, -0.03, 0.085); stroke(0.925, -0.03, 1.185, 0.72, 0.03);
  stroke(1.085, 0.99, 1.4, -0.03, 0.085); stroke(1.4, -0.03, 1.735, 0.99, 0.03);
  serif(0.64, 1, 0.165, 0.085, true, 0.06); serif(1.08, 1, 0.165, 0.085, true, 0.06); serif(1.74, 1, 0.15, 0.03, true, 0.06);
  x.save(); x.beginPath(); x.rect(1.8, -0.2, 0.93, 1.4); x.clip();
  x.beginPath(); x.ellipse(2.37, 0.5, 0.5, 0.53, 0, 0, TAU); x.ellipse(2.455, 0.5, 0.4, 0.485, 0, 0, TAU); x.fill('evenodd');
  x.restore();
  poly([2.69, 0.98], [2.735, 0.98], [2.735, 0.7], [2.7, 0.7], [2.62, 0.88]);
}

/** The frosted ground with everything cut into it: a normal map, and a colour map that is dark in the cuts, where no light gets. */
function struck(M) {
  const SIZE = 1536, HALF = 3.95, { x } = mmCanvas(SIZE, HALF);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, SIZE, SIZE); x.restore();
  x.strokeStyle = x.fillStyle = '#a0a0a0'; x.lineWidth = 0.085; x.lineJoin = 'miter'; x.lineCap = 'butt';
  // the globe, and the lens that lies over it
  x.beginPath(); x.arc(0, 0.03, 2.26, 0, TAU); x.stroke();
  const w = 3.61, t = 1.44, R = (w * w + t * t) / (2 * t), a = Math.asin(w / R);
  x.beginPath(); x.arc(0, t - R, R, Math.PI / 2 + a, Math.PI / 2 - a, true); x.arc(0, R - t, R, -Math.PI / 2 + a, -Math.PI / 2 - a, true); x.closePath();
  x.fillStyle = '#000'; x.fill(); x.stroke();
  const word = (list, inward) => { for (const [ch, deg] of list) onCircle(x, TEXT_R, deg, () => {
    const [wide, draw] = LETTERS[ch];
    x.save(); x.scale(CAP, CAP); x.translate(-wide / 2, -0.5); x.lineWidth = W; x.strokeStyle = '#a8a8a8'; x.beginPath(); draw(x); x.stroke(); x.restore();
  }, inward); };
  word(PROBUS, false); word(SCAFUSIA, true);
  x.fillStyle = '#fff'; x.save(); x.translate(-2.07, -0.735); x.scale(1.53, 1.53); drawIWC(x); x.restore();

  const px = x.getImageData(0, 0, SIZE, SIZE).data, n = SIZE * SIZE;
  let cut = new Float32Array(n), g = new Float32Array(n), grit = new Float32Array(n), q = 20420;
  for (let r = 0; r < SIZE; r++) for (let k = 0; k < SIZE; k++) {      // row 0 at the bottom
    cut[(SIZE - 1 - r) * SIZE + k] = (px[(r * SIZE + k) * 4] || 0) / 255;
    q = (Math.imul(q, 1103515245) + 12345) >>> 0; grit[r * SIZE + k] = (q >>> 8) / 16777216 - 0.5;
  }
  // five points a step apart, the ends of the whole array held: only the first and last few need holding
  const blur = (from, to, step) => {
    const a = 2 * step, held = (i) => { let s = 0; for (let k = -2; k <= 2; k++) s += from[Math.min(n - 1, Math.max(0, i + k * step))]; to[i] = s / 5; };
    for (let i = 0; i < a; i++) held(i);
    for (let i = a; i < n - a; i++) to[i] = (from[i - a] + from[i - step] + from[i] + from[i + step] + from[i + a]) / 5;
    for (let i = n - a; i < n; i++) held(i);
  };
  for (let k = 0; k < 2; k++) { blur(cut, g, 1); blur(g, cut, SIZE); }
  blur(grit, g, 1); blur(g, grit, SIZE);
  const deep = 0.055 * SIZE / (2 * HALF), H = new Float32Array(n), N = new Uint8Array(n * 4), C = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) H[i] = grit[i] * 1.5 - cut[i] * deep;
  for (let i = 0; i < n; i++) {
    const dx = (H[Math.min(n - 1, i + 1)] - H[Math.max(0, i - 1)]) / 2 || 0, dy = (H[Math.min(n - 1, i + SIZE)] - H[Math.max(0, i - SIZE)]) / 2 || 0, l = Math.hypot(dx, dy, 1), k = i * 4;
    N[k] = (-dx / l * 0.5 + 0.5) * 255; N[k + 1] = (-dy / l * 0.5 + 0.5) * 255; N[k + 2] = (1 / l * 0.5 + 0.5) * 255; N[k + 3] = 255;
    const c = 1 - 0.8 * Math.min(1, cut[i] * 1.1) + grit[i] * 0.12;
    C[k] = C[k + 1] = C[k + 2] = Math.max(0, Math.min(255, 238 * c)); C[k + 3] = 255;
  }
  const texture = (data, srgb) => {
    const s = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
    s.generateMipmaps = true; s.minFilter = THREE.LinearMipmapLinearFilter; s.magFilter = THREE.LinearFilter; s.anisotropy = M.maxAniso || 8;
    if (srgb) s.colorSpace = THREE.SRGBColorSpace;
    s.needsUpdate = true;
    return s;
  };
  return { half: HALF, material: new THREE.MeshPhysicalMaterial({ color: 0xc0bbb0, metalness: 1, roughness: 0.42, map: texture(C, true), normalMap: texture(N, false) }) };
}

export async function buildClasp({ M, report }) {
  const warn = (text) => report.warnings.push(`clasp: ${text}`);
  const S = solveStrap(), c = S.clasp, CREST = c.cover[1], FLOOR = c.cover[0], yOf = (u) => c.uEnd - u;
  const shine = [], brushed = [], satin = [];

  // ---------------------------------------------------------------------------------------------- the cover
  const mid = 8.5, top = (y) => CREST - SAG * ((y - mid) / mid) ** 2, slope = (y) => -2 * SAG * (y - mid) / (mid * mid);
  const [face, edge, knee, lip, under] = cutAcross([FACE, EDGE, KNEE, LIP, UNDER].map(outline));
  const [sFace, sEdge, sKnee, sUnder] = cutAcross([slot(-0.05), slot(0), slot(0.11), slot(0.03)]);
  const seat = (r) => { const p = arc(0, MEDAL_Y, r, 0, TAU, 96); p.pop(); return p.reverse(); };
  const [oFace, oEdge] = cutAcross([seat(MEDAL_R + 0.1), seat(MEDAL_R + 0.04)]);
  brushed.push(sheet(face, [sFace, oFace], top, { slope }));
  // each polished facet meets the brushed face in a tiny round, which is the bright hairline of the picture
  const round = (a, b, drop) => strip([0, 0.35, 0.7, 1].map((t) => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t), top(lerp(p[1], b[i][1], t)) - drop * t * t])));
  // a facet polished by hand is a little full, so the light runs along it and does not switch on and off as one
  const full = (a, za, b, zb) => strip([0, 0.25, 0.5, 0.75, 1].map((t) => a.map((p, i) => { const q = b[i]; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(za(p[1]), zb(q[1]), t) + 0.4 * Math.hypot(q[0] - p[0], q[1] - p[1]) * t * (1 - t)]; })));
  const foot = FLOOR + 0.12;
  shine.push(round(face, edge, 0.05), full(edge, (y) => top(y) - 0.05, knee, (y) => top(y) - KNEE_DEEP), strip([at(knee, (y) => top(y) - KNEE_DEEP), at(lip, foot)]), strip([at(lip, foot), at(under, FLOOR)]));
  shine.push(round(sFace, sEdge, 0.04), strip([at(sEdge, (y) => top(y) - 0.04), at(sKnee, (y) => top(y) - 0.17)]), strip([at(sKnee, (y) => top(y) - 0.17), at(sKnee, foot)]), strip([at(sKnee, foot), at(sUnder, FLOOR)]));
  shine.push(strip([at(oFace, top), at(oEdge, (y) => top(y) - 0.07)]), strip([at(oEdge, (y) => top(y) - 0.07), at(oEdge, (y) => top(y) - 0.4)]));
  satin.push(sheet(under, [sUnder], FLOOR, { down: true }));

  // ------------------------------------------------------------------------------------------ the medallion
  const rim = [], drop = PROUD - 0.1;
  for (let k = 0; k <= 8; k++) { const t = Math.PI / 2 * k / 8; rim.push([GROUND_R + 0.03 + (MEDAL_R - GROUND_R - 0.03) * Math.cos(t), 0.1 + drop * Math.sin(t)]); }
  const lay = (g) => xform(g, { rx: Math.atan(slope(MEDAL_Y)), t: [0, MEDAL_Y, top(MEDAL_Y)] });
  shine.push(lay(lathe([[[MEDAL_R, -0.4], [MEDAL_R, 0.1]], rim, [[GROUND_R + 0.03, PROUD], [GROUND_R - 0.02, PROUD - 0.06]]], { segs: 128 })));
  const coin = struck(M), RINGS = 7;
  const ground = lay(gridGeo(RINGS + 1, 96, (i, j, o) => { const r = GROUND_R * i / RINGS, t = TAU * j / 96; o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = PROUD - 0.05; },
    (i, j, o) => { const r = GROUND_R * i / RINGS, t = TAU * j / 96; o[0] = 0.5 + r * Math.cos(t) / (2 * coin.half); o[1] = 0.5 + r * Math.sin(t) / (2 * coin.half); }, { closedJ: true }));

  // -------------------------------------------------------------------------------------------- the buttons
  {
    const { y0, y1, z0, z1 } = BUTTON, crown = [], cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, clamp = (t) => Math.min(1, Math.max(0, t));
    for (let k = 2; k < 11; k++) crown.push([lerp(y1, y0, k / 12), z1 + 0.3 * Math.sin(Math.PI * k / 12), 0]);   // clear of the corners' rounds
    const side = roundPoly([[y0, z0, 0.9], [y1, z0, 0.9], [y1, z1, 0.55], ...crown, [y0, z1, 0.45]], 0.5, 8), small = insetPoly(side, 0.3), n = side.length;
    const along = (y) => clamp((y1 - y) / (y1 - y0));                 // 0 at its far end, 1 at the end beside the cover
    // the pressed face is bowed both ways; the facet round it widens towards the cover, and the top falls away outwards
    const X = (y, z) => lerp(BUTTON.out1, BUTTON.out0, along(y)) + 0.06 * Math.sin(Math.PI * along(y)) - 0.2 * ((z - cz) / (cz - z0)) ** 2;
    const facet = (y) => lerp(0.15, 0.5, along(y)), fall = (z, k) => { const t = clamp((z - cz) / (z1 - cz)); return z - 0.2 * k * k * t * t * (3 - 2 * t); };
    const inner = small.map(([y, z]) => [y, fall(z, 1)]), rim = (y) => lerp(BUTTON.out1, BUTTON.out0, along(y)) - facet(y);
    const body = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => side.map(([y, z]) => [lerp(BUTTON.in, rim(y), k), y, fall(z, k)]));
    const dome = gridGeo(9, n, (i, j, o) => { const k = i / 8, p = inner[j]; o[1] = lerp(cy, p[0], k); o[2] = lerp(cz, p[1], k); o[0] = X(o[1], o[2]); }, null, { closedJ: true });
    const p = dome.attributes.position, N = dome.attributes.normal, e = 1e-3;     // the bow's own normals: rings alone would show as a fan
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i), ny = (X(y - e, z) - X(y + e, z)) / (2 * e), nz = (X(y, z - e) - X(y, z + e)) / (2 * e), l = Math.hypot(1, ny, nz);
      N.setXYZ(i, 1 / l, ny / l, nz / l);
    }
    shine.push(...[strip(body, false), strip([body[5], inner.map(([y, z]) => [X(y, z), y, z])], false), dome].flatMap(both));
  }

  // ---------------------------------------------------------------------------------- the cheeks under the ears
  {
    const { y0, y1 } = CHEEK, r = 0.86, a = arc(NEAR.y, NEAR.z, r, Math.PI, TAU, 16).map((p) => [...p, 0]);
    const side = roundPoly([[y0, FLOOR + 0.1, 0], [y0, 2.2, 1.2], ...a, [y1, 2.2, 1.2], [y1, FLOOR + 0.1, 0]], 0, 6), small = insetPoly(side, 0.14);
    const row = (line, x) => line.map(([y, z]) => [x, y, z]);
    shine.push(...[strip([row(side, CHEEK.in), row(side, CHEEK.out - 0.14)], false), strip([row(side, CHEEK.out - 0.14), row(small, CHEEK.out)], false)].flatMap(both));
    // flat faces, drawn as a sheet and stood on edge: (x, y, z) of the sheet become (y, z, x)
    const stand = (g) => { for (const k of ['position', 'normal']) { const v = g.attributes[k]; for (let i = 0; i < v.count; i++) v.setXYZ(i, v.getZ(i), v.getX(i), v.getY(i)); } return g; };
    const outer = stand(sheet(small, [], CHEEK.out)), uv = outer.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, outer.attributes.position.getY(i) / BRUSH_TILE, outer.attributes.position.getZ(i) / BRUSH_TILE);
    brushed.push(...both(outer)); satin.push(...both(stand(sheet(side, [], CHEEK.in, { down: true }))));
  }

  // ----------------------------------------------------------------------- the blades, their hinges, P and the pin
  const [z0, z1] = c.blade, yP = yOf(c.uP), pinY = yOf(2 * S.half - c.pinS), arm = BUTTON.in + 0.2, yArm = yP - c.foldR - 0.6;
  const wide = blade(roundPoly([[-WIDE.hw, 0.1, 0.3], [WIDE.hw, 0.1, 0.3], [WIDE.hw, yArm - 3.4, 1.2], [arm, yArm - 2.6, 0.5], [arm, yArm, 0.3], [-arm, yArm, 0.3], [-arm, yArm - 2.6, 0.5], [-WIDE.hw, yArm - 3.4, 1.2]], 0.3, 6), z0, WIDE.z1, 0.16);
  const narrow = blade(roundPoly([[-NARROW.hw, 0.1], [NARROW.hw, 0.1], [NARROW.hw, NEAR.y], [-NARROW.hw, NEAR.y]], 0.25, 4), NARROW.z0, z1, 0.14);
  satin.push(wide.faces[0], ...narrow.faces); brushed.push(wide.faces[1]);     // the face on the wrist shows its grain
  shine.push(...wide.edges, ...narrow.edges);
  shine.push(bar(FAR.r, -NARROW.hw + 0.05, NARROW.hw - 0.05, FAR.y, FAR.z), ...both(bar(FAR.r, NARROW.hw + 0.02, WIDE.hw, FAR.y, FAR.z)));
  // the wide blade's other end is rolled into three barrels, just short of the strap's fold
  // (the middle one in two halves: a hole of the strap looks onto its dark side)
  const half = (phi0) => bar(ROLL.r, -ROLL.mid, ROLL.mid, yArm - 0.02, ROLL.z, 14, 0.1, { phi0, phiLen: Math.PI });
  satin.push(half(Math.PI / 2));
  shine.push(half(-Math.PI / 2), ...both(bar(ROLL.r, ROLL.mid + 0.04, BUTTON.in + 0.1, yArm - 0.02, ROLL.z)));
  shine.push(bar(NEAR.r, -CHEEK.in - 0.2, CHEEK.in + 0.2, NEAR.y, NEAR.z, 20, 0.04));
  satin.push(bar(NEAR.r + 0.06, -NARROW.hw, NARROW.hw, NEAR.y, NEAR.z, 24, 0.05));
  shine.push(bar(STRAP.barR, -BUTTON.in - 0.3, BUTTON.in + 0.3, yP, 0, 24, 0.05));
  shine.push(xform(lathe([[[PIN_R, z1 - 0.1], [PIN_R, FLOOR + 0.2]]], { segs: 24 }), { t: [0, pinY, 0] }));

  // -------------------------------------------------------------------------------------------------- checks
  const wideAt = (u) => Math.max(S.long.width(S.long.u(u)), u < c.uP ? S.short.width(u) : 0) / 2, skin = (u, side) => S.long.lift(S.long.u(u)) + side * S.long.thick(S.long.u(u)) / 2;
  for (let y = 0; y <= BUTTON.y1; y += 0.25) {
    const u = c.uEnd - y;
    if (Math.abs(S.loop(u).nz + 1) > 1e-6) { warn(`the strap is not straight at u ${u}: the clasp is`); break; }
    if (y >= CHEEK.y0 && wideAt(u) > Math.min(BUTTON.in, CHEEK.in) - 0.04) { warn(`the strap's edge (${wideAt(u).toFixed(2)}) meets the clasp's side at u ${u}`); break; }
    if (y < LIP.e[1] && skin(u, 1) > FLOOR - 0.05) { warn(`the cover cuts the leather at u ${u}`); break; }
    if (y < NEAR.y + 0.5 && skin(u, -1) < Math.max(z1, NEAR.z + NEAR.r + 0.06) + 0.05) { warn(`a blade cuts the leather at u ${u}`); break; }
  }
  if (skin(c.uEnd - (FAR.y - FAR.r), -1) < FAR.z + FAR.r) warn('the far hinge cuts the leather');
  if (yArm - 0.02 + ROLL.r > yP - c.foldR || yArm < BUTTON.y0 + 1) warn('the wide blade does not reach the buttons clear of the strap\'s fold');
  if (yP + STRAP.barR > BUTTON.y1 || yP - STRAP.barR < BUTTON.y0) warn('the hinge bar is not held by the buttons');
  if (PIN_R > STRAP.holeR - 0.04) warn('the pin does not go through the strap\'s hole');
  if (Math.hypot(pinY - MEDAL_Y, 0) + PIN_R > BOSS_R - 0.2) warn('the pin does not stand under the medallion\'s boss');

  // ------------------------------------------------------------------------------------------------ assembly
  // the strap lies on the blades: no light gets to what faces it, and the strap's holes must look dark, not show steel
  const inner = merge(satin), nrm = inner.attributes.normal, tone = new Float32Array(nrm.count * 3), shaded = M.satin.clone();
  for (let i = 0; i < nrm.count; i++) tone.fill(nrm.getZ(i) > 0.3 ? 0.12 : 1, i * 3, i * 3 + 3);
  inner.setAttribute('color', new THREE.BufferAttribute(tone, 3)); shaded.vertexColors = true;
  const group = new THREE.Group();
  const meshes = [part(merge(brushed), M.brushed, 'cover'), part(merge(shine), neverBlack(M.polished, 0.14), 'edges and buttons'), part(ground, coin.material, 'medallion'), part(inner, shaded, 'blades')];
  // y towards P is against the loop's own direction there; x, y and the outward normal are right-handed, so the lettering reads
  const L = S.loop(c.uEnd - 1), [oy, oz] = S.at(c.uEnd, 0);
  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -L.ty, -L.tz), new THREE.Vector3(0, L.ny, L.nz)).setPosition(0, oy, oz);
  if (place.determinant() < 0) warn('the lettering is mirrored');
  for (const m of meshes) { m.geometry.applyMatrix4(place); group.add(m); }
  report.clasp = { triangles: meshes.reduce((n, m) => n + m.geometry.index.count / 3, 0), pinFromMedallion: +(pinY - MEDAL_Y).toFixed(2) };
  return { group };
}
