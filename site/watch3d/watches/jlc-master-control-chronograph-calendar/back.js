// The case back: a polished ring held by four screws, its lettered cone at 3 and 9, two grained panels at 12 and 6 with MASTER
// CONTROL and the maker's name standing up out of them, and the sapphire the movement shows through.
// Built facing +Z in a group turned half a turn about Y, so x and y run as in the maker's back picture (crown on the LEFT) and
// h = -z is the height towards the reader. Every shape is read off that picture; angles are clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { screw } from '../../kit/finishes.js';
import { D, DEG } from './dims.js';
import { JL, WORD, bendMark, markPath, markShapes, placeMark } from './logo.js';
import { ring } from './serif.js';

const lerp = (pts, x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, b] = [pts[i - 1], pts[i]], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
const fold = (deg) => { const a = ((deg % 180) + 180) % 180; return Math.min(a, 180 - a); };                        // 12 and 6 alike, left and right alike
const smooth = (f, w) => (d) => { let s = 0; for (let k = -3; k <= 3; k++) s += f(d + k * w / 3); return s / 7; };
/** Where the shoulder ends and the cone begins: it steps in beside each screw, so the panels get their shoulders. */
const rim = smooth((d) => lerp([[0, 18.12], [36.6, 18.12], [38.4, 17.72], [40.4, 17.32], [44.3, 16.92], [90, 16.95]], fold(d)), 1.4);
const PANEL_END = 44.3, INNER = 15.05, panelOut = (d) => lerp([[0, 17.62], [35.9, 17.62], [36.4, 17.5], [37.3, 17.33], [39, 17.0], [41.3, 16.66], [43.6, 16.42], [44.3, 16.2]], fold(d));
const cone = (r) => -D.backTextOutZ + (D.backTextOutR - r) * (D.backTextOutZ - D.backTextInZ) / (D.backTextOutR - D.backTextInR);
const P = (r, deg, h, o) => { const a = deg * DEG; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = h; };
const SUNK = 0.13;                       // [E] the panels' depth

