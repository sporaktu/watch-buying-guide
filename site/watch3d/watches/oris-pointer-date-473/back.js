// The case back: a steel ring with six milled notches and six engraved texts round a sapphire window. Calibre 473 behind
// the glass is in movement.js. Everything here is built facing +Z, as you hold the watch to look at its back with 12
// o'clock up and the crown on the left, and the whole group is turned half a turn at the end. Heights run up toward the
// eye: z here is minus the watch's z.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { makeFinishes } from '../../kit/finishes.js';
import { D } from './dims.js';
import { buildMovement } from './movement.js';

const FACE = -D.backZ, FOOT = -D.caseUnder - 0.2, GLASS = -D.backGlassZ, GLASS_IN = -D.backGlassIn;
const NOTCH = FACE - 0.55;        // [E] the notches' floor: no picture shows its depth against anything known
const HALF = D.notchR0 * Math.sin(D.notchHalfDeg * DEG);   // a notch is milled straight: the same width all the way out
// the ring's outside: a fine rounded edge, then one gently bulging slope from the engraved ring down to the foot, where it
// meets the mid-case's underside (18.2 to 18.4 on the maker's back; D.backR). The steepening is estimated.
const EDGE_IN = D.backFaceR1 + 0.06, FALL = FACE - 0.03 + D.caseUnder, STEPS = 10;
const OUTSIDE = [[D.backFaceR1, FACE], [D.backFaceR1 + 0.025, FACE - 0.007]];
for (let i = 0; i <= STEPS; i++) { const t = i / STEPS; OUTSIDE.push([EDGE_IN + (D.backR - EDGE_IN) * t, FACE - 0.03 - FALL * (0.62 * t + 0.38 * t * t)]); }
OUTSIDE.push([D.backR, FOOT]);
const CUT = OUTSIDE.findIndex((p) => p[1] <= NOTCH), RIM = OUTSIDE[CUT][0];
// clockwise from the text left of 12 o'clock, all with their heads outward [R]; the width each takes, mm
const TEXTS = [['7786 40', 5.05], ['STAINLESS ST.', 9.45], ['SAPPHIRE CRYST.', 11.7], ['WR 5 BAR/50M', 9.35], ['40 30802', 6.55], ['ORIS HÖLSTEIN', 10.5]];
const CAP = 0.97, TEXT_R = (D.backFaceR0 + D.backFaceR1) / 2;

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const join = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
/** Clock angle of notch k, as seen from the back; text k stands between notch k - 1 and notch k. */
const notch = (k) => D.notchPhase + 60 * k;
const lean = (r) => Math.asin(Math.min(1, HALF / r)) / DEG;      // half a notch, as an angle at radius r

