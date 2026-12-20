// The face of the Oyster Perpetual 41 (124300, green): the glossy green lacquer plate with its white print and minute track,
// the eleven applied steel-rimmed Chromalight hour markers (single batons, double batons at 3, 6, 9), the applied steel coronet
// at 12, and the sloped rehaut ring engraved ROLEX twelve times round. Millimetres; the dial faces +Z, 12 is +Y, 3 is +X.
// Every figure is from research/watch3d/oyster-perpetual-41-sonnet.md ("Measured on the pictures"), re-checked on
// maker-raw-dial-green.png (28.45 px/mm, centre 750,751.5); anything not in dims.js is marked NOT IN DIMS.
import * as THREE from '../../vendor/three.module.js';
import { DEG, letters, arcLetters } from '../../kit/type.js';
import { makeRoom } from './room.js';
import { insetPoly, roundPoly, polyArea, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { coronetShapes, coronetHoles, drawCoronet } from './emblem.js';

const HALF = D.dialR + 0.05;      // half the width of the dial canvas, mm

// ---- the print (cap heights and centres measured on the bare maker dial; y is the centre of the capitals) ----
const ROLEX = { text: 'ROLEX', cap: 0.88, y: 6.87, width: 5.6 };
const LINES = [
  { text: 'OYSTER PERPETUAL', cap: 0.77, y: 5.82, width: 10.3, weight: 500, track: 0.10 },
  { text: 'SUPERLATIVE CHRONOMETER', cap: 0.63, y: -6.12, width: 9.7, weight: 450, track: 0.06 },
  { text: 'OFFICIALLY CERTIFIED', cap: 0.65, y: -6.86, width: 7.5, weight: 450, track: 0.06 },
];
// SWISS (coronet) MADE on the outer track at 6, tops to the centre. Angles from the clock; words centred at +-1.7 mm.
const EDGE = { r: 14.8, cap: 0.40, weight: 600, words: [['SWISS', 186.6, 1.93], ['MADE', 173.4, 1.93]], coronetH: 0.55 };
// Outer track. NOT IN DIMS: hour square 0.82 x 0.80 centred r 14.92, tick 0.17 x 0.78 centred 14.94 (measured on the bare dial).
const SQ = { w: 0.82, h: 0.80, rc: 14.92 };
const TICK = { w: 0.17, r0: 14.55, r1: 15.33 };

// NOT IN DIMS: the painted green is darker and less blue than COL.dial/dialEdge, because the lit lacquer in the front view
// adds reflection and brightness; tuned so a bare front-on sample reads about (0,94,50) at the centre, (0,76,40) at the edge.
const PAINT = { mid: '#0c5c28', edge: '#084720' };
const SERIF = '"Times New Roman", "Liberation Serif", "Nimbus Roman", Georgia, serif';

/** A serif bold line of capitals centred on (0, y) in y-up mm units, fitted to `width` by squeezing. */
function serifLine(x, str, cap, y, width, track = 0.07) {
  const FS = 100;
  x.font = `bold ${FS}px ${SERIF}`;
  const capEm = (x.measureText('H').actualBoundingBoxAscent || 66) / FS;
  const size = cap / capEm;
  x.font = `bold ${size * FS}px ${SERIF}`;
  const chars = [...str];
  const w = chars.map((c) => x.measureText(c).width / FS);
  const sum = w.reduce((a, b) => a + b, 0);
  const sx = width / (sum + track * cap * (chars.length - 1));
  x.save();
  x.translate(0, y - cap / 2); x.scale(sx, 1);
  let cx = -(sum + track * cap * (chars.length - 1)) / 2;
  chars.forEach((c, i) => {
    x.save(); x.scale(1 / FS, -1 / FS); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillText(c, (cx + w[i] / 2) * FS, 0);
    x.lineWidth = 0.05 * FS * cap; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle; x.strokeText(c, (cx + w[i] / 2) * FS, 0);
    x.restore();
    cx += w[i] + track * cap;
  });
  x.restore();
  return sx;
}

/** A sans line fitted to its measured width: squeezed or stretched sideways with `track` (in cap heights) between letters. */
function sansLine(x, L) {
  x.font = `${L.weight} ${(L.cap / 0.7) * 100}px Jost`;
  const chars = [...L.text];
  const sum = chars.reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const sx = (L.width - (chars.length - 1) * L.track * L.cap) / sum;
  x.save(); x.translate(0, L.y); x.scale(sx, 1);
  letters(x, L.text, L.cap, { weight: L.weight, fit: L.width / sx });
  x.restore();
  return sx;
}

/** The whole dial painting on a context in mm from the centre, +Y up. mode 'c' colour, 's' surface (green = roughness). */
function paintDial(x, mode, ink) {
  if (mode === 'c') {
    const g = x.createRadialGradient(0, 0, 3, 0, 0, D.dialR);
    g.addColorStop(0, PAINT.mid); g.addColorStop(0.45, PAINT.mid); g.addColorStop(1, PAINT.edge);
    x.fillStyle = g;
  } else x.fillStyle = 'rgb(0,87,0)';        // lacquer: roughness 0.34
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = ink;                          // print: roughness 0.55 on the surface painting
  let marks = 0;
  for (let i = 0; i < 60; i++) {
    const deg = i * 6;
    if (i === 30) continue;
    if (deg > 174 - 1e-6 && deg < 186 + 1e-6) continue;   // SWISS MADE sits here (ticks at 168 and 192 stay)
    x.save(); x.rotate(-deg * DEG);
    if (i % 5 === 0) x.fillRect(-SQ.w / 2, SQ.rc - SQ.h / 2, SQ.w, SQ.h);
    else x.fillRect(-TICK.w / 2, TICK.r0, TICK.w, TICK.r1 - TICK.r0);
    x.restore(); marks++;
  }
  for (const [text, deg, len] of EDGE.words) arcLetters(x, text, EDGE.r, deg, EDGE.cap, { weight: EDGE.weight, fit: len, inward: true });
  drawCoronet(x, 0, -EDGE.r, EDGE.coronetH);
  serifLine(x, ROLEX.text, ROLEX.cap, ROLEX.y, ROLEX.width);
  const sq = LINES.map((L) => sansLine(x, L));
  return { marks, sq };
}

function softCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}

