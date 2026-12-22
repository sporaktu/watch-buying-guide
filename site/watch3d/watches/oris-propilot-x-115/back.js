// The back: the titanium ring with its engraved cone, six key slots and slanted flutes, and the sapphire over the calibre.
// Drawn as you look at the back: x to the right, y up (12), z toward you, z = minus the watch's own z. The group is turned over
// as a whole. Angles are degrees clockwise from 12 as seen from the back, read off the maker's back picture (g11371).
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, BRUSH_TILE, DEG, TAU } from '../../kit/geo.js';
import { D } from './dims.js';
import { swiss } from './swiss.js';

const RIM = -D.backRimZ;            // height of the ring beside the glass
// NOT IN DIMS: the ridge's height. dims.js has its radius only; the ridge line runs straight on all four back pictures at this height.
const RIDGE_Z = 1.25;
// NOT IN DIMS: the flutes begin a little further in than backFluteR0; the seam beside them reads 20.38 on three pictures.
const FLUTE_R0 = 20.38, FLUTE_Z0 = 0.06;
const FLUTE_Z1 = -1.42;             // [E] outer end of the flutes, where the ring meets the case
const FLUTES = 120;                 // [R] counted: 30 in each quarter
const LEAN = 1.75 * DEG;            // [R] a flute's outer end lies this much further anticlockwise than its inner end
// NOT IN DIMS: the six slots stand evenly, 60 degrees apart, the first at 47.7 (43.7 to 51.3 on the picture).
const SLOTS = [0, 1, 2, 3, 4, 5].map(k => 47.7 + 60 * k), SLOT_W = 2.36, SLOT_R0 = 18.15;   // [R] width, inner wall
const SLOT_Z = 0.03;                // [R] its floor is level and runs out where the cone ends
const BEV = 0.045;                  // [E] the broken edge along ridge and slots
/** Engraving on the cone: text, middle angle, length in degrees. Read on g11371 and Caseback-Image-1. The number at 257 can't be read: left out. */
const TEXTS = [['7759', 17.3, 11.6], ['TITANIUM', 77.5, 23.4], ['WR 10BAR/100M', 137.6, 40.2], ['SAPPHIRE CRYSTAL', 197.7, 51.3], ['ORIS', 303.5, 11.8], ['-', 315, 0.9], ['SWISS', 328.2, 15.6]];
const CAP = 0.96, TEXT_R = 19.47;   // [R] height of the letters and the radius they stand on

const coneZ = r => RIDGE_Z + (r - D.backRidgeR) / (FLUTE_R0 - D.backRidgeR) * (FLUTE_Z0 - RIDGE_Z);
const rimZ = r => RIM + (r - D.backRimR) / (D.backRidgeR - D.backRimR) * (RIDGE_Z - RIM);
const at = (r, deg, z) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG), z];
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));

