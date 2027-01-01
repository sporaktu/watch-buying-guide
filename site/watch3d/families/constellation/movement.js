// Omega calibre 8700, self-winding, as it shows through the glass back of the 29 mm: barrel, ring bridge with its red jewel count, the
// automatic bridge with its two reversing wheels, the balance with its bridge, and the rotor over them.
//
// Built facing +Z in a frame where x runs right and y up as seen from behind with 12 up (the crown is on the LEFT); the group is turned
// half round about Y, so nothing is mirrored. A height h there is minus the watch's own z.
//
// Where things lie [R]: everything not under the rotor was read off the maker's straight picture of the back (131.20.29.20.02.002,
// portrait1, 27.3 px/mm, middle 801, 990). What the rotor hides there (the balance, its bridge, three screws) comes from the maker's
// three-quarter picture of the calibre: its camera was solved from the rotor's red letters (0.13 mm off on average), so those places are
// good to about 0.4 mm. Heights are [E]. The serial number on the balance bridge belongs to one watch and is left off.
//
// The rotor rests with its weight towards 6, as in the maker's picture of the watch. As the reader turns the watch it hangs and swings,
// and then the balance shows.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge, rng } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { beat, centred, domed, hairspring, jewel, makeFinishes, plate, ringPts, rotorSwing, screw, wheel } from '../../kit/finishes.js';
import { OMEGA, fillShapes, scaled } from './letters.js';
import { fit } from './finish.js';

const mix = (a, b, t) => a + (b - a) * t;
const C = (r, clock) => polar(r, clock);
/** Points at radius r from clock angle a to b. */
const run = (r, a, b, step = 2) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => C(r, a + (b - a) * i / n)); };
const sector = (r0, r1, a, b) => [...run(r1, a, b), ...run(r0, b, a)];
const hole = (at, r, n = 40) => ringPts(r, n, at[0], at[1]);
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;
/** A smooth line through points (Catmull-Rom), open. */
function curve(pts, n = 5) {
  const out = [], at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  return [...out, pts.at(-1)];
}
/** A curved bar along points, w wide, with round ends. */
function ribbon(pts, w) {
  const n = pts.length, L = [], R = [], W = (i) => (Array.isArray(w) ? w[i] : w) / 2;
  const dir = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const cap = (i, s) => { const [x, y] = dir(i), r = W(i); return Array.from({ length: 5 }, (_, k) => { const f = Math.PI * (k + 1) / 6; return [pts[i][0] + s * r * (Math.cos(f) * y + Math.sin(f) * x), pts[i][1] + s * r * (-Math.cos(f) * x + Math.sin(f) * y)]; }); };
  for (let i = 0; i < n; i++) { const [x, y] = dir(i), r = W(i); L.push([pts[i][0] - y * r, pts[i][1] + x * r]); R.push([pts[i][0] + y * r, pts[i][1] - x * r]); }
  return [...R, ...cap(n - 1, 1), ...L.reverse(), ...cap(0, -1)];
}

// ------------------------------------------------------------------------------------------------- places and heights
const FLOOR = 0.45, RING = 1.74, OUTER = 1.68, DISC = 1.56, AUTO = 1.66, RIM = 1.76;       // tops: main plate, ring bridge, outer bridges, the disc inside it, automatic bridge, its rim
const WEB = 2.42, WEIGHT = 2.6, UNDER = 1.92;                                               // the rotor's plate, its weight, its lowest point
const BARREL = [-1.25, 4.2], REVERSE = [1.18, 4.0], DRIVEN = [3.54, 2.17], GILT = [4.35, -0.05], CLICK = [-4.3, 3.35];     // [R] axes
const BALANCE = [-1.1, -5.5], BALANCE_R = 3.65;                                             // [R3]
const RED = '#b3171d', RED_RING = '#cf3a1f';                                                // [R] the rotor's letters, the ring's

