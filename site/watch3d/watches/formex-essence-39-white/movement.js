// The Sellita SW200-2 as it shows through the back glass: the balance in its well at 12 under its cock with index, stud and
// shock setting, the automatic bridge with a reversing wheel in each of its two crescents, the second wheel and the gilt
// ratchet wheel below it, the crown wheel at the left, blued screws, and Formex's skeleton rotor over all. Everything is
// brushed, mostly from 12 to 6: none of the pictures shows perlage or stripes. Outlines and heights: movement-shapes.js.
// Built as you look at the back: x to the right, y up (12), z toward you; back.js turns the group round, so x and z here are
// minus the watch's. One mesh a material, and one for each part that turns.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly, lathe, merge, gridGeo, roundPoly } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, jewel, centred, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { soft } from '../../kit/soft.js';
import { textRing } from './letters.js';
import { MARK } from './logo.js';
import * as S from './movement-shapes.js';

const { Z, TAU, DEG, ring, arcPts, ccw, BALANCE } = S;
const loose = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre', 'color'].includes(k)) o.deleteAttribute(k); return o; };
export const join = (list) => merge(list.map(loose));
const both = (p) => [p.top, p.edge];
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.02, z1: z, bevel: 0 }).top;
const about = (p, c = BALANCE) => p.map(q => [q[0] + c[0], q[1] + c[1]]);

/** Holds a metal's mirror image of the room below white: true up to `knee`, then it levels off within `room` above it. The
 *  soft box behind the watch would otherwise bleach every plate that faces it. (As on the Formex Aria.) gain: how much of the
 *  room's light it gives back; the room is dimmer behind the watch than the table the pictures were taken on. */
export function calm(m, { gain = 1, knee = 0.34, room = 0.36 } = {}) {
  const [g, k, w] = [gain, knee, room].map(v => v.toFixed(3));
  const make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (shader, renderer) => {
    make.call(m, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 s = reflectedLight.indirectSpecular * ${g}; float l = max(s.r, max(s.g, s.b));
        if (l > ${k}) s *= (${k} + ${w} * (1.0 - exp((${k} - l) / ${w}))) / l;
        reflectedLight.indirectSpecular = s; }`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}-calm-${g}-${k}-${w}`;
  return m;
}

/** How far each end of a stroke reaches past its last point: `want`, or less where it would close on the stroke's own middle
 *  bar (an S). h: half the stroke's width; gap: the air kept. */
export function reaches(p, want, h, gap) {
  const n = p.length, ray = (q, d, from, to) => {
    let best = Infinity;
    for (let i = from; i < to; i++) {
      const a = p[i], b = p[i + 1], e = [b[0] - a[0], b[1] - a[1]], det = d[1] * e[0] - d[0] * e[1]; if (Math.abs(det) < 1e-9) continue;
      const w = [a[0] - q[0], a[1] - q[1]], t = (w[1] * e[0] - w[0] * e[1]) / det, u = (d[0] * w[1] - d[1] * w[0]) / det;
      if (t > 1e-3 && u >= 0 && u <= 1) best = Math.min(best, t);
    }
    return best;
  };
  const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return [ray(p[0], unit(p[1], p[0]), 2, n - 1), ray(p[n - 1], unit(p[n - 2], p[n - 1]), 0, n - 3)].map(t => Math.min(want, t - h - gap));
}

/** A slotted head, a little domed so that it mirrors more than one tone: { head, floor }, the floor being the slot's. */
export function domedScrew(at, r, z, deg, { slot = 0.16, rise = 0.05, tall = 0.05 } = {}) {
  const s = r * slot, up = (x, y) => z + tall + r * rise * (1 - (x * x + y * y) / (r * r)), parts = [];
  const NI = 7, NJ = 13, uv = (i, j, o) => { o[0] = j / NJ; o[1] = i / NI; };
  const edge = (i, j) => { const y = s + (r * 0.999 - s) * Math.sin(Math.PI / 2 * i / (NI - 1)), w = Math.sqrt(Math.max(0, r * r - y * y)); return [w * Math.sin(Math.PI * (j / (NJ - 1) - 0.5)), y]; };
  for (const turn of [0, Math.PI]) {
    const top = gridGeo(NI, NJ, (i, j, o) => { [o[0], o[1]] = edge(i, j); o[2] = up(o[0], o[1]); }, uv, { flip: true });
    const a0 = Math.asin(s / r), side = gridGeo(2, 16, (i, j, o) => { const a = a0 + (Math.PI - 2 * a0) * j / 15; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i ? z + tall : z - 0.02; }, uv, { flip: true });
    const wall = gridGeo(2, 9, (i, j, o) => { [o[0], o[1]] = edge(0, j * 1.5); o[2] = i ? up(o[0], o[1]) : z; }, uv);
    for (const g of [top, side, wall]) { g.rotateZ(turn); parts.push(loose(g)); }
  }
  const l = Math.sqrt(r * r - s * s), floor = flat([[-l, -s], [l, -s], [l, s], [-l, s]], z + 0.012), place = (g) => { g.rotateZ(deg * DEG); g.translate(at[0], at[1], 0); return g; };
  return { head: place(merge(parts)), floor: place(floor) };
}

/** A polyline with d mm cut off its beginning. */
function cut(p, d) {
  while (p.length > 2) { const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); if (l > d + 1e-4) break; d -= l; p = p.slice(1); }
  const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), t = Math.min(0.9, Math.max(0, d) / l);
  return [[p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t], ...p.slice(1)];
}

