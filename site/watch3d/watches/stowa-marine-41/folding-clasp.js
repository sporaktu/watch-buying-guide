// The leather strap's folding clasp, closed. Outside: a bevelled steel frame round the long piece, engraved with the script Stowa, and
// beside it the end link that holds the short piece. Inside: the butterfly, a centre plate with a tab to press at each side and two
// polished blades that curve away along the lining to their hinge blocks.
// Everything is placed by leather-band.js: v runs along the strap from the bottom of the wrist (6 o'clock positive), x across it and
// o outward from the strap's line, so the lining is at o = -1.15 and the inside of the wrist at smaller o.
// Sizes: [R] maker-gallery-2.png through its solved camera and strap-leather-black.png, to about 0.4; thicknesses [E].
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, insetPoly, lathe, merge, roundPoly, flatRing } from '../../kit/geo.js';
import { curve } from './dims.js';
import { SCRIPT } from './script-mark.js';
import { lifted } from './finish.js';
import { solveLeather } from './leather-band.js';

const FRAME = { half: 11.3, wall: 0.7, t: 1.1, side: 0.95, end: 0.7, drop: 0.65, in: -1.9, rivet: [-3.1, -1.1] };
const MARK = { cap: 2.0, x: 0.35 };                      // the script's capitals are 2 tall on the frame, a little right of the middle
const LINK = { x: [10.15, 10.8], half: 1.3, rivet: 2.75 };
const PLATE = { half: 7.9, len: 4.25, in: -5.05, t: 0.9, dot: 5.8, dotR: 0.75 };
const TAB = { from: 8.02, to: 11.6, end: 10.3, len: 4.45, in: -4.55, out: -2.9 };
const BLADE = { from: 4.2, to: 19.3, t: 0.8, slot: 16.45, insert: 3.42, seam: 0.07 };
const BLADE_IN = [[4.2, -4.8], [5.0, -4.2], [5.7, -3.95], [6.4, -4.08], [7.6, -4.05], [9.5, -3.5], [12, -2.85], [14.5, -2.75], [17, -3.02], [19.3, -3.2]];   // [v, o] of its wrist side
const BLADE_HALF = [[4.2, 7.9], [5, 7.6], [6, 7.28], [8, 6.95], [11, 6.7], [19.3, 6.7]];                                                                    // its half width

const uv = (i, j, out) => { out[0] = i / BRUSH_TILE; out[1] = j / BRUSH_TILE; };
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

