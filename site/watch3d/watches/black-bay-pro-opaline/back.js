// Case back: solid steel, screwed in. Everything below z = 0 inside D.backR, down to D.backZ on its flat centre.
// From the case inward, as the press picture of the back shows it (mono25_8.jpg):
//   a rounded upright ring, brushed round; a ring of teeth, which the case-back tool grips; a slope brushed in circles; and
//   the flat centre, brushed in straight lines, with the lettering near its edge and a fine circle inside that.
//   A tooth is a V cut across the edge between the ring and the slope, so from behind each cut is a bright diamond.
// Engraving, clockwise seen from behind, tops towards the edge: CALIBRE MANUFACTURE, shield, TUDOR GENEVE, shield, twice.
// Nothing else is written on the back. (The press watch has its own serial number under a lug: left off, it is that one watch's.)
//
// Built facing +Z, as a dial is, inside a group turned half a turn about Y, so lettering drawn the normal way reads
// correctly from behind. Heights h below are therefore measured down from the mid-case (h = -z).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { D } from './dims.js';
import { shield } from './emblem.js';

// The back's own figures, read off mono25_8.jpg after unrolling it along its fine circle (r 11.7). Angles are
// degrees clockwise from 12 o'clock, seen from behind. A screwed back stops where it stops: these are the press watch's.
export const BACK = {
  teeth: 144,          // [R] best fit to the ring's beat over the clear three quarters of it; 142 to 146 fit nearly as well
  edgeR: 16.8,         // [R] the edge the teeth are cut across: the diamonds are widest half way...
  edgeH: 2.3,          // [E] ...and the cuts are 0.31 deep
  tuck: 0.22,          // the ring runs up into the case this far
  lineW: 0.08,         // [R] the fine circle
  textR: 12.92,        // [R] middle of the lettering
  cap: 1.05,           // [R] height of the capitals
  shieldR: 13.0,       // [R] middle of the shields
  shieldH: 1.45,       // [R] on the middle of its line
  shieldLine: 0.115,   // [R]
  grain: 28,           // [R] the centre's brushing runs along this direction
  cutDepth: 0.075,     // [E] depth of the engraving
};

// Where each letter starts and ends: both rounds of the engraving were read and averaged, so the two halves are alike.
const FROM = -90;     // the readings below run clockwise from 3 o'clock's side of the picture, a quarter turn before 12
const LETTERS = [
  ['T', 54.35, 58.4], ['U', 59.35, 64.1], ['D', 64.7, 69.15], ['O', 70.2, 74.75], ['R', 75.95, 80.25],
  ['G', 83.4, 87.85], ['E', 88.85, 93.45], ['N', 94.1, 98.85], ['E', 99.7, 104.6], ['V', 105.25, 109.6], ['E', 110.85, 115.6],
  ['C', 125.7, 130.6], ['A', 131.35, 136.35], ['L', 136.95, 141.55], ['I', 143.15, 145.6], ['B', 146.35, 151.35], ['R', 152, 157.45], ['E', 158.6, 163.6],
  ['M', 166.25, 173.25], ['A', 174.2, 179.2], ['N', 180.3, 185], ['U', 185.6, 190.5], ['F', 191.1, 195.85], ['A', 195, 200.5], ['C', 200.6, 204.6],
  ['T', 205.6, 209.6], ['U', 210, 214.85], ['R', 215.35, 220.2], ['E', 220.85, 225.2],
].map(([ch, a, b]) => [ch, a + FROM, b + FROM]);
const SHIELDS = [49.6 + FROM, 120.5 + FROM];

// ---------------------------------------------------------------------------------------------
// The capitals, drawn from the enlarged picture: slab serifs, little difference between thick and thin, upright beaks
// on the arms. A letter stands in a box `w` wide and 1 tall, +Y up. Fills overlap freely: the result is only a mask.