// The texts lie on one canvas, a row each, the ring straightened out: 2048 across 60 degrees is 124 pixels a mm.
const ROW = 212, WIDE = 2048, SPAN = D.backFaceR1 - D.backFaceR0;
/** The six texts, `ink` on `ground`: once as colour, once as roughness. */
function engraving(aniso, ground, ink, colour) {
  const c = document.createElement('canvas');
  c.width = WIDE; c.height = ROW * TEXTS.length;
  const x = c.getContext('2d', { willReadFrequently: true }), k = WIDE / (TEXT_R * 60 * DEG);
  x.fillStyle = ground; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = ink;
  TEXTS.forEach(([text, fit], i) => {
    x.setTransform(k, 0, 0, -k, WIDE / 2, ROW * (i + 0.5));
    letters(x, text, CAP, { weight: 450, fit });
  });
  const t = new THREE.CanvasTexture(c);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
const PX = WIDE / (TEXT_R * 60 * DEG);

/** Part of the ring between two radii and two clock angles that may depend on the radius; h(r) is its height. */
function piece(radii, from, to, h, n, uvAt) {
  const ang = (i, j) => from(radii[i]) + (to(radii[i]) - from(radii[i])) * j / n;
  return gridGeo(radii.length, n + 1, (i, j, o) => { const a = ang(i, j) * DEG, r = radii[i]; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = h(i); },
    (i, j, o) => uvAt(radii[i], ang(i, j), o), { flip: true });
}

function steel(M, aniso) {
  const group = new THREE.Group(), polished = [], satin = [], face = [];
  // the notches are milled smooth, a plain light grey that darkens toward the wall behind them [R]; the kit's satin, a
  // belt's grain, came out as coarse scratches at this size
  const milled = new THREE.MeshPhysicalMaterial({ color: 0xc6c8cb, metalness: 1, roughness: 0.32, vertexColors: true });
  const shaded = (g) => {
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const deep = Math.min(1, (FACE - p.getZ(i)) / (FACE - NOTCH)), out = Math.min(1, (Math.hypot(p.getX(i), p.getY(i)) - D.notchR0) / 1.2); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 1 - 0.42 * deep * (1 - out); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  group.name = 'back ring';
  const mm = (r, a, o) => { o[0] = a * DEG * r / BRUSH_TILE; o[1] = r / BRUSH_TILE; }, TILE = BRUSH_TILE / 3;   // the notches' milling is finer than a belt's grain
  for (let k = 0; k < 6; k++) {
    // the face: whole inside the notches, in six pieces between them; text k's row of the canvas on both
    const mid = notch(k) - 30, row = (r, a, o) => { o[0] = 0.5 + (a - mid) / 60; o[1] = 1 - (ROW * (k + 0.5) - (r - TEXT_R) * PX) / (ROW * 6); };
    const flat = () => FACE;
    face.push(piece([D.backFaceR0, D.notchR0], () => mid - 30, () => mid + 30, flat, 40, row));
    face.push(piece([D.notchR0, (D.notchR0 + D.backFaceR1) / 2, D.backFaceR1], (r) => mid - 30 + lean(r), (r) => mid + 30 - lean(r), flat, 40, row));
    // the outside above the notches' floor, in the same six pieces
    const up = OUTSIDE.slice(0, CUT + 1);
    polished.push(piece(up.map((p) => p[0]), (r) => mid - 30 + lean(r), (r) => mid + 30 - lean(r), (i) => up[i][1], 40, mm));
    // the notch: its floor, the wall behind it and one down each side
    const c = notch(k), floor = [D.notchR0, (D.notchR0 + RIM) / 2, RIM];
    satin.push(piece(floor, (r) => c - lean(r), (r) => c + lean(r), () => NOTCH, 6, (r, a, o) => { o[0] = (a - c) * DEG * r / TILE; o[1] = r / TILE; }));
    const back = gridGeo(2, 7, (i, j, o) => { const a = (c - lean(D.notchR0) + 2 * lean(D.notchR0) * j / 6) * DEG; o[0] = D.notchR0 * Math.sin(a); o[1] = D.notchR0 * Math.cos(a); o[2] = i ? FACE : NOTCH; }, (i, j, o) => { o[0] = (j - 3) / 3 * HALF / TILE; o[1] = (i ? FACE : NOTCH) / TILE; }, { flip: true });
    satin.push(back);
    const along = [[D.notchR0, FACE], ...up];
    for (const s of [-1, 1]) {
      const g = gridGeo(along.length, 2, (i, j, o) => {
        const [r, h] = along[i], q = Math.sqrt(r * r - HALF * HALF), a = c * DEG;      // out along the notch, and to its side
        o[0] = q * Math.sin(a) + s * HALF * Math.cos(a); o[1] = q * Math.cos(a) - s * HALF * Math.sin(a); o[2] = j ? h + (i === along.length - 1 ? 1e-3 : 0) : NOTCH;
      }, (i, j, o) => { o[0] = along[i][0] / TILE; o[1] = (j ? along[i][1] : NOTCH) / TILE; }, { flip: s > 0 });
      satin.push(g);
    }
  }
  const SEG = 288;
  polished.push(lathe([OUTSIDE.slice(CUT).reverse()], { segs: SEG }));
  // In from the face to the glass: a fine polished edge, the slope, a narrow flat lip, and the bore the sapphire is
  // pressed into. The slope is turned, not a true mirror: on the pictures it is near white all round with fine rings in
  // it, and a mirror at that angle shows only the dark floor of the room along the top.
  const LIP = GLASS + 0.05, slope = lathe([
    [[D.backGlassR, LIP], [D.backGlassR + 0.22, LIP + 0.004]],
    [[D.backGlassR + 0.22, LIP + 0.004], [14.52, LIP + 0.06], [14.68, LIP + 0.115], [D.backFaceR0 - 0.07, FACE - 0.045]],
  ].map((r) => r.slice().reverse()), { segs: SEG });
  polished.push(lathe([
    [[D.backFaceR0 - 0.07, FACE - 0.045], [D.backFaceR0, FACE]], [[D.backGlassR, GLASS - 0.02], [D.backGlassR, LIP]],
    [[D.backGlassR + 0.5, FOOT - 0.1], [D.backGlassR, GLASS_IN - 0.1], [D.backGlassR, GLASS - 0.02]],
  ].map((r) => r.slice().reverse()), { segs: SEG }));
  // The face is flat, finely brushed round the ring, and still a mirror: on every picture it goes from white to black
  // with crisp edges, and its letters, which are rougher, stand out light where it is black.
  const ROUGH = 0.6, K = makeFinishes(M), map = engraving(aniso, '#ffffff', '#a4a7ab', true), rough = engraving(aniso, `rgb(0, ${Math.round(255 * 0.17 / ROUGH)}, 0)`, '#00ff00', false);
  const turned = K.grain({ color: 0xd4d6d8, roughness: 0.27, anisotropy: 0.75, relief: 0.05, tone: 0.06 });
  const mat = K.grain({ map, color: 0xcdcfd2, roughness: ROUGH, anisotropy: 0.45, relief: 0.03, tone: 0.07, engrave: 0.003, fine: 0.03 });
  mat.roughnessMap = rough;
  group.add(mesh(join(polished), M.polished, 'back-polished'), mesh(shaded(join(satin)), milled, 'back-notches'), mesh(slope, turned, 'back-slope'), mesh(join(face), mat, 'back-engraved-ring'));
  const spare = [K.gold, K.rose, K.blued, K.ruby, K.shadow];
  return { group, dispose() { map.dispose(); rough.dispose(); mat.dispose(); turned.dispose(); milled.dispose(); for (const m of spare) m.dispose(); } };
}

export async function buildBack({ M, F, frozen, report }) {
  void frozen;                    // nothing here moves by dt: the movement reads the clock alone
  // a page that does not declare the font answers with an empty list (check() says yes to a font it has never heard of);
  // the node check's stand-in has no size and is let through
  const got = await Promise.all([400, 500].map((w) => document.fonts.load(`${w} 40px Jost`)));
  if (document.fonts.size !== undefined && got.some((l) => !l.length)) report.warnings.push('back: Jost is not loaded, the engraving fell back to another face');
  const group = new THREE.Group(), aniso = M.maxAniso || 8;
  group.name = 'back';
  const ring = steel(M, aniso), movement = buildMovement({ M, F, aniso, report });
  group.add(ring.group, movement.group);

  // the sapphire: its outer face, and its inner one seen from behind
  const pane = (r, z, turned) => { const g = new THREE.CircleGeometry(r, 144); if (turned) g.rotateY(Math.PI); g.translate(0, 0, z); return g; };
  const outer = mesh(pane(D.backGlassR + 0.02, GLASS, false), M.crystal, 'crystal-back'), inner = mesh(pane(D.backGlassR, GLASS_IN, true), M.crystalInner, 'crystal-back-inner');
  inner.renderOrder = 19; outer.renderOrder = 20;
  group.add(inner, outer);

  const count = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return Math.round(n); };
  report.back = { ring: count(ring.group), movement: count(movement.group) };
  if (report.back.movement > 170000) report.warnings.push(`movement: ${report.back.movement} triangles, over 170,000`);
  if (report.back.ring > 25000) report.warnings.push(`back: the ring has ${report.back.ring} triangles, over 25,000`);

  group.rotation.y = Math.PI;
  return { group, tick: (date) => movement.tick(date), dispose() { ring.dispose(); movement.dispose(); } };
}
