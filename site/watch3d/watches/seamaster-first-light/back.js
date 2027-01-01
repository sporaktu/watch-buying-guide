// The display back of the Seamaster Diver 300M Chronograph "007 First Light": a screwed steel ring whose raised outer band
// is cut by sixteen round hollows (the Diver 300M's "wave-edged" back), DIVER 300M and 300m / 1000ft engraved on its brushed
// face, a polished bevel down to a domed sapphire, the FIRST LIGHT logo in black metallization on the glass's underside [M],
// and behind it the calibre 9900: rhodium bridges with Geneva waves "en arabesque", BARREL ONE and BARREL TWO in red, rubies,
// and the rotor, which hangs, with "Ω OMEGA MASTER CO-AXIAL 9900" in red on a plain band.
//
// Built facing +Z, as if it were a dial, in a group turned half a turn about Y, so x to the right and y up are what one sees
// from behind (crown on the left), as on Omega's back picture. Heights are depths below the mid-case: h = -z, before LIFT
// (none applies: the back is below z = 0). Units: the head's (dims.js).
//
// The movement is its visible face only: what shows on the picture stands where the picture has it, but nothing under the
// bridges is built (NOTES.md, Tricks).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe } from '../../kit/geo.js';
import { letters, arcLetters, onCircle } from '../../kit/type.js';
import { makeFinishes, jewel, screw, rotorSwing } from '../../kit/finishes.js';
import { D, PLAN } from './dims.js';
import { omegaPath } from './logo.js';
import { gunPath } from './mark.js';
import { wideArc } from './engrave.js';

const real = (mm) => mm / PLAN;
// NOT IN DIMS, read on Omega's back picture (portrait-2, 1000 px: 15.9 px/mm on the glass) or estimated.
const B = {
  hollows: 16, peakAt: 12.75, peakR: 18.6, hollowR: 17.52, hollowRho: 8.1,   // [R] the 42 mm back's, the same ring
  bandH: 2.05,          // [E] the raised band's face...
  faceH: 1.85,          // [E] ...and the brushed face with the words, a step lower
  faceR0: real(15.0),   // [R] the brushed face's inner edge
  bevelH: 2.75,         // [E] the bevel ends here, at the glass
  glassR: D.backGlassR, // [R]
  // [R] DIVER 300M and 300m / 1000ft: the base line's radius, the capitals' height, the first D's against them, the line's thickness
  top: { r: real(15.8), cap: real(1.38), first: 1.45 }, foot: { r: real(17.25), cap: real(1.42) }, line: real(0.15),
};

/** Radius of the raised band's inner edge at angle a (degrees from the middle of a hollow). */
function waveR(a) {
  const t = Math.abs(a) * DEG, c = B.hollowR + B.hollowRho, s = c * Math.sin(t);
  return s >= B.hollowRho ? B.peakR : Math.min(B.peakR, c * Math.cos(t) - Math.sqrt(B.hollowRho ** 2 - s * s));
}
const STEP = 360 / B.hollows, FIRST = 90 - B.peakAt - STEP / 2;

/** A flat ring face at depth h between an outline and a hole, uv in mm. */
function flat(outer, inner, h) {
  const s = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  if (inner) s.holes.push(new THREE.Path(inner.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ShapeGeometry(s, 1), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
  return g.translate(0, 0, h);
}
const circle = (r, n = 208, cw = false) => Array.from({ length: n }, (_, i) => { const a = (cw ? -1 : 1) * TAU * i / n; return [r * Math.cos(a), r * Math.sin(a)]; });
const wavy = (cw = false) => Array.from({ length: 16 * 26 }, (_, i) => {
  const k = cw ? -i : i, a = FIRST + k / 26 * STEP, rel = ((k / 26 * STEP) % STEP + STEP) % STEP - STEP / 2, r = waveR(rel);
  return [r * Math.cos(a * DEG), r * Math.sin(a * DEG)];
});

/** A canvas in mm, +y up, `half` mm each way. */
function canvas(px, half) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const x = c.getContext('2d'), k = px / (2 * half);
  x.setTransform(k, 0, 0, -k, px / 2, px / 2);
  return { c, x, k };
}
const texture = (c, M, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso; return t; };
const discUV = (g, half) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * half), 0.5 + p.getY(i) / (2 * half)); return g; };