const S = 0.155, H = 0.1, B = 0.09;     // stem, thin stroke, slab serif
const rect = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
const slope = (x, xa, ya, xb, yb, t) => {   // a leaning stroke between two middles, `t` thick measured level
  x.beginPath(); x.moveTo(xa - t / 2, ya); x.lineTo(xa + t / 2, ya); x.lineTo(xb + t / 2, yb); x.lineTo(xb - t / 2, yb); x.closePath(); x.fill();
};
const foot = (x, x0, x1) => rect(x, x0, 0, x1, B), head = (x, x0, x1) => rect(x, x0, 1 - B, x1, 1);
/** Half an oval ring, open to the left, from the stem at x0 out to x1, between heights y0 and y1. */
function bowl(x, x0, x1, y0, y1) {
  const ry = (y1 - y0) / 2, cy = (y0 + y1) / 2, rx = Math.min(x1 - x0, ry * 1.12), cx = x1 - rx;
  x.beginPath();
  x.moveTo(x0, y1); x.lineTo(cx, y1); x.ellipse(cx, cy, rx, ry, 0, Math.PI / 2, -Math.PI / 2, true); x.lineTo(x0, y0);
  x.lineTo(x0, y0 + H); x.lineTo(cx, y0 + H); x.ellipse(cx, cy, rx - S, ry - H, 0, -Math.PI / 2, Math.PI / 2, false); x.lineTo(x0, y1 - H);
  x.closePath(); x.fill();
}
/** An oval ring from angle a0 round to a1 (anticlockwise). */
function oval(x, cx, rx, a0, a1) {
  x.beginPath();
  x.ellipse(cx, 0.5, rx, 0.52, 0, a0, a1, false); x.ellipse(cx, 0.5, rx - S, 0.52 - H, 0, a1, a0, true);
  x.closePath(); x.fill();
}
const armed = (x, w) => { rect(x, 0.2, 0, 0.2 + S, 1); head(x, 0, w); rect(x, w - B, 0.73, w, 1); rect(x, 0.3, 0.46, 0.62, 0.55); rect(x, 0.58, 0.34, 0.67, 0.67); };

