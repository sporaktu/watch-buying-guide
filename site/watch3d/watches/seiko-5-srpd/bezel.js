// The SRPD's turning bezel (smooth skirt, sixty rounded ribs with one groove cut round them, polished rim, aluminium
// insert with its printed scale) and the fixed flat Hardlex crystal.
//
// The ribs are one surface: a round wall whose distance from the middle swells sixty times round. The groove is cut
// through the ribs to a ring that stands a little proud of the hollows, so it also shows between them as a bright bar, as
// on the maker's tilted picture. The scale is thin geometry on the insert, so it stays sharp at any distance.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc, roundPoly, merge, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';

// NOT IN DIMS: read with tools/handgrid.py on the maker's front picture; its readings are 0.6 % large.
const K = 0.994;
const GROOVE_R = 20.02;        // the ring in the groove [R, the maker's tilted picture: under half a rib's height]
const RIB_W = 0.335;           // half a rib's width, as a share of the space from rib to rib [R]
const DOT_R = 16.55, DOT = 0.33;
const DOTS = [1, 2, 3, 4, 6, 7, 8, 12, 13, 14, 16, 17, 18];     // none beside the numerals, none after the 20
const BARS = [5, 15, 25, 35, 45, 55];

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** How far out of the hollow a rib stands at u (-0.5 to 0.5 across one rib space): round on top, with a soft foot. */
function ribAt(u) {
  const a = Math.abs(u) / RIB_W, P = 2.3, dome = (q) => (1 - q ** P) ** (1 / P);
  if (a <= 0.88) return dome(a);
  const top = dome(0.88), t = clamp01((a - 0.88) / 0.36);
  return top * (1 - t) * (1 - t);
}

/** The ribbed wall: { polished } with grey vertex colours that darken the hollows. */
function ribs() {
  const n = D.ribs, us = [];
  // more columns on the rib than in the hollow
  for (const a of [0, 0.06, 0.12, 0.18, 0.225, 0.26, 0.285, 0.302, 0.325, 0.35, 0.38, 0.42]) us.push(...(a ? [-a, a] : [0]));
  us.push(-0.5); us.sort((a, b) => a - b);
  const cols = [];
  for (let k = 0; k < n; k++) for (const u of us) cols.push([(k + u) / n * TAU, ribAt(u)]);
  const H = D.ribR - D.ribRootR, g0 = D.grooveZ - D.grooveW / 2, g1 = D.grooveZ + D.grooveW / 2;
  const wall = (rows, flip = true) => gridGeo(rows.length, cols.length, (i, j, o) => {
    const [z, e, R] = rows[i], [a, h] = cols[j], r = R != null ? R : D.ribRootR + H * h * e;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z;
  }, (i, j, o) => { o[0] = j / us.length; o[1] = i / rows.length; }, { closedJ: true, flip, color: (i, j, o) => { o[0] = o[1] = o[2] = rows[i][2] != null ? 0.8 : 0.42 + 0.58 * clamp01(cols[j][1] * rows[i][1] * 1.5); } });
  // [z, share of the rib's height]; both ends of a rib are rounded over
  const round = (z0, z1, dir) => { const L = []; for (let i = 0; i <= 5; i++) { const t = i / 5; L.push([z0 + (z1 - z0) * t, dir > 0 ? Math.sin(t * Math.PI / 2) : Math.cos(t * Math.PI / 2)]); } return L; };
  const lower = [...round(D.ribZ0, D.ribZ0 + 0.35, 1), [7.9, 1], [g0 - 0.06, 1], [g0, 0.93]];
  const upper = [[g1, 0.93], [g1 + 0.06, 1], [9.0, 1], ...round(9.08, D.ribZ1 + 0.02, -1)];
  const lip = (z, up) => wall(up ? [[z, 0.93], [z, 0, GROOVE_R]] : [[z, 0, GROOVE_R], [z, 0.93]], true);
  const ring = lathe([[[GROOVE_R, g0], [GROOVE_R + 0.03, D.grooveZ], [GROOVE_R, g1]]], { segs: 240, shade: () => 0.85 });
  return merge([wall(lower), wall(upper), lip(g0, true), lip(g1, false), ring]);
}