export function buildBack({ M, frozen, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const face = new THREE.Group(); face.name = 'case back, facing the wrist'; face.rotation.y = Math.PI; group.add(face);
  const add = (g, m, name, cast = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; face.add(o); return o; };
  const FIN = makeFinishes(M);

  // --- the steel ring: its side, the raised band with the hollows, the brushed face, the bevel down to the glass
  add(lathe([[[D.backR + 0.12, 0.9], [D.backR, 1.0], [D.backR, B.bandH - 0.08], [D.backR - 0.08, B.bandH]]], { segs: 208 }), M.polishedAO, 'back ring side', true);
  add(flat(circle(D.backR - 0.08), wavy(true), B.bandH), M.polished, 'back ring band', true);
  // the hollows' walls, from the band down to the face
  const wall = [], w = wavy();
  for (let i = 0; i < w.length; i++) {
    const a = w[i], b = w[(i + 1) % w.length];
    wall.push(a[0], a[1], B.bandH, b[0], b[1], B.bandH, b[0], b[1], B.faceH, a[0], a[1], B.bandH, b[0], b[1], B.faceH, a[0], a[1], B.faceH);
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)); wg.computeVertexNormals();
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(wall.length / 3 * 2), 2));
  add(wg, M.polished, 'back ring hollows');
  const brushedFace = M.brushed.clone(); brushedFace.name = 'back ring face';
  add(flat(wavy(), circle(B.faceR0, 208, true), B.faceH), brushedFace, 'back ring face', true);
  add(lathe([[[B.faceR0, B.faceH], [B.faceR0 - 0.15, B.faceH + 0.08], [B.glassR + 0.25, B.bevelH - 0.05], [B.glassR + 0.05, B.bevelH]]], { segs: 208 }), M.polished, 'back bevel', true);

  // the engraving on the ring: DIVER 300M at the top (a large D, small capitals), 300m / 1000ft at the bottom [R]
  const rimHalf = D.backR;
  const { c: rc, x: rx } = canvas(2048, rimHalf);
  rx.strokeStyle = '#fff';
  wideArc(rx, 'DIVER 300M', B.top.r, 0, B.top.cap, { fit: real(14.6), weight: B.line, first: B.top.first });
  wideArc(rx, '300m / 1000ft', B.foot.r, 180, B.foot.cap, { fit: real(16.6), weight: B.line, inward: true });
  const engraved = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, metalness: 0.5, roughness: 0.55, transparent: true, alphaMap: texture(rc, M, false), depthWrite: false });
  engraved.name = 'back engraving';
  add(discUV(flat(circle(B.peakR - 0.2), circle(B.faceR0 + 0.05, 208, true), B.faceH + 0.006), rimHalf), engraved, 'back engraving');

  // --- the movement, after Omega's back picture (portrait 2). at() turns a place on that picture, in its own pixels less
  // (950, 900), upright and into the head's units: fitted to nine screws and rubies, good to 0.1 mm.
  const at = (px, py) => [real((0.6482 * px - 0.155 * py - 386.24) / 35.5), real((689.88 - 0.1504 * px - 0.6526 * py) / 41.4)];
  const PLATE = 1.28, BRIDGE = 1.52, FLOOR = 0.2, R1 = real(13.6), R2 = real(8.3), HALF = R1 + 0.2;
  const metal = (color, roughness, name) => { const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness }); m.name = name; return m; };
  const well = new THREE.MeshStandardMaterial({ color: 0x08090a, metalness: 0.2, roughness: 0.6 }); well.name = 'movement openings';
  const dark = metal(0x4a4d52, 0.22, 'movement dark screws'), brass = metal(0x8f7040, 0.42, 'movement brass'), steel = metal(0x7f8287, 0.3, 'movement levers');
  const inside = M.polished.clone(); inside.side = THREE.DoubleSide; inside.name = 'movement cut edges';
  const ruby = FIN.ruby.clone(); ruby.color.set(0x8a0f52); ruby.emissive.set(0x4e0630); ruby.name = 'movement rubies';

  // the fine turned grain on every waved face
  const { c: gc, x: gx } = canvas(2048, HALF); gx.fillStyle = '#fff'; gx.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); gx.lineWidth = 0.03;
  for (let r = 0.05, i = 0; r < HALF; r += 0.055, i++) { gx.strokeStyle = `rgba(0,0,0,${0.05 + 0.07 * ((i * 7919) % 13) / 13})`; gx.beginPath(); gx.arc(0, 0, r, 0, TAU); gx.stroke(); }
  const grain = texture(gc, M);
  /** The waved metal; `paint` draws where it is, white on black, in the head's units, and the rest is cut away. `under`: the
   *  outline of what stands over it, whose shade is painted round it (the room's lamps are too broad to throw one). */
  const waved = (name, paint, under) => {
    const m = metal(0xc9cbcf, 0.4, name); m.map = grain;
    if (under) { const { c, x } = canvas(2048, HALF); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(gc, 0, 0); x.restore(); x.lineJoin = 'round'; for (let w = 0.9; w > 0.05; w -= 0.05) { x.strokeStyle = 'rgba(0,0,0,0.055)'; x.lineWidth = w; x.beginPath(); under.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); } m.map = texture(c, M); }
    if (paint) { const { c, x } = canvas(2048, HALF); x.fillStyle = '#000'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); paint(x); m.alphaMap = texture(c, M, false); m.alphaTest = 0.5; }
    return m;
  };
  const fill = (x, pts, color) => { x.fillStyle = color; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };

  // outlines, all anticlockwise
  const round = ([x, y], r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(TAU * i / n), y + r * Math.sin(TAU * i / n)]);
  const slot = ([x0, y0], [x1, y1], r) => { const a = Math.atan2(y1 - y0, x1 - x0); return Array.from({ length: 40 }, (_, i) => { const t = a - Math.PI / 2 + (i % 20) / 19 * Math.PI + (i < 20 ? 0 : Math.PI), [x, y] = i < 20 ? [x1, y1] : [x0, y0]; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }); };
  const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0);
  const loop = (list) => { const n = list.length, out = list.flatMap((b, i) => { const a = list[(i + n - 1) % n], c = list[(i + 1) % n], d = list[(i + 2) % n]; return Array.from({ length: 8 }, (_, k) => { const t = k / 8; return [0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); }); }); return area(out) < 0 ? out.reverse() : out; };
  const within = ([x, y], p) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
  /** The cut edge along an outline: a bright chamfer `wide` across, then the wall from z1 down to z0. A negative `wide` puts the
   *  chamfer inside the outline (a plate's own rim); `skip` leaves out the points it is true for. */
  const cutEdge = (pts, z0, z1, wide, name, into = face, skip = null) => {
    const n = pts.length, P = [], I = [], out = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * wide, p[1] - (b[0] - a[0]) / l * wide]; });
    const rows = [[out, z1 + 0.004], [pts, z1 - Math.abs(wide) * 0.7], [pts, z1 - Math.abs(wide) * 0.7], [pts, z0]];
    for (const [q, z] of rows) for (const p of q) P.push(p[0], p[1], z);
    for (const r of [0, 2]) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (skip && (skip(pts[i]) || skip(pts[j]))) continue; const a = r * n + i, b = r * n + j; I.push(a, a + n, b, b, a + n, b + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, inside); o.name = name; o.receiveShadow = true; into.add(o);
  };
  /** Geneva waves "en arabesque": `n` blades out from the centre, each lying a little over the next and dropping to it in one
   *  sharp step, all bending the same way as they go out. */
  const waves = (r0, r1, a0, a1, n, z, turn = 0.34) => {
    const P = [], N = [], U = [], rows = 16, cols = 5, whole = a1 - a0 > 6, w = (a1 - a0) / n, bend = (r) => -turn * (r / R1) ** 1.5;
    const v = (i, c, j) => {
      const r = r0 + (r1 - r0) * j / rows, th = a0 + (i + c / cols) * w, a = th + (whole ? bend(r) : bend(r) * Math.sin(Math.PI * Math.min(1, Math.max(0, (th - a0) / (a1 - a0)))) ** 0.6);
      const lean = 0.2 * (c / cols) ** 1.6 - 0.06, l = Math.hypot(lean, 1);
      return [[r * Math.cos(a), r * Math.sin(a), z], [-Math.sin(a) * lean / l, Math.cos(a) * lean / l, 1 / l]];
    };
    for (let i = 0; i < n; i++) for (let c = 0; c < cols; c++) for (let j = 0; j < rows; j++) for (const q of [[c, j], [c, j + 1], [c + 1, j], [c + 1, j], [c, j + 1], [c + 1, j + 1]]) { const [p, m] = v(i, ...q); P.push(...p); N.push(...m); U.push(0.5 + p[0] / (2 * HALF), 0.5 + p[1] / (2 * HALF)); }
    // wound to face +Z
    for (let i = 0, t = 0; i < P.length; i += 9, t += 6) { const s = (P[i + 3] - P[i]) * (P[i + 7] - P[i + 1]) - (P[i + 4] - P[i + 1]) * (P[i + 6] - P[i]); if (s < 0) { for (const A of [P, N]) for (let k = 0; k < 3; k++) [A[i + 3 + k], A[i + 6 + k]] = [A[i + 6 + k], A[i + 3 + k]]; for (let k = 0; k < 2; k++) [U[t + 2 + k], U[t + 4 + k]] = [U[t + 4 + k], U[t + 2 + k]]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  };

  // what is cut through the plates [R]. The first two reach past the rim on the picture, which looks at it aslant, and are drawn in a little
  const HOLES = {
    window: loop([[-11.7, 6.65], [-11.45, 6.55], [-11.0, 5.15], [-11.15, 4.9], [-12.4, 4.9], [-12.5, 5.12]].map(p => p.map(real))),
    foot: slot([real(-12.0), real(-0.9)], [real(-9.9), real(-1.3)], real(0.72)),
    arch: slot(at(537, 184), at(594, 194), real(0.66)),
    one: round(at(212, 877), real(0.64)), two: round(at(207, 955), real(0.47)),
    small: round([real(-3.25), real(11.4)], real(0.3), 28), tube: round(at(623, 255), real(0.44)), pin: round(at(751, 250), real(0.34), 28), cup: round(at(922, 357), real(0.42)), cup2: round(at(1185, 425), real(0.42)),
    notch: round(at(510, 482), real(0.74)), moon: round(at(930, 468), real(0.66)), jewelled: round(at(316, 962), real(1.12)),
    side: round(at(1195, 790), real(1.0)), side2: round(at(1400, 780), real(0.85)),
  };
  const holes = Object.values(HOLES), cut = (x) => { for (const h of holes) fill(x, h, '#000'); }, open = (p) => holes.some(h => within(p, h));
  // the bridge's outline: round, with an ear about each of its two screws
  const EARS = [at(598, 392), at(1108, 570)], raw = (a) => Math.max(R2, ...EARS.map(([x, y]) => { const s = Math.cos(a) * y - Math.sin(a) * x, d = Math.cos(a) * x + Math.sin(a) * y, k = real(1.5) ** 2 - s * s; return k > 0 && d > 0 ? d + Math.sqrt(k) : 0; }));
  const bridge = Array.from({ length: 360 }, (_, i) => { const a = i * DEG; let r = 0; for (let k = -3; k <= 3; k++) r += raw(a + k * 0.9 * DEG) / 7; return [r * Math.cos(a), r * Math.sin(a)]; });

  // the ring that holds the movement, dark steel with two hollows at the top, and the depth under the plates
  add(new THREE.RingGeometry(R1 - 0.15, B.glassR + 0.2, 120).translate(0, 0, 0.95), metal(0x6a6d72, 0.5, 'movement holder'), 'movement holder');
  for (const [a, b] of [[88, 118], [28, 72]]) add(new THREE.RingGeometry(R1 + 0.12, B.glassR + 0.1, 40, 1, a * DEG, (b - a) * DEG).translate(0, 0, 0.956), well, 'movement holder hollow');
  add(new THREE.CircleGeometry(R1, 96).translate(0, 0, FLOOR), well, 'movement ground');
  add(waves(real(3), R1, 0, TAU, 46, PLATE), waved('movement plate', (x) => { fill(x, round([0, 0], HALF, 90), '#fff'); cut(x); }, bridge), 'movement plate waves', true);
  add(waves(real(2.5), real(10.4), 0.05, TAU + 0.05, 44, BRIDGE), waved('movement bridge', (x) => { fill(x, bridge, '#fff'); cut(x); }, round([0, 0], real(3.75), 90)), 'movement bridge waves', true);
  cutEdge(round([0, 0], R1, 160), 0.96, PLATE, -0.07, 'movement plate edge'); cutEdge(bridge, PLATE - 0.02, BRIDGE, -0.17, 'movement bridge edge', face, open);
  for (const h of holes) cutEdge(h, 0.75, PLATE, 0.06, 'movement opening');

  // what is seen inside the openings: the tops of wheels, levers and posts, not a working train
  const post = (p, r, z, m = M.polished) => add(lathe([[[r, FLOOR], [r, z - 0.04], [r - 0.04, z]], [[r - 0.04, z], [0, z]]], { segs: 28 }).translate(p[0], p[1], 0), m, 'movement post');
  const slab = (pts, z, t, m, name) => add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: t - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 1 }).translate(0, 0, z - t + 0.02), m, name);
  const wheel = (p, r, teeth, z, m = brass) => slab(Array.from({ length: teeth * 4 }, (_, i) => { const a = TAU * (i + (i % 4 === 1 ? 0.25 : i % 4 === 2 ? -0.25 : 0)) / (teeth * 4), q = i % 4 === 1 || i % 4 === 2 ? r : r - 0.17; return [p[0] + q * Math.cos(a), p[1] + q * Math.sin(a)]; }), z, 0.18, m, 'movement wheel');
  const near = ([x, y], dx, dy) => [x + real(dx), y + real(dy)];
  wheel(near(at(567, 190), 0.6, -1.9), real(2.2), 44, 0.62); slab(slot(at(500, 172), at(572, 198), real(0.27)), 0.98, 0.2, steel, 'movement lever'); post(at(582, 195), real(0.33), 1.16);
  wheel(near(at(212, 877), -0.9, -0.9), real(1.35), 30, 0.5); wheel([real(-11.7), real(5.2)], real(0.78), 18, 0.6); slab(slot([real(-12.0), real(4.9)], [real(-11.55), real(6.2)], real(0.16)), 0.95, 0.18, steel, 'movement lever');
  post(at(623, 255), real(0.3), 1.12); add(new THREE.CircleGeometry(real(0.15), 20).translate(...at(623, 255), 1.125), well, 'movement post hole'); post(at(751, 250), real(0.15), 1.1);
  for (const [p, r] of [[at(922, 357), 0.42], [at(1185, 425), 0.42], [at(930, 468), 0.66], [at(1195, 790), 1.0]]) post(p, real(r - 0.02), 0.94, steel);
  post(at(1185, 432), real(0.16), 1.12); post(at(912, 474), real(0.2), 1.2); post(at(482, 482), real(0.2), 1.14); slab(slot(at(478, 480), at(530, 500), real(0.24)), 0.9, 0.2, steel, 'movement lever');
  post([real(-12.0), real(-0.85)], real(0.4), 1.1, brass); post([real(-12.0), real(-0.85)], real(0.2), 1.16); slab(slot([real(-10.9), real(-0.9)], [real(-9.6), real(-1.5)], real(0.2)), 0.8, 0.2, steel, 'movement lever');
  for (const [p, r] of [[at(1195, 790), 0.62], [at(930, 468), 0.4]]) add(new THREE.RingGeometry(real(r - 0.09), real(r), 40).translate(p[0], p[1], 0.945), well, 'movement cup ring');
  post(at(332, 985), real(0.78), PLATE - 0.14, steel);

  const disc = (p, r, z, m, name) => add(new THREE.CircleGeometry(r, 36).translate(p[0], p[1], z), m, name);
  const ringAt = (p, r, z) => add(lathe([[[r + 0.1, z - 0.02], [r + 0.03, z + 0.05], [r, z - 0.03]]], { segs: 32 }).translate(p[0], p[1], 0), M.polished, 'movement countersink');
  const slotted = (p, r, z, m, deg) => { ringAt(p, r + 0.08, z); disc(p, r + 0.08, z + 0.004, well, 'movement countersink floor'); const s = screw(p, r, z - 0.05, z + 0.05, deg); add(s.head, m, 'movement screw'); add(s.slot, FIN.shadow, 'movement screw slot'); };
  slotted(EARS[0], real(0.95), BRIDGE + 0.008, dark, 10); slotted(EARS[1], real(0.85), BRIDGE + 0.008, dark, 0);
  slotted(at(1290, 515), real(1.0), PLATE, dark, 88); slotted(at(187, 472), real(0.95), PLATE, M.polished, -20); slotted(at(1400, 780), real(0.7), 0.95, dark, 15);
  const gem = (p, z, into = face) => { const j = jewel(p, real(0.5), z, { chaton: 0.07 }); for (const [g, m] of [[j.stone, ruby], [j.pivot, M.polished], [j.chaton, M.polished]]) if (g) { const o = new THREE.Mesh(g, m); o.name = 'movement ruby'; into.add(o); } };
  gem(at(218, 718), PLATE + 0.05); gem(at(332, 985), PLATE - 0.09); gem(at(763, 570), BRIDGE + 0.05); gem(at(925, 678), BRIDGE + 0.05);

  // red words on the plate, their tops to the centre [R]
  const words = (half, z, paint, name, into) => {
    const { c, x } = canvas(2048, half); x.fillStyle = '#fff'; paint(x);
    const m = new THREE.MeshStandardMaterial({ color: 0xb3202e, roughness: 0.6, metalness: 0, transparent: true, alphaMap: texture(c, M, false), depthWrite: false }); m.name = name;
    const o = new THREE.Mesh(discUV(new THREE.CircleGeometry(half, 96), half).translate(0, 0, z), m); o.name = name; into.add(o);
  };
  words(R1, PLATE + 0.008, (x) => { for (const [s, deg] of [['BARREL ONE', -27], ['BARREL TWO', 46]]) arcLetters(x, s, real(12.7), deg, real(0.72), { weight: 400, fit: real(6), inward: true }); }, 'movement red print', face);

  // the rotor, a little less than half a disc, which hangs: waves outside and inside a plain band with the red words; about the
  // hub a whole disc; and under the hub a hollow a step lower, opened right through in three places [R]
  const rotor = new THREE.Group(); rotor.name = 'rotor'; face.add(rotor);
  const Z = 2.05, STEP_Z = 1.86, UNDER = 1.72, RR = real(13.4), BI = real(8.75), BO = real(10.75), RC = real(3.75), A0 = -Math.PI + 0.09, A1 = -0.09;
  const put = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = true; o.receiveShadow = true; rotor.add(o); return o; };
  const hollow = loop([[485, 1172], [530, 1152], [600, 1085], [680, 1040], [790, 1050], [900, 1030], [975, 975], [1040, 930], [1130, 935], [1205, 925], [1232, 965], [1190, 1012], [1090, 1026], [1035, 1100], [925, 1180], [850, 1196], [740, 1180], [645, 1150], [585, 1190], [530, 1207], [492, 1197]].map(q => at(...q)));
  const THROUGH = [[[1080, 1012], [1110, 962], [1160, 938], [1208, 934], [1224, 965], [1186, 1004], [1130, 1012]], [[928, 1172], [940, 1118], [985, 1094], [1030, 1088], [1020, 1108], [980, 1140]], [[494, 1174], [522, 1160], [576, 1186], [534, 1200], [500, 1194]]].map(l => loop(l.map(q => at(...q))));
  put(waves(real(2.9), BI, A0, A1, 24, Z, 0.24), waved('rotor', (x) => { fill(x, round([0, 0], HALF, 90), '#fff'); fill(x, hollow, '#000'); }), 'rotor waves');
  const waveM = waved('rotor waves'); put(waves(BO, RR, A0, A1, 24, Z, 0.24), waveM, 'rotor waves');
  put(waves(real(2.9), RC, 0, TAU, 44, Z + 0.012, 0.24), waveM, 'rotor centre'); cutEdge(round([0, 0], RC, 90), UNDER, Z + 0.012, -0.1, 'rotor centre edge', rotor);
  put(waves(real(2.9), BI, A0, A1, 24, STEP_Z, 0.24), waved('rotor hollow', (x) => { fill(x, hollow, '#fff'); for (const h of THROUGH) fill(x, h, '#000'); }, hollow), 'rotor hollow');
  cutEdge(hollow, STEP_Z - 0.02, Z, 0.12, 'rotor hollow edge', rotor);
  for (const h of THROUGH) { cutEdge(h, 1.55, STEP_Z, 0.04, 'rotor opening', rotor); put(new THREE.ShapeGeometry(new THREE.Shape(h.map(q => new THREE.Vector2(...q)))).translate(0, 0, 1.56), well, 'rotor opening floor').castShadow = false; }
  { // a wheel's teeth show in the middle opening
    const p = at(985, 1150), teeth = Array.from({ length: 64 }, (_, i) => { const a = TAU * i / 64, r = real(i % 4 < 2 ? 0.98 : 0.82); return [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]; }).filter(q => within(q, THROUGH[1]));
    if (teeth.length > 2) put(new THREE.ShapeGeometry(new THREE.Shape([p, ...teeth].filter((q, i) => i || within(q, THROUGH[1])).map(q => new THREE.Vector2(...q)))).translate(0, 0, 1.6), brass, 'rotor opening wheel').castShadow = false;
  }
  const plain = metal(0xc6c8cb, 0.5, 'rotor band');
  put(new THREE.RingGeometry(BI, BO, 96, 1, A0, A1 - A0).translate(0, 0, Z + 0.004), plain, 'rotor band');
  const rim = lathe([[[RR, UNDER], [RR + 0.02, Z - 0.05], [RR - 0.05, Z]]], { segs: 96, phi0: A0, phiLen: A1 - A0 }); put(rim, inside, 'rotor edge');
  for (const a of [A0, A1]) { const q = [[real(2.9), UNDER], [RR, UNDER], [RR, Z], [real(2.9), Z]].map(([r, z]) => [r * Math.cos(a), r * Math.sin(a), z]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([q[0], q[1], q[2], q[0], q[2], q[3]].flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); put(g, inside, 'rotor edge'); }
  gem(at(1008, 1027), STEP_Z + 0.08, rotor);
  words(RR, Z + 0.012, (x) => {
    arcLetters(x, 'OMEGA MASTER CO-AXIAL 9900', real(9.72), 170, real(1.12), { weight: 500, fit: real(24.2), inward: true });
    onCircle(x, real(9.72), 254, () => { omegaPath(x, real(1.2)); x.fill(); }, true);
  }, 'rotor print', rotor);
  // the hub: the ball race between two polished rings, then a satin cap with three screws and a dark centre
  put(lathe([[[real(3), Z - 0.1], [real(2.95), Z + 0.1], [real(2.8), Z + 0.13], [real(2.62), Z + 0.12], [real(2.56), Z - 0.1]]], { segs: 96 }), M.polished, 'rotor hub ring');
  put(new THREE.RingGeometry(real(2.05), real(2.6), 72).translate(0, 0, Z - 0.02), well, 'rotor ball race');
  for (let i = 0; i < 7; i++) { const a = TAU * (i + 0.3) / 7; put(new THREE.SphereGeometry(real(0.17), 14, 10).translate(real(2.36) * Math.cos(a), real(2.36) * Math.sin(a), Z), M.polished, 'rotor ball'); }
  put(lathe([[[real(2.2), Z - 0.05], [real(2.18), Z + 0.1], [real(2.05), Z + 0.13]]], { segs: 96 }), M.polished, 'rotor hub cap edge');
  put(waves(0.02, real(2.06), 0.02, TAU + 0.02, 40, Z + 0.13, 0), waveM, 'rotor hub cap');
  for (const deg of [92, 212, 332]) { const p = [real(1.25) * Math.cos(deg * DEG), real(1.25) * Math.sin(deg * DEG)], s = screw(p, real(0.27), Z + 0.12, Z + 0.17, deg); put(s.head, M.polished, 'rotor hub screw'); put(s.slot, FIN.shadow, 'rotor hub screw slot'); }
  put(new THREE.CircleGeometry(real(0.4), 28).translate(0, 0, Z + 0.135), well, 'rotor hub centre');

  // --- the sapphire, domed, and 007 FIRST LIGHT under it in black metallization, level across the watch [R]
  const R = B.glassR, rimZ = B.bevelH + 0.02, top = -D.backZ, n = 24;
  const dome = Array.from({ length: n + 1 }, (_, i) => { const r = R * (1 - i / n); return [r, rimZ + (top - rimZ) * (1 - (r / R) ** 2)]; });
  add(lathe([dome], { segs: 160 }), M.crystal, 'crystal back');
  const { c: fc, x: fx } = canvas(2048, R);
  fx.fillStyle = '#fff';
  letters(fx, 'FIRST LIGHT', real(1.9), { weight: 500, fit: real(25.6) });
  fx.translate(0, real(2.55)); gunPath(fx, real(1.25));
  const logo = new THREE.MeshPhysicalMaterial({ color: 0x050506, alphaMap: texture(fc, M, false), transparent: true, roughness: 0.25, metalness: 0.4, depthWrite: false }); logo.name = 'back FIRST LIGHT';
  add(discUV(new THREE.CircleGeometry(R - 0.1, 120), R).translate(0, 0, rimZ - 0.05), logo, 'back FIRST LIGHT');

  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 30, drag: 1.6, rotor, clear: 5 });
  const tick = (date, dt, camera) => { if (camera) rotor.rotation.z = hang.step(dt || 0, camera, face, frozen); };

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.back = { triangles };
  if (triangles > 120000) report.warnings.push(`back: ${triangles} triangles, over 120000`);
  return { group, tick };
}