// ------------------------------------------------------------------------------------------------- Geneva waves in arabesque
const ARMS = 40, HALF = 10.4;      // [R] bands round the circle: 9 degrees each on the rotor's outer edge
/** Clock angle of a band's edge at radius r, against the edge at 8.55 [R]. */
const swirl = (r) => { const d = 8.55 - r; return 6.7 + 3.6 * d - 0.17 * d * d; };
/** The waves as three maps: colour, normal, and the way the cutter's fine grooves run. A cutter's groove is an arc across its band. */
function waves(size) {
  const N = 4096, next = rng(8700), tone = new Float32Array(N), col = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), way = new Uint8Array(size * size * 4);
  const soft = Array.from({ length: N / 16 }, () => next() - 0.5);
  for (let i = 0; i < N; i++) { const f = i / 16, k = f | 0, t = f - k; tone[i] = 0.5 * mix(soft[k % soft.length], soft[(k + 1) % soft.length], t) + 0.5 * Math.sin(TAU * 455 * i / N + 4 * soft[(k >> 2) % soft.length]); }
  const band = Array.from({ length: ARMS }, () => [next() * 30, 0.95 + 0.08 * next()]), mm = 2 * HALF / size, per = 360 / ARMS;
  for (let j = 0, k = 0; j < size; j++) {
    const y = (j + 0.5) * mm - HALF;
    for (let i = 0; i < size; i++, k += 4) {
      const x = (i + 0.5) * mm - HALF, r = Math.hypot(x, y); col[k + 3] = nor[k + 3] = way[k + 3] = 255;
      if (r < 0.6 || r > HALF) { col[k] = col[k + 1] = col[k + 2] = 214; nor[k] = nor[k + 1] = 128; nor[k + 2] = 255; way[k] = 255; way[k + 1] = 128; continue; }
      let u = (Math.atan2(x, y) / DEG - swirl(r)) / per; u -= Math.floor(u / ARMS) * ARMS;
      const b = Math.min(ARMS - 1, u | 0), t = u - b, wide = r * TAU / ARMS, dip = 1 - Math.sqrt(1 - 0.92 * t * t), line = r + wide * dip + band[b][0], n = ((line * 95) | 0) & (N - 1);
      // the groove's own direction: round the circle, bent outward as it crosses the band
      const bend = 0.92 * t / Math.sqrt(1 - 0.92 * t * t), ox = x / r, oy = y / r, l = Math.hypot(1, bend), ax = (oy * -1 * bend + ox) / l, ay = (ox * bend + oy) / l;
      const far = Math.min(1, r / 4), fine = (tone[(n + 1) & (N - 1)] - tone[n]) * 0.16 * far, lean = (t - 0.5) * 0.34;
      const nx = -ax * fine + oy * lean, ny = -ay * fine - ox * lean, nl = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nor[k] = 128 + 127 * nx * nl; nor[k + 1] = 128 + 127 * ny * nl; nor[k + 2] = 128 + 127 * nl;
      way[k] = 128 + 127 * ax; way[k + 1] = 128 + 127 * ay; way[k + 2] = 255;
      const edge = Math.min(t, 1 - t) * wide, v = Math.min(255, Math.max(0, 255 * band[b][1] * (0.98 - 0.22 * t * t + 0.13 * tone[n] * far) + (edge < 0.022 ? (t < 0.5 ? 12 : -46) : 0)));
      col[k] = col[k + 1] = col[k + 2] = v;
    }
  }
  return [col, nor, way];
}

/** Capitals round a circle, their feet outward, from the clock angle of the first letter's middle to that of the last one's. */
function around(x, text, r, from, to, cap, { pen = 0.05, weight = 600 } = {}) {
  x.font = `${weight} ${cap / 0.7 * 100}px Jost`;
  const w = [...text].map((ch) => (ch === ' ' ? 0.34 * cap : x.measureText(ch).width / 100)), len = w.reduce((a, b) => a + b, 0), ends = (w[0] + w.at(-1)) / 2;
  const arc = Math.abs(to - from) * DEG * r, gap = (arc - (len - ends)) / Math.max(1, text.length - 1); let at = 0;
  [...text].forEach((ch, i) => {
    if (i) at += w[i - 1] / 2 + gap + w[i] / 2;
    const a = from + Math.sign(to - from) * at / r / DEG, [px, py] = C(r, a);
    x.save(); x.translate(px, py); x.rotate((180 - a) * DEG); x.scale(0.01, -0.01); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 200 * pen;
    x.fillText(ch, 0, cap * 50); if (pen > 0) x.strokeText(ch, 0, cap * 50); x.restore();
  });
}

