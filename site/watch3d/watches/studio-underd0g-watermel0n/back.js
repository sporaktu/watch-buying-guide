// The screwed case back, drawn as you look at it (x to the right, 12 up, the crown on the left); a height H towards the viewer is the world's
// z = -H. A flat lettered ring, a hollow slope round it, six square slots for the watchmaker's key, a bright chamfer down to the sapphire.
// Radii and angles are read off Monochrome's straight-on picture of this very watch (21.9 px a mm at the ring); the slope's shape and the
// slots' depth off Worn & Wound's side picture and the maker's oblique one.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { arcOf, outlines } from './lettering.js';
import { engrave, face } from './engrave.js';

const T = Math.PI * 2, RAD = Math.PI / 180;
const TOP = -D.backZ, LIP = 1.0;            // [R] side picture: the slope starts 1.0 under the band
const cove = (r) => LIP + (TOP - LIP) * Math.min(1, Math.max(0, (D.backR - r) / (D.backR - D.backDishR))) ** 1.3;
const SLOT_W = 1.0, SLOT_R = 15.0, SLOT_OUT = 16.6, FLOOR = cove(SLOT_OUT);   // [R] half its width, its inner end, and where its floor runs out into the slope
const LEAN = 0.09;                          // [E] how far the slots' walls lean in on their way down: they show as a bright and a dark edge from straight behind
const LETTER_DEPTH = 0.07;                  // [E]
// Clockwise from the first word after the slot at 26 degrees; each is centred between two slots, and spans what it spans on the picture.
const WORDS = [['Studio Underd\u03b8g', 296, 44], ['ASSEMBLED IN', 356, 41], ['GREAT BRITAIN', 56, 40.5], ['ST-1901B MOVT.', 116, 43], ['01WMB 2405', 176, 33], ['WR 5ATM', 236, 25]];

const at = (r, a) => [r * Math.sin(a), r * Math.cos(a)];     // a: clockwise from 12

/** Quads between rows of points; it faces up (+Z) unless `out` says which way. `round` gives the slope's own normals, so that its pieces meet without a seam. */
function skin(rows, out = [0, 0, 1], round = false) {
  const P = [], I = [], U = [], n = rows[0].length;
  for (const row of rows) for (const p of row) { P.push(...p); U.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); }
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < n; j++) { const a = (i - 1) * n + j - 1, b = a + 1, c = i * n + j, d = c - 1; I.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  let s = 0; const N = g.attributes.normal; for (let i = 0; i < N.count; i++) s += N.getX(i) * out[0] + N.getY(i) * out[1] + N.getZ(i) * out[2];
  if (s < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
  if (round) {
    const Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), r = Math.hypot(x, y), k = -(cove(r + 0.01) - cove(r - 0.01)) / 0.02, l = Math.hypot(k, 1); N2(g, i, x / r * k / l, y / r * k / l, 1 / l); }
  }
  return g.toNonIndexed();
}
const N2 = (g, i, x, y, z) => g.attributes.normal.setXYZ(i, x, y, z);

