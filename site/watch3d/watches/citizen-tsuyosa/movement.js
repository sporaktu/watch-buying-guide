// Citizen's calibre 8210 as the back sapphire shows it: the gilt rotor with its sunk lettering, the brushed gilt train bridge with its
// jewels, the balance bridge with the regulator, the gilt balance swinging under it, and the grained grey main plate.
//
// Where everything lies: movement-parts.js, traced on the press pictures. This file gives the outlines heights, edges and finishes.
// Built facing +Z in a group turned half a turn about Y: x is right and y up as seen from behind, h = -z. The fixed parts stand in a
// group of their own turned by MOUNT. Heights: the rotor, the three levels of the train bridge and the main plate are Miyota's drawing
// of the 8215 [M], a sister calibre; the others are estimates that keep the order the tilted picture (1260_1) shows.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, polyArea, insetPoly, roundPoly, rng, merge } from '../../kit/geo.js';
import { makeFinishes, plate, gearOutline, jewel, screw, centred, hairspring, beat, rotorSwing, ringPts } from '../../kit/finishes.js';
import { D } from './dims.js';
import { NAME } from './logo.js';
import * as P from './movement-parts.js';

// MOUNT: how the calibre sits in the case. On the watches photographed (tbz_4, abtw_8) the balance stands 239 degrees clockwise from the
// crown, seen from behind, and Miyota's drawing gives 239.7 from the stem. The maker's own back picture has it at about 120: that
// picture is a composite, used here for shapes and finish only, never for this angle.
const MOUNT = -(360 - D.crownA - P.STEM) * DEG;
// REST: where the weight's middle stands in still pictures, degrees clockwise from 12 seen from behind. Upper left, so that only ground the
// photographs show lies open. Live, the rotor hangs straight down instead, and only then does its lettering stand upright, as on the real one.
const REST = 305, HEAVY = -Math.PI / 2;
const AMPLITUDE = 4.4;                           // [E] the balance's swing either way, radians

// heights toward the glass
const H_TOP = D.movT - D.movTop;                 // the rotor's face
const H_SHEET = H_TOP - 0.3;                     // [M] its underside
const H_PLATEAU = H_TOP - 0.63, H_RING = H_TOP - 1.0, H_RIM = H_RING - 0.2;   // [M], [M], [R] the step's wall on 1260_1
const H_COCK = H_TOP - 0.82, H_FOOT = H_COCK - 0.12, H_REG = H_TOP - 0.44;     // [E]
const H_UNDER = H_TOP - 1.18;                    // [E] the bridges' undersides
const H_WHEEL = H_TOP - 1.25, H_BALANCE = H_TOP - 1.62, H_PALLET = H_TOP - 2.2;   // [E] in the order the pictures show them overlap
const H_PLATE = H_TOP - 1.95;                    // [M] the main plate's back face
const H_LOW = H_PLATE - 0.22;                    // [E] the plate's lower level, between its pads
const H_STEEL = H_TOP - 2.85, H_FLOOR = H_TOP - 3.2, H_BACK = H_TOP - 4.3;      // [E] the well under the balance, the plain plate behind all
const WALL_R = D.backGlassR + 0.08;              // the wall that closes the gap between movement and back ring

// Gilt: warm brass gold. abtw_8 in daylight reads #e5cf9e on the rotor and #b89c63 on the bridge, 1260_1 #ddb884 and #c59f6e.
const GILT = { rotor: 0xe5c892, bridge: 0xd9b87c, brushed: 0xf3d190, edge: 0xf0cf92, wheel: 0xf0cd8a, dark: 0x7e6a49 };
const GREY = { plate: 0x96928e, steel: 0xb4b3b5, reg: 0xa19ea0, disc: 0xa9a3a1 };

const ccw = (l) => (polyArea(l) < 0 ? l.slice().reverse() : l);
/** The traced points joined by a curve that passes through them; a point where the line turns by more than 38 degrees stays a corner. */
function smooth(l, closed = false) {
  const n = l.length, q = (i) => l[(i + n) % n], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (v) => Math.hypot(v[0], v[1]) || 1e-9, unit = (v) => { const d = len(v); return [v[0] / d, v[1] / d]; };
  const tan = l.map((p, i) => {
    if (!closed && (i === 0 || i === n - 1)) return null;
    const a = sub(p, q(i - 1)), b = sub(q(i + 1), p), u = unit(a), v = unit(b);
    if (u[0] * v[0] + u[1] * v[1] < Math.cos(38 * DEG)) return null;
    const k = len(a) / len(b);
    return k > 2.5 ? u : k < 0.4 ? v : unit([u[0] + v[0], u[1] + v[1]]);
  }), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = l[i], b = q(i + 1), d = sub(b, a), t0 = tan[i], t1 = tan[(i + 1) % n], L = len(d), s = t0 || t1 ? 5 : 1, m0 = t0 ? [t0[0] * L, t0[1] * L] : d, m1 = t1 ? [t1[0] * L, t1[1] * L] : d;
    for (let j = 0; j < s; j++) { const t = j / s, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t]; out.push([0, 1].map(k => h[0] * a[k] + h[1] * m0[k] + h[2] * b[k] + h[3] * m1[k])); }
  }
  if (!closed) out.push(l[n - 1]);
  return out;
}
const at = (p, r, a) => [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)];
const circle = (p, r, n = 40) => ringPts(r, n, p[0], p[1]);
const rounded = (l, r = 0.08, n = 3) => roundPoly(ccw(l), r, n);
const steps = (r, a) => Math.max(2, Math.ceil(Math.abs(a) * Math.sqrt(r) / 0.09));
const arcOf = (p, r, a0, a1) => { const n = steps(r, a1 - a0); return Array.from({ length: n + 1 }, (_, i) => at(p, r, a0 + (a1 - a0) * i / n)); };
/** Where a circle of radius rho about the middle meets the hole: the angles before and after it, going up. */
const meets = (hole, rho) => {
  const c = Math.hypot(...hole.at), a = Math.atan2(hole.at[1], hole.at[0]), k = Math.acos((rho * rho + c * c - hole.R ** 2) / (2 * rho * c));
  return [a - k, a + k];
};
/** An arc about the middle from a0 to a1, going round each hole that lies across it: `inside`, on the side of the middle. */
function arcPast(rho, a0, a1, holes, inside) {
  const dir = Math.sign(a1 - a0), out = [];
  const list = holes.map(h => ({ h, m: meets(h, rho) })).map(o => ({ ...o, m: dir > 0 ? o.m : [o.m[1], o.m[0]] })).map(o => {
    let s = 0; while ((o.m[0] + s - a0) * dir < 0) s += TAU * dir; while ((o.m[0] + s - a0) * dir > TAU) s -= TAU * dir;
    return { h: o.h, m: [o.m[0] + s, o.m[1] + s] };
  }).filter(o => (o.m[0] - a1) * dir < 0).sort((p, q) => (p.m[0] - q.m[0]) * dir);
  let from = a0;
  for (const { h, m } of list) {
    out.push(...arcOf([0, 0], rho, from, m[0]));
    const p = at([0, 0], rho, m[0]), q = at([0, 0], rho, m[1]), s = Math.atan2(p[1] - h.at[1], p[0] - h.at[0]);
    let e = Math.atan2(q[1] - h.at[1], q[0] - h.at[0]);
    const way = inside ? -dir : dir;       // the way round the hole that keeps to the side asked for
    while ((e - s) * way < 0) e += TAU * way; while ((e - s) * way > TAU) e -= TAU * way;
    out.push(...arcOf(h.at, h.R, s, e).slice(1, -1));
    from = m[1];
  }
  out.push(...arcOf([0, 0], rho, from, a1));
  return out;
}