/** Polylines as flat strips `w` wide at height z, mitred at the corners, with square ends: print. */
export function strips(lines, w, z) {
  const P = [], N = [], U = [], h = w / 2;
  for (const l of lines) {
    let p = l.filter((q, i) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-5), n = p.length;
    const closed = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-4;
    let [first, last] = closed ? [0, 0] : reaches(p, h * 0.9, h, w * 0.62);        // a heavy S would else close into an 8
    if (first < 0) { p = cut(p, -first); first = 0; }
    if (last < 0) { p = cut(p.slice().reverse(), -last).reverse(); last = 0; }
    n = p.length;
    const dir = (i) => { const a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const side = p.map((q, i) => {
      const a = i ? dir(i - 1) : (closed ? dir(n - 2) : dir(0)), b = i < n - 1 ? dir(i) : (closed ? dir(0) : dir(n - 2)), m = [-(a[1] + b[1]), a[0] + b[0]], k = 2 / Math.max(0.5, m[0] ** 2 + m[1] ** 2);
      const e = closed ? 0 : i === 0 ? -first : i === n - 1 ? last : 0, c = [q[0] + a[0] * e, q[1] + a[1] * e];
      return [[c[0] + m[0] * k * h, c[1] + m[1] * k * h], [c[0] - m[0] * k * h, c[1] - m[1] * k * h]];
    });
    for (let i = 0; i + 1 < n; i++) for (const [a, b, c] of [[side[i][1], side[i + 1][1], side[i + 1][0]], [side[i][1], side[i + 1][0], side[i][0]]]) {
      const t = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0 ? [a, c, b] : [a, b, c];     // inside a tight corner the strip folds over
      for (const q of t) { P.push(q[0], q[1], z); N.push(0, 0, 1); U.push(q[0], q[1]); }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  return g;
}

/** Soft darkness round raised parts on a see-through film: the page's lamps throw no shadows in here. Drawn by the processor
 *  (willReadFrequently), as a graphics card's canvas can come back blank. clip: draw only inside; wipe: clear it first. */
function dusk(layers, aniso, half, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = soft(c.getContext('2d', { willReadFrequently: true })), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  const trace = (l) => { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  for (const { shapes, holes = [], blur = 0.4, dark = 0.6, clip = null, wipe = false } of layers) {
    x.save();
    if (clip) { x.beginPath(); clip.forEach(trace); x.clip(); if (wipe) x.clearRect(-half, -half, 2 * half, 2 * half); }
    x.filter = `blur(${(blur * k).toFixed(1)}px)`; x.fillStyle = `rgba(6,7,9,${dark})`;
    for (const s of shapes) { x.beginPath(); for (const l of [s, ...holes]) trace(l); x.fill('evenodd'); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
}

/** M, F: the kit's and the watch's materials. into: lists for what the back's own meshes take in: { polished, bright, gap }. */
export function buildMovement({ M, F, frozen, into }) {
  const group = new THREE.Group(); group.name = 'calibre SW200-2';
  const K = makeFinishes(M), aniso = M.maxAniso || 8, up = 90 * DEG, glare = 0.05, own = [];
  const add = (g, mat, name, to = group) => { const m = new THREE.Mesh(g, mat); m.name = name; to.add(m); own.push(g); return m; };
  // a fine even satin: the kit's coarsest scratch is 8.3 times `fine`, and at 0.04 it read as the stripes of a plank
  const metal = (color, angle, roughness = 0.42, gain = 1.45) => calm(K.brushed({ color, angle, roughness, fine: 0.015, tone: 0.1, relief: 0.05, glare }), { gain });
  const ruby = K.ruby.clone(); ruby.color.set(0x6a1458); ruby.emissive.set(0x4c0c42); ruby.emissiveIntensity = 0.32;      // purple in the pictures, not red
  const blue = F.screwBlue.clone(); blue.color.set(0x487ab0); blue.roughness = 0.34; calm(blue, { gain: 1.3 });      // calmer than the dial's blues
  const print = F.print.clone(); print.color.set(0x0a2d55);      // darker than the dial's print: (18,42,66) in the picture
  // brass, copper and gold in one mesh: the vertex colour holds what each differs by from the pale gold
  const COPPER = [1.06, 0.77, 0.7], DARK = [0.5, 0.34, 0.24], pale = K.grain({ color: 0xe8d3ac, roughness: 0.34, ownCentre: true, tone: 0.1, glare: 0.3 }); pale.vertexColors = true;
  const mats = {
    top: metal(0xe8ebef, up), side: metal(0xe1e4e9, 125 * DEG), low: metal(0xa4a6ab, 60 * DEG, 0.5),
    blue, ruby, gilt: calm(pale, { gain: 1.55, knee: 0.5, room: 0.4 }),
    rotor: metal(0xeaedf1, up, 0.4),
  };
  const still = { top: [], side: [], low: [], blue: [], ruby: [], gilt: [] };
  const { polished, bright, gap } = into;
  const put = (p, top, edge = polished) => { still[top].push(p.top); (typeof edge === 'string' ? still[edge] : edge).push(p.edge); };
  const wall = (r, z0, z1, c, list) => { const g = lathe([[[r, z0], [r, z1]]], { segs: 32 }); g.translate(c[0], c[1], 0); list.push(g); };
  const gilt = (p, c, list = still.gilt, tint = [1, 1, 1]) => list.push(...both(p).map(q => {
    const g = centred(loose(q), c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(tint, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }));

  // ---- the main plate, its rim, what lies under the balance
  const well = S.BASE_HOLES.map(([p, r]) => ring(r, p, 40));
  still.low.push(flat(ring(11.75, [0, 0], 120), Z.base, well)); gap.push(flat(ring(11.8, [0, 0], 48), Z.back));
  const [r0, r1, a0, a1] = S.RIM_PLATE, rimHoles = S.RIM_HOLES.filter(([p, r]) => Math.hypot(...p) - r > r0 && Math.hypot(...p) + r < r1), rim = [...arcPts(r1, a0, a1), ...arcPts(r0, a1, a0)];
  put(plate(rim, { holes: rimHoles.map(([p, r]) => ring(r, p, 28)), z0: Z.base, z1: Z.rim, bevel: 0.05, holeBevel: 0.03 }), 'low');
  gap.push(flat(ccw(S.RIM_SLIT), Z.rim + 0.015));
  for (const [p, r] of S.RIM_HOLES) if (!rimHoles.some(h => h[0] === p)) gap.push(flat(ring(r, p, 36).map(q => { const d = Math.hypot(...q); return d > r1 - 0.02 ? [q[0] * (r1 - 0.02) / d, q[1] * (r1 - 0.02) / d] : q; }), Z.rim + 0.015));
  for (const p of S.PALLET) put(plate(ccw(p), { z0: Z.base, z1: Z.under, bevel: 0.05 }), 'low');

  // ---- the bridges at the two sides and the crown wheel's corner
  put(plate(ccw(S.RIGHT), { z0: Z.base, z1: Z.right - 0.09, bevel: 0.05 }), 'side');
  put(plate(ccw(S.RIGHT_PAD), { z0: Z.base, z1: Z.right, bevel: 0.05 }), 'side');
  put(plate(ccw(S.LEFT_UPPER), { z0: Z.base, z1: Z.left, bevel: 0.05 }), 'side');
  put(plate(ccw(S.LEFT_LOWER), { z0: Z.base, z1: Z.left, bevel: 0.05 }), 'top');
  const gear = (k, z, thick, o = {}) => { const w = S.WHEELS[k], p = wheel({ r: w.r, teeth: w.teeth, depth: w.depth, spokes: 0, z0: z - thick, z1: z, ...o }); for (const g of both(p)) g.translate(w.at[0], w.at[1], 0); return p; };
  for (const [k, z] of [['crown', Z.crown], ['small', Z.crown - 0.12]]) put(gear(k, z, 0.3), 'side');
  gap.push(flat(ring(S.WHEELS.crown.r, S.WHEELS.crown.at, 64), Z.crown - 0.27));
  put(plate(ring(2.15, S.WHEELS.crown.at, 56), { holes: [ring(1.75, S.WHEELS.crown.at, 48)], z0: Z.crown - 0.02, z1: Z.crown + 0.16, bevel: 0.05 }), 'top');
  gilt(gear('ratchet', Z.ratchet, 0.22), S.WHEELS.ratchet.at); gilt(gear('second', Z.second, 0.13), S.WHEELS.second.at);

  // ---- the automatic bridge: flange, raised middle, the double step between them
  put(plate(ccw(S.FLANGE), { holes: S.CRESCENTS, z0: Z.flangeFoot, z1: Z.flange, bevel: 0.04, holeBevel: 0 }), 'side');
  put(plate(ccw(S.PLATFORM), { holes: S.CRESCENTS, z0: Z.flange - 0.01, z1: Z.bridge, bevel: 0.05, holeBevel: 0.03 }), 'top');
  const [s0, s1] = S.SHELF, sm = (s0 + s1) / 2, zm = (Z.bridge + Z.flange) / 2;
  for (const [a, b] of S.SHELF_ARCS) {
    const o = { segs: Math.ceil((b - a) / 3), phi0: a * DEG, phiLen: (b - a) * DEG };
    still.top.push(lathe([[[sm + 0.2, zm - 0.07], [s0 + 0.09, zm + 0.02]]], o), lathe([[[s1, Z.flange], [s1 - 0.05, Z.flange + 0.12], [sm + 0.2, zm - 0.07]], [[s0 + 0.09, zm + 0.02], [s0 + 0.03, zm + 0.12], [s0 - 0.01, Z.bridge - 0.03]]], o));
  }
  for (const [p, r, z] of S.PINS) { gap.push(flat(ring(r + 0.045, p, 28), z + 0.012)); const q = plate(ring(r, p, 28), { z0: z, z1: z + 0.05, bevel: 0.035 }); bright.push(q.top); polished.push(q.edge); }
  for (const [p, r, z] of S.HOLES) gap.push(flat(ring(r, p, 28), z + 0.012));
  for (const [k, [p, r, z0]] of Object.entries(S.RUBIES)) { const z = k === 'third' ? Z.second - 0.24 : z0, j = jewel(p, r, z + 0.03, { segs: 28 }); still.ruby.push(j.stone); if (j.pivot) bright.push(j.pivot); if (k !== 'third') bright.push(flat(ring(r * 0.3, p, 20), z + 0.018)); if (k !== 'third') gap.push(flat(ring(r + 0.03, p, 28), z + 0.012)); }

  // ---- the cock, the index, the stud and the shock setting
  put(plate(ccw(S.COCK), { holes: [S.INDEX_ROOM], z0: Z.cockFoot, z1: Z.cock, bevel: 0.05, holeBevel: 0.1 }), 'top');
  still.top.push(flat(insetPoly(ccw(S.INDEX_ROOM), -0.03), Z.cock - 0.15)); gap.push(flat(ccw(S.COCK_GAP), Z.cock + 0.014), strips(S.SCALE, 0.05, Z.cock + 0.014));
  const near = (r, n = 64) => ring(r, BALANCE, n);
  put(plate(ccw(S.INDEX), { holes: [near(1.52)], z0: Z.cock - 0.08, z1: Z.index, bevel: 0.045 }), 'top');
  put(plate(near(1.55), { holes: [near(1.26)], z0: Z.cock, z1: Z.carrier, bevel: 0.045 }), 'top');
  put(plate(ccw(S.STUD_ARM), { z0: Z.carrier - 0.2, z1: Z.carrier - 0.02, bevel: 0.05 }), 'top');
  put(plate(near(1.25), { holes: [near(1.0)], z0: Z.cock, z1: Z.block, bevel: 0.05 }), 'top');
  still.low.push(flat(near(1.02), Z.block - 0.14));
  const goldP = (l, z0, z1, b, holes = []) => gilt(plate(ccw(l), { holes, z0, z1, bevel: b, holeBevel: b }), BALANCE);
  goldP(about(S.LYRE), Z.block - 0.06, Z.block + 0.02, 0.02, [about(S.LYRE_HOLE)]); for (const t of S.LYRE_TABS) goldP(about(t), Z.block - 0.04, Z.block + 0.03, 0.015);
  goldP(S.STUD, Z.carrier - 0.3, Z.carrier + 0.06, 0.05); gap.push(flat(ring(0.09, S.STUD_PIN, 16), Z.carrier + 0.072));
  still.ruby.push(jewel(BALANCE, S.JEWEL_R, Z.block - 0.01, { pivot: false, segs: 40 }).stone, flat(near(S.JEWEL_R * 0.3, 20), Z.block - 0.12));
  { const [p, r, z, deg] = S.INDEX_SCREW, s = domedScrew(p, r, z - 0.12, deg, { slot: 0.13, rise: 0.05, tall: 0.1 }); bright.push(s.head); still.low.push(s.floor); gap.push(flat(ring(0.7, p, 36), Z.cock - 0.135)); }

  // ---- blued screws; the slots are bare metal
  const seats = { A: Z.cock, B: -1.97, C: Z.bridge, D: -0.72, E: Z.right, F: Z.flange, G: Z.ratchet, H: -1.98 };
  for (const [k, [p, r, hole, , deg]] of Object.entries(S.BLUED)) {
    const z = seats[k], s = domedScrew(p, r, z + 0.02, deg); still.blue.push(s.head); still.top.push(s.floor);
    if (hole) { gap.push(flat(ring(hole, p, 36), z + 0.013)); if ('ABDH'.includes(k)) wall(hole, z - (k === 'D' ? 0.4 : 0.9), z + 0.013, p, still.side); }
  }

  // ---- the rotor's bearing: black gap with its balls, copper ring, steel bush, blued screw. It stands still [E]
  {
    const B = S.BOSS, r = (a, b, z0, z1, bevel = 0.03) => plate(ring(b, [0, 0], 72), { holes: [ring(a, [0, 0], 72)], z0, z1, bevel });
    gap.push(flat(ring(B.gap[1] + 0.03, [0, 0], 64), Z.rotor - 0.09));
    const tooth = Array.from({ length: 160 }, (_, i) => { const a = TAU * i / 160, q = B.toothed[1] + (i % 4 < 2 ? 0.035 : -0.012); return [q * Math.cos(a), q * Math.sin(a)]; });
    gap.push(flat(tooth, Z.rotor + 0.018, [ring(B.toothed[0], [0, 0], 96)]));
    gilt(r(B.copper[0], B.copper[1], -0.1, Z.boss, 0.035), [0, 0], still.gilt, COPPER); put(r(B.bush[0], B.bush[1], -0.1, Z.boss + 0.05, 0.06), 'top');
    gap.push(flat(ring(B.bush[0] + 0.02, [0, 0], 40), Z.boss - 0.06)); const s = domedScrew([0, 0], B.screw - 0.03, Z.boss - 0.05, B.screwDeg, { slot: 0.15 }); still.blue.push(s.head); still.top.push(s.floor);
    for (const a of B.balls) { const b = new THREE.SphereGeometry(0.085, 10, 8), q = (B.gap[0] + B.gap[1]) / 2; b.translate(q * Math.cos(a * DEG), q * Math.sin(a * DEG), Z.rotor - 0.03); polished.push(b); }
  }
  for (const [k, list] of Object.entries(still)) { const m = add(join(list), mats[k], `movement ${k}`); m.receiveShadow = true; }

  // ---- what turns
  const turning = (c, name) => { const g = new THREE.Group(); g.position.set(c[0], c[1], 0); g.name = name; group.add(g); return g; };
  const reversers = ['reverser1', 'reverser2'].map((k, i) => {
    const w = S.WHEELS[k], g = turning(w.at, `reversing wheel ${i + 1}`), list = [];
    const one = (z, phase, o, tint) => gilt(wheel({ r: w.r, teeth: w.teeth, depth: w.depth, rim: 0.42, hub: 0.75, spokes: 5, spokeW: 0.4, z0: z - 0.12, z1: z, bevel: 0.02, phase, ...o }), [0, 0], list, tint);
    one(Z.reversers, 0); one(Z.reversers - 0.42, Math.PI / w.teeth, { spokes: 0 }, DARK);
    add(join(list), mats.gilt, 'reversing wheel', g); return g;
  });
  const balance = turning(BALANCE, 'balance');
  {
    const [ro, ri] = S.RIM, list = [], z = Z.balance; gilt(plate(ring(ro, [0, 0], 128), { holes: [ring(ri, [0, 0], 128)], z0: z - 0.34, z1: z, bevel: 0.04 }), [0, 0], list);
    const half = [[0.4, 0.24], [2.8, 0.2], [3.35, 0.25], [3.7, 0.4], [ri + 0.06, 0.72]], arm = ccw([...half, ...half.map(([x, y]) => [x, -y]).reverse()]);
    for (let i = 0; i < S.ARMS; i++) gilt(plate(S.turned(arm, i * 360 / S.ARMS), { z0: z - 0.24, z1: z - 0.08, bevel: 0.03 }), [0, 0], list);
    gilt(plate(ring(0.62, [0, 0], 32), { z0: z - 0.3, z1: z + 0.02, bevel: 0.05 }), [0, 0], list); add(join(list), mats.gilt, 'balance', balance);
  }
  const spring = hairspring({ r0: 0.7, r1: 2.25, turns: 11, width: 0.035, height: 0.12, z: Z.spring, color: 0x565b6a });
  spring.position.set(...BALANCE, 0); spring.rotation.z = 27 * DEG; group.add(spring); own.push(spring.geometry);

  const rotor = turning([0, 0], 'rotor');
  {
    const body = plate(ccw(S.rotorOutline(S.ROTOR_FLAT)), { holes: [S.ROTOR_OPENING, ring(S.BOSS.gap[1], [0, 0], 64)], z0: Z.rotorFoot, z1: Z.rotor, bevel: 0.035, holeBevel: 0.045 });
    const [e0, e1] = S.ROTOR_ENDS, [o0, o1] = S.OPENING_ENDS, R = S.ROTOR_R, sweep = (run, a, b) => lathe([run], { segs: 128, phi0: a * DEG, phiLen: (b - a) * DEG });
    const slope = Z.rotor - Z.rotorBevel, turned = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 9, u.getX(i) * 9); return g; }, tops = [body.top, sweep([[S.OPENING_R + 0.01, Z.rotorFoot + 0.02], [S.OPENING_R + 0.01, Z.rotorHeavy]], o0, o1)], edges = [body.edge];
    // the broad slope outside runs from pale to dark in the pictures: its upper part is brushed along its length, its foot polished
    tops.push(turned(sweep([[R - 0.2, slope + 0.19], [S.ROTOR_FLAT + 0.1, Z.rotor - 0.06], [S.ROTOR_FLAT - 0.045, Z.rotor + 0.001]], e0, e1)));
    edges.push(sweep([[R, slope - 0.05], [R - 0.02, slope], [R - 0.2, slope + 0.19]], e0, e1), sweep([[R, Z.rotorHeavy], [R, slope - 0.05]], e0, e1));
    // the weight's two ends, under the arms' upper edges
    const end = [[S.OPENING_R, Z.rotorHeavy], [R, Z.rotorHeavy], [R, slope], [S.ROTOR_FLAT, Z.rotor - 0.03], [S.OPENING_R, Z.rotor - 0.03]];
    for (const [a, side] of [[e0, 1], [e1, -1]]) { const g = flat(side > 0 ? end.map(([x, y]) => [-x, y]).reverse() : end, 0), p = g.attributes.position, n = g.attributes.normal, y = R * Math.sin(a * DEG) - 0.004; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i), y, p.getY(i)); n.setXYZ(i, 0, 1, 0); } tops.push(facing(g)); }
    add(join(tops), mats.rotor, 'rotor', rotor).receiveShadow = true; add(join(edges), M.polished, 'rotor edges', rotor);
    const P = S.PRINT, z = Z.rotor + 0.012, lines = P.lines.flatMap(([str, cap, wide, r, deg, width]) => textRing(str, cap, r, deg, { inward: true, wide, width }));
    const mark = roundPoly(MARK.map(([x, y, r]) => [x * P.mark.scale + P.mark.at[0], y * P.mark.scale + P.mark.at[1], r * P.mark.scale]), 0, 4);
    add(join([strips(lines, P.weight, z), flat(insetPoly(ccw(mark), -0.03), z)]), print, 'rotor print', rotor);
  }

  // ---- dusk: on the lower storeys, and a softer one that goes round with the rotor
  const film = (g, mat, name, to = group) => { const m = add(g, mat, name, to); m.renderOrder = 2; return m; };
  const high = [S.COCK, S.FLANGE], rightAll = [S.RIGHT, S.RIGHT_PAD], disc = ring(11.7, [0, 0], 96), wellRing = [near(S.RIM[0])];
  film(join([flat(disc, Z.base + 0.02), ...S.PALLET.map(p => flat(ccw(p), Z.under + 0.02)), flat(rim, Z.rim + 0.03), flat(ccw(S.RIGHT), Z.right - 0.07), flat(ccw(S.RIGHT_PAD), Z.right + 0.02), flat(ccw(S.INDEX_ROOM), Z.cock - 0.13), flat(ccw(S.LEFT_UPPER), Z.left + 0.02), flat(ccw(S.LEFT_LOWER), Z.left + 0.02)]),
    dusk([{ shapes: [...high, S.LEFT_UPPER, S.LEFT_LOWER, ...rightAll, rim], blur: 0.45, dark: 0.62 }, { shapes: wellRing, holes: [near(S.RIM[1])], blur: 0.35, dark: 0.5 }, { shapes: S.PALLET, blur: 0.16, dark: 0.5 },
      { shapes: high, blur: 0.4, dark: 0.6, clip: [...rightAll, S.LEFT_UPPER, S.LEFT_LOWER, rim], wipe: true }, { shapes: [disc], holes: [ring(11.3, [0, 0], 96)], blur: 0.35, dark: 0.7, clip: [rim] },
      { shapes: [S.INDEX], blur: 0.1, dark: 0.7, clip: [S.INDEX_ROOM], wipe: true }], aniso, 12, 1536), 'dusk on the lower storeys');
  film(flat(ring(11.7, [0, 0], 96), Z.rotorFoot - 0.035), dusk([{ shapes: [S.ROTOR], holes: [insetPoly(ccw(S.ROTOR_OPENING), 0.02)], blur: 0.32, dark: 0.8 }], aniso, 12, 1024), 'dusk under the rotor', rotor);

  // ---- the motion
  const rest = S.ROTOR_REST * DEG, hang = rotorSwing({ heavy: -Math.PI / 2, rest, pull: 34, drag: 1.4, rotor, clear: 3 }), AMPLITUDE = 2.4, twist = S.ARM * DEG;
  const still0 = [9, 9].map(a => a * DEG);
  const tick = (date, dt, camera, parent) => {
    const b = frozen ? { swing: 0 } : beat(date, 4), a = hang.step(dt, camera, parent, frozen);
    balance.rotation.z = twist + AMPLITUDE * b.swing; spring.userData.wind(AMPLITUDE * b.swing);
    rotor.rotation.z = a; reversers[0].rotation.z = still0[0] + (a - rest) * 1.6; reversers[1].rotation.z = still0[1] - (a - rest) * 1.6;
  };
  tick(new Date(0), 0, null, group);
  const dispose = () => {
    own.forEach(g => g.dispose()); spring.material.dispose();
    const kits = new Set([...Object.values(M), ...Object.values(F)]), seen = new Set([...Object.values(K), ...Object.values(mats)]);
    group.traverse(o => { if (o.isMesh) seen.add(o.material); });
    for (const m of seen) if (m && m.isMaterial && !kits.has(m)) { if (m.map) m.map.dispose(); m.dispose(); }
  };
  return { group, tick, dispose, moving: { balance, hairspring: spring, rotor, reversers } };
}

/** Turns every triangle so that it faces the way its normals say. */
function facing(g) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, v = (i) => new THREE.Vector3().fromBufferAttribute(p, i);
  for (let i = 0; i < p.count; i += 3) {
    const a = v(i), b = v(i + 1), c = v(i + 2), m = b.clone().sub(a).cross(c.clone().sub(a));
    if (m.dot(new THREE.Vector3().fromBufferAttribute(n, i)) < 0) { p.setXYZ(i + 1, c.x, c.y, c.z); p.setXYZ(i + 2, b.x, b.y, b.z); const q = [u.getX(i + 1), u.getY(i + 1)]; u.setXY(i + 1, u.getX(i + 2), u.getY(i + 2)); u.setXY(i + 2, ...q); }
  }
  return g;
}