// ---------------------------------------------------------------------------------------------------------------
// Relief: a plate with bevelled edges (faceted), optionally with holes. outer anticlockwise, holes clockwise.
// ---------------------------------------------------------------------------------------------------------------
function slab(outer, holes, z0, z1, bev) {
  let o = outer.map((p) => [p[0], p[1]]);
  if (polyArea(o) < 0) o.reverse();
  const hs = holes.map((h) => { const q = h.map((p) => [p[0], p[1]]); if (polyArea(q) > 0) q.reverse(); return q; });
  const zs = z1 - bev;
  const P = [], U = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); U.push(v[0], v[1]); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const rings = [o, ...hs];
  const tops = rings.map((r) => insetPoly(r, bev));
  rings.forEach((poly, k) => {
    const top = tops[k], n = poly.length;
    for (let i = 0; i < n; i++) {
      const p = poly[i], q = poly[(i + 1) % n], s = top[i], t = top[(i + 1) % n];
      quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], zs], [p[0], p[1], zs]);
      quad([p[0], p[1], zs], [q[0], q[1], zs], [t[0], t[1], z1], [s[0], s[1], z1]);
    }
  });
  const contour = tops[0], holeTops = tops.slice(1), all = contour.concat(...holeTops);
  const faces = THREE.ShapeUtils.triangulateShape(contour.map((p) => new THREE.Vector2(p[0], p[1])), holeTops.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1]))));
  for (const [a, b, c] of faces) {
    const A = all[a], B = all[b], C = all[c];
    const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (ccw) tri([A[0], A[1], z1], [B[0], B[1], z1], [C[0], C[1], z1]);
    else tri([A[0], A[1], z1], [C[0], C[1], z1], [B[0], B[1], z1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

// NOT IN DIMS: single baton width 1.45 across the frame (coordinator's measure on the maker's front picture; research said 1.0).
// Markers. NOT IN DIMS: heights. Rim top 6.44, inlay top 6.46 (both under D.markerTop 6.5); the rim is chamfered 0.07.
const RIM_TOP = D.markerTop - 0.06, RIM_BEV = 0.07, RIM_W = 0.14, LUME_TOP = D.markerTop - 0.04, LUME_BEV = 0.03;
const BAR = { single: { w: 1.45, r0: 9.85, r1: 13.85 }, dbl: { w: 1.3, r0: 9.55, r1: 14.02, pitch: 1.44 } };

const turn = (pts, deg) => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return pts.map(([x, y]) => [x * c + y * s, -x * s + y * c]);
};
function barOutline(cx, w, r0, r1, rad = 0.07) {
  return roundPoly([[cx - w / 2, r0, rad], [cx + w / 2, r0, rad], [cx + w / 2, r1, rad], [cx - w / 2, r1, rad]], rad, 3);
}

function buildMarkers() {
  const steel = [], lume = [];
  const add = (cx, B, h) => {
    steel.push(slab(turn(barOutline(cx, B.w, B.r0, B.r1), h * 30), [], D.dialZ - 0.02, RIM_TOP, RIM_BEV));
    lume.push(slab(turn(barOutline(cx, B.w - 2 * RIM_W, B.r0 + RIM_W, B.r1 - RIM_W, 0.02), h * 30), [], D.dialZ + 0.2, LUME_TOP, LUME_BEV));
  };
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) add(0, BAR.single, h);
  for (const h of [3, 6, 9]) for (const s of [-1, 1]) add(s * BAR.dbl.pitch / 2, BAR.dbl, h);
  return { steel, lume };
}

// The applied coronet at 12: r 10.32 to 13.87 (3.55 tall), prongs, balls and bowl as stepped relief plates, the oval cut out.
const CORONET = { y0: 10.32, y1: 13.87 };
function buildCoronet() {
  const h = CORONET.y1 - CORONET.y0, cy = (CORONET.y0 + CORONET.y1) / 2;
  const shapes = coronetShapes(h, 0, cy, 16);
  const holes = coronetHoles(h, 0, cy, 24);
  const out = [];
  shapes.forEach((poly, i) => {
    if (i === shapes.length - 1) out.push(slab(poly, holes, D.dialZ - 0.02, D.dialZ + 0.30, 0.04));      // bowl with its oval
    else if (i % 2 === 0) out.push(slab(poly, [], D.dialZ - 0.02, D.dialZ + 0.32 + 0.005 * i, 0.03));    // prong
    else out.push(slab(poly, [], D.dialZ - 0.02, D.dialZ + 0.34, 0.035));                                // ball
  });
  return { geos: out, h, cy };
}

// ---------------------------------------------------------------------------------------------------------------
// The rehaut: the sloped ring from the dial's edge to D.rehautR; one unrolled strip, 6 o'clock at the seam.
// ---------------------------------------------------------------------------------------------------------------
const SLOPE = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
const RADIAL = D.rehautR - D.dialR;
// NOT IN DIMS: the engraving on the rehaut (measured on the maker's close pictures of the 124300, ref/ in the pictures
// folder): capitals about 0.55 tall seen from the front, ROLEX 6.6 across (pitch about 1.3), word after word right round
// the ring with the coronet at 12 and the watch's serial at 6. All of it is this file's own drawing.
const RH = { capSeen: 0.55, wordW: 6.6, firstDeg: 16.5, stepDeg: 26, coronetSeen: 0.55, serial: '2A7K9R4D', serialW: 9.4, cut: 0.05 };

/**
 * One unrolled strip of the ring, units millimetres at the ring's mid radius round and along the slope up. `look` says how
 * to paint it: base fill, ink for the engraving, a shade under the ink so each cut has an edge.
 */
function paintRehaut(strip, W, H, look) {
  const x = strip.x;
  const rm = (D.dialR + D.rehautR) / 2, ku = W / (2 * Math.PI * rm), kv = H / SLOPE;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = look.base; x.fillRect(0, 0, W, H);
  if (look.edges) {                                   // satin: a bright lip at the outer edge, a shade toward the dial
    const g = x.createLinearGradient(0, H, 0, 0);
    g.addColorStop(0, look.edges[0]); g.addColorStop(0.45, look.edges[1]); g.addColorStop(1, look.edges[2]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  const capL = RH.capSeen * SLOPE / RADIAL;
  const px = (deg) => (((deg + 180) % 360 + 360) % 360) / 360 * W;
  const at = (deg, dx = 0) => x.setTransform(ku, 0, 0, -kv, px(deg) + dx, H / 2);
  const mark = (fn) => {
    if (look.shade) { x.fillStyle = look.shade; x.save(); x.translate(RH.cut, -RH.cut * 0.6); fn(); x.restore(); }
    x.fillStyle = look.ink; fn();
  };
  for (let k = 0; k < 6; k++) {
    for (const deg of [RH.firstDeg + RH.stepDeg * k, 360 - RH.firstDeg - RH.stepDeg * k]) {
      at(deg); mark(() => letters(x, 'ROLEX', capL, { weight: 400, fit: RH.wordW }));
    }
  }
  at(0); mark(() => drawCoronet(x, 0, 0, RH.coronetSeen * SLOPE / RADIAL));
  // The serial, centred on 6 o'clock where the strip's two ends meet: set once at each end so it joins.
  for (const dx of [0, W]) { at(180, dx); mark(() => letters(x, RH.serial, capL, { weight: 400, fit: RH.serialW })); }
  x.setTransform(1, 0, 0, 1, 0, 0);
}

function rehautGeometry(per = 360) {
  const bands = 2, pos = [], nor = [], uv = [], idx = [];
  const nr = -RADIAL / SLOPE * 0 + (D.rehautZ - D.dialZ) / SLOPE, nz = RADIAL / SLOPE;   // inward and up, unit
  for (let i = 0; i <= per; i++) {
    const a = (-180 + 360 * i / per) * DEG, sa = Math.sin(a), ca = Math.cos(a);
    for (let j = 0; j <= bands; j++) {
      const f = j / bands;
      pos.push((D.dialR + RADIAL * f) * sa, (D.dialR + RADIAL * f) * ca, D.dialZ + (D.rehautZ - D.dialZ) * f);
      nor.push(-sa * nr, -ca * nr, nz);
      uv.push(i / per, f);
    }
  }
  for (let i = 0; i < per; i++) for (let j = 0; j < bands; j++) {
    const p = i * (bands + 1) + j, q = p + bands + 1;
    idx.push(p, q, p + 1, q, q + 1, p + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
export async function buildDial({ M, F, renderer, frozen, report }) {
  const t0 = performance.now();
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = (msg) => { if (report && report.warnings) report.warnings.push(`dial: ${msg}`); };
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  try { await Promise.all([document.fonts.load('500 40px Jost'), document.fonts.load('600 40px Jost'), document.fonts.load('450 40px Jost')]); } catch (e) { /* checked below */ }
  if (!document.fonts.check('500 40px Jost')) warn('Jost is not loaded, so the plain lines of print are in a fallback face');

  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };

  // The plate: colour painting (up to 4096) and surface painting (up to 2048) from the same painter.
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const inkCss = `#${F.print.color.getHexString()}`;
  const colour = softCanvas(size, size), kc = size / (2 * HALF);
  colour.x.setTransform(kc, 0, 0, -kc, size / 2, size / 2);
  const info = paintDial(colour.x, 'c', inkCss);
  const ssz = Math.min(2048, size), surface = softCanvas(ssz, ssz), ks = ssz / (2 * HALF);
  surface.x.setTransform(ks, 0, 0, -ks, ssz / 2, ssz / 2);
  paintDial(surface.x, 's', 'rgb(0,140,0)');
  const probe = colour.x.getImageData(Math.round(size / 2 + (SQ.rc) * kc), size / 2 - Math.round(0.2 * kc), 1, 1).data;
  if (probe[0] < 150) warn('the 3 o\'clock hour square did not reach the canvas');

  const map = keep(new THREE.CanvasTexture(colour.c)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const rough = keep(new THREE.CanvasTexture(surface.c)); rough.anisotropy = M.maxAniso;
  const lacquer = keep(F.lacquer.clone());
  lacquer.color.set(0xd2d2d2); lacquer.clearcoat = 0.3; lacquer.envMapIntensity = 0.4; lacquer.specularIntensity = 0.45; lacquer.map = map; lacquer.roughnessMap = rough; lacquer.roughness = 1;
  const plateGeo = keep(new THREE.CircleGeometry(D.dialR + 0.02, 160));
  const uv = plateGeo.attributes.uv, pp = plateGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pp.getX(i) / (2 * HALF), 0.5 + pp.getY(i) / (2 * HALF));
  const plate = new THREE.Mesh(plateGeo, lacquer);
  plate.position.z = D.dialZ; plate.name = 'dialPlate'; plate.receiveShadow = true;
  group.add(plate);

  // Applied furniture: markers' steel rims + the coronet in one mesh (M.polished), the inlays in another (M.lume).
  const mk = buildMarkers(), cor = buildCoronet();
  const steelGeo = keep(merge([...mk.steel, ...cor.geos]));
  const lumeGeo = keep(merge(mk.lume));
  const steel = new THREE.Mesh(steelGeo, M.polished), lume = new THREE.Mesh(lumeGeo, M.lume);
  steel.name = 'dialSteel'; lume.name = 'dialLume'; steel.castShadow = steel.receiveShadow = true; lume.receiveShadow = true;
  group.add(steel, lume);
  steelGeo.computeBoundingBox(); lumeGeo.computeBoundingBox();
  const top = Math.max(steelGeo.boundingBox.max.z, lumeGeo.boundingBox.max.z);
  if (top > D.markerTop + 1e-6) warn(`the markers stand to ${top.toFixed(3)}, above D.markerTop ${D.markerTop}`);

  // Rehaut ring: polished/satin steel with ROLEX engraved round it, the coronet at 12 and the serial at 6.
  const SW = Math.min(8192, renderer.capabilities.maxTextureSize), SH = 160;
  const strip = softCanvas(SW, SH), rstrip = softCanvas(SW, SH);
  // Steel, not white paper: a mid-to-light grey with a little of the dial's green in it. The engraved ROLEX is only slightly
  // darker than the metal, fine and quiet (fix round 4; the one before had a bright ring and a near-black ink).
  paintRehaut(strip, SW, SH, { base: '#9aa5a1', edges: ['rgba(58,76,68,0.22)', 'rgba(0,0,0,0)', 'rgba(255,255,255,0.14)'], ink: '#7d8a85', shade: '#b4bdb9' });   // engraved: the cut is a shade darker, its lower lip a shade lighter
  paintRehaut(rstrip, SW, SH, { base: 'rgb(0,84,0)', ink: 'rgb(0,200,0)', shade: null });   // engraved letters scatter: rougher
  const engraving = keep(new THREE.CanvasTexture(strip.c)); engraving.colorSpace = THREE.SRGBColorSpace; engraving.anisotropy = M.maxAniso;
  const scatter = keep(new THREE.CanvasTexture(rstrip.c)); scatter.anisotropy = M.maxAniso;
  const room = keep(makeRoom(renderer));
  const ringMat = keep(M.rehaut.clone());
  ringMat.name = 'rehaut'; ringMat.color.set(0xffffff); ringMat.map = engraving;
  ringMat.metalness = 1; ringMat.roughness = 1; ringMat.roughnessMap = scatter;
  ringMat.envMap = room.texture; ringMat.envMapIntensity = 0.85;
  const ringGeo = keep(rehautGeometry());
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.name = 'rehaut'; ring.receiveShadow = true;
  group.add(ring);

  const ms = Math.round(performance.now() - t0);
  if (ms > 2000) warn(`painting took ${ms} ms, over the 2 s budget`);
  if (report) {
    report.dial = {
      textures: { colour: size, surface: ssz, rehaut: [SW, SH], paintMs: ms },
      print: { marks: info.marks, squeeze: info.sq, lines: LINES.map((L) => [L.text, L.cap, L.y, L.width]), rolex: ROLEX, edge: EDGE },
      markers: { top: +top.toFixed(3) },
      triangles: { plate: tris(plateGeo), steel: tris(steelGeo), lume: tris(lumeGeo), rehaut: tris(ringGeo) },
    };
  }
  return {
    group,
    dispose() { for (const o of disposables) o.dispose && o.dispose(); },
  };
}