/** The rotor's plan, weight towards -Y [R]: half a disc whose straight side swells round the hub. */
const SIDE = -0.72;
const SWELL = [[-6.2, SIDE], [-5.4, -0.62], [-4.6, 0.02], [-3.85, 0.95], [-3.2, 1.85], [-2.4, 2.58], [-1.35, 3.16], [0, 3.42], [1.2, 3.2], [2.15, 2.68], [2.9, 1.95], [3.35, 1.2], [3.85, 0.4], [4.55, -0.25], [5.3, -0.6], [6.2, SIDE]];
function rotorPlan(r) {
  const a = Math.asin(-SIDE / r), rim = Array.from({ length: 121 }, (_, i) => { const t = Math.PI + a + (Math.PI - 2 * a) * i / 120; return [r * Math.cos(t), r * Math.sin(t)]; });
  return [...rim, ...curve(SWELL.slice().reverse(), 4)];
}
/** A ring's lower part, cut off at the rotor's straight side. */
function under(r0, r1) {
  const arc = (r) => { const a = Math.asin(-SIDE / r); return Array.from({ length: 101 }, (_, i) => { const t = Math.PI + a + (Math.PI - 2 * a) * i / 100; return [r * Math.cos(t), r * Math.sin(t)]; }); };
  return [...arc(r1), ...arc(r0).reverse()];
}
/** The opening beside the hub [R]. */
const SLOT = curve([[-5.0, -2.76], [-5.38, -2.45], [-5.22, -1.95], [-4.6, -1.7], [-4.0, -1.7], [-3.5, -2.0], [-2.95, -2.62], [-2.2, -3.24], [-1.15, -3.7], [0, -3.84], [1.15, -3.68], [2.15, -3.12], [2.8, -2.42], [3.35, -1.88], [4.05, -1.72], [4.85, -1.92], [5.2, -2.4], [4.98, -2.84], [4.4, -2.88], [3.85, -2.95], [2.95, -3.8], [1.8, -4.5], [0, -4.92], [-1.85, -4.48], [-2.95, -3.85], [-3.85, -3.08], [-4.3, -2.78], [-5.0, -2.76]], 4).slice(0, -1);