const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count;
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'color', 'finCentre'].includes(k)) o.deleteAttribute(k);
  return o;
};
/** Vertex colours as shade: how much of the room a point sees, by how deep it lies between the bridges. */
const depth = (z) => Math.max(0.2, Math.min(1, z > H_FOOT - 0.05 ? 1 : 1 + (z - H_FOOT) * 0.34));
function shade(g, f) {
  const o = loose(g), p = o.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = typeof f === 'number' ? f : f(p.getZ(i), p.getX(i), p.getY(i)); for (let k = 0; k < 3; k++) c[i * 3 + k] = v.length ? v[k] : v; }
  o.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return o;
}
/** A flat face at height z, a loop with holes, facing the glass. uv in mm. */
function face(outline, z, holes = []) {
  const v = [ccw(outline), ...holes].map(l => l.map(p => new THREE.Vector2(p[0], p[1]))), all = v.flat(), p = [], n = [], u = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const A = all[a], B = all[b], C = all[c], up = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) > 0;
    for (const q of up ? [A, B, C] : [A, C, B]) { p.push(q.x, q.y, z); n.push(0, 0, 1); u.push(q.x, q.y); }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, l, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, s));
  return g;
}
/** A turned part about p: profile [[radius, z], ...] from the middle outward, faces up and out. uv in mm. */
function turned(p, profile, segs = 40) {
  const g = new THREE.LatheGeometry(profile.map(q => new THREE.Vector2(q[0], q[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(p[0], p[1], 0);
  const a = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i), a.getY(i));
  return g;
}
/** Soft shade lying on a face beside an edge that stands over it: black, fading out over w mm from the loop. */
function halo(loop, z, w, dark, closed = true) {
  const l = ccw(loop), n = l.length, p = [], c = [];
  const nor = l.map((q, i) => { const a = l[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = l[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, (a[0] - b[0]) / d]; });
  const rows = [[-0.12, dark], [0, dark], [0.35 * w, dark * 0.5], [w, 0]];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 3; k++) {
    const j = (i + 1) % n, put = (q, r) => { p.push(l[q][0] + nor[q][0] * r[0], l[q][1] + nor[q][1] * r[0], z); c.push(0, 0, 0, r[1]); };
    put(i, rows[k]); put(i, rows[k + 1]); put(j, rows[k + 1]); put(i, rows[k]); put(j, rows[k + 1]); put(j, rows[k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  return g;
}

/** Blasted grain, tiling over 4 mm: a normal map of fine soft noise, and the same grain as a faint speckle of light and dark. */
function grainMaps({ size = 512, fine: kf = 1, soft: ks = 0.22, lean = 1.9, mid = 240, gain = 70, tile = 4 } = {}) {
  const rnd = rng(8210), w = (i) => (i + size) % size, noise = (n) => new Float32Array(n * n).map(() => rnd() - 0.5);
  const fine = noise(size), n = size / 8, wide = noise(n), h = new Float32Array(size * size), d = new Uint8Array(size * size * 4), c = new Uint8Array(size * size * 4);
  const soft = (x, y) => { const X = x / 8, Y = y / 8, i = Math.floor(X), j = Math.floor(Y), e = (t) => t * t * (3 - 2 * t), f = e(X - i), g = e(Y - j), q = (a, b) => wide[(b % n) * n + a % n]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let v = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) v += fine[w(y + j) * size + w(x + i)] * (2 - Math.abs(i)) * (2 - Math.abs(j)); h[y * size + x] = v / 16 * kf + soft(x, y) * ks; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const gx = (h[y * size + w(x + 1)] - h[y * size + w(x - 1)]) * lean, gy = (h[w(y + 1) * size + x] - h[w(y - 1) * size + x]) * lean, l = Math.hypot(gx, gy, 1), k = (y * size + x) * 4;
    d[k] = 127.5 - 127.5 * gx / l; d[k + 1] = 127.5 - 127.5 * gy / l; d[k + 2] = 127.5 + 127.5 / l; d[k + 3] = 255;
    c.fill(Math.min(255, mid + gain * h[y * size + x]), k, k + 3); c[k + 3] = 255;
  }
  return [d, c].map(a => {
    const t = new THREE.DataTexture(a, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  });
}

/**
 * The rotor's face: the lettering is pressed into it, its floor grained like the rest, so only the walls draw the letters. Two maps from
 * one drawing of the depth: the slopes (with the grain) and a colour that darkens on the walls, which see little light.
 */
const FACE = { x0: -11.5, x1: 11.5, y0: -11.5, y1: 2.7, w: 2048, deep: 0.05, wall: 0.05 };
function rotorMaps() {
  const { x0, x1, y0, y1, w } = FACE, k = w / (x1 - x0), h = Math.round((y1 - y0) * k), c = document.createElement('canvas'), T = P.ROTOR;
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, -x0 * k, y1 * k);
  x.fillStyle = '#fff'; x.fillRect(x0, y0, x1 - x0, y1 - y0);
  x.lineCap = 'square'; x.lineJoin = 'miter'; x.miterLimit = 2.5;
  // each letter is drawn four times, narrower and deeper each time: that is its sloping wall
  for (let s = 0; s < 4; s++) {
    const wide = FACE.wall * 2 * (1 - s / 3) - FACE.wall, g = Math.round(255 * (1 - (s + 1) / 4));
    x.fillStyle = x.strokeStyle = `rgb(${g},${g},${g})`;
    const letter = (ch, cap, t) => { const G = P.GLYPHS[ch]; x.save(); x.scale(cap, cap); x.lineWidth = Math.max(0.02, (t + wide) / cap); x.beginPath(); G.draw(x, t / 2 / cap); x.stroke(); x.restore(); };
    for (const l of T.lines) {
      const g2 = [...l.text], sum = g2.reduce((a, ch) => a + (ch === ' ' ? 0.36 : P.GLYPHS[ch].w) * l.cap, 0), gap = (l.w - sum) / (g2.length - 1);
      let px = -l.w / 2;
      for (const ch of g2) { if (ch !== ' ') { x.save(); x.translate(px, l.y); letter(ch, l.cap, l.t); x.restore(); } px += (ch === ' ' ? 0.36 : P.GLYPHS[ch].w) * l.cap + gap; }
    }
    for (const l of T.arcs) [...l.text].forEach((ch, i, all) => {
      // even gaps between the letters, the first and last middles where they were read
      const W = (c) => P.GLYPHS[c].w, run = (n) => all.slice(0, n + 1).reduce((a, c, j) => a + (j ? (W(c) + W(all[j - 1])) / 2 * l.cap : 0), 0), end = all.length - 1, gap = ((l.a1 - l.a0) * DEG * l.r - run(end)) / end;
      const a = l.a0 * DEG + (run(i) + gap * i) / l.r;
      x.save(); x.rotate(a + Math.PI / 2); x.translate(-P.GLYPHS[ch].w * l.cap / 2, -l.r - l.cap / 2); letter(ch, l.cap, l.t); x.restore();
    });
    x.save(); x.translate(0, T.name.y); x.scale(T.name.cap, T.name.cap); x.beginPath();
    for (const l of NAME) { l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); }
    if (s < 3) { x.lineWidth = 2 * FACE.wall * (1 - s / 3) / T.name.cap; x.stroke(); }      // the name is an outline already: its wall lies outside it
    x.fill(); x.restore();
    // the arrow is a groove along its own outline, and a fine ring is turned round the screw
    x.beginPath(); smooth(T.arrow, true).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.lineWidth = 0.13 + wide; x.stroke();
    if (s < 2) { x.beginPath(); x.arc(0, 0, T.circle, 0, TAU); x.lineWidth = 0.05; x.stroke(); }
  }
  const src = x.getImageData(0, 0, w, h).data, H = new Float32Array(w * h), rnd = rng(12), N = new Uint8Array(w * h * 4), C = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[(h - 1 - j) * w + i] = src[(j * w + i) * 4] / 255 * FACE.deep;    // rows from the bottom up
  const n0 = new Float32Array(w * h).map(() => rnd() - 0.5), noise = (i, j) => n0[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  const soft = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) soft[j * w + i] = (noise(i, j) * 2 + noise(i + 1, j) + noise(i - 1, j) + noise(i, j + 1) + noise(i, j - 1)) / 6 + (noise(i >> 2, (j >> 2) + 40) + noise((i + 2) >> 2, (j + 2 >> 2) + 40)) * 0.16;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = j * w + i, e = i < w - 1 ? 1 : 0, f = i > 0 ? 1 : 0, u = j < h - 1 ? w : 0, d = j > 0 ? w : 0;
    const sx = (H[q + e] - H[q - f]) * k / 2, sy = (H[q + u] - H[q - d]) * k / 2, wall = Math.min(1, Math.hypot(sx, sy));
    const gx = sx + (soft[q + e] - soft[q - f]) * 0.34, gy = sy + (soft[q + u] - soft[q - d]) * 0.34, l = Math.hypot(gx, gy, 1);
    N[q * 4] = 127.5 - 127.5 * gx / l; N[q * 4 + 1] = 127.5 - 127.5 * gy / l; N[q * 4 + 2] = 127.5 + 127.5 / l; N[q * 4 + 3] = 255;
    const v = 1 - 0.52 * wall - 0.05 * (soft[q] + 0.2);
    C[q * 4] = 255 * Math.min(1, v + 0.05 * wall); C[q * 4 + 1] = 255 * Math.min(1, v - 0.03 * wall); C[q * 4 + 2] = 255 * Math.min(1, v - 0.12 * wall); C[q * 4 + 3] = 255;
  }
  const tex = (d, srgb) => {
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1 / (x1 - x0), 1 / (y1 - y0)); t.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0));
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  };
  return { normal: tex(N), colour: tex(C, true) };
}