// The shoulder, read off the side picture's outline at 12 and 6 and the back picture: out of the joint with the case it hollows in
// to a waist, stands up, and rolls over to the cone; tight at the panels, broad at 3 and 9. v runs 0 at the joint to 1 at the cone.
const JOINT = 19.35, WAIST = 18.36, FOOT = 3.42, STEP = 0.045, FLARE = 0.35, SCOOP = 0.88, C8 = 0.8;
function shoulder(v, deg) {
  if (v < FLARE) { const t = Math.max(0, v / FLARE) * Math.PI / 2; return [JOINT - (JOINT - WAIST) * Math.sin(t), -D.caseLowZ + (FOOT - -D.caseLowZ) * (1 - Math.cos(t))]; }
  const a = Math.min(1, (v - FLARE) / (1 - FLARE)) * Math.PI / 2, q = rim(deg), top = cone(q) + STEP;
  return [q + (WAIST - q) * Math.max(0, Math.cos(a)) ** C8, FOOT + (top - FOOT) * Math.sin(a) ** C8];
}
const onBack = (v, deg) => { const [r, h] = shoulder(v, deg), a = deg * DEG; return [r * Math.sin(a), r * Math.cos(a), h]; };
/** A sheet of the shoulder through a grid of (v, deg), its normals taken from the surface itself, so sheets meet without a seam. */
function skin(ni, nj, at) {
  const P = [], N = [], U = [], I = [], e = 1e-3, V = THREE.Vector3, n = new V();
  for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) {
    const [v, d] = at(i, j), p = onBack(v, d), v0 = Math.max(0.002, Math.min(0.992, v)), du = new V(...onBack(v0 + e, d)).sub(new V(...onBack(v0 - e, d))), dv = new V(...onBack(v0, d + 0.05)).sub(new V(...onBack(v0, d - 0.05)));
    n.crossVectors(dv, du).normalize(); if (n.x * p[0] + n.y * p[1] + n.z * 9 < 0) n.negate();
    P.push(...p); N.push(n.x, n.y, n.z); U.push(d * DEG * 16 / BRUSH_TILE, v * 3 / BRUSH_TILE);
  }
  const g = new THREE.BufferGeometry(), v = (k) => new V(P[3 * k], P[3 * k + 1], P[3 * k + 2]);
  for (let j = 0; j < nj - 1; j++) for (let i = 0; i < ni - 1; i++) for (const t of [[j * ni + i, j * ni + i + 1, (j + 1) * ni + i + 1], [j * ni + i, (j + 1) * ni + i + 1, (j + 1) * ni + i]]) {
    const [a, b, c] = t.map(v), f = b.clone().sub(a).cross(c.clone().sub(a)); if (f.length() < 1e-9) continue;
    const m = new V(); for (const k of t) m.add(new V(N[3 * k], N[3 * k + 1], N[3 * k + 2])); I.push(...(f.dot(m) > 0 ? t : [t[0], t[2], t[1]]));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
/** The shoulder round one screw: from the edge of its scoop out to a window 9 degrees wide. Also gives the scoop's edge, point by point. */
function scooped(deg, cx, cy) {
  const half = 4.5, mid = [0.52, deg], n = 96, edge = [];
  const out = (t) => { const c = Math.cos(t), s = Math.sin(t), k = Math.min(1 / Math.max(1e-9, Math.abs(c)), 1 / Math.max(1e-9, Math.abs(s))); return [c * k, s * k]; };
  const vd = ([a, b]) => [a < 0 ? mid[0] + a * mid[0] : mid[0] + a * (1 - mid[0]), mid[1] + b * half];
  const rays = Array.from({ length: n + 1 }, (_, j) => {
    const w = out(-Math.PI + j * 2 * Math.PI / n + Math.PI / 4); let a = 0, b = 1;
    for (let k = 0; k < 30; k++) { const m = (a + b) / 2, [x, y] = onBack(...vd([w[0] * m, w[1] * m])); if (Math.hypot(x - cx, y - cy) < SCOOP) a = m; else b = m; }
    edge.push(onBack(...vd([w[0] * b, w[1] * b]))); return { w, b };
  });
  return { sheet: skin(8, n + 1, (i, j) => { const { w, b } = rays[j], t = b + (1 - b) * (i / 7) ** 1.4; return vd([w[0] * t, w[1] * t]); }), edge };
}

/** A ring or part of one: point(u 0..1, deg) -> [r, h], from d0 to d1, facing the reader or outwards. */
function turned(nu, d0, d1, step, point, tile = BRUSH_TILE) {
  const whole = d1 - d0 > 359.9, n = Math.ceil((d1 - d0) / step), deg = (j) => d0 + (d1 - d0) * j / n;
  return gridGeo(nu, whole ? n : n + 1, (i, j, o) => { const [r, h] = point(i / (nu - 1), deg(j)); P(r, deg(j), h, o); }, (i, j, o) => { o[0] = deg(j) * DEG * 16 / tile; o[1] = i / (nu - 1) * 3 / tile; }, { closedJ: whole });
}
/** Letters as solids standing on the cone: foot at the panel's floor, top a hair over the cone, their edges broken. */
function raised(pieces, h) {
  const g = new THREE.ExtrudeGeometry(markShapes(THREE, pieces), { depth: h - 0.03, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.035, bevelOffset: -0.01, bevelSegments: 2, curveSegments: 1 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + cone(Math.hypot(p.getX(i), p.getY(i))) - SUNK);
  return g;
}
/** The cut lettering beside 3 and 9: a shaded floor with a dark lip above and a bright one below, as a cut in polished steel shows. */
function engraving() {
  const W = 1024, H = 2048, k = H / 15.2, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const side = (left, draw) => { x.save(); x.beginPath(); x.rect(left ? 0 : W / 2, 0, W / 2, H); x.clip(); x.setTransform(k, 0, 0, -k, left ? W / 4 + 15.35 * k : W * 3 / 4 - 15.35 * k, H / 2); draw(); x.restore(); };
  const cutIn = (path, o = 0.022) => { for (const [dx, dy, s] of [[-o, o, 'rgba(30,33,36,.85)'], [o, -o, 'rgba(252,253,254,.95)'], [0, 0, 'rgba(128,131,134,.92)']]) { x.save(); x.translate(dx, dy); x.fillStyle = x.strokeStyle = s; path(); x.restore(); } };
  const text = (pieces) => cutIn(() => { markPath(x, pieces); x.fill('evenodd'); x.lineWidth = 0.018; x.stroke(); });
  side(true, () => {
    text(ring('SWISS MADE', 0.74, 16.2, 283.1, { inward: true, fit: 7.5 })); text(ring('5 bar', 0.74, 16.17, 261, { inward: true, fit: 2.62 }));
    cutIn(() => { x.lineWidth = 0.062; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-15.17, -4.12); x.quadraticCurveTo(-15.2, -4.5, -15.36, -4.77); x.quadraticCurveTo(-15.08, -4.9, -15.03, -5.2); x.bezierCurveTo(-14.98, -5.75, -14.83, -6.62, -14.12, -6.71); x.quadraticCurveTo(-14.2, -6.25, -14.38, -5.93); x.quadraticCurveTo(-14.29, -5.72, -14.29, -5.49); x.lineTo(-14.5, -5.61); x.lineTo(-14.98, -5.03); x.quadraticCurveTo(-14.97, -4.6, -15.17, -4.12); x.closePath(); x.stroke(); }, 0.018);
  });
  side(false, () => {
    text(ring('830.8.C9.S', 0.76, 16.1, 73, { inward: true, fit: 5.25 })); text(ring('1234567', 0.8, 16.17, 94.2, { inward: true, fit: 4.72 }));
    // the oval stamp, in its own frame: along the bracelet's way of reading, its top towards the middle of the watch
    const t = 67 * DEG, turn = (ps) => ps.map(p => { const f = ([u, v]) => [14.6 + u * Math.cos(t) - v * Math.sin(t), -5.6 + u * Math.sin(t) + v * Math.cos(t)]; return { outer: p.outer.map(f), holes: p.holes.map(q => q.map(f)) }; });
    cutIn(() => { x.lineWidth = 0.04; x.beginPath(); x.ellipse(14.6, -5.6, 1.42, 0.82, t, 0, 7); x.stroke(); }, 0.014);
    for (const ps of [ring('1000 HOURS', 0.23, 1.83, 0, { cy: -1.33, fit: 2.3 }), ring('CONTROL', 0.23, 2.15, 180, { cy: 1.49, inward: true, fit: 1.95 }), placeMark(JL, 1.06, 0, -0.27)]) cutIn(() => { markPath(x, turn(ps)); x.fill('evenodd'); }, 0.012);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** The panels' blasted grain as a small repeating normal map. */
function grainMap() {
  const n = 256, r = rng(759), h = Float32Array.from({ length: n * n }, () => r()), d = new Uint8Array(n * n * 4), at = (i, j) => h[((j + n) % n) * n + (i + n) % n];
  const soft = (i, j) => (at(i, j) * 2 + at(i + 1, j) + at(i, j + 1) + at(i - 1, j) + at(i, j - 1)) / 6;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = 4 * (j * n + i); d[k] = 128 + 190 * (soft(i - 1, j) - soft(i + 1, j)); d[k + 1] = 128 + 190 * (soft(i, j - 1) - soft(i, j + 1)); d[k + 2] = 230; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export function buildBack({ M, F, report }) {
  const group = new THREE.Group(), back = new THREE.Group(); back.rotation.y = Math.PI; back.name = 'back, as seen from behind'; group.add(back);
  const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; back.add(o); return o; };
  const low = -D.caseLowZ - 0.3, B = D.backScrew;

  // The joint with the case, and the shoulder in eight sheets: four plain, four with a scoop for a screw.
  add('back wall', lathe([[[JOINT - 0.5, low], [JOINT, low]], [[JOINT, low], [JOINT, -D.caseLowZ]]], { segs: 240 }), F.polished);
  const sheets = [], walls = [];
  for (const m of [45, 135, 225, 315]) {
    sheets.push(skin(29, 82, (i, j) => [i / 28, m + 4.45 + 81.1 * j / 81]));
    const cx = B.at * Math.sign(Math.sin(m * DEG)), cy = B.at * Math.sign(Math.cos(m * DEG)), { sheet, edge } = scooped(m, cx, cy); sheets.push(sheet);
    const wall = gridGeo(2, edge.length, (i, j, o) => { const [x, y, h] = edge[j]; o[0] = x; o[1] = y; o[2] = i ? h : 2.62; }, (i, j, o) => { o[0] = j / 16; o[1] = i * 0.2; });
    const p = wall.attributes.position, q = wall.attributes.normal; if (q.getX(0) * (p.getX(0) - cx) + q.getY(0) * (p.getY(0) - cy) > 0) { for (let k = 0; k < q.count; k++) q.setXYZ(k, -q.getX(k), -q.getY(k), -q.getZ(k)); const I = wall.index.array; for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; }
    walls.push(wall);
  }
  add('back shoulder', merge(sheets), F.bright); add('back screw scoops', merge(walls), F.polished);
  add('back shoulder step', turned(2, 0, 360, 1, (u, d) => { const q = rim(d); return [q - 0.02 * u, cone(q) + STEP * (1 - u)]; }), F.shadow);

  // The cone: whole beside 3 and 9, and the border left round each panel.
  const bright = [], edge = [], floor = [];
  for (const m of [0, 180]) {
    bright.push(turned(8, m + PANEL_END, m + 180 - PANEL_END, 1, (u, d) => { const q = rim(d); return [q + (D.backTextInR - q) * u, cone(q + (D.backTextInR - q) * u) + 0.012 * Math.sin(u * Math.PI)]; }));
    bright.push(turned(3, m - PANEL_END, m + PANEL_END, 0.5, (u, d) => { const a = rim(d), b = panelOut(d), r = a + (b - a) * u; return [r, cone(r)]; }));
    bright.push(turned(2, m - PANEL_END, m + PANEL_END, 1, (u) => { const r = INNER + (D.backTextInR - INNER) * u; return [r, cone(r)]; }));
    floor.push(turned(6, m - PANEL_END, m + PANEL_END, 0.5, (u, d) => { const a = panelOut(d), r = a + (INNER - a) * u; return [r, cone(r) - SUNK]; }, 3));
    edge.push(turned(2, m - PANEL_END, m + PANEL_END, 0.5, (u, d) => { const r = panelOut(d); return [r, cone(r) - SUNK * (1 - u)]; }), turned(2, m - PANEL_END, m + PANEL_END, 1, (u) => [INNER, cone(INNER) - SUNK * u]));
    for (const s of [-1, 1]) edge.push(gridGeo(2, 5, (i, j, o) => { const r = INNER + (panelOut(PANEL_END) - INNER) * j / 4; P(r, m + s * PANEL_END, cone(r) - SUNK * i, o); }, (i, j, o) => { o[0] = i; o[1] = j; }, { flip: s > 0 }));
  }
  add('back cone', merge(bright), F.bright); add('back panel edges', merge(edge), F.polished);
  const grained = F.blasted.clone(); grained.normalMap = grainMap(); grained.normalScale = new THREE.Vector2(0.9, 0.9);
  add('back panels', merge(floor), grained);
  add('MASTER CONTROL', raised(ring('MASTER CONTROL', 1.1, 15.72, 0, { fit: 17.0 }), SUNK + 0.01), F.polished);
  add('JAEGER-LECOULTRE', raised(bendMark(WORD, 16.7, 16.6, 180, true), SUNK + 0.01), F.polished);

  // The lettering lies on the cone as a thin skin.
  const map = engraving(), inked = F.engrave.clone(); Object.assign(inked, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, metalness: 0.35, roughness: 0.45 }); inked.color.setHex(0xffffff);
  const text = (left) => gridGeo(9, 61, (i, j, o) => { const r = 13.6 + 3.3 * i / 8 + (left ? 0 : 0), q = Math.max(D.backTextInR + 0.02, Math.min(16.9, r + 0.35)), a = (left ? 270 : 90) + 27.5 * (2 * j / 60 - 1); P(q, a, cone(q) + 0.012 * Math.sin((16.95 - q) / 2.2 * Math.PI) + 0.006, o); },
    (i, j, o) => { const q = Math.max(D.backTextInR + 0.02, Math.min(16.9, 13.6 + 3.3 * i / 8 + 0.35)), a = ((left ? 270 : 90) + 27.5 * (2 * j / 60 - 1)) * DEG, k = 2048 / 15.2; o[0] = ((left ? 256 + 15.35 * k : 768 - 15.35 * k) + q * Math.sin(a) * k) / 1024; o[1] = 0.5 + q * Math.cos(a) * k / 2048; });
  const words = add('back engraving', merge([text(true), text(false)].map(g => facing(g))), inked); words.castShadow = false; words.renderOrder = 1;

  // Four screws, each a flat polished head at the bottom of its scoop, a dark ring of shade round it.
  const heads = [], slots = [], wells = [];
  [[1, 1, 32], [-1, 1, -118], [-1, -1, 108], [1, -1, 106]].forEach(([sx, sy, deg]) => {
    const at = [sx * B.at, sy * B.at], s = screw(at, 0.74, 2.7, 3.0, deg, { slot: 0.17, bevel: 0.045 }); heads.push(s.head); slots.push(s.slot);
    const w = new THREE.CircleGeometry(SCOOP + 0.02, 40); w.translate(...at, 2.72); wells.push(w);
  });
  const plain = (l) => merge(l.map(g => (g.index ? g.toNonIndexed() : g)));
  add('back screws', plain(heads), F.polished); add('back screw slots', plain(slots), F.satin); add('back screw wells', plain(wells), F.shadow);

  // The lip round the glass, the seat inside it (turned steel seen through the glass), and the sapphire: thin shells, their
  // reflections kept faint, because a flat glass mirrors a whole lamp at once and veils the movement.
  const T = -D.backZ, C = D.backCrystalR, W = D.backWindowR, quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  add('back lip', lathe([[[D.backTextInR, cone(D.backTextInR)], [D.backTextInR - 0.06, 5.0], [C + 0.1, 5.03]], [[C + 0.1, 5.03], [C + 0.04, 5.0], [C + 0.03, 4.2]]], { segs: 200 }), F.polished);
  add('back seat', lathe([[[C + 0.05, 3.9], [14.0, 3.9]], [[14.0, 3.9], [13.95, 3.82], [13.62, 3.8]], [[13.62, 3.8], [13.58, 3.86], [13.5, 3.86]], [[13.5, 3.86], [W + 0.08, 3.62]], [[W + 0.08, 3.62], [W, 3.55], [W, 2.6]]], { segs: 200 }), F.satin);
  add('back gasket', lathe([[[C + 0.04, 4.85], [C - 0.02, 4.85]]], { segs: 160 }), M.gasket);
  const glass = add('crystal back', lathe([[[C - 0.01, T - 0.35], [C - 0.01, T - 0.12]], [[C - 0.01, T - 0.12], [C - 0.13, T]], [[C - 0.13, T], [0, T]]], { segs: 128 }), quiet(M.crystal, 0.03));
  const under = add('crystal back inner', new THREE.CircleGeometry(C - 0.02, 96), quiet(M.crystalInner, 0.015)); under.position.z = T - D.backCrystalT;
  for (const o of [glass, under]) o.castShadow = o.receiveShadow = false;
  if (Math.abs(T - 5.15) > 1e-9 || cone(D.backTextInR) >= T) report.warnings.push('back: the glass is not the lowest point');
  return { group, dispose: () => { map.dispose(); grained.normalMap.dispose(); } };
}
/** Turn a sheet round if it faces away from the reader. */
function facing(g) { const n = g.attributes.normal; if (n.getZ(Math.floor(n.count / 2)) > 0) return g; const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; }
