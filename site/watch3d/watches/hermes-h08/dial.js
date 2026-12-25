// The H08's dial: a grained middle and outer field with a ring sunk between them, a bowl's rim, printed words and minutes, raised bars,
// twelve framed numerals with lume, and the date on a disc behind its window. What differs between versions comes from faces.js.
// Sources: 049628WW00_front_101 and 408200/402990/408396/408520 _front_wm_101 for shapes, SJX's and Beyond the Dial's macros for depth.
import * as THREE from '../../vendor/three.module.js';
import { lathe, rng } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, DEG, dialZ } from './dims.js';
import { GLOW } from './finish.js';
import { number, inset, eased, HERMES, SWISS } from './numerals.js';
import { Mould, framed } from './dial-solids.js';

// The plate is painted and grained as if its bowl were laid out flat, so that nothing is drawn out on the steep rim.
const flatR = (() => { const n = 60, T = [[D.bowlR, D.bowlR]]; for (let i = 1; i <= n; i++) { const a = T[i - 1], r = D.bowlR + (D.dialR - D.bowlR) * Math.sin(i / n * Math.PI / 2); T.push([r, a[1] + Math.hypot(r - a[0], dialZ(r) - dialZ(a[0]))]); }
  return (r) => { if (r <= D.bowlR) return r; let i = 0; while (i < n - 1 && r > T[i + 1][0]) i++; return T[i][1] + (T[i + 1][1] - T[i][1]) * (r - T[i][0]) / (T[i + 1][0] - T[i][0]); }; })();
const HALF = flatR(D.dialR) + 0.05;  // half the painted canvas, mm
const MIN_W = 0.13;                  // NOT IN DIMS: a minute mark's width. [R] research file; dims.js has minW twice, and the minute hand's 1.2 wins
const NUM_R = 12.77;                 // NOT IN DIMS: the numerals' middle. [R] they reach from 11.48 to 14.05 on 049628WW00_front_101 (12, 3, 6 and 9 o'clock)
const GAP = 0.07, GAP_DEEP = 0.1;    // [R] the dark line on each side of the ring, SJX's macros; [E] its depth
const BAR_UP = 0.035;                // [E] thickness of the bars' paint
const SLOPE = 0.24;                  // [R] how far a sloped window narrows, 408396WW00_front_wm_101
const DATE_CAP = 1.08;               // [R] height of two figures, work/words.png: each 1.08 wide, 0.11 apart
const DATE_ONE = 1.5;                // [R] a figure alone: 1.55 on 408200WW00_front_wm_101, 1.45 on 049427WW00_front_wm_108
const discZ = D.dialZ - D.dialThick;

const mesh = (g, m, name, casts) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.castShadow = !!casts; return o; };
const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// The kit's rooms light a face on its front to about 1.25 of its color in the studio and 0.75 in the display case. Pale dials would lose their
// grain and grooves in the first, dark ones turn black in the second, so each is set between the two. [E] by eye in both rooms
const tone = (c) => { const l = new THREE.Color(c).getHSL({}).l; return new THREE.Color().setScalar(l > 0.5 ? 0.78 : l < 0.21 ? 1.2 : 1); };
const toned = (c) => new THREE.Color(c).multiply(tone(c));