/** Flat facets given as quads of corners, seen from outside anticlockwise. uv runs with the ring: u round it, v along the facet. */
function facets(quads) {
  const P = [], U = [];
  for (const [a, b, c, d] of quads) {
    const u = p => Math.atan2(p[0], p[1]) * 19.5 / BRUSH_TILE, v = p => Math.hypot(p[0], p[1]) / BRUSH_TILE;
    for (const p of [a, b, c, a, c, d]) { P.push(...p); U.push(u(p), v(p)); }
  }
  // a facet across the seam of the angle would run its brushing the whole way round
  for (let i = 0; i < U.length; i += 6) { const m = Math.max(U[i], U[i + 2], U[i + 4]); for (const k of [0, 2, 4]) if (m - U[i + k] > 5) U[i + k] += TAU * 19.5 / BRUSH_TILE; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** A face of the ring between two slots: height zOf(r) from r0 to r1, its two ends parallel to the slots, `inset` away from them. */
function panel(k, r0, r1, zOf, inset) {
  const nr = 5, na = 40, half = SLOT_W / 2 + inset;
  const ang = (r, j) => { const e = Math.asin(half / r) / DEG, a = SLOTS[k] + e, b = SLOTS[k] + 60 - e; return a + (b - a) * j / na; };
  const rad = i => r0 + (r1 - r0) * i / nr;
  return gridGeo(nr + 1, na + 1, (i, j, o) => { const r = rad(i), p = at(r, ang(r, j), zOf(r)); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const r = rad(i); o[0] = ang(r, j) * DEG * 19.5 / BRUSH_TILE; o[1] = r / BRUSH_TILE; }, { flip: true });
}

function buildRing() {
  const ti = [], edge = [], blast = [], dark = [];
  // the level brushed part, whole round, and its broken edge toward the glass
  ti.push(lathe([[[SLOT_R0 - BEV, rimZ(SLOT_R0)], [D.backRimR + BEV, RIM]]], { segs: 240 }));
  edge.push(lathe([[[D.backRimR + BEV, RIM], [D.backRimR, RIM - BEV]]], { segs: 200 }));
  // under the seam of the level part and the panels between the slots, whose edges are cut into different lengths
  ti.push(lathe([[[SLOT_R0 - BEV + 0.02, rimZ(SLOT_R0) - 0.03], [SLOT_R0 - BEV - 0.06, rimZ(SLOT_R0) - 0.006]]], { segs: 240 }));
  // the black line where the fluted ring begins
  dark.push(lathe([[[FLUTE_R0 + 0.06, FLUTE_Z0 + 0.012], [FLUTE_R0 - 0.02, FLUTE_Z0 + 0.012]]], { segs: 240 }));
  // the dark wall under the glass, and the shadowed gap round the calibre, whose bridges end at r 16.62
  dark.push(lathe([[[D.backRimR, RIM - BEV], [D.windowR, RIM - 0.22], [D.windowR, 0.4], [D.windowR + 0.02, -0.45]], [[17.6, -0.5], [16.64, -0.5]]], { segs: 160 }));
  for (let k = 0; k < 6; k++) {
    ti.push(panel(k, SLOT_R0 - BEV, D.backRidgeR - BEV / 2, rimZ, BEV), panel(k, D.backRidgeR + BEV / 2, FLUTE_R0, coneZ, BEV));
    edge.push(panel(k, D.backRidgeR - BEV / 2, D.backRidgeR + BEV / 2, r => (r < D.backRidgeR ? rimZ(D.backRidgeR - BEV / 2) : coneZ(D.backRidgeR + BEV / 2)), BEV));
    // the slot, in its own axes: s across it (clockwise is +), r along it
    const c = Math.cos(SLOTS[k] * DEG), sn = Math.sin(SLOTS[k] * DEG), h = SLOT_W / 2;
    const p = (s, y, z) => [y * sn + s * c, y * c - s * sn, z], yOf = (r, s) => Math.sqrt(r * r - s * s), top = r => (r < D.backRidgeR ? rimZ(r) : coneZ(r));
    const steps = [SLOT_R0, D.backRidgeR, (D.backRidgeR + FLUTE_R0) / 2, FLUTE_R0];
    for (const side of [1, -1]) for (let i = 0; i + 1 < steps.length; i++) {
      const [a, b] = [steps[i], steps[i + 1]], q = (s, r, z) => p(side * s, yOf(r, s), z);
      const wall = [q(h, a, SLOT_Z - 0.05), q(h, b, SLOT_Z - 0.05), q(h, b, Math.max(top(b) - BEV, SLOT_Z - 0.04)), q(h, a, top(a) - BEV)];
      const bev = [q(h, a, top(a) - BEV), q(h, b, Math.max(top(b) - BEV, SLOT_Z - 0.04)), q(h + BEV, b, top(b)), q(h + BEV, a, top(a))];
      if (side > 0) { wall.reverse(); bev.reverse(); }
      blast.push(facets([wall])); edge.push(facets([bev]));
    }
    // the small mitre where the two broken edges meet at each inner corner
    for (const side of [1, -1]) {
      const zt = rimZ(SLOT_R0), q = (s, r, z) => p(side * s, yOf(r, s), z), m = [q(h, SLOT_R0, zt - BEV), q(h, SLOT_R0 - BEV, zt), q(h + BEV, SLOT_R0 - BEV, zt), q(h + BEV, SLOT_R0, zt)];
      edge.push(facets([side > 0 ? m : m.reverse()]));
    }
    // inner wall and floor
    const inner = [], lip = [], floor = [];
    for (let i = 0; i < 6; i++) {
      const s0 = -h + SLOT_W * i / 6, s1 = -h + SLOT_W * (i + 1) / 6, y = (s, r) => yOf(r, s), zt = rimZ(SLOT_R0);
      inner.push([p(s1, y(s1, SLOT_R0), SLOT_Z - 0.05), p(s0, y(s0, SLOT_R0), SLOT_Z - 0.05), p(s0, y(s0, SLOT_R0), zt - BEV), p(s1, y(s1, SLOT_R0), zt - BEV)]);
      lip.push([p(s1, y(s1, SLOT_R0), zt - BEV), p(s0, y(s0, SLOT_R0), zt - BEV), p(s0, y(s0, SLOT_R0 - BEV), zt), p(s1, y(s1, SLOT_R0 - BEV), zt)]);
      floor.push([p(s0, y(s0, SLOT_R0 - 0.02), SLOT_Z), p(s1, y(s1, SLOT_R0 - 0.02), SLOT_Z), p(s1, y(s1, FLUTE_R0 + 0.1), SLOT_Z), p(s0, y(s0, FLUTE_R0 + 0.1), SLOT_Z)]);
    }
    blast.push(facets(inner), facets(floor)); edge.push(facets(lip));
  }
  // The flutes: broad lands that stand a little proud of the cone, with a narrow groove between each and the next.
  const land = [], rims = [], groove = [], step = 360 / FLUTES, N = 4, UP = 0.1, DEEP = 0.2;
  const rOf = t => FLUTE_R0 + 0.05 + (D.backFluteR1 - FLUTE_R0 - 0.05) * t, zOf = t => FLUTE_Z0 + UP + (FLUTE_Z1 - FLUTE_Z0 - UP) * t;
  const slope = Math.atan2(FLUTE_Z0 + UP - FLUTE_Z1, D.backFluteR1 - FLUTE_R0), dn = [Math.sin(slope), Math.cos(slope)];
  // across one period, in shares of it: [place, depth below the land]
  const cut = [[0, 0], [0.7, 0], [0.735, 0.04], [0.76, DEEP], [0.94, DEEP], [0.965, 0.04], [1, 0]];
  for (let f = 0; f < FLUTES; f++) {
    const pt = (t, [w, d]) => at(rOf(t) - dn[0] * d, (f + w) * step - LEAN / DEG * t, zOf(t) - dn[1] * d);
    for (let i = 0; i < N; i++) for (let j = 0; j + 1 < cut.length; j++) {
      const a = i / N, b = (i + 1) / N, q = [pt(a, cut[j]), pt(b, cut[j]), pt(b, cut[j + 1]), pt(a, cut[j + 1])];
      (j === 0 ? land : j === 1 || j === 5 ? rims : groove).push(q);
    }
    // the land's inner end, a small bright facet and the drop to the cone
    const e = pt(0, cut[0]), g = pt(0, cut[1]), low = (p, dr, z) => { const r = Math.hypot(p[0], p[1]) - dr; const a = Math.atan2(p[0], p[1]) / DEG; return at(r, a, z); };
    rims.push([low(e, 0.05, FLUTE_Z0 + UP - 0.04), e, g, low(g, 0.05, FLUTE_Z0 + UP - 0.04)]);
    groove.push([low(e, 0.05, FLUTE_Z0 - 0.16), low(e, 0.05, FLUTE_Z0 + UP - 0.04), low(g, 0.05, FLUTE_Z0 + UP - 0.04), low(g, 0.05, FLUTE_Z0 - 0.16)]);
  }
  for (const l of [land, rims, groove]) for (const q of l) q.reverse();       // laid out clockwise above; turned to face out
  ti.push(facets(land)); edge.push(facets(rims)); blast.push(facets(groove));
  // under the grooves, and the narrow face that meets the case; it reaches 0.2 past the case's own wall at r 21.4
  blast.push(lathe([[[D.backFluteR1, FLUTE_Z1 - 0.03], [FLUTE_R0 - 0.06, FLUTE_Z0 - 0.17], [FLUTE_R0 - 0.1, FLUTE_Z0 - 0.02]]], { segs: 120 }));
  ti.push(lathe([[[21.15, -1.75], [D.backFluteR1 - 0.02, FLUTE_Z1 - 0.18], [D.backFluteR1, FLUTE_Z1]]], { segs: 160 }));
  return { ti: join(ti), edge: join(edge), blast: join(blast), dark: join(dark) };
}

/** Blur a picture of one number a pixel (w wide, h high) by `px` pixels, in place: three running means each way, close to a true blur. */
function soften(a, w, h, px) {
  const R = Math.max(1, Math.round(px * 0.98)), line = new Float32Array(Math.max(w, h));
  const pass = (n, from, step) => { let sum = 0; const at = i => a[from + Math.min(n - 1, Math.max(0, i)) * step]; for (let i = -R; i <= R; i++) sum += at(i); for (let i = 0; i < n; i++) { line[i] = sum / (2 * R + 1); sum += at(i + R + 1) - at(i - R); } for (let i = 0; i < n; i++) a[from + i * step] = line[i]; };
  for (let k = 0; k < 3; k++) { for (let y = 0; y < h; y++) pass(w, y * w, 1); for (let x = 0; x < w; x++) pass(h, x, w); }
  return a;
}

/** The engraving, sunk: a normal map worked out from the blurred letters, laid just over the cone as thin patches. */
function buildText(F, aniso) {
  const W = 2048, H = 1024, K = 108, ROW = H / TEXTS.length;      // K: pixels a millimetre
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  const geos = [];
  TEXTS.forEach(([text, mid, deg], i) => {
    const len = deg * DEG * TEXT_R, halfW = len / 2 + 0.12, halfH = CAP / 2 + 0.12;
    x.save(); x.translate(W / 2, (i + 0.5) * ROW); x.scale(K, -K); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    if (text === '-') x.fillRect(-0.15, -0.06, 0.3, 0.12);        // the point between ORIS and SWISS is a short dash
    else swiss(x, text, CAP, { weight: 0.13, width: 1, fit: len });        // letters of full width, set wide apart
    x.restore();
    const n = Math.max(2, Math.ceil(deg / 2)), k = (coneZ(TEXT_R + 0.5) - coneZ(TEXT_R - 0.5)), run = 1 / Math.hypot(1, k);
    geos.push(gridGeo(2, n + 1, (a, j, o) => {
      const s = -halfW + 2 * halfW * j / n, v = a ? halfH : -halfH, r = TEXT_R + v * run, p = at(r, mid + s / TEXT_R / DEG, coneZ(r) + 0.006);
      o[0] = p[0]; o[1] = p[1]; o[2] = p[2];
    }, (a, j, o) => { o[0] = 0.5 + (-halfW + 2 * halfW * j / n) * K / W; o[1] = 1 - ((i + 0.5) * ROW - (a ? halfH : -halfH) * K) / H; }, { flip: true }));
  });
  // height from the letters, softened to walls about 0.05 wide; then its slope
  const soft = document.createElement('canvas'); soft.width = W; soft.height = H;
  const y = soft.getContext('2d'), raw = x.getImageData(0, 0, W, H).data, h = new Float32Array(W * H);
  for (let i = 0; i < h.length; i++) h[i] = raw[i * 4];
  soften(h, W, H, 1.6);
  const out = x.createImageData(W, H), d = out.data, a = x.createImageData(W, H), e = a.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 4, L = h[j * W + Math.max(0, i - 1)], R = h[j * W + Math.min(W - 1, i + 1)], T = h[Math.max(0, j - 1) * W + i], B = h[Math.min(H - 1, j + 1) * W + i];
    const sx = (R - L) / 255 * 3.2, sy = (T - B) / 255 * 3.2, l = Math.hypot(sx, sy, 1);      // sunk: the ground falls where the letter begins
    d[k] = (sx / l * 0.5 + 0.5) * 255; d[k + 1] = (sy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
    e[k] = e[k + 1] = e[k + 2] = Math.min(255, h[j * W + i] * 2.2); e[k + 3] = 255;
  }
  x.putImageData(out, 0, 0); y.putImageData(a, 0, 0);
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = aniso; return t; };
  const m = F.tiBlast.clone();
  m.normalMap = tex(c); m.normalScale = new THREE.Vector2(1, 1); m.alphaMap = tex(soft); m.color.set(0x7d7a76); m.roughness = 0.42;
  m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  return new THREE.Mesh(join(geos), m);
}

export function buildBack({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.rotation.y = Math.PI;
  const own = [], g = buildRing(), blast = F.tiBlast.clone();        // slots and grooves are blasted: the same metal with its pits
  blast.normalMap = F.tooth; blast.normalScale = new THREE.Vector2(0.4, 0.4); own.push(blast);
  for (const [k, m] of [['ti', F.ti], ['edge', F.edge], ['blast', blast], ['dark', F.gap]]) {
    const o = new THREE.Mesh(g[k], m); o.name = `back ring ${k}`; o.castShadow = k === 'ti'; o.receiveShadow = true; group.add(o);
  }
  const text = buildText(F, renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4);
  text.name = 'back ring engraving'; text.renderOrder = 1; group.add(text); own.push(text.material);
  // The glass: domed a little to the watch's lowest point, as two shells that only add their reflections.
  const dome = (r1, edge, mid) => { const run = []; for (let i = 0; i <= 8; i++) { const r = r1 * (1 - i / 8); run.push([Math.max(r, 0.001), mid - (mid - edge) * (r / r1) ** 2]); } return run; };
  const outer = M.crystal.clone(); outer.specularIntensity = 0.045;
  const inner = M.crystal.clone(); inner.specularIntensity = 0.018; inner.side = THREE.BackSide;
  const rim = M.crystal.clone(); rim.specularIntensity = 0.32; rim.roughness = 0.4; rim.color.set(0x8ea3ad);       // ground, so it scatters the light
  own.push(outer, inner, rim);
  const pane = (name, runs, m, order) => { const o = new THREE.Mesh(lathe(runs, { segs: 128 }), m); o.name = name; o.renderOrder = order; group.add(o); };
  pane('crystal back inner', [dome(D.windowR, 0.55, 0.75)], inner, 19);
  pane('crystal back outer', [dome(16.35, RIM - 0.08, -D.backZ)], outer, 21);
  pane('crystal back edge', [[[D.backRimR - 0.02, RIM - 0.3], [16.6, RIM - 0.17]]], rim, 20);       // its ground edge, the pale blue line round the window

  let tris = 0; group.traverse(o => { if (o.isMesh) { const q = o.geometry; tris += (q.index ? q.index.count : q.attributes.position.count) / 3; } });
  if (report) {
    report.back = { triangles: tris, meshes: group.children.length };
    if (tris > 70000 || group.children.length > 8) report.warnings.push(`back: ${tris} triangles in ${group.children.length} meshes is over its budget`);
    if (Math.max(RIM, -D.backZ) > -D.backZ + 1e-6) report.warnings.push('back: the ring stands below the glass');
  }
  return {
    group,
    dispose() {
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      for (const m of own) { if (m.alphaMap) m.alphaMap.dispose(); if (m.normalMap && m.alphaMap) m.normalMap.dispose(); m.dispose(); }
    },
  };
}