/** The smooth steel round the ribs: the skirt under them, the rim over them and its inner wall beside the insert. */
function smooth() {
  const R = D.skirtR, z0 = D.skirtZ0, z1 = D.ribZ0;
  const skirt = [
    [[D.deckR - 0.6, z0], [R - 0.12, z0]],
    [[R - 0.12, z0], ...arc(R - 0.1, z0 + 0.1, 0.1, -Math.PI / 2, 0, 5), [R + 0.015, (z0 + z1) / 2], [R, z1 - 0.12], ...arc(R - 0.12, z1 - 0.12, 0.12, 0, Math.PI / 2, 5)],
    [[R - 0.12, z1], [D.ribRootR - 0.15, z1 + 0.02]],
  ];
  // the rim: from the hollows' top over a rounded shoulder, a slightly domed bevel, a thin flat ring, down to the insert
  const b0 = [D.ribRootR + 0.02, D.ribZ1 - 0.14], b1 = [D.rimR + 0.03, D.rimZ];
  const bevel = []; for (let i = 0; i <= 10; i++) { const t = i / 10; bevel.push([b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t + 0.1 * Math.sin(Math.PI * t) * (1 - 0.35 * t)]); }
  const rim = [
    [[D.ribRootR - 0.02, D.ribZ0], [D.ribRootR - 0.02, D.ribZ1 - 0.14]],
    bevel,
    [b1, [D.rimR - 0.06, D.rimZ + 0.015], [D.insertR1 + 0.04, D.rimZ]],
    [[D.insertR1 + 0.04, D.rimZ], [D.insertR1, D.rimZ - 0.04], [D.insertR1, D.insertZ - 0.3]],
  ];
  return lathe([...skirt, ...rim], { segs: 300 });
}

/** A soft closed curve through points (Catmull-Rom), or an open one. */
function through(P, n = 7, closed = false) {
  const out = [], m = P.length, at = (i) => closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  if (!closed) out.push(P[m - 1]);
  return out;
}
/** A line of width w along points, its ends cut square across it. */
function stroke(P, w) {
  const L = through(P), left = [], right = [];
  L.forEach((p, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    left.push([p[0] - dy / l * w / 2, p[1] + dx / l * w / 2]); right.push([p[0] + dy / l * w / 2, p[1] - dx / l * w / 2]);
  });
  return [...left, ...right.reverse()];
}
const box = (x0, x1, y0, y1, r = 0.05) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 4);