export default (size) => {
  const { D } = size, H = -D.backZ;

  async function buildMovement({ M, renderer, frozen = false, report }) {
    await document.fonts.load('600 40px Jost');
    const began = performance.now(), group = new THREE.Group(), cal = new THREE.Group(), mine = [], keep = (o) => (mine.push(o), o);
    group.name = 'movement'; cal.name = 'calibre 8700'; cal.rotation.y = Math.PI; group.add(cal);
    const F = makeFinishes(M), aniso = Math.min(8, M.maxAniso || 8);
    const image = (source, { n = 0, colour = false, half = HALF } = {}) => {
      const t = keep(n ? new THREE.DataTexture(source, n, n, THREE.RGBAFormat) : new THREE.CanvasTexture(source));
      if (n) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; }
      if (colour) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso; t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5); t.needsUpdate = true;      // uv are mm
      return t;
    };
    const side = fit(renderer, 1536), [col, nor, way] = await kept('constellation-29', 'calibre 8700 waves', [ARMS, side], () => waves(side).map((data) => ({ data, width: side, height: side })));

    // a movement lies flat and mirrors the dark floor, so all of its steel is partly matt
    const metal = (color, roughness, more = {}) => keep(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }));
    const mats = {
      wave: metal(0xe9e8e6, 0.36, { anisotropy: 0.72, map: image(col.data, { n: col.width, colour: true }), normalMap: image(nor.data, { n: nor.width }), anisotropyMap: image(way.data, { n: way.width }) }),
      ring: keep(F.brushed({ color: 0xe0dfdd, angle: 62 * DEG, fine: 0.05, roughness: 0.4, tone: 0.2 })),
      weight: keep(F.brushed({ color: 0xc9c8c6, angle: 35 * DEG, fine: 0.04, roughness: 0.42, glare: 0.2 })),
      frost: metal(0xd9d8d6, 0.55), pearled: keep(F.perlage({ pitch: 0.8, dish: 0.07, color: 0xd6d5d2, roughness: 0.4, anisotropy: 0.6 })),
      polished: metal(0xe4e4e3, 0.17), steel: metal(0xdedddb, 0.3), sun: keep(F.sunburst({ color: 0xcfcecb, rays: 420, roughness: 0.33, tone: 0.28 })),
      snail: keep(F.grain({ color: 0xd4d3d0, fine: 0.09, roughness: 0.36, ownCentre: true })), drum: keep(F.sunburst({ color: 0x5b5b5e, rays: 700, roughness: 0.42, ownCentre: true })),
      gun: metal(0x6d6e72, 0.32), black: metal(0x424348, 0.24), slot: metal(0x8f8f92, 0.4), gold: metal(0xc39c52, 0.3),
      ruby: keep(F.ruby.clone()), shade: keep(F.shadow.clone()), soot: metal(0x1d1c1c, 0.5, { metalness: 0.25 }),
    };
    mats.ruby.color.set(0x9a2050); mats.ruby.emissive.set(0xa03464); mats.ruby.emissiveIntensity = 0.4;       // [R] 165,55,100 in the middle tone
    // the lamps stand near: their own mirror images would burn the waves out
    mats.wave.userData.sparkle = mats.ring.userData.sparkle = { strength: 0.8 };

    const still = {}, put = (key, ...g) => { (still[key] ||= []).push(...g); };
    const slab = (key, outline, z0, z1, o = {}) => { const { edge = 'polished', at, ...rest } = o, p = plate(outline, { z0, z1, bevel: 0.05, ...rest }); if (at) centred(p.top, at); put(key, p.top); put(edge, p.edge); };
    const fix = (at, r, z, deg, key = 'black') => { const s = screw(at, r, z - 0.3, z, deg, { slot: 0.15 }); put(key, s.head); put(key === 'black' ? 'gun' : 'slot', s.slot); };
    const stone = (at, r, z) => { const j = jewel(at, r, z, { segs: 28 }); put('ruby', j.stone, flat(hole(at, r * 0.3, 14), z - r * 0.33)); put('polished', j.pivot); };
    const well = (at, r, z) => { put('polished', lathe([[[r, 0], [r - 0.1, -0.14], [r - 0.1, -0.5]]], { segs: 40 }).translate(at[0], at[1], z)); put('shade', flat(hole(at, r, 32), z - 0.45)); };

    // the plate and the dark ring round the works
    slab('pearled', ringPts(10.2, 128), 0.05, FLOOR);
    slab('gun', ringPts(10.22, 128), FLOOR - 0.05, 1.15, { holes: [ringPts(9.62, 120)], edge: 'gun' });
    // wheels
    const cog = (key, at, r, teeth, depth, z0, z1, o = {}) => { const g = wheel({ r, teeth, depth, z0, z1, spokes: 0, ...o }), set = (q) => q.translate(at[0], at[1], 0); put(key, centred(set(g.top), at)); put(o.edge || 'steel', set(g.edge)); };
    cog('drum', BARREL, 4.8, 112, 0.2, 0.6, 1.3, { edge: 'steel' });
    cog('snail', REVERSE, 2.66, 58, 0.24, 0.95, 1.36); cog('drum', DRIVEN, 2.42, 54, 0.22, 0.98, 1.3, { edge: 'gun' });
    cog('gold', GILT, 1.66, 44, 0.16, 0.9, 1.25, { edge: 'gold' }); cog('steel', CLICK, 2.0, 26, 0.42, 1.0, 1.42, { edge: 'gun' });
    // what lies round the barrel
    slab('pearled', [...run(9.35, -34, 15), [2.0, 7.7], [0, 7.2], [-3.4, 6.4]], FLOOR, 0.98);
    slab('pearled', [[-8.95, 3.05], [-8.6, 4.0], [-7.95, 5.05], [-6.95, 6.3], [-5.5, 7.55], [-4.35, 8.3], [-5.0, 7.7], [-5.7, 6.75], [-6.1, 5.5], [-6.35, 4.75], [-6.85, 3.4], [-7.7, 2.85]].reverse(), FLOOR, 1.5, { holes: [hole([-6.9, 5.1], 0.4)] });
    put('polished', flat(hole([-6.88, 5.06], 0.19, 20), 1.42)); fix([-7.55, 4.0], 0.77, 1.72, -62, 'polished');
    slab('steel', [[2.0, 9.0], [3.1, 8.75], [4.0, 8.4], [4.15, 7.95], [3.4, 7.25], [2.55, 7.45], [1.95, 7.72]].reverse(), FLOOR, 1.6); fix([2.5, 8.15], 0.46, 1.74, 82, 'polished'); fix([3.45, 8.18], 0.27, 1.7, 0, 'gun');
    // the ring with the jewel count, bitten by the click wheel at its inner edge
    const bite = (r, c) => { const d = Math.hypot(...CLICK), off = (c - Math.atan2(CLICK[0], CLICK[1]) / DEG) * DEG, R = 2.18, s = d * Math.sin(off); return Math.abs(s) < R && Math.cos(off) > 0 ? Math.max(r, d * Math.cos(off) + Math.sqrt(R * R - s * s)) : r; };
    const inner = Array.from({ length: 84 }, (_, i) => { const c = 71 - 2 * i; return C(Math.min(7.5, bite(6.96, c)), c); });
    slab('ring', [...run(7.86, -95, 71), ...inner], FLOOR, RING, { holes: [hole([-3.65, 6.4], 0.4)] });
    put('gun', flat(hole([-3.55, 6.42], 0.3, 24), RING - 0.2)); put('shade', flat(hole([-3.45, 6.47], 0.1, 14), RING - 0.18));
    // the outer bridges, a screw in each; the last two are under the resting rotor
    for (const [a, b, r0, r1, s, deg, key = 'wave'] of [[-103, -72, 7.95, 9.45, [-8.42, 1.72], -75, 'ring'], [26, 73, 7.98, 9.5, [7.3, 4.2], 72], [75.5, 117, 7.05, 9.52, [8.7, -0.25], -60], [-133.5, -104.5, 6.4, 9.5, [-8.5, -2.65], 30], [119, 146, 6.3, 9.5, [4.75, -5.95], 40]]) {
      slab(key, sector(r0, r1, a, b).reverse(), FLOOR, OUTER, { holes: [hole(s, 0.95)], holeBevel: 0.06 }); well(s, 0.93, OUTER - 0.05); fix(s, 0.74, OUTER - 0.06, deg);
    }
    slab('ring', sector(6.02, 6.94, 75.5, 117).reverse(), FLOOR, OUTER);
    // the disc inside the ring, open over the two reversing wheels
    const crescent = (at, r) => { const pts = [], n = 90; for (let i = 0; i < n; i++) { const a = TAU * i / n, p = [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]; if (Math.hypot(...p) > 5.5) pts.push(p); }
      const cut = pts.findIndex((p, i) => i && Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.6), arc = cut > 0 ? [...pts.slice(cut), ...pts.slice(0, cut)] : pts, clock = (p) => Math.atan2(p[0], p[1]) / DEG; return [...arc, ...run(5.48, clock(arc.at(-1)), clock(arc[0]))]; };
    slab('wave', sector(5.3, 6.86, -103, 73).reverse(), FLOOR, DISC, { holes: [crescent(REVERSE, 2.86), crescent(DRIVEN, 2.62)] });
    put('polished', flat(hole([3.95, 4.98], 0.2, 20), DISC + 0.02)); put('shade', flat(hole([3.95, 4.98], 0.3, 24), DISC + 0.01));
    // the automatic bridge: a disc with a raised polished rim, cut away over the balance
    const gap = curve([[-3.55, -4.5], [-3.3, -3.55], [-2.6, -2.98], [-1.9, -2.35], [-1.1, -2.15], [-0.2, -2.45], [0.5, -3.3], [1.05, -4.4], [1.35, -5.55]], 4), clockOf = (p) => Math.atan2(p[0], p[1]) / DEG;
    const seats = [[DRIVEN, 0.55], [GILT, 0.55], [REVERSE, 0.6], [[2.85, -3.2], 0.58], [[-4.2, -2.3], 0.74], [[-4.6, 3.55], 0.22], [[-2.75, 2.1], 0.5]];
    const lowest = clockOf(gap.at(-1)), left = clockOf(gap[0]) ;
    slab('wave', [...run(5.5, lowest, left - 0 + (left < lowest ? 0 : -360)), ...gap.slice(1, -1)].reverse(), 1.3, AUTO, { holes: seats.map(([p, r]) => hole(p, r, 32)), holeBevel: 0.04 });
    slab('polished', sector(5.46, 5.72, left, lowest).reverse(), 1.3, RIM, { bevel: 0.06 });
    for (const [p, r] of seats) put(r < 0.3 || p[0] === -2.75 ? 'shade' : 'gun', flat(hole(p, r, 28), 1.36));
    for (const p of [DRIVEN, GILT, [2.85, -3.2]]) stone(p, 0.52, AUTO - 0.05);
    put('polished', domed(flat(hole(REVERSE, 0.5), AUTO + 0.02), REVERSE, 0.5, 0.1)); fix([-4.2, -2.3], 0.58, AUTO - 0.02, -78);

    // under the rotor: the balance's bridge from its foot to the ring over the balance, with the bearing
    const foot = [-6.55, -6.05];
    slab('wave', [...sector(6.6, 9.5, -151, -135)].reverse(), FLOOR, OUTER, { holes: [hole(foot, 0.95)] }); well(foot, 0.93, OUTER - 0.05); fix(foot, 0.76, OUTER - 0.06, 20);
    slab('ring', ribbon(curve([[-5.4, -5.1], [-4.3, -4.95], [-3.2, -5.0], [-2.2, -5.25]], 4), 1.7), 1.32, OUTER);
    slab('steel', ringPts(1.55, 64, ...BALANCE), 1.3, OUTER + 0.02, { holes: [ringPts(0.86, 48, ...BALANCE)] });
    slab('steel', ribbon([[-1.35, -6.9], [-1.55, -7.75]], 1.1), 1.3, OUTER - 0.02); put('polished', flat(hole([-1.55, -7.7], 0.2, 18), OUTER + 0.005));
    slab('polished', ringPts(0.86, 48, ...BALANCE), 1.4, OUTER - 0.05, { holes: [ringPts(0.62, 40, ...BALANCE)] }); { const j = jewel(BALANCE, 0.6, OUTER - 0.06, { pivot: false, segs: 28 }); put('ruby', j.stone, flat(hole(BALANCE, 0.35, 20), OUTER - 0.1)); }
    stone([-2.25, -4.1], 0.33, 0.78); slab('steel', ribbon([[-2.6, -3.3], [-2.25, -4.1], [-2.5, -4.9]], [0.9, 1.05, 0.7]), FLOOR, 0.7);

    // what turns
    const turning = (at, name, parent = cal) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; parent.add(g); return g; };
    const mesh = (g, m, name, parent = cal) => { const o = new THREE.Mesh(g, m); o.name = name; parent.add(o); return o; };
    const plain = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(h.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(n)) h.deleteAttribute(n); return h; };
    const join = (list, what) => { const l = list.map(plain), any = l.some((g) => g.attributes.finCentre); if (any) for (const g of l) if (!g.attributes.finCentre) centred(g, [0, 0]); const g = merge(l); if (!g) throw new Error(`movement: could not merge ${what}`); return g; };
    const balance = turning(BALANCE, 'balance'), parts = [], add = (o, z0, z1, opt = {}) => { const p = plate(o, { z0, z1, bevel: 0.04, ...opt }); parts.push(p.top, p.edge); };
    add(ringPts(BALANCE_R, 96), 0.82, 1.08, { holes: [ringPts(BALANCE_R - 0.42, 88)] }); add(ringPts(0.6, 28), 0.82, 1.04);
    for (let i = 0; i < 4; i++) add(ribbon(Array.from({ length: 7 }, (_, k) => { const r = mix(0.35, BALANCE_R - 0.3, k / 6), a = (90 * i + 20 + 16 * (k / 6) ** 2) * DEG; return [r * Math.cos(a), r * Math.sin(a)]; }), 0.62), 0.84, 1.02);
    mesh(join(parts, 'the balance'), mats.soot, 'balance wheel', balance);
    const spring = hairspring({ r0: 0.42, r1: 2.1, turns: 12, width: 0.03, height: 0.08, z: 1.1, color: 0x2c2d33 }); spring.position.set(BALANCE[0], BALANCE[1], 0); cal.add(spring); keep(spring.material);

    // the rotor
    const rotor = turning([0, 0], 'rotor');
    const web = plate(rotorPlan(8.8), { holes: [SLOT, ringPts(2.0, 64)], z0: WEB - 0.24, z1: WEB, bevel: 0.06 }), weight = plate(under(8.66, 10.05), { z0: UNDER, z1: WEIGHT, bevel: 0.07 }), band = plate(under(6.62, 7.84), { z0: WEB - 0.02, z1: WEB + 0.035, bevel: 0.025 });
    mesh(web.top, mats.wave, 'rotor waves', rotor); mesh(weight.top, mats.weight, 'rotor weight', rotor); mesh(band.top, mats.frost, 'rotor band', rotor);
    mesh(join([web.edge, weight.edge, band.edge], 'the rotor\'s edges'), mats.polished, 'rotor edges', rotor);
    // its bearing: two polished rings, then the rayed disc with three rivets and the open middle
    mesh(lathe([[[2.92, WEB - 0.1], [2.92, WEB + 0.02], [2.84, WEB + 0.1]], [[2.84, WEB + 0.1], [2.62, WEB + 0.2], [2.5, WEB + 0.2], [2.44, WEB + 0.12]], [[2.44, WEB + 0.12], [2.34, WEB + 0.22], [2.2, WEB + 0.24], [2.1, WEB + 0.18], [2.1, WEB - 0.1]]], { segs: 128 }), mats.polished, 'rotor bearing', rotor);
    mesh(flat(ringPts(2.12, 72), WEB - 0.06), mats.shade, 'rotor bearing gap', rotor);
    const core = plate(ringPts(1.93, 96), { holes: [ringPts(0.46, 36)], z0: WEB - 0.1, z1: WEB + 0.16, bevel: 0.05 }); mesh(core.top, mats.sun, 'rotor core', rotor);
    const small = [core.edge], dark = [];
    for (let i = 0; i < 6; i++) { const a = (35 + 60 * i) * DEG; const p = plate([[-0.14, -0.12], [0.14, -0.12], [0.14, 0.12], [-0.14, 0.12]].map(([u, v]) => { const q = [2.02 + v, u]; return [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)]; }), { z0: WEB - 0.05, z1: WEB + 0.12, bevel: 0.02 }); small.push(p.top, p.edge); }
    for (const p of [[-1.12, 0.5], [0.92, 0.55], [-0.04, -1.2]]) { const q = plate(hole(p, 0.24, 24), { z0: WEB + 0.1, z1: WEB + 0.2, bevel: 0.05 }); small.push(q.top, q.edge); dark.push(flat(hole(p, 0.32, 24), WEB + 0.165)); }
    mesh(join(small, 'the rotor\'s small parts'), mats.polished, 'rotor rivets', rotor); mesh(join(dark, 'the rivets\' shade'), mats.gun, 'rotor rivet wells', rotor);
    { const j = jewel([0, -0.04], 0.32, WEB - 0.02, { segs: 24 }); mesh(join([j.stone, flat(hole([0, -0.04], 0.1, 12), WEB - 0.14)], 'the middle jewel'), mats.ruby, 'rotor jewel', rotor); }

    // the red words: a dark wall, the lacquer in it
    const inked = (paint, red, n = fit(renderer, 2048)) => { const { c, x } = mmCanvas(n, HALF); x.fillStyle = x.strokeStyle = '#5a1512'; paint(x, 0.035); x.save(); x.translate(0.006, -0.01); x.fillStyle = x.strokeStyle = red; paint(x, 0.008); x.restore(); return keep(new THREE.MeshStandardMaterial({ map: image(c, { colour: true }), transparent: true, roughness: 0.45, metalness: 0, depthWrite: false })); };
    const R = 7.23, names = mesh(flat(under(6.66, 7.8), WEB + 0.045), inked((x, pen) => {
      const [px, py] = C(R, 254.7), o = scaled(OMEGA, 0.76, 0, -0.38); x.save(); x.translate(px, py); x.rotate((180 - 254.7) * DEG); fillShapes(x, [o]); x.lineWidth = 2 * pen; x.beginPath(); o.outline.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); x.stroke(); x.restore();
      for (const [t, a, b] of [['OMEGA', 240.6, 216.1], ['MASTER', 204.7, 178.4], ['CO-AXIAL', 165.1, 129.4], ['8700', 118.2, 105.1]]) around(x, t, R, a, b, 0.7, { pen });
    }, RED), 'rotor lettering', rotor); names.renderOrder = 4;
    const count = mesh(flat(sector(7.0, 7.68, -25, 52).reverse(), RING + 0.012), inked((x, pen) => around(x, 'TWENTY-EIGHT (28) JEWELS', 7.33, 48.3, -21.8, 0.5, { pen: pen * 0.8, weight: 500 }), RED_RING), 'jewel count'); count.renderOrder = 1;

    // the lamps throw no shadows in here; without a shade under the rotor and the rim the bridges read as one sheet
    const shade = (shapes, blur, dark) => { const { c, x, k } = mmCanvas(768, HALF); x.filter = `blur(${(blur * k).toFixed(1)}px)`; x.fillStyle = `rgba(8,8,9,${dark})`; for (const s of shapes) { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill(); } return keep(new THREE.MeshBasicMaterial({ map: image(c, { colour: true }), transparent: true, depthWrite: false, toneMapped: false })); };
    const under1 = mesh(flat(ringPts(9.6, 72), 1.45), shade([ringPts(7.9, 80)], 0.35, 0.55), 'shade'); under1.renderOrder = 0;
    const under2 = mesh(flat(ringPts(10.1, 96), RIM + 0.03), shade([rotorPlan(9.95)], 0.35, 0.4), 'shade', rotor); under2.renderOrder = 3;

    const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; cal.add(fixed);
    for (const [key, list] of Object.entries(still)) { if (!mats[key]) throw new Error(`movement: no material called ${key}`); mesh(join(list, key), mats[key], `movement, ${key}`, fixed); }
    // checks that fail aloud
    const tall = new THREE.Box3().setFromObject(fixed), bad = (ok, what) => { if (!ok) report.warnings.push(`movement: ${what}`); };
    bad(-tall.min.z < UNDER - 0.05 || Math.max(-tall.min.z, tall.max.z) < UNDER - 0.05, 'a bridge stands in the rotor\'s way');
    bad(WEIGHT + 0.1 < H - 0.2 && WEB + 0.26 + 0.1 < H - 0.2, 'the rotor touches the glass');
    bad(Math.hypot(...BALANCE) + BALANCE_R < 9.62, 'the balance does not fit inside the movement');

    const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 26, drag: 1.5, rotor, clear: 177 });
    const tick = (date, dt, camera) => {
      rotor.rotation.z = hang.step(dt || 0, camera, cal, frozen);
      if (frozen) return;
      const b = beat(date, 3.5); balance.rotation.z = 2.3 * b.swing; if (spring.userData.wind) spring.userData.wind(2.3 * b.swing);      // 25,200 an hour [P]
    };
    let triangles = 0; cal.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    if (report) report.movement = { triangles: Math.round(triangles), ms: Math.round(performance.now() - began) };
    return { group, tick, dispose() { for (const o of mine) o.dispose(); } };
  }
  return { buildMovement };
};
