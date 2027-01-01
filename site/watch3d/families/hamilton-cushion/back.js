// The Hamilton Cushion's back: a polished plate in the case's shape held by four screws, the window over the movement, and what is stamped
// round it. [R] Time+Tide's straight picture of the black one (15.5 px/mm), unwrapped round the window; the last number on each version's
// own picture from Hamilton: every one but the two steel 30 mm has its own. Seen from behind, angles run clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, merge } from '../../kit/geo.js';
import { face, wall } from '../heure-h/shape.js';
import { engraved } from './finish.js';
import { PLAIN } from './plain.js';

const LIP = { from: 10.95, out: 10.6, in: 10.55, deep: 0.26 };      // [R] the plate's edge rolls down to the seal round the glass; inside that the glass's own pale edge
const LINE = { foot: 11.08, cap: 0.78, pen: 0.135 };       // [R] the lettering's foot, its height, the cutter's width
const WORDS = [['WATER', 242.5, 259.3], ['RESISTANT', 263, 292.4], ['5', 295.9, 299], ['bar/72.5', 301.6, 323.6], ['psi', 326.2, 333.4], ['SWISS', 405.4, 423.2], ['MADE', 425.4, 440.9]], NUMBER = [447, 473.6], DOTS = [343.2, 398.6];      // [R]
const HOLD = { r: 11.93, z: 0.5 };                         // [E] the movement is 11.85 in radius at its widest [S]
const SCREW = { r: 0.77, hole: 0.87, slot: 0.22, turn: [62, 118, 64, 20] };      // [R] holes 1.75 across