// The numerals: x is mm clockwise from the numeral's own minute, y the distance from the middle of the watch. Each is
// [outline, holes] pieces; pieces of one numeral may overlap (same height, same colour).
const TENS = {
  1: [[box(-1.53, -0.97, 16.37, 18.6)]],
  2: [
    [stroke([[-1.85, 17.75], [-1.62, 18.1], [-1.05, 18.31], [-0.52, 18.17], [-0.36, 17.83], [-0.54, 17.52], [-1.05, 17.2], [-1.48, 16.86], [-1.66, 16.45]], 0.47)],
    [box(-1.9, -0.12, 16.31, 16.78, 0.04)],
  ],
  3: [
    [stroke([[-1.83, 17.87], [-1.5, 18.17], [-1.0, 18.28], [-0.5, 18.17], [-0.31, 17.86], [-0.5, 17.57], [-0.95, 17.49]], 0.46)],
    [box(-1.4, -0.7, 17.27, 17.71, 0.03)],
    [stroke([[-0.95, 17.49], [-0.48, 17.38], [-0.27, 17.0], [-0.47, 16.64], [-1.02, 16.51], [-1.58, 16.63], [-1.89, 16.95]], 0.46)],
  ],
  4: [[roundPoly([[-1.02, 18.5], [-0.33, 18.5], [-0.33, 17.02], [-0.02, 17.02], [-0.02, 16.57], [-0.33, 16.57], [-0.33, 16.28], [-0.77, 16.28], [-0.77, 16.57], [-2.02, 16.57], [-2.09, 17.02]], 0.05, 3), [[-0.77, 18.02], [-0.77, 17.02], [-1.52, 17.02]]]],
  5: [
    [box(-2.0, -0.35, 18.04, 18.5)],
    [[[-2.0, 18.4], [-1.56, 18.4], [-1.56, 17.34], [-1.72, 17.2], [-2.0, 17.31]]],
    [stroke([[-1.64, 17.5], [-1.2, 17.65], [-0.68, 17.54], [-0.33, 17.1], [-0.52, 16.68], [-1.06, 16.51], [-1.55, 16.64], [-1.8, 16.88]], 0.45)],
  ],
};
const ZERO_X = { 1: 0.57, 2: 1.13, 3: 1.26, 4: 1.26, 5: 1.14 };     // the middle of each numeral's 0
function zero(cx, cy) {
  const ring = (hx, hy, p) => { const o = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, c = Math.cos(a), s = Math.sin(a); o.push([cx + hx * Math.sign(c) * Math.abs(c) ** (2 / p), cy + hy * Math.sign(s) * Math.abs(s) ** (2 / p)]); } return o; };
  return [ring(0.99, 1.13, 3), [ring(0.52, 0.63, 3)]];
}

/** A flat outline (with holes) turned to `deg` clockwise from 12 and laid at height z. */
function lay(outline, holes, deg, z, out) {
  const v2 = (q) => new THREE.Vector2(q[0], q[1]), shape = outline.map(v2), hs = holes.map(h => h.map(v2));
  if (THREE.ShapeUtils.isClockWise(shape)) shape.reverse();
  for (const h of hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const all = [...shape, ...hs.flat()], s = Math.sin(deg * DEG), c = Math.cos(deg * DEG);
  for (const f of THREE.ShapeUtils.triangulateShape(shape, hs)) {
    let [a, b, d] = f.map(i => all[i]);
    if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0) [b, d] = [d, b];
    for (const q of [a, b, d]) { const x = K * (q.x * c + q.y * s), y = K * (-q.x * s + q.y * c); out.P.push(x, y, z); out.N.push(0, 0, 1); out.U.push(x / 3, y / 3); }
  }
}
function scale() {
  const out = { P: [], N: [], U: [] }, z = D.insertZ + 0.02;
  // the triangle at 60: its outer side follows the insert's edge, its point is blunt
  const tri = []; for (let i = 0; i <= 12; i++) { const a = (i / 12 - 0.5) * 2 * 8.4 * DEG; tri.push([18.95 * Math.sin(a), 18.95 * Math.cos(a)]); }
  tri.push([0.16, 15.86], [-0.16, 15.86]);
  lay(tri, [], 0, z, out);
  for (const m of DOTS) lay(arc(0, DOT_R, DOT, 0, TAU, 28, true), [], 6 * m, z, out);
  for (const m of BARS) lay(box(-0.4, 0.4, 16.3, 18.6, 0.04), [], 6 * m, z, out);
  for (let d = 1; d <= 5; d++) {
    for (const [o, ...h] of TENS[d]) lay(o, h, 60 * d, z, out);
    const [o, h] = zero(ZERO_X[d], d === 1 ? 17.47 : 17.4);
    lay(o, h, 60 * d, z, out);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out.N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.U, 2));
  return g;
}