/** A smooth noise that meets itself at the edges: white noise blurred over r pixels, three times. */
function blurred(size, r, seed) {
  const rand = rng(seed); let a = Float32Array.from({ length: size * size }, () => rand() - 0.5), b = new Float32Array(size * size);
  const n = 2 * r + 1, m = size - 1;                     // size is a power of two
  if (r) for (let k = 0; k < 3; k++) {
    for (let y = 0; y < size; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * size + (x & m)]; for (let x = 0; x < size; x++) { b[y * size + x] = s / n; s += a[y * size + ((x + r + 1) & m)] - a[y * size + ((x - r) & m)]; } }
    for (let x = 0; x < size; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[(y & m) * size + x]; for (let y = 0; y < size; y++) { a[y * size + x] = s / n; s += b[((y + r + 1) & m) * size + x] - b[((y - r) & m) * size + x]; } }
  }
  let v = 0; for (const x of a) v += x * x; v = Math.sqrt(v / a.length); for (let i = 0; i < a.length; i++) a[i] /= v;
  return a;
}
/** The grain's heights, and `mm`, the size of its tile. Coarse: pebbles about 0.12 across, like fine leather. [R] 402990WW00_front_wm_101 */
function grain(kind) {
  if (kind !== 'coarse') { const a = blurred(512, 1, 3); return { size: 512, mm: 6, h: a, k: 0.4 }; }
  const a = blurred(1024, 3, 5), b = blurred(1024, 8, 6), c = blurred(1024, 1, 7);
  for (let i = 0; i < a.length; i++) a[i] = Math.tanh(0.9 * a[i] + 0.4 * b[i]) * 1.5 + 0.12 * c[i];
  return { size: 1024, mm: 11, h: a, k: 1.1 };
}
function normals({ size, mm, h, k }, aniso) {
  const d = new Uint8Array(size * size * 4), m = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (h[y * size + ((x + 1) & m)] - h[y * size + ((x - 1) & m)]) * k, dy = (h[((y + 1) & m) * size + x] - h[((y - 1) & m) * size + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    d[i] = 127.5 - dx / l * 127.5; d[i + 1] = 127.5 - dy / l * 127.5; d[i + 2] = 127.5 + 127.5 / l; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(2 * HALF / mm); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
/** The grain as light and dark specks, to lay over a color. */
function specks({ size, h }, strength) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size), d = im.data;
  for (let i = 0; i < h.length; i++) { const v = h[i]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v > 0 ? 255 : 0; d[i * 4 + 3] = Math.min(150, Math.abs(v) ** (v > 0 ? 1.7 : 1) * strength * 255); }
  x.putImageData(im, 0, 0); return c;
}

/** Turned brushing: streaks a few millimetres long that run round the ring (U), each a few hundredths wide. */
function streaks(aniso) {
  const w = 512, h = 256, r = rng(11), a = new Float32Array(w * h), d = new Uint8Array(w * h * 4);
  for (let n = 0; n < 5200; n++) { const y = (r() * h) | 0, x0 = (r() * w) | 0, len = 40 + r() * r() * 300, v = (r() - 0.5) * 2; for (let i = 0; i < len; i++) a[y * w + ((x0 + (i | 0)) % w)] += v * Math.sin(Math.PI * i / len); }
  for (let i = 0; i < a.length; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.max(120, Math.min(255, 222 + 15 * a[i])); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 9 / 5);   // the ring's V is mm / 9
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

function stroke(x, word) {
  x.lineCap = x.lineJoin = 'round';
  x.save(); x.translate(-word.at[0] / word.px, word.y + word.at[1] / word.px); x.scale(1 / word.px, -1 / word.px);
  for (const [w, d] of word.strokes) { x.lineWidth = w; x.stroke(new Path2D(d)); }
  x.restore();
}
function paint(x, k, face, g) {
  const disc = (r, c) => { x.fillStyle = hex(c); x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.fill(); };
  disc(HALF * 1.5, face.field); disc(face.ringKind === 'none' ? D.ring0 : (D.ring0 + D.ring1) / 2, face.center);
  // the fine grain sparkles; the coarse one shows by its relief, and only a little by its color
  const pale = new THREE.Color(face.field).getHSL({}).l, tile = specks(g, face.grain === 'coarse' ? 0.035 : face.ringKind === 'grooved' ? 0.012 : pale > 0.8 ? 0.05 : pale > 0.5 ? 0.09 : 0.05);
  const p = x.createPattern(tile, 'repeat'), s = g.mm / g.size;
  x.save(); x.scale(s, s); x.fillStyle = p; x.fillRect(-HALF / s, -HALF / s, 2 * HALF / s, 2 * HALF / s); x.restore();
  // the two grooves of a dial without a ring of its own lie in their own shade
  if (face.ringKind === 'none') for (const [w, a] of [[0.26, 0.25], [0.18, 0.35], [0.1, 0.35]]) { x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = w; for (const r of [D.ring0, D.ring1]) { x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.stroke(); } }
  for (let i = 0; i < 60; i++) {
    const five = i % 5 === 0, w = five ? D.fiveW : MIN_W;
    x.save(); x.rotate(-i * 6 * DEG); x.fillStyle = hex(five ? face.five : face.minute); x.beginPath(); x.roundRect(-w / 2, D.min0, w, D.min1 - D.min0, 0.035); x.fill(); x.restore();
  }
  x.strokeStyle = x.fillStyle = hex(face.text);
  stroke(x, HERMES);
  x.lineWidth = SWISS.pen;
  for (const [d, at] of SWISS.letters) { x.save(); x.rotate(at / SWISS.r); x.translate(0, -flatR(SWISS.r)); x.scale(SWISS.cap, -SWISS.cap * (flatR(SWISS.r + 0.1) - flatR(SWISS.r - 0.1)) / 0.2); x.stroke(new Path2D(d)); x.restore(); }
}

/** Leaves out what lies over a convex, anticlockwise outline: a triangle that crosses it is cut along its edges. */
function cutOut(g, hole) {
  const src = g.index ? g.toNonIndexed() : g, names = Object.keys(src.attributes), out = Object.fromEntries(names.map((n) => [n, []]));
  const box = [0, 1].flatMap((k) => [Math.min(...hole.map((p) => p[k])), Math.max(...hole.map((p) => p[k]))]);
  const off = {}; let wide = 0; for (const n of names) { off[n] = wide; wide += src.attributes[n].itemSize; }
  const at = off.position, emit = (P) => { for (let i = 1; i < P.length - 1; i++) for (const v of [P[0], P[i], P[i + 1]]) for (const n of names) for (let k = 0; k < src.attributes[n].itemSize; k++) out[n].push(v[off[n] + k]); };
  for (let t = 0; t < src.attributes.position.count; t += 3) {
    let P = [0, 1, 2].map((i) => names.flatMap((n) => { const a = src.attributes[n]; return Array.from({ length: a.itemSize }, (_, k) => a.array[(t + i) * a.itemSize + k]); }));
    const X = P.map((v) => v[at]), Y = P.map((v) => v[at + 1]);
    if (Math.max(...X) < box[0] || Math.min(...X) > box[1] || Math.max(...Y) < box[2] || Math.min(...Y) > box[3]) { emit(P); continue; }
    for (let i = 0; i < hole.length && P.length; i++) {
      const a = hole[i], b = hole[(i + 1) % hole.length], side = (v) => (b[0] - a[0]) * (v[at + 1] - a[1]) - (b[1] - a[1]) * (v[at] - a[0]), inn = [], outer = [];
      P.forEach((v, j) => { const w = P[(j + 1) % P.length], s = side(v), q = side(w); (s >= 0 ? inn : outer).push(v); if (s * q < 0) { const u = s / (s - q), m = v.map((c, k) => c + (w[k] - c) * u); inn.push(m); outer.push(m); } });
      if (outer.length > 2) emit(outer);
      P = inn.length > 2 ? inn : [];
    }
  }
  const r = new THREE.BufferGeometry(); for (const n of names) r.setAttribute(n, new THREE.Float32BufferAttribute(out[n], src.attributes[n].itemSize)); return r;
}

export function buildDial({ M, F, face, renderer, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso || 8, add = (g, m, name, casts) => group.add(mesh(g, m, name, casts));
  const none = face.ringKind === 'none', coarse = face.grain === 'coarse', ringZ = none ? D.dialZ : D.dialZ - D.ringDrop;
  // ---- color and grain
  const t0 = performance.now(), g = grain(face.grain), size = Math.min(4096, renderer?.capabilities?.maxTextureSize || 4096), { c, x, k } = mmCanvas(size, HALF);
  paint(x, k, face, g);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const relief = normals(g, aniso), ms = performance.now() - t0;
  if (ms > 2000) report.warnings.push(`dial: painted in ${Math.round(ms)} ms`);
  const fieldM = new THREE.MeshPhysicalMaterial({ color: tone(face.field), map, normalMap: relief, normalScale: new THREE.Vector2(1, 1).multiplyScalar(coarse ? 0.8 : face.ringKind === 'grooved' ? 0.12 : 0.45), roughness: coarse ? 0.5 : 0.62, metalness: 0, specularIntensity: coarse ? 0.6 : 0.4 });

  // ---- the window: along the radius at dateAt, its figures' tops towards 1 o'clock
  const turn = (90 - D.dateAt) * DEG, co = Math.cos(turn), si = Math.sin(turn), mid = (D.date0 + D.date1) / 2;
  const place = ([u, v]) => [(mid + u) * co - v * si, (mid + u) * si + v * co];
  const U = (D.date1 - D.date0) / 2, V = D.dateW / 2, box = [[-U, -V], [U, -V], [U, V], [-U, V]], win = eased(box, () => D.dateCorner * 1.25).map(place);

  // ---- the plate: middle, outer field and bowl, with small eased edges at the ring
  const lip = 0.035, r0 = D.ring0 - GAP / 2, r1 = D.ring0 + GAP / 2, r2 = D.ring1 - GAP / 2, r3 = D.ring1 + GAP / 2, z = D.dialZ;
  const flat = (a, b, n = 2) => Array.from({ length: n + 1 }, (_, i) => [a + (b - a) * i / n, z]);
  const bowl = Array.from({ length: 15 }, (_, i) => { const r = D.bowlR + (D.dialR - D.bowlR) * Math.sin(i / 14 * Math.PI / 2); return [r, dialZ(r)]; });
  const plate = none
    // no ring: one surface with two soft grooves
    ? [[[0.01, z], ...[D.ring0, D.ring1].flatMap((r) => [-0.17, -0.12, -0.07, 0, 0.07, 0.12, 0.17].map((d) => [r + d, z - 0.075 * Math.cos(Math.min(1, Math.abs(d) / 0.15) * Math.PI / 2) ** 1.5])), [12.8, z], ...bowl]]
    : [[[0.01, z], [4, z], [r0 - lip, z]], [[r0 - lip, z], [r0 - lip * 0.3, z - lip * 0.3], [r0, z - lip]], [[r3, z - lip], [r3 + lip * 0.3, z - lip * 0.3], [r3 + lip, z]], [...flat(r3 + lip, 12.8, 1), ...bowl]];
  const planar = (geo) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), q = flatR(r) / (r * 2 * HALF); uv.setXY(i, 0.5 + p.getX(i) * q, 0.5 + p.getY(i) * q); } return geo; };
  // lathe wants its section anticlockwise: from the outside in
  const spin = (runs, o) => lathe(runs.map((r) => [...r].reverse()).reverse(), { segs: 192, ...o });
  add(planar(cutOut(spin(plate), win)), fieldM, 'dial plate');

  if (!none) {
    const deep = z - D.ringDrop - GAP_DEEP, wall = (a, za, b, zb) => [[a, za], [b, zb]];
    const pale = new THREE.Color(face.field).getHSL({}).l > 0.85;
    const gapM = new THREE.MeshStandardMaterial({ color: pale && face.ringKind === 'grooved' ? mix(face.field, 0x000000, 0.35) : 0x0b0b0c, roughness: 0.75 });
    add(cutOut(spin([wall(r0, z - lip, r0, deep), wall(r0, deep, r1, deep), wall(r1, deep, r1, ringZ), wall(r2, ringZ, r2, deep), wall(r2, deep, r3, deep), wall(r3, deep, r3, z - lip)]), win), gapM, 'dial ring gaps');
    let ringM, ring = [[[r1, ringZ], [r2, ringZ]]];
    if (face.ringKind === 'brushed') {
      // anisotropy alone gives the two fans of light; the streaks are its own, long and round the middle
      ringM = new THREE.MeshPhysicalMaterial({ color: face.ring, metalness: 0.85, roughness: 0.4, anisotropy: 0.8, anisotropyRotation: Math.PI / 2, map: streaks(aniso), userData: { sparkle: { room: 'sharp', strength: 1 } } });
    } else ringM = new THREE.MeshPhysicalMaterial({ color: toned(face.ring), roughness: face.ringKind === 'smooth' ? 0.42 : 0.55, metalness: 0, specularIntensity: 0.55 });
    if (face.ringKind === 'grooved') {          // [R] eight turned circles, 408396WW00_front_wm_101
      const n = 8, m = 8, w = (r2 - r1 - 0.1) / n; ring = [[[r1, ringZ], ...Array.from({ length: n * m + 1 }, (_, i) => [r1 + 0.05 + w * i / m, ringZ - 0.055 * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / m))]), [r2, ringZ]]];
    }
    add(cutOut(spin(ring, { segs: face.ringKind === 'grooved' ? 256 : 720 }), win), ringM, 'dial ring');
  }

  // ---- hour bars: paint with a little body
  const bars = new Mould(), w = D.barW / 2, e = 0.03;
  for (let h = 0; h < 12; h++) {
    const arc = (y, a) => Array.from({ length: 9 }, (_, i) => { const t = (a + i * 22.5) * DEG; return [w * Math.cos(t), y + w * Math.sin(t)]; }), L = [...arc(D.bar1 - w, 0), ...arc(D.bar0 + w, 180)];
    const a = -h * 30 * DEG, rot = L.map(([p, q]) => [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)]), top = inset(rot, e);
    bars.strip(rot, ringZ - 0.005, rot, ringZ + BAR_UP * 0.4).strip(rot, ringZ + BAR_UP * 0.4, top, ringZ + BAR_UP).cap(top, [], ringZ + BAR_UP);
  }
  add(bars.geometry(), new THREE.MeshStandardMaterial({ color: face.bar, roughness: 0.55 }), 'hour bars');

  // ---- numerals: 4 to 7 stand with their feet outward, the others with their heads
  const metal = new Mould(), top = new Mould(), fill = new Mould(); let lost = 0;
  for (let h = 1; h < 13; h++) {
    const inward = h > 3 && h < 8, a = -h * 30 * DEG + (inward ? Math.PI : 0), y = inward ? -NUM_R : NUM_R, ca = Math.cos(a), sa = Math.sin(a);
    for (const loops of number(h)) lost += framed(metal, top, fill, loops.map((l) => l.map((p) => [p[0] * ca - (p[1] + y) * sa, p[0] * sa + (p[1] + y) * ca, p[2]])), { z0: z - 0.02, z1: z + D.numUp, e: 0.03, frame: D.numFrame, low: 0.025 });
  }
  if (lost > 0.01) report.warnings.push(`dial: the numerals miss ${lost.toFixed(3)} mm2`);
  const paintFrame = face.frameKind === 'paint';
  const sideM = new THREE.MeshPhysicalMaterial({ color: face.frame, metalness: paintFrame ? 0 : 1, roughness: 0.2 });
  // the frame's top is flat and satin, and must never turn into a black mirror
  const topM = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(face.frame).multiplyScalar(paintFrame ? 1 : 0.72), metalness: paintFrame ? 0 : 0.35, roughness: 0.42 });
  add(metal.geometry(), sideM, 'numeral sides', true); add(top.geometry(), topM, 'numeral frames');
  const lumeM = new THREE.MeshStandardMaterial({ color: face.fill, roughness: 0.6 });
  if (face.glows !== false) lumeM.userData.lume = { color: GLOW, strength: 0.9 };
  add(fill.geometry(), lumeM, 'numeral lume');

  // ---- the window's sides, and the disc of dates behind it
  const sloped = face.dateKind === 'sloped', [ground, figure] = face.date;
  const low = (sloped ? eased(box.map(([u, v]) => [u - Math.sign(u) * SLOPE, v - Math.sign(v) * SLOPE]), () => D.dateCorner * 1.25) : eased(box, () => D.dateCorner * 1.25)).map(place).reverse(), high = [...win].reverse();
  const edge = new Mould(), zr = ringZ;
  // its upper edge follows the step at the ring
  edge.strip(low, discZ - 0.02, high, z - 0.002);
  if (!none) for (let i = 1; i < edge.P.length; i += 3) { const r = Math.hypot(edge.P[i - 1], edge.P[i]); if (edge.P[i + 1] > discZ + 0.1 && r < D.ring1) edge.P[i + 1] = zr - 0.002; }
  add(edge.geometry(), new THREE.MeshStandardMaterial({ color: sloped ? toned(mix(ground, face.field, 0.5)).multiplyScalar(0.8) : ground, roughness: 0.6 }), 'date window edge');
  add(lathe([[[12.0, discZ], [8.5, discZ]]], { segs: 96 }), new THREE.MeshStandardMaterial({ color: sloped ? toned(ground) : ground, roughness: 0.6 }), 'date disc');
  const figures = mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: figure, roughness: 0.55 }), 'date figures'); group.add(figures);
  let shown = 0;
  const tick = (date) => {
    const n = date.getDate(); if (n === shown) return; shown = n;
    const alone = n < 10, s = (alone ? DATE_ONE : DATE_CAP) / 2.58, thin = alone ? 0.05 : sloped ? 0.05 : 0.085, m = new Mould();
    for (const loops of number(n)) { const L = loops.map((l) => inset(l, thin).map((p) => place([p[0] * s, p[1] * s]))); m.cap(L[0], L.slice(1), discZ + 0.02); }
    figures.geometry.dispose(); figures.geometry = m.geometry();
  };
  tick(new Date());
  return { group, tick };
}