export function buildFoldingClasp({ F, M, report }) {
  const S = solveLeather(), group = new THREE.Group(), own = []; group.name = 'buckle';
  const steel = [], dark = [];
  /** A point of the strap's own measures in the watch's: x across, v along the curve, o out from the line. */
  const bent = (x, v, o) => { const q = S.loop(S.at(v)); return [x, q.P[0] + q.N[0] * o, q.P[1] + q.N[1] * o]; };
  /** The same for a flat part whose middle lies at v0: a runs straight on from there. */
  const flat = (v0) => { const q = S.loop(S.at(v0)); return (x, a, o) => [x, q.P[0] + q.T[0] * a + q.N[0] * o, q.P[1] + q.T[1] * a + q.N[1] * o]; };
  /** A grid that faces the way `toward` (a point it can see from outside) lies. */
  const face = (ni, nj, pos, toward, more = {}) => {
    const p = (i, j) => { const o = [0, 0, 0]; pos(i, j, o); return new THREE.Vector3(...o); }, i = Math.min(ni - 2, ni >> 1), j = Math.min(nj - 2, nj >> 1), a = p(i, j);
    const n = p(i + 1, j).sub(a).cross(p(i, j + 1).sub(a));
    return gridGeo(ni, nj, pos, uv, { flip: n.dot(new THREE.Vector3(...toward).sub(a)) < 0, ...more });
  };
  /** A dead flat mirror shows one small spot of the room blown up to a blur, so a face's normals bulge more than its shape: the
   *  normal at (x, a, o), leaning kx across and ka along. */
  const swell = (x, a, o, dir, place, kx, ka) => {
    const O = new THREE.Vector3(...place(x, a, o)), to = (q) => new THREE.Vector3(...q).sub(O).normalize();
    return to(place(x, a, o + dir * 0.01)).addScaledVector(to(place(x + 0.01, a, o)), kx).addScaledVector(to(place(x, a + 0.01, o)), ka).normalize();
  };
  /** A plate with a rounded edge e and a face that bulges by `crown`: outline in (x, a), its back at o0, its face at o1. */
  const pillow = (outline, o0, o1, e, crown, place, middle = [0, 0]) => {
    const dir = Math.sign(o1 - o0), n = outline.length, rows = [], see = place(...middle, o1 + dir * 50);
    for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; rows.push([insetPoly(outline, Math.max(1e-4, e * (1 - Math.cos(a)))), o1 - dir * (crown + e * (1 - Math.sin(a)))]); }
    const rim = rows[5][0];
    for (const f of [0.85, 0.65, 0.4, 0.15]) rows.push([rim.map((p) => [middle[0] + (p[0] - middle[0]) * f, middle[1] + (p[1] - middle[1]) * f]), o1 - dir * crown * f * f]);
    rows.push([rim.map(() => middle), o1]);
    const at = (r, i, out) => { [out[0], out[1], out[2]] = place(...rows[r][0][i % n], rows[r][1]); };
    const top = gridGeo(rows.length, n, at, uv, { closedJ: true, flip: false }), wall = (flip) => gridGeo(2, n, (r, i, out) => { const p = outline[i % n]; [out[0], out[1], out[2]] = place(p[0], p[1], r ? rows[0][1] : o0); }, uv, { closedJ: true, flip });
    // which way the grid came out: compare the middle's normal with where the face looks
    const N = top.attributes.normal, P = top.attributes.position, k = N.count - 2, look = new THREE.Vector3(...see).sub(new THREE.Vector3().fromBufferAttribute(P, k)), wrong = new THREE.Vector3().fromBufferAttribute(N, k).dot(look) < 0;
    const g = wrong ? gridGeo(rows.length, n, at, uv, { closedJ: true, flip: true }) : top, R = Math.max(...rim.map((p) => Math.hypot(p[0] - middle[0], p[1] - middle[1])));
    if (crown) for (let r = 5; r < rows.length; r++) for (let i = 0; i <= n; i++) {
      const p = rows[r][0][i % n];
      swell(p[0], p[1], rows[r][1], dir, place, 0.15 * (p[0] - middle[0]) / R, 0.15 * (p[1] - middle[1]) / R).toArray(g.attributes.normal.array, (r * (n + 1) + i) * 3);
    }
    return [g, wall(wrong)];
  };
  const flats = (quads, place) => {                                   // plain flat faces, each [x, a, o] times four
    const g = new THREE.BufferGeometry(), v = [];
    for (const q of quads) { const p = q.map((c) => place(...c)); v.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2));
    g.computeVertexNormals(); return g;
  };
  /** A rivet's domed head on a side face at x, looking to the side s. */
  const rivet = (r, x, s, y, z) => {
    const g = lathe([[[r, -0.05], [r, 0.07], [r * 0.93, 0.13], [r * 0.6, 0.19], [0, 0.21]]], { segs: 24 }).rotateY(s * Math.PI / 2);
    return g.translate(s * x, y, z);
  };
  const box = (x0, x1, a0, a1, o0, o1, place, r = 0.25) => pillow(roundPoly([[x0, a0], [x1, a0], [x1, a1], [x0, a1]], r, 3), o0, o1, 0.12, 0, place, [(x0 + x1) / 2, (a0 + a1) / 2]);

  // --- the frame: a crowned face for the engraving, four bevels, the two side walls, the bar under the lining
  const f = flat(S.o.frame), half = FRAME.half, L = S.o.frameL / 2, o0 = S.faces(S.sFrame).top + 0.1, o1 = o0 + FRAME.t, X = half - FRAME.side, A = L - FRAME.end, low = o1 - FRAME.drop;
  const bulge = (x, a) => o1 - 0.05 * (x / X) ** 2 - 0.05 * (a / A) ** 2;
  const front = face(17, 9, (i, j, p) => { const x = X * (i / 8 - 1), a = A * (j / 4 - 1); [p[0], p[1], p[2]] = f(x, a, bulge(x, a)); }, f(0, 0, 60));
  { const t = front.attributes.uv; for (let i = 0; i < 17; i++) for (let j = 0; j < 9; j++) {
    t.setXY(i * 9 + j, i / 16, j / 8);
    const x = X * (i / 8 - 1), a = A * (j / 4 - 1); swell(x, a, bulge(x, a), 1, f, 0.2 * x / X, 0.12 * a / A).toArray(front.attributes.normal.array, (i * 9 + j) * 3);
  } }
  const e = bulge(X, A);
  steel.push(flats([
    [[-X, A, e], [X, A, e], [half, L, low], [-half, L, low]].reverse(), [[-X, -A, e], [X, -A, e], [half, -L, low], [-half, -L, low]],
    [[X, -A, e], [X, A, e], [half, L, low], [half, -L, low]], [[-X, -A, e], [-X, A, e], [-half, L, low], [-half, -L, low]].reverse(),
    [[-half, L, low], [half, L, low], [half, L, o0], [-half, L, o0]].reverse(), [[-half, -L, low], [half, -L, low], [half, -L, o0], [-half, -L, o0]],
    [[-half, -L, o0], [half, -L, o0], [half, L, o0], [-half, L, o0]],
  ].map((q) => q.slice().reverse()), f));
  for (const s of [1, -1]) {
    // a wall is a pillow lying on its side: its outline in (o, a), its face looking out along x
    const wall = roundPoly([[low + 0.02, -L, 0.02], [low + 0.02, L, 0.02], [FRAME.in, L, 0.5], [FRAME.in, -L, 0.5]], 0.3, 4);
    steel.push(...pillow(wall, half - FRAME.wall, half, 0.1, 0.02, (o, a, x) => f(s * x, a, o), [(low + FRAME.in) / 2, 0]));
    steel.push(...pillow(wall, half, half - FRAME.wall, 0.1, 0.0, (o, a, x) => f(s * x, a, o), [(low + FRAME.in) / 2, 0]));
    const r = f(0, ...FRAME.rivet); steel.push(rivet(0.52, half, s, r[1], r[2]));
  }
  const under = -S.faces(S.sFrame).under;
  steel.push(...box(-half + 0.6, half - 0.6, -2.6, 2.6, under - 0.05, FRAME.in, f));

  // --- the end link: two plates beside the short piece, two rivets through them
  const l = flat(S.o.link), ll = S.o.linkL / 2, mid = (LINK.x[0] + LINK.x[1]) / 2;
  for (const s of [1, -1]) {
    const plan = roundPoly([[-LINK.half, -ll], [LINK.half, -ll], [LINK.half, ll], [-LINK.half, ll]], 0.75, 5);
    for (const [from, to] of [[mid, LINK.x[1]], [mid, LINK.x[0]]]) steel.push(...pillow(plan, from, to, 0.1, 0.02, (o, a, x) => l(s * x, a, o)));
    for (const a of [-LINK.rivet, LINK.rivet]) { const r = l(0, a, 0); steel.push(rivet(0.5, LINK.x[1] - 0.06, s, r[1], r[2])); }
  }
  for (const a of [-LINK.rivet, LINK.rivet]) { const r = l(0, a, 0); steel.push(new THREE.CylinderGeometry(0.5, 0.5, 2 * LINK.x[0] + 0.2, 16).rotateZ(Math.PI / 2).translate(0, r[1], r[2])); }

  // --- the centre plate with its two rivets, and the tabs
  const c = flat(0);
  steel.push(...pillow(roundPoly([[-PLATE.half, -PLATE.len], [PLATE.half, -PLATE.len], [PLATE.half, PLATE.len], [-PLATE.half, PLATE.len]], 0.25, 4), PLATE.in + PLATE.t, PLATE.in, 0.3, 0.1, c));
  for (const s of [1, -1]) {
    const o = PLATE.in + 0.1 * (PLATE.dot / PLATE.half) ** 2, ring = flatRing(PLATE.dotR - 0.05, PLATE.dotR + 0.03, 0, { segs: 40 }), P = c(s * PLATE.dot, 0, o - 0.012);
    dark.push(ring.rotateX(Math.PI).applyMatrix4(turn(c)).translate(...P));                       // a fine line round each rivet's end
    const arcTab = []; for (let k = 0; k <= 16; k++) { const t = k / 8 - 1; arcTab.push([s * (TAB.end + (TAB.to - TAB.end) * (1 - t * t)), t * (TAB.len - 0.25)]); }
    const plan = roundPoly([[s * TAB.from, TAB.len, 0.3], [s * TAB.from, -TAB.len, 0.3], [s * (TAB.end - 0.3), -TAB.len, 0.3], ...arcTab.map((p) => [...p, 0]), [s * (TAB.end - 0.3), TAB.len, 0.3]], 0.3, 4);
    // a face towards the wrist and one away from it: the tab stands out past the frame, so both are seen
    for (const [to, e, crown] of [[TAB.in, 0.35, 0.12], [TAB.out, 0.2, 0.05]]) steel.push(...pillow(s > 0 ? plan : plan.slice().reverse(), (TAB.in + TAB.out) / 2, to, e, crown, c, [s * (TAB.from + TAB.to) / 2, 0]));
  }
  // what is folded up between the plate and the leather: seen only as dark steel in the gaps
  dark.push(...box(-7.3, 7.3, -3.7, 3.7, under - 0.1, PLATE.in + PLATE.t - 0.02, c), ...box(-9.6, 9.6, -2.6, 2.6, under - 0.4, TAB.in + 0.6, c));
  for (const s of [1, -1]) for (const a of [-3.1, 3.1]) steel.push(...box(s * 8.2, s * 8.7, a - 0.5, a + 0.5, under - 0.1, -3.2, c, 0.1));

  // --- the blades and their hinge blocks
  const lining = (v) => S.faces(S.half - Math.abs(v)).under, inside = (v) => curve(BLADE_IN, v), wide = (v) => curve(BLADE_HALF, v);
  const deep = (v) => BLADE.t + (-lining(v) - 0.08 - inside(v) - BLADE.t) * smooth((v - 15.2) / 1.8), er = 0.16;
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  let gap = Infinity;
  for (const s of [1, -1]) {
    const at = (x, v, o) => bent(x, s * v, o), wrist = (v) => at(0, v, -60), V = steps(BLADE.from, BLADE.to, 44), W = steps(BLADE.from, BLADE.slot, 36);
    for (const v of V) gap = Math.min(gap, -lining(v) - (inside(v) + deep(v)));
    steel.push(face(W.length, 5, (i, j, p) => { [p[0], p[1], p[2]] = at(BLADE.insert * (j / 2 - 1), W[i], inside(W[i])); }, wrist(10)));
    for (const k of [1, -1]) {
      // from the middle strip out to the edge, round it and down the side
      const cols = [...steps(0, 1, 4).map((t) => [t, 0]), [1, 0.35], [1, 0.7], [1, 1]];
      steel.push(face(V.length, cols.length, (i, j, p) => {
        const v = V[i], w = wide(v) - er, [t, a] = cols[j], th = a * Math.PI / 2;
        [p[0], p[1], p[2]] = at(k * (BLADE.insert + (w - BLADE.insert) * t + er * Math.sin(th)), v, inside(v) + er * (1 - Math.cos(th)));
      }, wrist(10)));
      steel.push(face(V.length, 2, (i, j, p) => { const v = V[i]; [p[0], p[1], p[2]] = at(k * wide(v), v, inside(v) + (j ? deep(v) : er)); }, [k * 60, ...at(0, 12, 0).slice(1)]));
      const E = BLADE.to, w = wide(E);                                 // the end of the block, and the slot's side
      steel.push(face(2, 2, (i, j, p) => { [p[0], p[1], p[2]] = at(k * (i ? w - 0.05 : BLADE.insert), E, inside(E) + (j ? deep(E) : 0.02)); }, at(0, E + 20, -3)));
      dark.push(face(2, 2, (i, j, p) => { const v = i ? E : BLADE.slot; [p[0], p[1], p[2]] = at(k * BLADE.insert, v, inside(v) + (j ? 1.2 : 0.02)); }, at(0, 18, -2.5)));
      const r = at(0, 18.25, inside(18.25) + 0.85); steel.push(rivet(0.6, w, k, r[1], r[2]));
    }
    // the back of the blade, seen from the side
    steel.push(face(V.length, 2, (i, j, p) => { const v = V[i]; [p[0], p[1], p[2]] = at(wide(v) * (j * 2 - 1), v, inside(v) + deep(v)); }, at(0, 10, 60)));
    // the insert between the block's two cheeks, over a dark ground
    const a0 = BLADE.slot + BLADE.seam, a1 = BLADE.to - 0.01, w = BLADE.insert - BLADE.seam, m = (a0 + a1) / 2;
    const plan = roundPoly([[-w, a0], [w, a0], [w, a1], [-w, a1]], 0.12, 3);
    steel.push(...pillow(plan, 1.7, 0.03, 0.12, 0.04, (x, v, o) => at(x, v, inside(v) + o), [0, m]));
    dark.push(face(2, 2, (i, j, p) => { const v = i ? BLADE.to - 0.05 : BLADE.slot; [p[0], p[1], p[2]] = at(BLADE.insert * (j * 2 - 1), v, inside(v) + 0.7); }, wrist(18)));
    dark.push(face(2, 2, (i, j, p) => { const v = BLADE.slot; [p[0], p[1], p[2]] = at(BLADE.insert * (i * 2 - 1), v, inside(v) + (j ? 0.9 : 0.02)); }, at(0, 22, -3)));
  }

  // --- the engraving: cut into the face, its ground a darker satin
  const art = (ground, cut, blur) => {
    const k = 50, w = Math.round(2 * X * k), h = Math.round(2 * A * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); x.fillStyle = ground; x.fillRect(0, 0, w, h);
    x.setTransform(k * MARK.cap, 0, 0, -k * MARK.cap, w / 2 + MARK.x * k, h / 2);
    const path = new Path2D(); for (const { p } of SCRIPT) { p.forEach((_, i) => { if (i % 2 === 0) { if (i) path.lineTo(p[i], p[i + 1]); else path.moveTo(p[0], p[1]); } }); path.closePath(); }
    if (blur) x.filter = `blur(${blur}px)`;
    x.fillStyle = cut; x.fill(path, 'evenodd');
    return cv;
  };
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso || 8; own.push(t); return t; };
  const engraved = lifted(F.steel.clone()); own.push(engraved);
  engraved.map = tex(art('#ffffff', '#70747a', 0), true); engraved.bumpMap = tex(art('#ffffff', '#000000', 1.5), false); engraved.bumpScale = 1.2;
  engraved.roughnessMap = tex(art('#004000', '#00ff00', 0), false); engraved.roughness = Math.min(1, F.steel.roughness * 4);
  engraved.userData = { ...engraved.userData, sparkle: { room: 'sharp', strength: 1 } };      // its map makes it a mirror: the display case would take it for satin

  // merge() needs the same attributes everywhere
  const plain = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  add(front, engraved, "clasp's engraved face"); add(merge(steel.map(plain)), F.steel, 'folding clasp'); add(merge(dark.map(plain)), F.dark, "clasp's inside");
  report.warnings.push(...S.failures.map((t) => `leather: ${t}`));
  if (gap < 0.04) report.warnings.push(`clasp: the blades cut ${(-gap).toFixed(2)} into the lining`);
  if (FRAME.half - FRAME.wall < S.width(S.sFrame) / 2 + 0.05 || LINK.x[0] < S.width(S.uEnd) / 2 + 0.05) report.warnings.push('clasp: the strap does not fit between the walls');
  return { group, dispose: () => { for (const o of own) o.dispose(); } };
}

/** The rotation that stands a part drawn in (x, y, z) onto a flat frame: x across, y along the strap, z outward. */
function turn(place) {
  const O = place(0, 0, 0), sub = (p) => new THREE.Vector3(...p).sub(new THREE.Vector3(...O));
  return new THREE.Matrix4().makeBasis(sub(place(1, 0, 0)), sub(place(0, 1, 0)), sub(place(0, 0, 1)));
}