const GLYPH = {
  A: [1.2, x => { slope(x, 0.22, 0, 0.56, 1, H * 1.15); slope(x, 0.96, 0, 0.6, 1, S * 1.1); rect(x, 0.32, 0.3, 0.86, 0.39); foot(x, 0, 0.44); foot(x, 0.7, 1.2); }],
  B: [1.03, x => { rect(x, 0.19, 0, 0.19 + S, 1); foot(x, 0, 0.5); head(x, 0, 0.5); bowl(x, 0.3, 0.95, 0.5 - H / 2, 1); bowl(x, 0.3, 1.03, 0, 0.5 + H / 2); }],
  C: [0.97, x => { oval(x, 0.52, 0.52, 48 * DEG, 318 * DEG); rect(x, 0.86, 0.64, 0.95, 1); }],
  D: [1.1, x => { rect(x, 0.19, 0, 0.19 + S, 1); foot(x, 0, 0.5); head(x, 0, 0.5); bowl(x, 0.3, 1.1, 0, 1); }],
  E: [1.01, x => { armed(x, 0.98); foot(x, 0, 1.01); rect(x, 1.01 - B, 0, 1.01, 0.3); }],
  F: [0.96, x => { armed(x, 0.96); foot(x, 0, 0.56); }],
  G: [1.12, x => { oval(x, 0.52, 0.52, 48 * DEG, 336 * DEG); rect(x, 0.86, 0.64, 0.95, 1); rect(x, 0.86, 0.16, 0.86 + S, 0.4); rect(x, 0.72, 0.34, 1.12, 0.34 + B); }],
  I: [0.54, x => { rect(x, 0.27 - S / 2, 0, 0.27 + S / 2, 1); foot(x, 0, 0.54); head(x, 0, 0.54); }],
  L: [1.02, x => { rect(x, 0.2, 0, 0.2 + S, 1); head(x, 0.02, 0.54); foot(x, 0, 1.02); rect(x, 1.02 - B, 0, 1.02, 0.32); }],
  M: [1.41, x => { rect(x, 0.19, 0, 0.19 + H, 1); rect(x, 1.08, 0, 1.08 + S, 1); slope(x, 0.25, 1, 0.68, 0, S * 1.15); slope(x, 0.7, 0, 1.1, 1, H * 1.1); foot(x, 0, 0.47); foot(x, 0.9, 1.41); head(x, 0.05, 0.3); head(x, 1.08, 1.36); }],
  N: [1.15, x => { rect(x, 0.19, 0, 0.19 + H, 1); rect(x, 0.92, 0, 0.92 + H, 1); slope(x, 0.23, 1, 0.94, 0, S * 1.2); foot(x, 0, 0.47); head(x, 0, 0.3); head(x, 0.7, 1.15); }],
  O: [1.15, x => { x.beginPath(); x.ellipse(0.575, 0.5, 0.575, 0.52, 0, 0, TAU); x.closePath(); x.ellipse(0.575, 0.5, 0.575 - S, 0.52 - H, 0, 0, TAU); x.closePath(); x.fill('evenodd'); }],
  R: [1.16, x => { rect(x, 0.19, 0, 0.19 + S, 1); foot(x, 0, 0.53); head(x, 0, 0.5); bowl(x, 0.3, 0.98, 0.45, 1); slope(x, 0.62, 0.5, 0.93, 0, S * 1.15); foot(x, 0.86, 1.16); }],
  T: [0.98, x => { rect(x, 0.49 - S / 2, 0, 0.49 + S / 2, 1); head(x, 0, 0.98); rect(x, 0, 0.72, B, 1); rect(x, 0.98 - B, 0.72, 0.98, 1); foot(x, 0.2, 0.78); }],
  U: [1.1, x => {
    rect(x, 0.15, 0.4, 0.15 + S, 1); rect(x, 0.93 - H, 0.4, 0.93, 1); head(x, 0, 0.45); head(x, 0.65, 1.1);
    x.beginPath(); x.ellipse(0.54, 0.41, 0.39, 0.43, 0, Math.PI, TAU, false); x.ellipse(0.54 + (S - H) / 2, 0.41, 0.39 - (S + H) / 2, 0.43 - H, 0, TAU, Math.PI, true); x.closePath(); x.fill();
  }],
  V: [1.15, x => { slope(x, 0.23, 1, 0.58, 0, S * 1.1); slope(x, 0.93, 1, 0.61, 0, H * 1.15); head(x, 0, 0.47); head(x, 0.7, 1.15); }],
};

/** The shield as it is engraved: emblem.js's outline as a line, its top edge drawn down into two scoops as in the
 *  picture, with the bar and the short upright that divide it. */
function engraveShield(x, h) {
  const p = shield(h), n = p.length;
  const i = p.findIndex((q, k) => Math.abs(q[1] - h / 2) < 1e-6 && Math.abs(p[(k + 1) % n][1] - h / 2) < 1e-6);
  const a = p[i], b = p[(i + 1) % n], bar = 0.1 * h;
  x.beginPath();
  for (let k = 0; k <= n; k++) { const q = p[(i + 1 + k) % n]; if (k) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); if (k === n - 1) break; }
  for (let k = 1; k < 24; k++) { const t = k / 24, u = (2 * t) % 1; x.lineTo(a[0] + (b[0] - a[0]) * t, h / 2 - 0.11 * h * 4 * u * (1 - u)); }
  x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(-0.335 * h, bar); x.lineTo(0.335 * h, bar); x.moveTo(0, bar); x.lineTo(0, h / 2); x.stroke();
}

// ---------------------------------------------------------------------------------------------
// The flat centre's two maps. The engraving is drawn as a mask, its edges softened into sloping walls, and baked
// with the kit's own brushing into a colour map and a normal map. The engraving is the same after half a turn, so the
// maps hold half the disc, cut along the grain, and both halves use them: twice the pixels a millimetre.