/** The bead-blasted skin: a fine, even, directionless grain as a normal map, one tile over 3 mm (the dents are about 0.03 mm). */
function blasted() {
  const n = 512, h = new Float32Array(n * n), px = new Uint8Array(n * n * 4); let seed = 77;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 15000; k++) {     // little round dents, laid over one another, wrapping round at the tile's edges
    const cx = rnd() * n, cy = rnd() * n, r = 2.2 + rnd() * 3.2, d = 0.4 + rnd() * 0.6, R = Math.ceil(r);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const q = (x * x + y * y) / (r * r); if (q < 1) h[(Math.floor(cy + y + n) & (n - 1)) * n + (Math.floor(cx + x + n) & (n - 1))] -= d * (1 - q) * (1 - q); }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const at2 = (i, j) => h[((j + n) & (n - 1)) * n + ((i + n) & (n - 1))], dx = (at2(x + 1, y) - at2(x - 1, y)) * 0.8, dy = (at2(x, y + 1) - at2(x, y - 1)) * 0.8, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    px[i] = 127.5 - dx / l * 127.5; px[i + 1] = 127.5 - dy / l * 127.5; px[i + 2] = 127.5 + 127.5 / l; px[i + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

export function buildBack({ M, F }) {
  const group = new THREE.Group(), own = [];
  const add = (name, list, mat) => { const m = new THREE.Mesh(merge(list), mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const tint = (m, color, more = {}) => { const c = m.clone(); if (color) c.color.set(color); Object.assign(c, more); own.push(c); return c; };

  const grain = blasted(), skinned = (color, k, rough) => tint(F.blast, color, { normalMap: grain, normalScale: new THREE.Vector2(k, k), roughness: rough });

  // --- the lettered ring: one flat face, notched by the slots, with every letter a hole in it
  const slots = Array.from({ length: 6 }, (_, k) => (D.backTurn + 60 * k) * RAD), rim = [];
  const local = (a, x, y) => [y * Math.sin(a) + x * Math.cos(a), y * Math.cos(a) - x * Math.sin(a)];      // x across the slot, y outward along it
  const edgeA = Math.asin(SLOT_W / D.backDishR), yAt = (r) => Math.sqrt(r * r - SLOT_W * SLOT_W);
  slots.forEach((a, k) => {
    rim.push(local(a, -SLOT_W, yAt(D.backDishR)), local(a, -SLOT_W, SLOT_R), local(a, SLOT_W, SLOT_R), local(a, SLOT_W, yAt(D.backDishR)));
    const from = a + edgeA, to = (k < 5 ? slots[k + 1] : slots[0] + T) - edgeA;
    for (let i = 1; i < 44; i++) rim.push(at(D.backDishR, from + (to - from) * i / 44));
  });
  const cut = { holes: [], islands: [], walls: [], floors: [] };
  for (const [word, deg, span] of WORDS) {
    const e = engrave(outlines(word, { cap: D.backTextCap, steps: 8, fit: span * RAD * D.backTextR }, arcOf(D.backTextR - D.backTextCap / 2, deg)), TOP, LETTER_DEPTH);
    for (const k of Object.keys(cut)) cut[k].push(...e[k]);
  }
  const window0 = Array.from({ length: 200 }, (_, i) => at(D.backFlatR, i / 200 * T));
  add('back ring', [face(rim, [window0, ...cut.holes], TOP), ...cut.islands], skinned(0xbcbdbf, 0.2, 0.45));
  add('back letters', [...cut.walls], tint(F.blast, 0xa3a5a8, { roughness: 0.3 }));
  add('back letter floors', cut.floors, tint(F.blast, 0x8d8f92, { roughness: 0.5 }));

  // --- the hollow slope between the slots, cut down to the slots' floor inside them, and the lip it ends on
  const slope = [], walls = [], edges = [], rs = Array.from({ length: 13 }, (_, i) => D.backDishR + (D.backR - D.backDishR) * i / 12), inSlot = [D.backDishR, 16.2, 16.35, 16.5, SLOT_OUT, ...rs.filter((r) => r > SLOT_OUT + 0.05)];
  slots.forEach((a, k) => {
    const next = k < 5 ? slots[k + 1] : slots[0] + T;
    slope.push(skin(rs.map((r) => { const e = Math.asin(SLOT_W / r); return Array.from({ length: 41 }, (_, i) => [...at(r, a + e + (next - a - 2 * e) * i / 40), cove(r)]); }), undefined, true));
    slope.push(skin(inSlot.filter((r) => r >= SLOT_OUT - 1e-9).map((r) => { const e = Math.asin(SLOT_W / r); return Array.from({ length: 7 }, (_, i) => [...at(r, a - e + 2 * e * i / 6), cove(r)]); }), undefined, true));
    // the slot: floor, inner end, two sides
    const W0 = SLOT_W - LEAN, R0 = SLOT_R + LEAN, xs = Array.from({ length: 9 }, (_, i) => -W0 + W0 * i / 4);
    walls.push(skin([xs.map((x) => [...local(a, x, R0), FLOOR]), xs.map((x) => [...local(a, x, Math.sqrt((SLOT_OUT + 0.01) ** 2 - x * x)), FLOOR])]));
    edges.push(skin([[TOP, SLOT_W, SLOT_R], [FLOOR, W0, R0]].map(([h, w, y]) => [-w, w].map((x) => [...local(a, x, y), h])), [Math.sin(a), Math.cos(a), 0]));
    for (const s of [-1, 1]) {
      const ys = [SLOT_R, ...inSlot.filter((r) => r <= SLOT_OUT + 1e-9).map(yAt)], h = (y) => Math.max(FLOOR, cove(Math.hypot(SLOT_W, y)));
      edges.push(skin([ys.map((y) => [...local(a, s * SLOT_W, y), h(y)]), ys.map((y, i) => [...local(a, s * W0, i ? y : R0), FLOOR - 0.002])], [-s * Math.cos(a), s * Math.sin(a), 0]));
    }
  });
  add('back slope', slope, skinned(0xaeb0b2, 0.2, 0.41));
  add('back key slots', walls, skinned(0xb4b5b7, 0.22, 0.42));
  add('back key slot walls', edges, tint(F.blast, 0xa9aaac, { roughness: 0.32 }));
  add('back edge', [lathe([[[D.backR, 0.3], [D.backR, LIP - 0.04]], [[D.backR, LIP - 0.04], [D.backR - 0.04, LIP + 0.015]]], { segs: 200 }),
    // the chamfer round the window, and the short wall it ends in
    lathe([[[D.backFlatR, TOP], [D.backGlassR + 0.02, TOP - 0.17]], [[D.backGlassR + 0.02, TOP - 0.17], [D.backGlassR, TOP - 0.24], [D.backGlassR, TOP - 0.7]]], { segs: 200 })], F.steel);

  // --- the sapphire, its seat, and the dark well the movement stands in
  const h = -D.backGlassZ, low = h - D.backGlassThick, r = D.backGlassR - 0.05;
  add('back window gasket', [lathe([[[D.backGlassR + 0.05, h - 0.12], [r - 0.02, h - 0.12]]], { segs: 160 })], F.gasket);
  const quiet = (m, k) => { const c = tint(m, null); c.specularIntensity *= k; if (c.envMapIntensity !== undefined) c.envMapIntensity *= 0.6; return c; };
  const shell = (name, runs, mat) => { const m = add(name, [lathe(runs, { segs: 160 })], mat); m.castShadow = m.receiveShadow = false; };
  shell('crystal back outer', [[[r, h - 0.4], [r, h - 0.08]], [[r, h - 0.08], [r - 0.08, h]], [[r - 0.08, h], [0, h]]], quiet(M.crystal, 0.55));
  shell('crystal back inner', [[[r, low], [0, low]]], quiet(M.crystalInner, 0.4));
  const well = tint(F.dark, null, { side: THREE.DoubleSide });
  add('back well', [lathe([[[D.backGlassR + 0.02, TOP - 0.68], [D.backGlassR + 0.02, low - 0.05]], [[D.backGlassR + 0.02, low - 0.05], [D.moveR + 0.25, low - 0.05]], [[D.moveR + 0.25, low - 0.05], [D.moveR + 0.25, -D.moveFace + 0.1]]], { segs: 128 })], well);
  return { group, dispose() { for (const m of own) m.dispose(); grain.dispose(); } };
}
