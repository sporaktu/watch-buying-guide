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

const real = (mm) => mm / PLAN;
// NOT IN DIMS, read on Omega's back picture (portrait-2, 1000 px: 15.9 px/mm on the glass) or estimated.
const B = {
  hollows: 16, peakAt: 12.75, peakR: 18.6, hollowR: 17.52, hollowRho: 8.1,   // [R] the 42 mm back's, the same ring
  bandH: 2.05,          // [E] the raised band's face...
  faceH: 1.85,          // [E] ...and the brushed face with the words, a step lower
  faceR0: real(15.0),   // [R] the brushed face's inner edge
  bevelH: 2.75,         // [E] the bevel ends here, at the glass
  glassR: D.backGlassR, // [R]
  text: { cap: real(1.6), r: real(16.55) }, // [R] DIVER 300M and 300m / 1000ft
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
  rx.fillStyle = '#fff';
  rx.save(); arcLetters(rx, 'DIVER 300M', B.text.r, 0, B.text.cap, { weight: 300, fit: real(14.6) }); rx.restore();
  rx.save(); arcLetters(rx, '300m / 1000ft', B.text.r, 180, B.text.cap, { weight: 300, fit: real(16.6), inward: true }); rx.restore();
  const cut = new THREE.MeshStandardMaterial({ color: 0x3a3b3d, metalness: 0.9, roughness: 0.55, transparent: true, alphaMap: texture(rc, M, false), depthWrite: false });
  cut.name = 'back engraving';
  add(discUV(flat(circle(B.peakR - 0.2), circle(B.faceR0 + 0.05, 208, true), B.faceH + 0.006), rimHalf), cut, 'back engraving');

  // --- the movement, after Omega's back picture turned upright. at() reads a place off that picture (1500 px square)
  const at = (px, py) => [real((px - 755) / 35.5), real((752 - py) / 41.4)];
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xdcdee1, metalness: 1, roughness: 0.36 }); satin.name = 'movement waves';
  const well = new THREE.MeshStandardMaterial({ color: 0x08090a, metalness: 0.2, roughness: 0.6 }); well.name = 'movement openings';
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x4a4d52, metalness: 1, roughness: 0.22 }); dark.name = 'movement dark screws';
  const ruby = FIN.ruby.clone(); ruby.color.set(0x8a0f52); ruby.emissive.set(0x4e0630); ruby.name = 'movement rubies';
  add(new THREE.CircleGeometry(B.glassR + 0.2, 120).translate(0, 0, 0.95), well, 'movement ground');
  const PLATE = 1.28, BRIDGE = 1.5, R1 = real(13.6), R2 = real(8.3);
  /** Geneva waves "en arabesque": `n` waves out from the centre, each a shallow step leaning on the next, bending as they go. */
  const waves = (r0, r1, a0, a1, n, z) => {
    const P = [], N = [], rows = 14, cols = 4, bend = (r) => -0.16 * (r / R1) ** 1.6, w = (a1 - a0) / n;
    const v = (i, c, j) => {
      const r = r0 + (r1 - r0) * j / rows, th = a0 + (i + c / cols) * w, a = Math.min(a1, Math.max(a0, th)) + (a1 - a0 > 6 ? bend(r) : bend(r) * Math.sin(Math.PI * Math.min(1, Math.max(0, (th - a0) / (a1 - a0)))) ** 0.5);
      const lean = 0.17 * (c / cols * 2 - 1) - 0.04, l = Math.hypot(lean, 1);
      return [[r * Math.cos(a), r * Math.sin(a), z], [-Math.sin(a) * lean / l, Math.cos(a) * lean / l, 1 / l]];
    };
    for (let i = 0; i < n; i++) for (let c = 0; c < cols; c++) for (let j = 0; j < rows; j++) for (const q of [[c, j], [c, j + 1], [c + 1, j], [c + 1, j], [c, j + 1], [c + 1, j + 1]]) { const [p, m] = v(i, ...q); P.push(...p); N.push(...m); }
    // wound to face +Z
    for (let i = 0; i < P.length; i += 9) { const s = (P[i + 3] - P[i]) * (P[i + 7] - P[i + 1]) - (P[i + 4] - P[i + 1]) * (P[i + 6] - P[i]); if (s < 0) for (const A of [P, N]) for (let k = 0; k < 3; k++) [A[i + 3 + k], A[i + 6 + k]] = [A[i + 6 + k], A[i + 3 + k]]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return g;
  };
  const edge = (r, z0, z1, m = M.polished, into = face) => { const o = new THREE.Mesh(lathe([[[r + 0.03, z0], [r, z1 - 0.05], [r - 0.07, z1 + 0.002]]], { segs: 128 }), m); o.name = 'movement edge'; into.add(o); };
  add(waves(real(3), R1, 0, TAU, 62, PLATE), satin, 'movement plate waves'); edge(R1, 0.96, PLATE);
  add(waves(real(3), R2, 0.02, TAU + 0.02, 56, BRIDGE), satin, 'movement bridge waves'); edge(R2, PLATE, BRIDGE);
  // the bridge's two ears, each with a dark slotted screw
  const disc = (p, r, z, m, name, sx = 1, turn = 0) => add(new THREE.CircleGeometry(r, 36).scale(sx, 1, 1).rotateZ(turn).translate(p[0], p[1], z), m, name);
  const ringAt = (p, r, z) => add(lathe([[[r + 0.1, z - 0.02], [r + 0.03, z + 0.05], [r, z - 0.03]]], { segs: 32 }).translate(p[0], p[1], 0), M.polished, 'movement countersink');
  const slotted = (p, r, z, m, deg) => { ringAt(p, r + 0.08, z); disc(p, r + 0.08, z + 0.004, well, 'movement countersink floor'); const s = screw(p, r, z - 0.05, z + 0.05, deg); add(s.head, m, 'movement screw'); add(s.slot, FIN.shadow, 'movement screw slot'); };
  for (const [p, deg] of [[at(697, 405), -20], [at(1000, 600), 35]]) { add(new THREE.CylinderGeometry(real(1.35), real(1.42), 0.22, 40).rotateX(Math.PI / 2).translate(p[0], p[1], BRIDGE - 0.1), M.polished, 'movement bridge ear'); slotted(p, real(0.85), BRIDGE + 0.012, dark, deg); }
  slotted(at(1125, 592), real(0.95), PLATE, dark, 50); slotted(at(415, 400), real(0.95), PLATE, M.polished, -35);
  for (const [x, y, r] of [[730, 325, 0.38], [815, 340, 0.27], [912, 435, 0.36], [1070, 520, 0.36], [632, 268, 0.28]]) slotted(at(x, y), real(r), PLATE, M.polished, x);
  for (const [x, y, r, sx, deg] of [[372, 665, 0.55, 1, 0], [355, 717, 0.38, 1, 0], [705, 270, 0.65, 1.75, 0], [310, 465, 0.9, 0.6, 20]]) { disc(at(x, y), real(r + 0.08), PLATE + 0.003, M.polished, 'movement opening rim', sx, deg * DEG); disc(at(x, y), real(r), PLATE + 0.006, well, 'movement opening', sx, deg * DEG); }
  const gem = (p, z, into = face) => { const j = jewel(p, real(0.5), z, { chaton: 0.07 }); for (const [g, m] of [[j.stone, ruby], [j.pivot, M.polished], [j.chaton, M.polished]]) if (g) { const o = new THREE.Mesh(g, m); o.name = 'movement ruby'; into.add(o); } };
  gem(at(400, 565), PLATE + 0.05); gem(at(432, 752), PLATE + 0.05); gem(at(773, 550), BRIDGE + 0.05); gem(at(863, 645), BRIDGE + 0.05);

  // red words on the plate, their tops to the centre [R]
  const words = (half, z, paint, name, into) => {
    const { c, x } = canvas(2048, half); x.fillStyle = '#fff'; paint(x);
    const m = new THREE.MeshStandardMaterial({ color: 0xb3202e, roughness: 0.6, metalness: 0, transparent: true, alphaMap: texture(c, M, false), depthWrite: false }); m.name = name;
    const o = new THREE.Mesh(discUV(new THREE.CircleGeometry(half, 96), half).translate(0, 0, z), m); o.name = name; into.add(o);
  };
  words(R1, PLATE + 0.008, (x) => { for (const [s, deg] of [['BARREL ONE', -27], ['BARREL TWO', 46]]) arcLetters(x, s, real(12.7), deg, real(0.72), { weight: 400, fit: real(6), inward: true }); }, 'movement red print', face);

  // the rotor, half a disc that hangs: waves outside and inside a plain band with the red words, three openings, the hub
  const rotor = new THREE.Group(); rotor.name = 'rotor'; face.add(rotor);
  const Z = 1.86, RR = real(13.4), BI = real(8.75), BO = real(10.75), A0 = -Math.PI - 0.1, A1 = 0.1;
  const put = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = true; o.receiveShadow = true; rotor.add(o); return o; };
  put(waves(real(2.9), BI, A0, A1, 30, Z), satin, 'rotor waves'); put(waves(BO, RR, A0, A1, 30, Z), satin, 'rotor waves');
  const plain = new THREE.MeshPhysicalMaterial({ color: 0xd6d8db, metalness: 1, roughness: 0.48 }); plain.name = 'rotor band';
  put(new THREE.RingGeometry(BI, BO, 96, 1, A0, A1 - A0).translate(0, 0, Z + 0.004), plain, 'rotor band');
  const rim = lathe([[[RR, 1.6], [RR + 0.02, Z - 0.05], [RR - 0.05, Z]]], { segs: 96, phi0: A0, phiLen: A1 - A0 }), rimM = M.polished.clone(); rimM.side = THREE.DoubleSide; rimM.name = 'rotor edge'; put(rim, rimM, 'rotor edge');
  for (const s of [0, 1]) { const a = s ? A1 : A0, q = [[real(2.9), 1.6], [RR, 1.6], [RR, Z], [real(2.9), Z]].map(([r, z]) => [r * Math.cos(a), r * Math.sin(a), z]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([q[0], q[1], q[2], q[0], q[2], q[3]].flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); put(g, rimM, 'rotor edge'); }
  for (const [x, y, r, sx, deg] of [[965, 868, 0.85, 1.9, 8], [838, 945, 0.62, 1.6, 22], [540, 912, 0.55, 1.5, -12]]) { const p = at(x, y); for (const [k, z, m] of [[r + 0.09, 0.006, M.polished], [r, 0.009, well]]) put(new THREE.CircleGeometry(real(k), 40).scale(sx, 1, 1).rotateZ(deg * DEG).translate(p[0], p[1], Z + z), m, 'rotor opening').castShadow = false; }
  gem(at(862, 885), Z + 0.06, rotor);
  words(RR, Z + 0.012, (x) => {
    arcLetters(x, 'OMEGA MASTER CO-AXIAL 9900', real(9.72), 170, real(1.12), { weight: 500, fit: real(24.2), inward: true });
    onCircle(x, real(9.72), 254, () => { omegaPath(x, real(1.2)); x.fill(); }, true);
  }, 'rotor print', rotor);
  // the hub: the ball bearing's polished ring, a satin cap with three screws and a dark centre
  put(lathe([[[real(3), Z - 0.1], [real(2.95), Z + 0.1], [real(2.7), Z + 0.14], [real(2.5), Z + 0.04], [real(2.3), Z + 0.04], [real(2.2), Z + 0.12], [real(2.05), Z + 0.13]]], { segs: 96 }), M.polished, 'rotor hub ring');
  put(waves(0.02, real(2.06), 0.02, TAU + 0.02, 40, Z + 0.13), satin, 'rotor hub cap');
  for (const deg of [92, 212, 332]) { const p = [real(1.1) * Math.cos(deg * DEG), real(1.1) * Math.sin(deg * DEG)], s = screw(p, real(0.27), Z + 0.12, Z + 0.17, deg); put(s.head, M.polished, 'rotor hub screw'); put(s.slot, FIN.shadow, 'rotor hub screw slot'); }
  put(new THREE.CircleGeometry(real(0.36), 28).translate(0, 0, Z + 0.135), well, 'rotor hub centre');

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

  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 30, drag: 1.6 });
  const tick = (date, dt, camera) => { if (camera) rotor.rotation.z = hang.step(dt || 0, camera, face, frozen); };

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.back = { triangles };
  if (triangles > 120000) report.warnings.push(`back: ${triangles} triangles, over 120000`);
  return { group, tick };
}