async function centreMaps(M, renderer) {
  const W = Math.min(4096, renderer.capabilities.maxTextureSize), T = W / 2, n = W * T;
  const k = W / (2 * (D.backLandR + 0.1)), margin = 0.14;       // pixels a millimetre; how far the maps run past the cut
  const [colPic, nrmPic, inkedPic] = await kept('black-bay-pro-opaline', 'back', [W], () => {
    const sg = Math.sin(BACK.grain * DEG), cg = Math.cos(BACK.grain * DEG);

    const c = document.createElement('canvas');
    c.width = W; c.height = T;
    const x = c.getContext('2d', { willReadFrequently: true });   // in software: large fills can come out blank on a card
    // Millimetres on the back (x right, y up, seen from behind) to pixels: u along the grain, v across it, row 0 lowest.
    x.setTransform(k * sg, -k * cg, k * cg, k * sg, W / 2, k * margin);
    x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = 'round';
    x.lineWidth = BACK.lineW; x.beginPath(); x.arc(0, 0, D.backInnerR, 0, TAU); x.stroke();
    const at = (deg, r, draw) => { x.save(); x.rotate(-deg * DEG); x.translate(0, r); draw(); x.restore(); };
    for (const turn of [0, 180]) {
      for (const [ch, a0, a1] of LETTERS) at((a0 + a1) / 2 + turn, BACK.textR, () => {
        const [w, draw] = GLYPH[ch];
        x.scale((a1 - a0) * DEG * BACK.textR / w, BACK.cap); x.translate(-w / 2, -0.5); draw(x);
      });
      x.lineWidth = BACK.shieldLine;
      for (const deg of SHIELDS) at(deg + turn, BACK.shieldR, () => engraveShield(x, BACK.shieldH));
    }

    // Two passes of a box blur each way, then eased: 0 on the surface, 1 on a cut's floor.
    const px = x.getImageData(0, 0, W, T).data, R = Math.max(1, Math.round(0.016 * k));
    let a = new Float32Array(n), b = new Float32Array(n), inked = 0;
    for (let i = 0; i < n; i++) { a[i] = px[i * 4] / 255; inked += a[i]; }
    const blur = (from, to, lines, len, line, step) => {
      for (let l = 0; l < lines; l++) {
        const o = l * line, get = i => from[o + Math.min(len - 1, Math.max(0, i)) * step];
        let sum = 0;
        for (let i = -R; i <= R; i++) sum += get(i);
        for (let i = 0; i < len; i++) { to[o + i * step] = sum / (2 * R + 1); sum += get(i + R + 1) - get(i - R); }
      }
    };
    for (let pass = 0; pass < 2; pass++) { blur(a, b, T, W, W, 1); blur(b, a, W, T, 1, W); }
    for (let i = 0; i < n; i++) a[i] = a[i] * a[i] * (3 - 2 * a[i]);

    // The kit's brushing, read at the kit's own scale (the textures' repeat over BRUSH_TILE mm), U along the grain.
    const bn = M.brushN.image, bc = M.brushC.image.data, bs = bn.width, along = M.brushN.repeat.x * bs / (BRUSH_TILE * k), across = M.brushN.repeat.y * bs / (BRUSH_TILE * k), strength = M.satin.normalScale.x;
    const nrm = new Uint8Array(n * 4), col = new Uint8Array(n * 4), cut = BACK.cutDepth * k / 2;
    for (let j = 0; j < T; j++) {
      const ty = j * across, j0 = (ty | 0) % bs, j1 = (j0 + 1) % bs, fy = ty % 1, up = Math.min(T - 1, j + 1) * W, dn = Math.max(0, j - 1) * W;
      for (let i = 0; i < W; i++) {
        const tx = i * along, i0 = (tx | 0) % bs, i1 = (i0 + 1) % bs, fx = tx % 1, o = j * W + i, q = o * 4;
        const p0 = (j0 * bs + i0) * 4, p1 = (j0 * bs + i1) * 4, p2 = (j1 * bs + i0) * 4, p3 = (j1 * bs + i1) * 4;
        const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
        const mix = (d, e) => d[p0 + e] * w0 + d[p1 + e] * w1 + d[p2 + e] * w2 + d[p3 + e] * w3;
        const m = a[o], fade = strength * (1 - 0.7 * m) / (mix(bn.data, 2) / 127.5 - 1);     // a cut's floor is not brushed
        const sx = (mix(bn.data, 0) / 127.5 - 1) * fade + cut * (a[i < W - 1 ? o + 1 : o] - a[i > 0 ? o - 1 : o]);
        const sy = (mix(bn.data, 1) / 127.5 - 1) * fade + cut * (a[up + i] - a[dn + i]);
        const l = Math.hypot(sx, sy, 1);
        nrm[q] = (sx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (sy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (1 / l * 0.5 + 0.5) * 255;
        col[q] = col[q + 1] = col[q + 2] = Math.min(255, mix(bc, 0) * (1 + 0.6 * m * (1 - m) - 0.24 * m * m));   // light edge, dark floor
        nrm[q + 3] = col[q + 3] = 255;
      }
    }
    return [{ data: col, width: W, height: T }, { data: nrm, width: W, height: T }, { data: new Float32Array([inked / n]), width: 1, height: 1 }];
  });
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, T, THREE.RGBAFormat);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  const uv = (u, v) => [0.5 + u * k / W, (v + margin) * k / T];   // u along the grain, v across it, mm
  return { map: tex(colPic.data, true), normalMap: tex(nrmPic.data, false), uv, k, size: [W, T], inked: inkedPic.data[0] };
}

// ---------------------------------------------------------------------------------------------

/** Loose triangles with their own flat normals (turned to face +h or outward) and a grey for each corner. */
function facets() {
  const pos = [], nor = [], uvs = [], col = [];
  const tri = (a, b, c) => {   // corners [x, y, h, grey], anticlockwise seen from outside
    const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m);
    // the brushing runs round the ring: U is the angle, V the height and radius together
    const mid = Math.atan2(a[1] + b[1] + c[1], a[0] + b[0] + c[0]);
    for (const p of [a, b, c]) {
      pos.push(p[0], p[1], p[2]); nor.push(m[0] / l, m[1] / l, m[2] / l); col.push(p[3], p[3], p[3]);
      const d = Math.atan2(p[1], p[0]) - mid;
      uvs.push((mid + Math.atan2(Math.sin(d), Math.cos(d))) * BACK.edgeR / BRUSH_TILE, (Math.hypot(p[0], p[1]) - p[2]) / BRUSH_TILE);
    }
  };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  };
  return { tri, geo };
}