export default (size) => {
  const { D } = size, circle = (r, n = 128, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((TAU * i) / n), y + r * Math.sin((TAU * i) / n)]);
  // the part is drawn looking at it from behind, 12 up, its face towards +z, and turned round at the end
  const turned = (sides, grow = 0) => size.cushion(sides, { round: D.middleRound, n: 24, grow });

  async function buildBack({ trim, trims, model, M, renderer }) {
    const group = new THREE.Group(), T = trim(model), own = [], body = new THREE.Group(); group.name = 'back'; body.rotation.y = Math.PI; group.add(body);
    const add = (name, g, m, { glass = false, order = 0 } = {}) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = order; body.add(o); return o; };
    const top = -D.backZ, at = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y], i) => { const r = D.screwAt[i % 2]; return [x * r, y * r]; });

    // ---- the plate: its face, a round shoulder, and its side down to the case
    // Hamilton's pictures of both backs, laid flat round the middle, show two soft rolls with a fine seam between them
    const roll = (from, to, r0, r1, z0, z1) => [0, 15, 30, 45, 60, 75, 90].map((t) => { const c = Math.cos(t * DEG), q = Math.sin(t * DEG); return { line: size.cushion(from.map((v, i) => to[i] + (v - to[i]) * c), { n: 24, round: r1 + (r0 - r1) * c }), z: z0 + (z1 - z0) * q }; });
    const round = D.middleRound, sharp = 0.6, flat = size.cushion(D.backFlat, { n: 24, round: sharp }), seam = D.backSeam.map((v) => v - 0.03), low = top - 0.3;
    add('back plate', face(flat, top, { holes: [circle(LIP.from), ...at.map(([x, y]) => circle(SCREW.hole, 36, x, y))] }), T.plate);
    add('back plate, shoulder', merge([wall(roll(seam, D.backFlat, 1.2, sharp, low, top), { sharp: 40 }), wall([{ line: turned(D.backPlate), z: -0.15 }, ...roll(D.backPlate, D.backSeam, round, 1.2, top - 0.85, low + 0.02)], { sharp: 40 })]), T.flank);
    add('back plate, seam', wall([{ line: size.cushion(D.backSeam, { n: 24, round: 1.2 }), z: low - 0.06 }, { line: size.cushion(seam, { n: 24, round: 1.2 }), z: low - 0.02 }], { sharp: 40 }), M.dark);
    // a lathe's line runs from outside in over the top and down a wall that looks at the middle; the other way round it is not drawn at all
    add('back plate, lip', lathe([[0, 18, 36, 54, 72, 90].map((t) => [LIP.out + (LIP.from - LIP.out) * (1 - Math.sin(t * DEG)), top - 0.2 * (1 - Math.cos(t * DEG))])], { segs: 160 }), T.round);
    add('gasket back', lathe([[[LIP.out, top - 0.2], [LIP.out, top - 0.24], [LIP.in, top - 0.24]]], { segs: 128 }), M.gasket);
    add('back, edge of the glass', lathe([[[LIP.in, top - 0.1], [D.windowR, top - LIP.deep]], [[D.windowR, top - LIP.deep], [D.windowR, top - 1.45]]], { segs: 160 }), trims.steel.inner);      // pale on the gold versions too [R]
    // ---- the ring that holds the movement in the case. Only its inner edge can be seen, at a slant; no picture shows it, so it is plain [E]
    const hold = size.cushion(D.dialOpen, { n: 24, round: D.middleRound, grow: 0.9 });
    add('back, movement ring', merge([face(hold, -HOLD.z, { holes: [circle(HOLD.r)] }), lathe([[[HOLD.r, -(D.dialZ - D.dialThick - 0.03)], [HOLD.r, -HOLD.z]]], { segs: 128 })]), trims.steel.inner);

    // ---- four screws in their holes
    const heads = [], holes = [], slots = [];
    at.forEach(([x, y], i) => {
      const put = (g) => g.translate(x, y, 0), a = SCREW.turn[i] * DEG, c = Math.cos(a), s = Math.sin(a), z = top - 0.05;
      holes.push(put(lathe([[[SCREW.hole, top], [SCREW.hole - 0.04, top - 0.3]], [[SCREW.hole - 0.04, top - 0.3], [0.3, top - 0.3]]], { segs: 36 })));
      const line = circle(SCREW.r - 0.07, 64), cut = SCREW.slot / 2, half = (k) => { const e = line.filter(([u, v]) => k * (-u * s + v * c) > cut), w = Math.sqrt((SCREW.r - 0.07) ** 2 - cut * cut), ends = [[w, cut * k], [-w, cut * k]].map(([p, q]) => [p * c - q * s, p * s + q * c]); const all = [...e, ...ends].map((p) => [...p, Math.atan2(p[1], p[0])]); const m = Math.atan2(k * c, -k * s); return all.sort((p, q) => { const f = (t) => { let d = t - m; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }; return f(p[2]) - f(q[2]); }).map((p) => [p[0], p[1]]); };
      for (const k of [1, -1]) heads.push(put(face(half(k), z)));
      heads.push(put(lathe([[[SCREW.r, z - 0.3], [SCREW.r, z - 0.07]], [[SCREW.r, z - 0.07], [SCREW.r - 0.07, z]]], { segs: 48 })));
      const w = SCREW.r - 0.05; slots.push(put(gridGeo(2, 2, (p, q, o) => { const u = (2 * p - 1) * w, v = (2 * q - 1) * cut; o[0] = u * c - v * s; o[1] = u * s + v * c; o[2] = z - 0.16; })));
    });
    // a lid under each hole, both ways up: lamplight came through the open hole on to the strap
    for (const [x, y] of at) for (const k of [1, -1]) { const g = gridGeo(2, 33, (p, q, o) => { const a = (TAU * q) / 32, r = p * (SCREW.hole + 0.45); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = top - 0.34 - 0.01 * k; }, null, { flip: k < 0 }); holes.push(g.translate(x, y, 0)); }
    add('back screws', merge(heads), T.polished); add('back screws, holes', merge(holes), T.sunk); add('back screws, slots', merge(slots), M.dark);

    // ---- the glass
    const glass = M.crystal.clone(), under = M.crystalInner.clone(); glass.specularIntensity = 0.05; under.specularIntensity = 0.02; own.push(glass, under);
    const disc = (z, flip) => gridGeo(2, 97, (i, j, o) => { const a = (TAU * j) / 96, r = i * (LIP.in - 0.02); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; }, null, { flip });
    add('back glass', facing(disc(top - 0.06), 1), glass, { glass: true, order: 18 }); add('back glass, inside', facing(disc(top - D.backGlass), 1), under, { glass: true, order: 17 });

    // ---- what is stamped into the plate
    if (globalThis.document) {
      const R0 = 10.97, R1 = 12.05, half = 12.1, px = Math.min(4096, renderer?.capabilities?.maxTextureSize || 4096), c = document.createElement('canvas'), x = c.getContext('2d'), k = px / (2 * half); c.width = c.height = px;
      x.fillStyle = '#000'; x.fillRect(0, 0, px, px); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'butt'; x.lineJoin = 'round';
      const word = (text, a0, a1) => {
        const h = LINE.cap, gap = 0.2, arc = (a1 - a0) * DEG * (LINE.foot + h / 2), w = [...text].map((l) => PLAIN[l][0]), pen = LINE.pen, wide = (arc - pen) / (h * (w.reduce((s, v) => s + v, 0) + gap * (text.length - 1)));
        let run = pen / 2; [...text].forEach((l, i) => { const mid = run + (w[i] * h * wide) / 2, a = a0 * DEG + mid / (LINE.foot + h / 2); run += (w[i] + gap) * h * wide; x.setTransform(k, 0, 0, -k, px / 2, px / 2); x.rotate(-a); x.translate((-w[i] * h * wide) / 2, LINE.foot); x.beginPath(); x.save(); x.scale(h * wide, h); PLAIN[l][1](x); x.restore(); x.lineWidth = pen; x.stroke(); });
      };
      for (const [t, a, b] of WORDS) word(t, a, b); word(model.number, ...NUMBER);
      for (const a of DOTS) { x.setTransform(k, 0, 0, -k, px / 2, px / 2); x.rotate(-a * DEG); x.beginPath(); x.arc(0, 11.37, 0.25, 0, TAU); x.fill(); }
      const map = new THREE.CanvasTexture(c); map.anisotropy = 8; own.push(map); const cut = engraved(T.sunk, map, { rough: 0.5, tone: 0.55 }); own.push(cut);
      add('back words', gridGeo(2, 161, (i, j, o) => { const a = (TAU * j) / 160, r = i ? R1 : R0; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = top + 0.012; }, (i, j, u) => { const a = (TAU * j) / 160, r = i ? R1 : R0; u[0] = 0.5 + (r * Math.cos(a)) / (2 * half); u[1] = 0.5 + (r * Math.sin(a)) / (2 * half); }), cut, { order: 1 }).castShadow = false;
    }
    return { group, dispose: () => { for (const o of own) o.dispose(); } };
  }
  /** Turns a flat grid's faces to look along z. */
  const facing = (g, z) => { const n = g.attributes.normal; if (n.getZ(1) * z < 0) { const i = g.index.array; for (let t = 0; t < i.length; t += 3) [i[t + 1], i[t + 2]] = [i[t + 2], i[t + 1]]; for (let t = 0; t < n.count; t++) n.setXYZ(t, 0, 0, z); } return g; };
  return { buildBack };
};