export async function buildMovement({ M, F, frozen = false, report = {} }) {
  report.warnings = report.warnings || [];
  const group = new THREE.Group(), mv = new THREE.Group(), fixed = new THREE.Group();
  mv.name = 'calibre 8210'; mv.rotation.y = Math.PI; group.add(mv);
  fixed.name = 'movement-fixed'; fixed.rotation.z = MOUNT; mv.add(fixed);
  const K = makeFinishes(M), [grain, speck] = grainMaps(), [cast, pits] = grainMaps({ fine: 1.7, soft: 0.8, lean: 1.9, mid: 205, gain: 185, tile: 2.4 }), maps = rotorMaps();

  // ---- the finishes. All metal here carries the watch's own room (finish.js), so that none of it goes black. A kit finish is written into
  // the shader, which three's clone() leaves behind: it is handed over by name.
  const roomy = (m, level, bars, key) => { m.userData.room = [level, bars, key]; const c = F.steelClone(m, { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey, defines: { ...m.defines }, vertexColors: true }); m.dispose(); return c; };
  const metal = (from, color, roughness, more = {}) => { const m = F.steelClone(from, { roughness, vertexColors: true, ...more }); m.color.setHex(color); return m; };
  const lit = F.steelClone(F.satin); lit.userData.room = [0.62, 0.3, 'gilt frost'];      // gilt takes more of the room than steel: it is pale in every picture
  const frost = (from, color, roughness, lean) => metal(from, color, roughness, { map: speck, normalMap: grain, normalScale: new THREE.Vector2(lean, lean) });
  // the stones: dark plum with a paler ring round the pivot's well, as tbz_5 shows them, never bright red
  const stone = (color, glow, k) => { const m = K.ruby.clone(); m.color.setHex(color); m.emissive.setHex(glow); m.emissiveIntensity = k; return m; };
  const mat = {
    brushed: roomy(K.brushed({ color: GILT.brushed, angle: 90 * DEG, fine: 0.0055, relief: 0.13, tone: 0.17, roughness: 0.36, anisotropy: 0.6 }), 0.62, 0.3, 'gilt'),
    frost: frost(lit, GILT.bridge, 0.44, 0.7),
    edge: metal(F.polished, GILT.edge, 0.2),
    ledge: roomy(K.grain({ color: GILT.edge, ownCentre: true, fine: 0.06, roughness: 0.32 }), 0.55, 0.4, 'gilt'),
    wheel: metal(F.satin, GILT.wheel, 0.26),
    deep: metal(F.satin, GILT.dark, 0.42),
    plate: metal(F.satin, GREY.plate, 0.5, { map: pits, normalMap: cast, normalScale: new THREE.Vector2(1, 1) }),      // a rough casting
    dome: metal(F.polished, 0xd4d8de, 0.34),      // rough enough to run the case's many lamps into one light
    steel: metal(F.satin, GREY.steel, 0.3),
    bright: metal(F.polished, 0xd6d6d8, 0.14),
    reg: metal(F.satin, GREY.reg, 0.3),
    rough: metal(F.satin, GREY.plate, 0.5),       // the casting's walls, without the grain
    disc: roomy(K.grain({ color: GREY.disc, ownCentre: true, fine: 0.05, roughness: 0.34 }), 0.5, 0.4, 'gilt'),
    slot: metal(F.satin, 0x8b8a8b, 0.45),
    ruby: stone(0x32162a, 0x40203a, 0.4), rubyPale: stone(0x5a3050, 0x744a68, 0.5), violet: stone(0x684872, 0x90709a, 0.55),
    shadow: F.shadow,
    halo: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }),
  };
  const bag = {};
  const middle = (g, p) => { if (!p) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); p = [c.x, c.y]; } return centred(g, p); };
  const add = (key, g, s = depth, p = null) => { const o = shade(g, s); (bag[key] ||= []).push(key === 'ledge' || key === 'disc' ? middle(o, p) : o); };
  const lay = (key, part, s = depth, edge = 'edge') => { add(key, part.top, s); add(edge, part.edge, s); };
  // the wall of a bridge darkens as it goes down
  const wall = (top, low = 0.42) => (z) => (z > top - 0.08 ? 1 : 1 - (1 - low) * Math.min(1, (top - z) / 0.5));
  const bridge = (key, outline, holes, z1, z0 = H_UNDER, bevel = 0.045) => { const p = plate(outline, { holes, z0, z1, bevel, holeBevel: 0.03 }); add(key, p.top, 1); add('edge', p.edge, wall(z1)); };

  /** A pierced stone from above: a dark ring, a paler one sloping in, the well with the pivot's end in it. */
  const gem = (p, r, z, outer = 'ruby', inner = 'rubyPale') => {
    add(outer, turned(p, [[r * 0.66, z - 0.005], [r * 0.94, z], [r, z - 0.05]], 36), 1);
    add(inner, turned(p, [[r * 0.34, z - 0.05], [r * 0.6, z - 0.012], [r * 0.67, z - 0.004]], 36), 1);
    add('ruby', turned(p, [[r * 0.13, z - 0.1], [r * 0.35, z - 0.049]], 28), 1);
    add('steel', turned(p, [[0, z - 0.06], [r * 0.12, z - 0.07], [r * 0.15, z - 0.1]], 16), 0.8);
  };
  // ---- small parts let into a face at height z; each returns its hole
  const setJewel = (j, z) => {
    gem(j.at, j.r, z - j.deep + 0.02);
    add('ledge', turned(j.at, [[j.r * 0.98, z - j.deep], [j.R - 0.01, z - j.deep * (j.deep > 0.2 ? 0.28 : 0.7)], [j.R, z - 0.02]], 36), (h) => 0.62 + 0.38 * Math.max(0, 1 - (z - h) / 0.3));
    return circle(j.at, j.R);
  };
  const setScrew = (s, z) => {      // a steel screw standing on a turned ledge in its countersink
    const g = screw(s.at, s.r, z - 0.4, z - 0.09, s.deg, { slot: 0.19, bevel: 0.04 });
    add('steel', g.head, 1); add('slot', g.slot, 0.8);
    add('ledge', turned(s.at, [[s.r * 0.9, z - 0.36], [s.r + 0.08, z - 0.36], [s.r + 0.11, z - 0.16], [s.R * 0.93, z - 0.14], [s.R, z - 0.03]], 48), (h) => (h < z - 0.3 ? 0.12 : h < z - 0.1 ? 1 : 0.6));
    return circle(s.at, s.R, 52);
  };
  const setPost = (p, z, key, drop = 0.12) => {
    add(key, turned(p.at, [[0, z - drop], [p.r - 0.05, z - drop - 0.004], [p.r, z - drop - 0.05], [p.r, z - 0.5]], 28), (h) => (h > z - drop - 0.06 ? 1 : 0.4));
    add('deep', turned(p.at, [[p.r * 0.9, z - 0.34], [p.R - 0.05, z - 0.3], [p.R + 0.01, z - 0.02]], 32), (h) => (h < z - 0.2 ? 0.16 : 0.9));
    return circle(p.at, p.R, 32);
  };
  const cut = (outline, z, deep) => { add('deep', face(outline, z - deep), 0.55); add('frost', face(insetPoly(ccw(outline), 0.04), z - deep + 0.012), 0.92); return outline; };   // an engraved mark with a floor

  // ---- the train bridge: plateau, slope, ring, rim
  const T = P.TURN, S = P.SCREWS, Q = P.POSTS, o0 = [0, 0];
  const LEFT_TOP = [109.7, 106.6], LEFT_LOW = [216.5, 218.7], OPEN = [238, 264.7];      // [R] where the bridge's edge and the opening cut the slope, degrees
  {
    const holes = [...P.JEWELS.map(j => setJewel(j, H_PLATEAU)), circle(P.GEARHOLE.at, P.GEARHOLE.R, 48), setPost(Q.brass, H_PLATEAU, 'frost', 0.2)];
    const left = smooth(P.BRIDGE_LEFT), from = left.findIndex(p => p[0] === P.BRIDGE_LEFT[3][0] && p[1] === P.BRIDGE_LEFT[3][1]), round = smooth(P.OPENING.ring);
    const plateau = [...left.slice(from), ...arcPast(T.plateau, LEFT_TOP[0] * DEG, (OPEN[1] - 360) * DEG, [P.BIGHOLE], true), ...smooth(P.OPENING.plateau.slice(0, -2)), ...arcOf(o0, T.plateau, OPEN[0] * DEG, LEFT_LOW[0] * DEG)];
    bridge('brushed', plateau, holes, H_PLATEAU);
    // the ring outside it, and the rim a step lower
    const inR = T.slope - 0.08, bays = [{ ...S.top }, { ...Q.brassTop }], topEnd = Math.atan2(7.45, 7.5), topStart = Math.atan2(10.6, -1.13);
    const low = Math.atan2(-9.44, -4.79) + TAU, ring = [
      ...P.BRIDGE_TOP.slice(0, 2), ...arcPast(T.ring, topStart, low - TAU, bays, true), ...smooth(P.BRIDGE_LOW).reverse(), P.BRIDGE_LEFT[0], P.BRIDGE_LEFT[1],
      ...arcOf(o0, inR, LEFT_LOW[1] * DEG, OPEN[0] * DEG), ...round, ...arcPast(inR, (OPEN[1] - 360) * DEG, LEFT_TOP[1] * DEG, [P.BIGHOLE], false)];
    bridge('frost', ring, [setScrew(S.low, H_RING), setPost(Q.steel, H_RING, 'steel'), setPost(Q.tip, H_RING, 'steel')], H_RING);
    setScrew(S.top, H_RING); setPost(Q.brassTop, H_RING, 'frost', 0.06);
    bridge('frost', [...smooth(P.BRIDGE_TOP.slice(2)), ...arcPast(T.ring - 0.12, topEnd - 0.01, topStart, bays, false)], [], H_RIM);
    // the slope, in three runs: up to the big hole, on past the unseen side to the opening, and from the opening to the lower left edge
    const run = (a, b) => add('edge', gridGeo(steps(8, b(0) - a(0)) + 1, 2, (i, j, q) => { const n = steps(8, b(0) - a(0)), k = a(j) + (b(j) - a(j)) * i / n, p = at(o0, j ? T.slope : T.plateau - 0.04, k); q[0] = p[0]; q[1] = p[1]; q[2] = j ? H_RING - 0.005 : H_PLATEAU - 0.02; }, null, { flip: true }), 0.44);
    const big = [T.plateau, T.slope].map(r => meets(P.BIGHOLE, r)), deg = (l) => (j) => l[j] * DEG;
    run((j) => big[j][1], deg(LEFT_TOP)); run(() => (OPEN[1] - 360) * DEG, (j) => big[j][0]); run(deg(LEFT_LOW), () => OPEN[0] * DEG);
    // what the holes look down on
    add('shadow', turned(P.BIGHOLE.at, [[P.BIGHOLE.R - 0.02, H_UNDER - 0.7], [P.BIGHOLE.R + 0.02, H_UNDER + 0.1]], 40), 1);
    add('steel', turned(P.BIGHOLE.at, [[0, H_UNDER - 0.3], [0.3, H_UNDER - 0.31], [0.6, H_UNDER - 0.36], [0.85, H_UNDER - 0.43], [1.0, H_UNDER - 0.52], [1.08, H_UNDER - 0.68]], 40), 0.3);    // a polished head, dark in the hole
    add('steel', face([[-5.8, -4.3], [-5.05, -4.25], [-4.75, -4.05], [-4.6, -4.7], [-4.9, -5.0], [-5.8, -4.95]], H_WHEEL - 0.45), 0.22);
    add('shadow', face(circle(P.GEARHOLE.at, 1.15, 36), H_WHEEL - 0.6), 1);
  }

  // ---- the wheels under it, and the barrel's teeth in the opening
  P.WHEELS.forEach((w, i) => {
    const z = i === 2 ? H_RING - 0.55 : H_WHEEL, g = plate(gearOutline(w.r, w.teeth, w.depth, { phase: 0.03 + i * 0.05 }), { z0: z - 0.14, z1: z, bevel: 0 });
    for (const q of [g.top, g.edge]) { q.translate(w.at[0], w.at[1], 0); add(i === 2 ? 'deep' : 'wheel', q, i === 2 ? 0.75 : q === g.top ? 0.92 : 0.5); }
  });
  add('steel', turned([-1.37, -8.33], [[0, H_RING - 0.45], [0.34, H_RING - 0.46], [0.36, H_RING - 0.6]], 24), 0.8);    // the pale stud at the opening's far end (abtw_8)

  // ---- the balance bridge
  const B = P.BALANCE, C = P.COCK, G = P.REG;
  {
    const bay = { at: S.cock.at, R: S.cock.R }, ang = (p) => Math.atan2(p[1] - bay.at[1], p[0] - bay.at[0]);
    const low = C.stepLow[0], up = C.stepTop[2], round = (s, e, way) => { while ((e - s) * way < 0) e += TAU * way; return arcOf(bay.at, bay.R, s, e); };
    // the head is wider on the bridge's own side than on the far one, where the spring shows beside it
    const a0 = Math.atan2(0.48 - C.head.at[1], -5.82 - C.head.at[0]), a1 = Math.atan2(3.34 - C.head.at[1], -8.33 - C.head.at[0]) - 0;
    const head = Array.from({ length: 49 }, (_, i) => { const a = a1 + (a0 - a1) * i / 48, k = Math.sin(Math.PI * i / 48) ** 0.4; return at(C.head.at, C.head.r - 0.3 * k, a); });
    const rot = (m, l, w) => { const c = Math.cos(m.deg * DEG), s = Math.sin(m.deg * DEG); return (p) => [m.at[0] + p[0] * c - p[1] * s, m.at[1] + p[0] * s + p[1] * c]; };
    const bar = (l, w) => [...arcOf([l / 2 - w / 2, 0], w / 2, -Math.PI / 2, Math.PI / 2), ...arcOf([w / 2 - l / 2, 0], w / 2, Math.PI / 2, 1.5 * Math.PI)];
    const e = C.plus.l / 2 - C.plus.w / 2, h = C.plus.w / 2, tip = (k) => arcOf(at(o0, e, k * Math.PI / 2), h, (k - 1) * Math.PI / 2, (k + 1) * Math.PI / 2);
    const plus = [0, 1, 2, 3].flatMap(k => [...tip(k), at(o0, h * Math.SQRT2, (k + 0.5) * Math.PI / 2)]).map(rot(C.plus)), minus = bar(C.minus.l, C.minus.w).map(rot(C.minus));
    const marks = [cut(plus, H_COCK, 0.1), cut(minus, H_COCK, 0.1), ...C.dots.map(d => { add('deep', turned(d.at, [[0, H_COCK - 0.16], [d.r, H_COCK - 0.02]], 20), 0.85); return circle(d.at, d.r, 20); })];
    const main = [...C.top, ...head, ...C.right, ...C.stepLow.slice().reverse(), ...round(ang(low), ang(up), 1).slice(1, -1), ...C.stepTop.slice().reverse()];
    bridge('frost', main, [setPost(C.pins[1], H_COCK, 'steel'), ...marks], H_COCK, H_UNDER - 0.15);
    const shift = (l) => l.map(p => [p[0] - 0.09, p[1]]);       // a gap a hair wide along the step, dark in every picture
    const foot = [...smooth(C.foot), [-9.27, -5.26], ...shift(C.stepLow).reverse(), ...round(ang(shift([low])[0]), ang(shift([up])[0]), -1).slice(1, -1), ...shift(C.stepTop).reverse(), [-10.6, 1.26]];
    bridge('frost', foot, [setPost(C.pins[0], H_FOOT, 'steel')], H_FOOT, H_LOW - 0.02);
    for (const l of [[[-10.51, 1.35], ...C.stepTop], [...C.stepLow, [-9.14, -5.18]]]) add('shadow', face([...l.map(p => [p[0] + 0.05, p[1]]), ...shift(shift(l)).reverse()], H_FOOT - 0.1), 1);
    setScrew(S.cock, H_COCK);
    add('shadow', turned(S.cock.at, [[0, H_FOOT - 0.42], [1.1, H_FOOT - 0.42]], 30), 1);
  }

  // ---- the regulator and the shock setting on the bridge's head
  {
    const c = G.at, a = (d) => d * DEG, sub = (p) => Math.atan2(p[1] - c[1], p[0] - c[0]), last = (l) => l[l.length - 1];
    const ring = [...arcOf(c, G.out, a(G.gap[1] - 360), sub(last(G.index))), ...G.index.slice().reverse().slice(1), ...smooth(G.stud).reverse().slice(1), ...arcOf(c, G.out, sub(G.stud[0]), a(G.gap[0])),
      ...arcOf(at(c, (G.out + G.in) / 2, a(G.gap[0])), (G.out - G.in) / 2, a(G.gap[0]), a(G.gap[0]) + Math.PI).slice(1, -1), ...arcOf(c, G.in, a(G.gap[0]), a(G.gap[1] - 360)),
      ...arcOf(at(c, (G.out + G.in) / 2, a(G.gap[1])), (G.out - G.in) / 2, a(G.gap[1]) + Math.PI, a(G.gap[1]) + TAU).slice(1, -1)];
    // turned steel throws a light and a dark sector: said softly in the shade, whatever the light
    const sheen = (m) => (z, x, y) => 0.92 + 0.2 * Math.cos(2 * Math.atan2(y - m[1], x - m[0]) - 1.2);
    lay('reg', plate(ring, { holes: [rounded(G.window, 0.06)], z0: H_REG - 0.2, z1: H_REG, bevel: 0.035 }), sheen(c), 'steel');
    lay('reg', plate(rounded(G.lower, 0.06), { z0: H_REG - 0.42, z1: H_REG - 0.24, bevel: 0.03 }), 0.45, 'reg');
    add('steel', face(circle([-6.93, 5.98], 0.5, 20), H_REG - 0.21), 1.35);                              // the pale metal in the arm's window
    add('reg', turned(c, [[G.in - 0.1, H_REG - 0.17], [G.out + 0.02, H_REG - 0.17], [G.out + 0.02, H_COCK - 0.02]], 64), 0.55);
    add('shadow', turned(c, [[G.disc[1] - 0.02, H_REG - 0.13], [G.in + 0.02, H_REG - 0.13]], 64), 1);
    add('disc', turned(c, [[G.disc[0], H_REG - 0.3], [G.disc[0], H_REG - 0.06], [G.disc[0] + 0.03, H_REG - 0.035], [G.disc[1] - 0.03, H_REG - 0.035], [G.disc[1], H_REG - 0.07], [G.disc[1], H_REG - 0.2]], 80), sheen(c), c);
    add('reg', turned(c, [[0, H_REG - 0.34], [G.disc[0] + 0.02, H_REG - 0.34]], 40), 0.3);
    add('shadow', turned([c[0] - 0.2, c[1] + 1.13], [[0, H_REG - 0.028], [0.24, H_REG - 0.03]], 20), 1);      // the key's notch in the disc
    const hex = roundPoly(Array.from({ length: 6 }, (_, k) => at(c, G.hex.r, a(G.hex.deg + 60 * k))), 0.12, 4);
    lay('steel', plate(hex, { holes: [circle(c, G.stone + 0.03, 40)], z0: H_REG - 0.28, z1: H_REG - 0.08, bevel: 0.04 }), 1, 'bright');
    for (const d of G.lugs) { const u = a(d), q = (r, s) => [c[0] + r * Math.cos(u) - s * Math.sin(u), c[1] + r * Math.sin(u) + s * Math.cos(u)]; lay('steel', plate([q(0.75, -0.15), q(1.16, -0.15), q(1.16, 0.15), q(0.75, 0.15)], { z0: H_REG - 0.28, z1: H_REG - 0.1, bevel: 0.02 }), 1, 'bright'); }
    gem(c, G.stone, H_REG - 0.12, 'violet', 'violet'); add('ruby', turned(c, [[G.stone * 0.36, H_REG - 0.128], [G.stone * 0.56, H_REG - 0.112]], 40), 1);
    for (const p of G.pins) add('wheel', turned(p, [[0, H_REG + 0.02], [G.pinR - 0.03, H_REG + 0.018], [G.pinR, H_REG - 0.01], [G.pinR, H_REG - 0.1]], 24), 1);
    const s = G.studPin; add('bright', turned(s.at, [[0, H_REG - 0.02], [s.r - 0.02, H_REG - 0.03], [s.r, H_REG - 0.06], [s.r, H_BALANCE + 0.25]], 16), 0.9);
  }
  // thin wires: flat ribbons standing on edge read as a bright line from above
  const ribbon = (pts, z, w, h, key, s) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d * w / 2, (q[1] - p[1]) / d * w / 2]; const g = plate([[p[0] - u[0] - u[1], p[1] - u[1] + u[0]], [p[0] - u[0] + u[1], p[1] - u[1] - u[0]], [q[0] + u[0] + u[1], q[1] + u[1] - u[0]], [q[0] + u[0] - u[1], q[1] + u[1] + u[0]]], { z0: z - h, z1: z, bevel: w * 0.2, steps: 1 }); add(key, g.top, s); add(key, g.edge, s); } };
  ribbon(G.wire, H_BALANCE + 0.3, 0.035, 0.1, 'steel', 0.9);
  ribbon(P.WIRE, H_PALLET + 0.14, 0.05, 0.1, 'bright', 0.9);

  // ---- under the balance: the pallet bridge, the fork, the round of steel in the well
  {
    const pin = P.PALLET_PIN, jl = P.PALLET_JEWEL, dim = (k) => (z) => k * depth(z) / depth(H_PALLET);
    lay('frost', plate(ccw(smooth(P.PALLET, true)), { holes: [rounded(P.PALLET_WINDOW, 0.08), circle(pin.at, pin.R, 32), circle(jl.at, jl.R, 32)], z0: H_PALLET - 0.4, z1: H_PALLET, bevel: 0.03 }), dim(0.86));
    add('steel', turned(pin.at, [[0, H_PALLET - 0.05], [pin.r - 0.04, H_PALLET - 0.05], [pin.r, H_PALLET - 0.1], [pin.r, H_PALLET - 0.4]], 28), 0.85);
    add('shadow', turned(pin.at, [[0.2, H_PALLET - 0.3], [pin.R + 0.02, H_PALLET - 0.3]], 28), 1);
    gem(jl.at, jl.r, H_PALLET - 0.12); add('deep', turned(jl.at, [[jl.r, H_PALLET - 0.2], [jl.R, H_PALLET - 0.03]], 28), 0.7);
    for (const l of P.PALLET_DARK) add('shadow', face(smooth(l, true), H_PALLET + 0.012), 1);
    lay('steel', plate(ccw(P.PALLET_BAR), { z0: H_PALLET - 0.1, z1: H_PALLET + 0.1, bevel: 0.02 }), 0.72, 'steel');
    add('steel', turned(P.PALLET_BOSS.at, [[0, H_PALLET + 0.06], [0.24, H_PALLET + 0.06], [0.27, H_PALLET + 0.02], [0.3, H_PALLET + 0.06], [P.PALLET_BOSS.r, H_PALLET + 0.05], [P.PALLET_BOSS.r, H_PALLET - 0.1]], 28), 0.6);
    lay('steel', plate(ccw(P.FORK), { z0: H_PALLET - 0.75, z1: H_PALLET - 0.55, bevel: 0.03 }), 0.7, 'steel');
    const R = P.FLOOR.r, c = B.at;
    add('steel', turned(c, [[0, H_STEEL], [R - 0.07, H_STEEL], [R, H_STEEL - 0.06], [R, H_FLOOR]], 72), 0.62);
    add('shadow', turned(c, [[R - 0.02, H_FLOOR + 0.03], [R + 0.13, H_FLOOR + 0.03]], 72), 1);
    for (const s of P.FLOOR.screws) { add('shadow', turned(s.at, [[0, H_STEEL + 0.012], [s.r + 0.1, H_STEEL + 0.012]], 24), 1); add('steel', turned(s.at, [[0, H_STEEL + 0.06], [s.r - 0.03, H_STEEL + 0.05], [s.r, H_STEEL + 0.02]], 20), 0.75); }
  }

  // ---- the main plate, grained grey, with the holes and parts the pictures show round the bridges
  {
    const R = 12.6, slot = (() => { const [p, q, r] = P.SLOT, a = Math.atan2(q[1] - p[1], q[0] - p[0]); return [...arcOf(p, r, a + Math.PI / 2, a + 1.5 * Math.PI), ...arcOf(q, r, a - Math.PI / 2, a + Math.PI / 2)]; })();
    const [c0, c1] = P.CASING, dm = P.DOME, pn = P.PIN, out = (h) => Math.hypot(...h.at) + h.r > R - 0.05, over = [...P.HOLES.filter(out), { at: c0.at, r: c0.R }, { at: c1.at, r: c1.R }].map(h => ({ at: h.at, R: h.r })), well = ccw(smooth(P.WELL, true));
    const p = plate(arcPast(R, 0, TAU, over, true).slice(0, -1), { holes: [well, slot, circle(P.BUSH.at, P.BUSH.R, 28), circle(pn.at, pn.R, 24), ...P.HOLES.filter(h => !out(h)).map(h => circle(h.at, h.r, 40))], z0: H_FLOOR - 0.4, z1: H_LOW, bevel: 0.05 });
    // the lower level: mid grey by the balance, darker where it runs out under the edge of the case at the lower right (tbz_4)
    const low = (x, y) => { const a = Math.atan2(y, x) / DEG; return a > 116 && a < 136 ? 0.36 : a > 85 && a <= 116 ? 0.58 : 0.74; };
    add('plate', p.top, (z, x, y) => low(x, y)); add('rough', p.edge, (z, x, y) => (z > H_LOW - 0.06 ? 1.15 : 0.32) * low(x, y));
    add('plate', face(circle(o0, 13, 90), H_FLOOR), (z, x, y) => (Math.hypot(x - B.at[0], y - B.at[1]) < 5.3 ? 0.78 : 0.3));
    // the pads: raised, coarse and pale, a bright worn edge round each
    const pad = (outline, holes, k) => { const q = plate(ccw(outline), { holes, z0: H_LOW - 0.1, z1: H_PLATE, bevel: 0.06 }); add('plate', q.top, k); add('rough', q.edge, (z) => (z > H_PLATE - 0.07 ? k * 0.95 : k * 0.3)); (bag.halo ||= []).push(halo(outline, H_LOW + 0.012, 0.3, 0.6)); };
    const N = P.PADS, hole = (h) => Math.atan2(h[1] - dm.at[1], h[0] - dm.at[0]), from = hole(N.band[N.band.length - 1]);
    pad(smooth(N.slot, true), [slot], 1.3); pad(smooth(N.neck, true), [], 1.2);
    pad([...N.band.slice(0, -1), ...arcOf(dm.at, dm.r + 0.09, from, hole(N.bandEnd[0]) + TAU), ...N.bandEnd, ...arcOf(o0, R - 0.06, N.bandArc[0] * DEG, N.bandArc[1] * DEG)], [], 1.05);
    // the well's wall is a smooth hollow, from its ragged edge down toward the pallet bridge
    {
      const near = (p) => well.reduce((b, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(well[b][0] - p[0], well[b][1] - p[1]) ? i : b), 0), i0 = near([-4.5, 9.35]), i1 = near([-10.2, 5.5]), run = well.slice(Math.min(i0, i1), Math.max(i0, i1) + 1);
      const soft = run.map((_, i) => { const l = run.slice(Math.max(0, i - 6), i + 7); return [l.reduce((a, q) => a + q[0], 0) / l.length, l.reduce((a, q) => a + q[1], 0) / l.length]; });
      const rows = [[0, -0.05], [0.18, -0.34], [0.46, -0.58], [0.95, -0.72]], n = soft.map((q, i) => { const a = soft[Math.max(0, i - 1)], b = soft[Math.min(soft.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
      const g = gridGeo(rows.length, run.length, (r, i, q) => { const k = rows[r], l = r ? soft[i] : run[i]; q[0] = l[0] + n[i][0] * k[0]; q[1] = l[1] + n[i][1] * k[0]; q[2] = H_LOW + k[1]; }, (r, i, u) => { u[0] = soft[i][0]; u[1] = soft[i][1]; }, { flip: true });
      const nz = g.attributes.normal.getZ(Math.floor(g.attributes.normal.count / 2)); if (nz < 0) report.warnings.push('movement: the well wall faces away');
      add('rough', g, (z) => 0.3 + 0.3 * Math.max(0, 1 + (z - H_LOW) / 0.45));
    }
    // the polished head in the round hole: a true dome, so that it mirrors the lamps; its far side is dark on both pictures
    {
      const h = 0.4, S = (dm.r ** 2 + h * h) / 2 / h, top = H_PLATE + 0.06, rows = 14, a1 = Math.asin(dm.r / S), g = turned(dm.at, [...Array.from({ length: rows + 1 }, (_, i) => [S * Math.sin(a1 * i / rows), top - S * (1 - Math.cos(a1 * i / rows))]), [dm.r, H_FLOOR]], 64), q = g.attributes.position, m = g.attributes.normal;
      for (let i = 0; i < q.count; i++) if (q.getZ(i) > top - h - 0.001) { const v = [q.getX(i) - dm.at[0], q.getY(i) - dm.at[1], q.getZ(i) - top + S]; m.setXYZ(i, v[0] / S, v[1] / S, v[2] / S); }
      add('dome', g, (z, x, y) => { const d = ((x - dm.at[0]) * dm.light[0] + (y - dm.at[1]) * dm.light[1]) / dm.r; return z < top - h - 0.01 ? 0.1 : 0.2 + 0.95 * Math.max(0, Math.min(1, (d + 0.5) / 0.8)) ** 1.2; });
      add('shadow', turned(dm.at, [[dm.r - 0.02, H_LOW - 0.3], [dm.r + 0.1, H_LOW - 0.3]], 48), 1);
    }
    // a sunk pin beside the balance, another in the slot's end, and the gilt that shows outside the grey
    for (const [w, k] of [[{ ...pn }, 0.8], [P.SLOTPIN, 0.75]]) add('steel', turned(w.at, [[0, H_LOW - 0.06], [w.r - 0.05, H_LOW - 0.07], [w.r, H_LOW - 0.12], [w.r, H_LOW - 0.6]], 24), k);
    add('shadow', turned(pn.at, [[0, H_LOW - 0.3], [pn.R + 0.02, H_LOW - 0.3]], 24), 1);
    for (const [a, b] of P.GILTS) add('frost', face([...arcOf(o0, R - 0.02, a * DEG, b * DEG), ...Array.from({ length: 23 }, (_, i) => at(o0, R + 0.15 * Math.sin(Math.PI * (22 - i + 0.5) / 23) ** 0.4, (b + (a - b) * (i + 0.5) / 23) * DEG))], H_LOW - 0.12), 0.7);
    add('plate', turned(o0, [[R - 0.05, H_PLATE - 0.75], [WALL_R + 0.02, H_PLATE - 0.75]], 120), 0.36);      // the plate's lower ledge, out to the wall: no black gap round the rotor from close by
    add('shadow', turned(o0, [[0, H_BACK], [WALL_R + 0.02, H_BACK]], 90), 1);
    // the wall between the movement and the back ring: the plate's grey, a little warm half way up, where it mirrors the gilt (1260_1, abtw_8)
    const w = turned(o0, [[WALL_R, H_BACK], [WALL_R, H_PLATE], [WALL_R, H_RING], [WALL_R, H_TOP + 0.1], [WALL_R, -D.backGlassUnder - 0.02]], 120), n = w.attributes.normal, q = w.attributes.position;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -q.getX(i) / WALL_R, -q.getY(i) / WALL_R, 0);
    add('steel', w, (z) => (z < H_PLATE + 0.01 ? [0.3, 0.29, 0.28] : z < H_RING + 0.01 ? [0.37, 0.34, 0.3] : z < H_TOP + 0.11 ? [0.42, 0.385, 0.34] : [0.42, 0.41, 0.41]));
    lay('plate', plate(ccw(smooth(P.CRESCENT, true)), { z0: H_FLOOR, z1: H_LOW - 0.2, bevel: 0.05 }), (z, x, y) => 0.98 - 0.55 * Math.max(0, Math.min(1, (y - 9.45 + 0.25 * Math.abs(x + 3.2)) / 0.45)), 'plate');      // rounded: dark along its upper edge
    lay('steel', plate(ccw(smooth(P.LEVER, true)), { z0: H_PLATE - 0.45, z1: H_PLATE - 0.12, bevel: 0.05 }), 1.15, 'bright');
    for (const s of P.CASING) {
      const g = screw(s.at, s.r, H_PLATE - 0.4, H_PLATE + 0.12, s.deg, { slot: 0.17, bevel: 0.05 }); add('steel', g.head, 0.58); add('slot', g.slot, 0.3);
      add('steel', turned(s.at, [[s.r * 0.9, H_PLATE - 0.02], [s.R - 0.32, H_PLATE - 0.02], [s.R - 0.26, H_PLATE - 0.08], [s.R - 0.26, H_FLOOR]], 40), (z) => (z > H_PLATE - 0.05 ? 0.4 : z > H_PLATE - 0.09 ? 0.7 : 0.2));
    }
    const b = P.BUSH, k = P.KNOB;
    add('steel', turned(b.at, [[b.r, H_LOW - 0.1], [b.r + 0.05, H_LOW + 0.04], [b.R - 0.06, H_LOW + 0.04], [b.R - 0.02, H_LOW - 0.02], [b.R - 0.02, H_LOW - 0.3]], 32), 0.6);
    add('shadow', turned(b.at, [[0, H_LOW - 0.12], [b.R - 0.03, H_LOW - 0.12]], 24), 1);
    add('shadow', turned(k.at, [[k.r - 0.02, H_LOW + 0.012], [k.r + 0.03, H_LOW + 0.012]], 40), 1); add('plate', turned(k.at, [[0, H_LOW + 0.03], [k.r - 0.03, H_LOW + 0.03], [k.r, H_LOW]], 40), 0.95);      // a plug, flush with the plate
    // the shade the bridges throw on it
    for (const l of [[...P.BRIDGE_LEFT, ...P.BRIDGE_TOP, ...arcOf(o0, T.ring, Math.atan2(7.45, 7.5), Math.atan2(-9.44, -4.79)), ...P.BRIDGE_LOW.slice().reverse()], [...C.foot, ...C.right.slice().reverse(), ...C.top.slice().reverse()]]) { const o = roundPoly(ccw(l), 0.3, 6); (bag.halo ||= []).push(halo(o, H_PLATE + 0.015, 0.75, 0.62), halo(o, H_BALANCE + 0.03, 0.4, 0.5)); }
    bag.halo.push(halo(rounded(P.PALLET, 0.1), H_FLOOR + 0.05, 0.6, 0.6));
  }

  const mesh = (list, m, name, casts = false) => { const o = new THREE.Mesh(merge(list), m); o.name = name; o.receiveShadow = m !== mat.halo; o.castShadow = casts; return o; };
  for (const [k, list] of Object.entries(bag)) { const o = mesh(list, mat[k], `movement-${k}`, k === 'brushed' || k === 'frost'); if (k === 'halo') o.renderOrder = 1; fixed.add(o); }

  // ---- the balance and its spring
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(B.at[0], B.at[1], 0); fixed.add(balance);
  {
    const r0 = 0.62, r1 = B.r - B.rim, arms = B.arms.map(d => d * DEG), holes = arms.map((a, k) => {
      // each arm widens where it runs into the rim
      const b = k === 2 ? arms[0] + TAU : arms[k + 1], h = [], side = (r, w) => w / r;
      h.push(...arcOf(o0, r1, a + side(r1, 0.42), b - side(r1, 0.42)));
      for (const [r, w] of [[r1 * 0.9, 0.31], [r1 * 0.72, 0.25], [r1 * 0.45, 0.22]]) h.push(at(o0, r, b - side(r, w)));
      h.push(...arcOf(o0, r0, b - side(r0, 0.22), a + side(r0, 0.22)));
      for (const [r, w] of [[r1 * 0.45, 0.22], [r1 * 0.72, 0.25], [r1 * 0.9, 0.31]]) h.push(at(o0, r, a + side(r, w)));
      return h;
    });
    const w = plate(ringPts(B.r - 0.03, 110), { holes, z0: H_BALANCE - 0.3, z1: H_BALANCE - 0.06, bevel: 0.03 }), rim = plate(ringPts(B.r, 120), { holes: [ringPts(r1, 110)], z0: H_BALANCE - 0.42, z1: H_BALANCE, bevel: 0.04 });
    balance.add(mesh([shade(w.top, 0.82), shade(w.edge, 0.6), shade(rim.top, 0.95), shade(rim.edge, 0.66), shade(turned(o0, [[0, H_BALANCE + 0.3], [0.3, H_BALANCE + 0.3], [0.34, H_BALANCE + 0.2], [0.34, H_BALANCE - 0.1]], 20), 0.6)], mat.wheel, 'balance wheel'));
  }
  const spring = hairspring({ r0: 0.42, r1: 2.5, turns: 13, width: 0.03, height: 0.12, z: H_BALANCE + 0.14, color: 0xb9b6b4 });
  spring.position.copy(balance.position); fixed.add(spring);

  // ---- the rotor, in its own frame: weight down
  const V = P.ROTOR, rotor = new THREE.Group(); rotor.name = 'rotor';
  {
    const e = V.bite, y = V.chord, k = Math.asin(y / V.face), hub = 15 * DEG, turn = 8 * DEG;
    const right = [[Math.sqrt(V.face ** 2 - y * y), y], [V.corner + 0.32, y], [V.corner + 0.1, y - 0.06], [V.corner - 0.03, y - 0.22], ...arcOf([e.x, e.y], e.r, -10 * DEG, -Math.PI + turn)];
    const outline = [...arcOf(o0, V.face, Math.PI - k, TAU + k).slice(0, -1), ...right, ...arcOf(o0, V.hub, hub, Math.PI - hub), ...right.slice().reverse().map(p => [-p[0], p[1]]).slice(0, -1)];
    const top = F.steelClone(F.satin, { roughness: 0.46, map: maps.colour, normalMap: maps.normal, normalScale: new THREE.Vector2(1, 1) }); top.color.setHex(GILT.rotor);
    const side = metal(F.satin, GILT.rotor, 0.4, { map: speck, normalMap: grain, normalScale: new THREE.Vector2(0.7, 0.7) });
    const sheet = plate(outline, { z0: H_SHEET, z1: H_TOP, bevel: 0.03 });
    // the heavy rim: a slope that falls away from the face, an upright wall, and its two cut ends
    const a0 = Math.PI - k, a1 = TAU + k, n = 150, sec = [[V.face - 0.03, H_TOP - 0.012], [V.rim, H_TOP - V.drop], [V.rim, H_RING + 0.02], [V.rim - 0.75, H_RING + 0.02], [V.rim - 0.75, H_SHEET - 0.02], [V.face - 0.1, H_SHEET]];
    const ring = (i, s) => shade(gridGeo(2, n + 1, (r, j, q) => { const u = a0 + (a1 - a0) * j / n, p = sec[i + r]; q[0] = p[0] * Math.cos(u); q[1] = p[0] * Math.sin(u); q[2] = p[1]; }, (r, j, u) => { const q = a0 + (a1 - a0) * j / n; u[0] = sec[i + r][0] * Math.cos(q); u[1] = sec[i + r][0] * Math.sin(q); }), s);
    // the slope is real: on tbz_4 and abtw_8 the face ends sharply at 11.35 and dark brown gilt runs on to 12.6, about a third as bright as the
    // face where it starts and nearly black at its edge, for it leans to the dark wall of the case. Said in the shade.
    const slope = shade(gridGeo(5, n + 1, (r, j, q) => { const u = a0 + (a1 - a0) * j / n, k = r / 4, R = sec[0][0] + (sec[1][0] - sec[0][0]) * k; q[0] = R * Math.cos(u); q[1] = R * Math.sin(u); q[2] = sec[0][1] + (sec[1][1] - sec[0][1]) * k; }, (r, j, u) => { const q = a0 + (a1 - a0) * j / n, R = sec[0][0] + (sec[1][0] - sec[0][0]) * r / 4; u[0] = R * Math.cos(q); u[1] = R * Math.sin(q); }),
      (z, x, y) => { const k = Math.max(0, Math.min(1, (Math.hypot(x, y) - V.face) / (V.rim - V.face))), v = 0.5 - 0.42 * k ** 0.8; return [v, v * 0.88, v * 0.86]; });
    const ends = [-1, 1].map(s => { const g = face(sec.map(p => [s * p[0], p[1]]), 0); g.rotateX(Math.PI / 2); g.translate(0, y, 0); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); return g; });
    const up = (g) => { const q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const v = [0, 1, 2].map(t => new THREE.Vector3().fromBufferAttribute(q, i + t)), c = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); if (c.y < 0) { q.setXYZ(i + 1, v[2].x, v[2].y, v[2].z); q.setXYZ(i + 2, v[1].x, v[1].y, v[1].z); } } return g; };
    rotor.add(mesh([loose(sheet.top)], top, 'rotor', true), mesh([shade(sheet.edge, (z) => (z > H_TOP - 0.05 ? 1 : 0.6)), slope, ring(1, 0.14), ring(2, 0.3), ring(3, 0.3), ...ends.map(g => shade(up(g), 0.6))], side, 'rotor-rim', true));
    const s = screw(o0, V.screw.r, H_TOP - 0.1, H_TOP + 0.13, V.screw.deg, { slot: 0.075, bevel: 0.06 });
    s.slot.translate(0, 0, 0.03);      // the kit puts the slot's floor 0.14 down, which is just under the rotor's face: lift it clear
    rotor.add(mesh([centred(shade(s.head, 1), o0)], mat.ledge, 'rotor-screw'), mesh([shade(s.slot, 0.35)], mat.deep, 'rotor-slot'));
    // its soft shade on the bridges just under it
    const edge = [...right.slice(1), ...arcOf(o0, V.hub, hub, Math.PI - hub), ...right.slice(1).reverse().map(p => [-p[0], p[1]])], dim = halo(edge, H_PLATEAU + 0.015, 0.32, 0.42, false), m = mesh([dim], mat.halo, 'rotor-shade');
    m.renderOrder = 2; rotor.add(m);
  }
  mv.add(rotor);

  // ---- the motion: the balance keeps the clock's time; the rotor hangs, and swings back when pushed
  const rest = Math.PI / 2 - REST * DEG - HEAVY, hang = rotorSwing({ heavy: HEAVY, rest: frozen ? rest : 0, pull: 30, drag: 1.6, rotor, clear: 245 });
  const tick = (date, dt, camera) => {
    const s = AMPLITUDE * beat(date, D.beatHz).swing;
    balance.rotation.z = s; spring.userData.wind(s);
    rotor.rotation.z = hang.step(dt, camera, mv, frozen);
  };
  rotor.rotation.z = frozen ? rest : 0;
  const spin = (v = 18) => { if (!frozen) hang.kick(v); };

  // ---- the checks
  const warn = (t) => report.warnings.push(`movement: ${t}`), all = []; mv.traverse(o => { if (o.isMesh) all.push(o); });
  const clock = (x, y) => ((90 - Math.atan2(y, x) / DEG) % 360 + 360) % 360, off = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const bal = clock(...at(o0, Math.hypot(...B.at), Math.atan2(B.at[1], B.at[0]) + MOUNT)), weight = clock(Math.cos(HEAVY + rest), Math.sin(HEAVY + rest));
  if (off(bal, 360 - D.crownA + 239) > 1.5) warn(`the balance stands at ${bal.toFixed(1)} degrees from behind, not 239 from the crown`);
  if (off(weight, REST) > 0.1) warn(`the rotor rests at ${weight.toFixed(1)} degrees, not ${REST}`);
  let tris = 0, hi = -1e9, under = -1e9;
  for (const o of all) {
    const p = o.geometry.attributes.position, turns = o.parent === rotor; tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (Number.isNaN(p.getX(i) + p.getY(i) + z)) { warn(`${o.name} has points that are not numbers`); break; } const wall = Math.hypot(p.getX(i), p.getY(i)) > WALL_R - 0.01; if (z > hi && !wall) hi = z; if (z > -D.backGlassUnder) { warn(`${o.name} runs into the sapphire`); break; } if (!turns && !wall && o.material !== mat.shadow && z > under) under = z; }
  }
  if (hi > -D.backGlassUnder - 0.2) warn(`stands ${hi.toFixed(2)} high, less than 0.2 under the sapphire at ${-D.backGlassUnder}`);
  if (under > H_SHEET - 0.05) warn(`a fixed part ${under.toFixed(3)} high is in the way of the rotor's underside at ${H_SHEET.toFixed(3)}`);
  report.movement = { triangles: Math.round(tris), meshes: all.length, highest: +hi.toFixed(3), underRotor: +under.toFixed(3), balance: +bal.toFixed(1), weight: +weight.toFixed(1) };
  const own = new Set(all.map(m => m.material)); for (const m of Object.values(F)) own.delete(m);
  return { group, tick, spin, dispose() { for (const m of own) m.dispose(); for (const t of [grain, speck, cast, pits, maps.normal, maps.colour]) t.dispose(); }, moving: { rotor, balance, spring } };
}