/** The flat centre: two halves that share the maps. */
function centreGeo(maps, top) {
  const N = 128, g = Math.PI / 2 - BACK.grain * DEG, cg = Math.cos(g), sg = Math.sin(g), pos = [], nor = [], uv = [], idx = [];
  for (const sign of [1, -1]) {
    const base = pos.length / 3;
    const put = (x, y) => { pos.push(x, y, top); nor.push(0, 0, 1); uv.push(...maps.uv(sign * (x * cg + y * sg), sign * (y * cg - x * sg))); };
    put(0, 0);
    for (let i = 0; i <= N; i++) { const a = g + Math.PI * (i / N + (sign < 0 ? 1 : 0)); put(D.backLandR * Math.cos(a), D.backLandR * Math.sin(a)); }
    for (let i = 1; i <= N; i++) idx.push(base, base + i, base + i + 1);
  }
  const plate = new THREE.BufferGeometry();
  plate.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  plate.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  plate.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  plate.setIndex(idx);
  return plate;
}

/** The ring of teeth. cuts: two facets each, from a point on the ring's side to a point on the slope; lands: the steel left between. */
function teethGeo() {
  const N = BACK.teeth, cuts = facets(), lands = facets();
  const P = (r, i, h, grey) => [r * Math.cos(Math.PI * i / N), r * Math.sin(Math.PI * i / N), h, grey];
  for (let i = 0; i < 2 * N; i += 2) {
    const o = P(D.toothR, i, -D.toothZ, 0.5), q = P(D.toothR1, i, -D.toothZ1, 0.6), e0 = P(BACK.edgeR, i - 1, BACK.edgeH, 1), e1 = P(BACK.edgeR, i + 1, BACK.edgeH, 1);
    cuts.tri(o, e1, q); cuts.tri(o, q, e0);
    const o2 = P(D.toothR, i + 2, -D.toothZ, 0.7), q2 = P(D.toothR1, i + 2, -D.toothZ1, 1), g = P(BACK.edgeR, i + 1, BACK.edgeH, 0.9);
    lands.tri(P(D.toothR, i, -D.toothZ, 0.7), o2, g); lands.tri(P(D.toothR1, i, -D.toothZ1, 1), g, q2);
  }
  return { cuts: cuts.geo(), lands: lands.geo() };
}