/** A fine metallic grain, grey round 1, for the insert and its print. */
function grainMap(low) {
  const n = 256, px = new Uint8Array(n * n * 4), rand = rng(5117);
  for (let i = 0; i < n * n; i++) { const v = Math.round(255 * (low + (1 - low) * rand())); px[4 * i] = px[4 * i + 1] = px[4 * i + 2] = v; px[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** The flat crystal, its ground bevel and the thin edge that stands over the insert. */
function crystal(M) {
  const g = new THREE.Group(), R = D.glassR, b = D.glassBevel, top = D.glassTop;
  g.name = 'crystal';
  const face = M.crystal.clone(), inner = M.crystalInner.clone(), bevel = M.crystal.clone();
  face.specularIntensity = 0.05; inner.specularIntensity = 0.018; bevel.specularIntensity = 0.32;
  const add = (geo, mat, name, order) => { const m = part(geo, mat, name, { cast: false, receive: false }); m.renderOrder = order; g.add(m); };
  const flat = []; for (let i = 0; i <= 8; i++) flat.push([(R - b) * (1 - i / 8), top]);
  add(lathe([flat], { segs: 160 }), face, 'crystal face', 20);
  add(lathe([[[R, D.insertZ - 0.4], [R, top - b * 0.8]], [[R, top - b * 0.8], [R - b * 0.45, top - b * 0.3], [R - b, top]]], { segs: 240 }), bevel, 'crystal bevel', 21);
  const under = []; for (let i = 0; i <= 6; i++) under.push([(R - 0.1) * (1 - i / 6), D.glassUnder]);
  add(lathe([under], { segs: 160 }), inner, 'crystal underside', 19);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export async function buildBezel({ M, F, report, look }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  group.name = 'bezel'; ring.name = 'bezel ring';
  const grain = grainMap(0.72), speck = grainMap(0.5), made = [];
  const steel = M.polishedAO;
  ring.add(part(ribs(), steel, 'bezel ribs'), part(smooth(), M.polished, 'bezel skirt and rim'));
  // The insert, one piece a colour: [from, to, colour] in degrees clockwise from 12.
  const Z = D.insertZ, profile = [
    [[D.insertR1 + 0.02, Z - 0.02], [D.insertR1 - 0.05, Z], [(D.insertR1 + D.insertR0) / 2, Z], [D.insertR0 + 0.06, Z]],
    [[D.insertR0 + 0.06, Z], [D.insertR0, Z - 0.06], [D.insertR0, Z - 0.6]],
  ];
  look.insert.forEach(([from, to, colour], i) => {
    const m = F.insert.clone(); m.color.setHex(colour); m.map = grain; made.push(m);
    const span = (to - from) * DEG, whole = to - from >= 360;
    ring.add(part(lathe(profile, { segs: Math.max(24, Math.round(300 * (to - from) / 360)), phi0: whole ? 0 : Math.PI / 2 - to * DEG, phiLen: whole ? TAU : span, tile: 3 }), m, `bezel insert ${i + 1}`));
  });
  const print = F.print.clone(); print.color.setHex(COL.scale); print.map = speck; print.metalness = 0.15; made.push(print);
  ring.add(part(scale(), print, 'bezel scale', { cast: false }));
  // Fixed: the black line between insert and glass, and the polished seat seen through the glass's edge.
  const wall = F.wall.clone(); wall.color.setHex(look.wall); made.push(wall);
  group.add(ring,
    part(lathe([[[D.insertR0 + 0.05, Z - 0.35], [D.glassR + 0.02, Z - 0.12]]], { segs: 200 }), M.gasket, 'crystal gasket', { cast: false }),
    part(lathe([[[D.glassR, Z - 0.1], [D.chapterR + 0.42, D.seatZ - 0.05]]], { segs: 240 }), wall, 'crystal seat', { cast: false }),
    crystal(M));

  const figures = { ribs: D.ribs, across: 2 * D.ribR, glassProud: +(D.glassTop - D.insertZ).toFixed(2), triangles: triangles(group) };
  if (report) report.bezel = figures;
  const warn = (ok, text) => { if (!ok && report) report.warnings.push(`bezel: ${text}`); };
  warn(GROOVE_R > D.ribRootR + 0.1 && GROOVE_R < D.ribR - 0.2, 'the groove is not between the hollows and the ribs');
  warn(D.insertZ + 0.02 < D.rimZ, 'the scale stands over the rim');
  return { group, ring, dispose() { grain.dispose(); speck.dispose(); for (const m of made) m.dispose(); } };
}