export async function buildBack({ M, F, renderer, report }) {
  const group = new THREE.Group(), face = new THREE.Group();
  face.name = 'case back, facing the wrist';
  face.rotation.y = Math.PI;
  group.add(face);
  const top = -D.backZ, edge = D.backR, h0 = -D.backStepZ, h1 = -D.backRingZ;

  const maps = await centreMaps(M, renderer), plate = M.satin.clone();
  plate.name = 'case back centre';
  plate.map = maps.map; plate.normalMap = maps.normalMap;
  plate.normalScale = new THREE.Vector2(1, 1);                   // the satin's own strength is baked into the map

  // Profiles run [r, h] from the wall inward, so that they face out and down, towards the wrist.
  const round = [], arcN = 8;
  for (let i = 0; i <= arcN; i++) { const a = i / arcN * Math.PI / 2; round.push([edge - 0.5 + 0.5 * Math.cos(a), h1 - 0.45 + 0.45 * Math.sin(a)]); }
  const ring = lathe([[[edge, -BACK.tuck], [edge, h0], ...round], [round[arcN], [D.toothR, -D.toothZ]]], { segs: 256, shade: (r) => (r > D.toothR + 0.15 ? 1 : 0.5) });
  const slope = [], sag = 0.05;                                  // [E] the slope is a little hollow: its light runs across it
  for (let i = 0; i <= 5; i++) { const t = i / 5; slope.push([D.toothR1 + (D.backLandR - D.toothR1) * t, -D.toothZ1 + (top - sag + D.toothZ1) * t]); }
  const teeth = teethGeo();
  let triangles = 0;
  for (const [name, geo, mat] of [
    ['outer ring', ring, M.brushedAO], ['slope', lathe([slope, [[D.backLandR, top - sag], [D.backLandR - 0.03, top]]], { segs: 256 }), M.satin],
    ['teeth', teeth.cuts, F.steelAO], ['between the teeth', teeth.lands, M.brushedAO], ['engraved centre', centreGeo(maps, top), plate],
  ]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = `case back, ${name}`;
    m.receiveShadow = true;                                      // it throws no shadow that can be seen, so it casts none
    face.add(m);
    triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  }

  report.back = { teeth: BACK.teeth, triangles, map: maps.size, pixelsPerMm: +maps.k.toFixed(1), inked: +maps.inked.toFixed(4) };
  const need = (ok, text) => { if (!ok) report.warnings.push(`back: ${text}`); };
  need(maps.k >= 100, `the engraving has only ${maps.k.toFixed(0)} pixels a millimetre`);
  need(maps.inked > 0.02 && maps.inked < 0.12, `the engraving covers ${(maps.inked * 100).toFixed(1)} % of its map, so it was not drawn as planned`);
  need(D.backInnerR < BACK.textR - BACK.cap / 2 && BACK.shieldR + BACK.shieldH / 2 < D.backLandR, 'the lettering does not fit between the fine circle and the slope');
  need(D.toothR1 < BACK.edgeR && BACK.edgeR < D.toothR && D.toothR < edge - 0.5, 'the rings are out of order');
  need(-D.toothZ < BACK.edgeH && BACK.edgeH < -D.toothZ1 && -D.toothZ1 < top - sag, 'the steps are out of order');
  return { group };
}
