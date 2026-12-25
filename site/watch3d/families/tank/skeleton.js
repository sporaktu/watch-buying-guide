// The Tank Américaine skeleton's movement, which is its dial as well: the ring with the black marks, silver spokes, wheels, balance, and the bridges
// of the back. Flat, 4.2 thick, open wherever nothing stands. All places: skeleton-parts.js. The case, the crystals and the back plate are other files.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, merge, xform, polyArea, insetPoly } from '../../kit/geo.js';
import { lifted } from './finish.js';
import { skin } from './back-gold.js';
import { sans } from './lettering.js';
import * as K from './skeleton-parts.js';

/** The same direction of travel for every outline, the other one for openings, no point twice. */
const loop = (p, sign) => { const o = p.filter(([x, y], i) => { const [u, v] = p[(i + p.length - 1) % p.length]; return Math.hypot(x - u, y - v) > 1e-4; }); return polyArea(o) * sign < 0 ? o.reverse() : o; };
const along = ([dx, dy]) => { const l = Math.hypot(dx, dy); return ([x, y]) => [(x * dx + y * dy) / l / BRUSH_TILE, (y * dx - x * dy) / l / BRUSH_TILE]; };
const flat = (g) => { const o = g.index ? g.toNonIndexed() : g; if (o !== g) g.dispose(); return o; };

/**
 * A plate with openings: its two faces, its walls, and cut edges b0 (back) and b1 (front) wide. uv places a face's picture. Triangulating can lose an opening
 * without a word, so the face's area is compared with the outline's less its openings'.
 */
function plate({ outline, holes = [], z0, z1, b0 = 0, b1 = 0, uv = ([x, y]) => [y / BRUSH_TILE, x / BRUSH_TILE], back = true, front = true }, name, report) {
  const loops = [loop(outline, 1), ...holes.map((h) => loop(h, -1))], face = skin(), wall = skin(), cut = skin();
  for (const p of loops) {
    const n = p.length, side = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
    const inner = [b0 ? insetPoly(p, b0) : p, b1 ? insetPoly(p, b1) : p];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, at = (k, s) => { const o = side[(s + n - 1) % n], e = side[s], m = o[0] * e[0] + o[1] * e[1] > 0.82; return m ? [o[0] + e[0], o[1] + e[1]] : side[i]; };       // round where the outline is a curve, sharp at its corners
      const a = at(0, i), b = at(1, j), band = (to, A, B, za, zb, nz) => { const q = [[A[i], za, a], [A[j], za, b], [B[j], zb, b], [B[i], zb, a]].map(([v, z, m]) => { const l = Math.hypot(...m), s = nz ? Math.SQRT1_2 : 1; return to.v([v[0], v[1], z], [m[0] / l * s, m[1] / l * s, nz * Math.SQRT1_2]); }); to.tri(q[0], q[1], q[2]); to.tri(q[0], q[2], q[3]); };
      band(wall, p, p, z0 + b0, z1 - b1, 0); if (b1) band(cut, p, inner[1], z1 - b1, z1, 1); if (b0) band(cut, p, inner[0], z0 + b0, z0, -1);
    }
  }
  for (const [z, b, dir, on] of [[z1, b1, 1, front], [z0, b0, -1, back]]) {
    if (!on) continue;
    const [line, ...open] = loops.map((p) => (b ? insetPoly(p, b) : p)), V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y)), all = [line, ...open].flat(), id = all.map(([x, y]) => face.v([x, y, z], [0, 0, dir], uv([x, y])));
    let area = 0; for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V(line), open.map(V))) { area += Math.abs((all[j][0] - all[i][0]) * (all[k][1] - all[i][1]) - (all[k][0] - all[i][0]) * (all[j][1] - all[i][1])) / 2; face.tri(id[i], id[j], id[k]); }
    const want = Math.abs(polyArea(line)) - open.reduce((s, h) => s + Math.abs(polyArea(h)), 0); if (Math.abs(area - want) > 0.01 * want + 0.002) report.warnings.push(`skeleton: ${name}: a face of ${area.toFixed(2)} mm², not ${want.toFixed(2)}`);
  }
  return { face: flat(face.geo()), wall: flat(wall.geo()), cut: b0 || b1 ? flat(cut.geo()) : null };
}

const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
/** Straight-flanked teeth with rounded backs, as cut wheels show at this size. */
const gear = ({ tip, root, teeth }) => { const out = []; for (let k = 0; k < teeth; k++) for (const [f, r] of [[-0.3, root], [-0.19, tip - 0.06], [-0.07, tip], [0.07, tip], [0.19, tip - 0.06], [0.3, root]]) out.push(polar(r, (k + f) * TAU / teeth)); return out; };
/** The openings between a wheel's arms, w wide, with rounded corners. */
const between = ({ open: [r0, r1], w, arms }) => [...arms].sort((a, b) => a - b).map((a, i, all) => {
  const b = i + 1 < all.length ? all[i + 1] : all[0] + 360, side = (r) => Math.asin(w / 2 / r), out = [], c = 0.14, A = a * DEG, B = b * DEG;
  const run = (r, from, to, n) => { for (let k = 0; k <= n; k++) out.push(polar(r, from + (to - from) * k / n)); };
  out.push(polar(r1 - c, A + side(r1 - c))); run(r1, A + side(r1) + c / r1, B - side(r1) - c / r1, 24); out.push(polar(r1 - c, B - side(r1 - c)), polar(r0 + c, B - side(r0 + c))); run(r0, B - side(r0) - c / r0, A + side(r0) + c / r0, 12); out.push(polar(r0 + c, A + side(r0 + c)));
  return out;
});
/** Teeth with a hooked foot, as a lever escapement's wheel has. */
const clubs = ({ tip, root, teeth }) => { const out = [], s = TAU / teeth; for (let k = 0; k < teeth; k++) for (const [f, r] of [[0, root], [0.3, root], [0.5, root + 0.1], [0.62, tip - 0.14], [0.52, tip - 0.05], [0.86, tip], [0.84, tip - 0.12], [0.8, root + 0.1]]) out.push(polar(r, (k + f) * s)); return out; };

/** Fine rings, as a lathe leaves them on a wheel. */
function turning() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); x.lineWidth = 1.1;
  for (let i = 0; i < 128; i++) { const g = 128 + Math.round(70 * Math.sin(i * 12.9898) * Math.cos(i * 4.1)); x.strokeStyle = `rgb(${g},${g},${g})`; x.beginPath(); x.arc(n / 2, n / 2, 1 + i * 2, 0, TAU); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

export default (size) => ({
  buildDial({ metal, model, report }) {
    const D = size.of(model), F = metal(model), S = metal({ metal: 'platinum' }), G = metal({ metal: 'yellow' }), group = new THREE.Group(), own = []; group.name = 'dial';
    const mine = (m) => { own.push(m); return m; }, rings = mine(turning());
    const mat = {
      frost: mine(lifted(new THREE.MeshPhysicalMaterial({ color: F.base, metalness: 1, roughness: 0.52 }), 0.2, 0.16)), silver: mine(lifted(new THREE.MeshPhysicalMaterial({ color: S.base, metalness: 1, roughness: 0.5 }), 0.26, 0.2)),
      wall: mine(lifted(new THREE.MeshPhysicalMaterial({ color: 0x8b8c8f, metalness: 1, roughness: 0.5 }), 0.16, 0.12)), wheel: mine(lifted(new THREE.MeshPhysicalMaterial({ color: S.base, metalness: 1, roughness: 0.34, bumpMap: rings, bumpScale: 0.5 }), 0.24, 0.18)),
      ink: mine(new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.55 })), copper: mine(lifted(new THREE.MeshPhysicalMaterial({ color: 0xd99a72, metalness: 1, roughness: 0.3 }), 0.16, 0.14)),
      ruby: mine(new THREE.MeshPhysicalMaterial({ color: 0x9c2350, roughness: 0.08, clearcoat: 1, emissive: 0x3a0a1c, emissiveIntensity: 0.55 })),
    };
    const still = {}, put = (to, key, m, g) => { if (g) ((to[key] ||= { m, list: [] }).list).push(flat(g)); };
    const lay = (to, p, name, [face, wall, cut], move) => { const o = plate(p, name, report); for (const [part, k] of [['face', face], ['wall', wall], ['cut', cut]]) if (o[part]) put(to, `${name.split(' ')[0]} ${part}`, k, move ? xform(o[part], move) : o[part]); };
    const close = (bag, to) => { for (const [name, { m, list }] of Object.entries(bag)) { const g = merge(list); if (list.length > 1) for (const l of list) l.dispose(); const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; to.add(o); } };
    const turn = (rows, x, y, segs = 40) => xform(lathe([rows], { segs }), { t: [x, y, 0] });      // rows [radius, z] from outside in; seen from the front
    const under = (rows, x, y, segs = 40) => { const g = xform(lathe([rows.map(([r, z]) => [r, -z])], { segs }), { rx: Math.PI }); return xform(g, { t: [x, y, 0] }); };        // the same, seen from the back

    // front: the ring and its marks, the frame under it, the spokes, the silver bridges
    const B = [F.brushed, mat.frost, F.polished], V = [mat.silver, mat.wall, S.polished];
    lay(still, { outline: K.RING, holes: K.WINDOWS, z0: K.TOP - 0.68, z1: K.TOP, b1: 0.1 }, 'ring', B);
    const ink = skin(), flatInk = (p, z, holes = []) => { const all = [p, ...holes].flat(), id = all.map(([x, y]) => ink.v([x, y, z], [0, 0, 1])), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v(p), holes.map(v))) ink.tri(id[i], id[j], id[k]); };
    for (const m of K.MARKS) flatInk(m, K.TOP + 0.02);
    const grow = (p, d) => insetPoly(loop(p, 1), -d);
    lay(still, { outline: grow(K.RING, 0.03), holes: K.WINDOWS.map((w) => grow(w, 0.06)), z0: 3.4, z1: K.TOP - 0.7 }, 'underframe', [mat.silver, mat.silver, null]);
    for (const { outline, way, thin } of K.SPOKES) lay(still, { outline, z0: thin ? 3.9 : 0.6, z1: K.TOP - 0.12, b1: 0.07, b0: 0.07, uv: along(way) }, 'spoke', [S.brushed, mat.wall, S.polished]);
    lay(still, { outline: K.NAME, z0: 3.52, z1: 3.88, b1: 0.05 }, 'bridge name', V); lay(still, { outline: K.BARREL_END, z0: 3.5, z1: 3.94, b1: 0.06 }, 'bridge barrel', V);
    lay(still, { outline: K.ESCAPE_BRIDGE.outline, holes: [K.ESCAPE_BRIDGE.hole], z0: 3.4, z1: 3.88, b1: 0.06 }, 'bridge escape', V); lay(still, { outline: K.COCK, z0: 3.1, z1: 3.55, b1: 0.06 }, 'bridge balance', V);
    const area = K.WORD.map(polyArea), deep = (p, q) => { let c = false; const [x, y] = p[0]; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
    const outer = K.WORD.filter((p) => !K.WORD.some((o) => o !== p && deep(p, o))), eyes = K.WORD.filter((p) => !outer.includes(p)); if (area.length !== 9 || eyes.length !== 3) report.warnings.push('skeleton: the word CARTIER has lost a letter or an eye');
    for (const p of outer) flatInk(loop(p, 1), 3.9, eyes.filter((e) => deep(e, p)).map((e) => loop(e, -1)));
    put(still, 'marks', mat.ink, ink.geo());
    for (const s of [1, -1]) { const x = 8.24, X = 8.7, z0 = s > 0 ? 0.95 : 0.5; lay(still, { outline: [[s * x, -15.9], [s * X, -15.9], [s * X, 15.9], [s * x, 15.9]], z0, z1: 4.2 }, 'rail', [mat.wall, mat.wall, null]); }

    // back: the frame, the bridges, the screws
    lay(still, { outline: K.BASE.outline, holes: [K.BASE.hole], z0: 1.4, z1: 1.7 }, 'base', [mat.frost, mat.frost, null]);
    lay(still, { outline: K.MAIN.outline, holes: [K.MAIN.hole], z0: 0.78, z1: 1.38, b0: 0.12 }, 'backbridge', B); lay(still, { outline: K.CRESCENT, z0: 0.78, z1: 1.38, b0: 0.14 }, 'backbridge', B); for (const a of K.ARROWS) lay(still, { outline: a, z0: 0.95, z1: 1.38, b0: 0.12 }, 'backbridge', B);
    for (const sx of [1, -1]) for (const [y0, y1] of [[-8.25, -5.6], [6.3, 7.7]]) lay(still, { outline: [[sx * 3.32, y0], [sx * 4.72, y0], [sx * 4.72, y1], [sx * 3.32, y1]], z0: 1.12, z1: 1.38, b0: 0.04 }, 'lug', [mat.frost, mat.frost, F.polished]);
    for (const [x, y] of [[4.2, 8.4], [-4.2, 8.4], [4.2, -7.0], [-4.2, -7.0]]) put(still, 'posts', mat.silver, turn([[0.42, 1.7], [0.42, 3.4]], x, y, 20));
    lay(still, { outline: K.JUMPER, z0: 0.82, z1: 1.1, b0: 0.05 }, 'jumper', [S.brushed, mat.wall, S.polished]);
    lay(still, { outline: K.LEVER, z0: 2.5, z1: 2.72, b1: 0.05 }, 'lever', [S.brushed, mat.wall, S.polished]);
    /** A slotted screw seen from the back, its head's top at z: two halves with the slot open between them over a dark floor. */
    const screw = (x, y, r, z, deg) => {
      for (const h of [0, 1]) { const w = 0.09, a0 = Math.asin(w / r), out = Array.from({ length: 21 }, (_, i) => polar(r, deg + h * Math.PI + a0 + (Math.PI - 2 * a0) * i / 20)); lay(still, { outline: out, z0: z, z1: z + 0.2, b0: 0.035, front: false }, 'screws', [S.polished, S.soft, S.polished], { t: [x, y, 0] }); }
      put(still, 'screw floors', F.dark, under([[r - 0.02, z + 0.13], [0.001, z + 0.13]], x, y, 28));
    };
    for (const [x, y, a] of K.SCREWS) screw(x, y, 0.6, 0.92, a); screw(3.75, 4.0, 0.5, 0.66, 1.1); put(still, 'jumper pin', S.soft, under([[0.28, 0.85], [0.28, 0.72], [0.22, 0.66], [0.001, 0.64]], 3.75, 5.6, 24));

    // wheels: the ones that stand still or turn too slowly to see
    const wheels = {}, spin = {};
    for (const [name, w] of Object.entries(K.WHEELS)) {
      const R = 2 * w.tip * 1.02, p = { outline: gear(w), holes: w.arms ? between(w) : [], z0: w.z[0], z1: w.z[1], b0: 0.03, b1: 0.03, uv: ([x, y]) => [x / R + 0.5, y / R + 0.5] }, to = name === 'fourth' ? (spin.fourth = {}) : wheels;
      lay(to, p, 'wheel', [mat.wheel, mat.wall, S.polished], name === 'fourth' ? null : { t: [...w.at, 0] }); if (w.screw) screw(...w.at, w.screw, w.z[0] - 0.16, { ratchet: 0.6, click: 1.25, crown: 0.65, setting: 2.4 }[name]);
      else put(name === 'fourth' ? spin.fourth : wheels, 'arbors', S.soft, lathe([[[0.2, w.z[0] - 0.4], [0.2, w.z[1] + 0.3]]], { segs: 20 }).translate(...(name === 'fourth' ? [0, 0] : w.at), 0));
    }
    // the barrel's drum, open in the middle, and the coils in it; the winding stem and its pinion
    const [bx, by] = K.WHEELS.barrel.at; put(wheels, 'drum', mat.wheel, turn([[4.2, 1.5], [4.2, 3.2]], bx, by, 96)); put(wheels, 'drum inside', mat.wall, xform(lathe([[[4.05, 3.2], [4.05, 1.5]]], { segs: 96 }), { t: [bx, by, 0] })); put(wheels, 'drum floor', mat.wheel, under([[4.2, 1.5], [3.1, 1.5]], bx, by, 96)); put(wheels, 'drum floor inside', mat.wall, turn([[4.2, 1.53], [3.1, 1.53]], bx, by, 96));
    for (const r of [2.45, 2.62, 2.79, 2.96, 3.13, 3.3]) put(wheels, 'mainspring', S.soft, turn([[r + 0.05, 1.65], [r + 0.05, 3.0], [r, 3.0], [r, 1.65], [r + 0.05, 1.65]], bx, by, 72));
    put(wheels, 'barrel arbor', S.soft, turn([[1.0, 1.0], [1.0, 3.15], [0.3, 3.15]], bx, by)); put(wheels, 'barrel arbor back', S.soft, under([[1.0, 3.0], [1.0, 1.0], [0.3, 1.0]], bx, by));
    put(wheels, 'stem', S.soft, xform(lathe([[[0.42, 0], [0.42, 3.6]]], { segs: 24 }), { ry: Math.PI / 2, t: [5.1, 0, D.crownZ] })); lay(wheels, { outline: gear({ tip: 0.78, root: 0.6, teeth: 18 }), z0: 0, z1: 0.95, b0: 0.03, b1: 0.03 }, 'pinion', [S.soft, mat.wall, S.polished], { ry: Math.PI / 2, t: [5.7, 0, 2.95] });

    // rubies: a stone in a polished cup, its hole, the pivot in it
    for (const [x, y, r, bore, z, side] of K.JEWELS) {
      const go = side > 0 ? turn : under, h = (d) => z - side * d;
      put(still, 'jewel cups', S.soft, go([[r + 0.09, h(0.02)], [r + 0.08, h(-0.03)], [r + 0.01, h(-0.02)], [r, h(0.05)]], x, y)); put(still, 'rubies', mat.ruby, go([[r + 0.01, h(0.06)], [r * 0.8, h(-0.005)], [bore + 0.08, h(0.0)], [bore, h(0.07)]], x, y));
      put(still, 'pivots', S.soft, go([[bore + 0.005, h(0.1)], [bore * 0.8, h(0.0)], [0.001, h(-0.02)]], x, y, 20));
    }

    // the balance: a flat rim with three arms that widen to it, its spring, the cock in front and the one behind
    const b = K.BALANCE, balance = {}, [cx, cy] = b.at, arms = b.arms.map((a) => a * DEG), gap = arms.map((a, i) => {
      const e = arms[(i + 1) % 3] + (i === 2 ? TAU : 0), out = [], k = (r) => (0.27 + 0.42 * Math.max(0, (r - 1.7) / (b.inner - 1.7)) ** 2.2) / r;
      for (let j = 0; j <= 10; j++) { const r = 0.85 + (b.inner - 0.85) * j / 10; out.push(polar(r, a + k(r))); } for (let j = 1; j < 24; j++) { const t = j / 24, a0 = a + k(b.inner), a1 = e - k(b.inner); out.push(polar(b.inner, a0 + (a1 - a0) * t)); }
      for (let j = 10; j >= 0; j--) { const r = 0.85 + (b.inner - 0.85) * j / 10; out.push(polar(r, e - k(r))); } return out;
    });
    lay(balance, { outline: Array.from({ length: 144 }, (_, i) => polar(b.outer, i * TAU / 144)), holes: gap, z0: b.z[0], z1: b.z[1], b0: 0.05, b1: 0.05 }, 'balance', [S.brushed, mat.wheel, S.polished]);
    put(balance, 'balance staff', S.soft, lathe([[[0.32, 1.1], [0.32, 3.1]]], { segs: 24 })); put(balance, 'roller', S.soft, lathe([[[0.62, 2.45], [0.62, 2.62], [0.3, 2.62]]], { segs: 32 }));
    const coil = (r0, r1, turns, m, name) => { const n = turns * 48, g = skin(); for (const e of [1, -1]) { const rows = [1.4, 1.52].map((z) => Array.from({ length: n + 1 }, (_, i) => { const a = i / 48 * TAU, r = r0 + (r1 - r0) * i / n + e * 0.012; return g.v([...polar(r, a), z], [e * Math.cos(a), e * Math.sin(a), 0]); })); g.strip(rows[0], rows[1]); }
      for (const [z, d] of [[1.52, 1], [1.4, -1]]) { const rows = [1, -1].map((e) => Array.from({ length: n + 1 }, (_, i) => g.v([...polar(r0 + (r1 - r0) * i / n + e * 0.012, i / 48 * TAU), z], [0, 0, d]))); g.strip(rows[0], rows[1]); } put(balance, name, m, g.geo()); };
    coil(0.62, 1.5, 9, mat.copper, 'hairspring'); coil(1.5, 2.0, 3, S.soft, 'hairspring end');
    put(still, 'shock cup', S.soft, turn([[0.76, 3.5], [0.75, 3.62], [0.62, 3.62], [0.58, 3.56]], cx, cy)); put(still, 'rubies', mat.ruby, turn([[0.46, 3.56], [0.4, 3.63], [0.14, 3.64], [0.001, 3.6]], cx, cy)); put(still, 'shock floor', mat.silver, turn([[0.6, 3.56], [0.44, 3.56]], cx, cy)); for (const s of [1, -1]) put(still, 'cock pins', S.soft, turn([[0.19, 3.5], [0.19, 3.62], [0.12, 3.68], [0.001, 3.7]], cx + 0.8 * s, cy + 0.9, 24));
    const lyre = (z, k, m) => { const o = new THREE.CatmullRomCurve3([[-0.6, 0.12], [-0.34, 0.3], [-0.12, 0.5], [0.12, 0.5], [0.34, 0.3], [0.6, 0.12], [0.6, -0.12], [0.34, -0.3], [0.12, -0.5], [-0.12, -0.5], [-0.34, -0.3], [-0.6, -0.12]].map(([x, y]) => new THREE.Vector3(x, y, 0)), true); put(still, k, m, new THREE.TubeGeometry(o, 72, 0.028, 6, true).translate(cx, cy, z)); };
    lyre(3.68, 'shock spring', S.polished); lyre(0.6, 'shock spring back', G.polished);
    const disc = [...Array.from({ length: 61 }, (_, i) => polar(1.55, 118 * DEG + i / 60 * 304 * DEG))].map(([x, y]) => [cx + x, cy + y]);
    lay(still, { outline: [...disc, [0.62, -9.7], [-0.62, -9.7]], z0: 0.72, z1: 1.12, b0: 0.08 }, 'cock back', [mat.wheel, mat.wall, S.polished]);
    put(still, 'shock cup back', S.soft, under([[0.98, 0.74], [0.96, 0.64], [0.7, 0.64], [0.62, 0.72], [0.5, 0.72]], cx, cy)); put(still, 'rubies back', mat.ruby, under([[0.52, 0.72], [0.44, 0.64], [0.14, 0.63], [0.001, 0.66]], cx, cy));
    for (const [x, y, m, m2] of [[0.95, -14.05, G.polished, G.soft], [-1.1, -13.9, S.polished, mat.ruby]]) { const a = Math.atan2(y - cy, x), side = ([u, v]) => [cx + Math.cos(a) * u - Math.sin(a) * v, cy + Math.sin(a) * u + Math.cos(a) * v];
      for (const v of [0.24, -0.24]) lay(still, { outline: [[1.4, v - 0.08], [2.1, v * 1.35 - 0.09], [2.75, v * 1.2 - 0.1], [2.75, v * 1.2 + 0.1], [2.1, v * 1.35 + 0.09], [1.4, v + 0.08]].map(side), z0: 0.85, z1: 1.15, b0: 0.03, b1: 0.03 }, 'regulator', [S.brushed, mat.wall, S.polished]);
      put(still, 'stud', m, under([[0.3, 1.25], [0.3, 0.78], [0.1, 0.78]], x, y, 24)); put(still, 'stud front', m2, turn([[0.3, 1.1], [0.3, 1.3], [0.12, 1.36], [0.001, 1.36]], x, y, 24)); }

    // the escapement: wheel, lever with its two stones
    const e = K.ESCAPE, esc = {}, fork = {};
    lay(esc, { outline: clubs(e), holes: between({ open: [0.55, 1.42], w: 0.26, arms: [0, 72, 144, 216, 288] }), z0: e.z[0], z1: e.z[1], b1: 0.02, b0: 0.02 }, 'escape wheel', [S.brushed, mat.wall, S.polished]); put(esc, 'escape arbor', S.soft, lathe([[[0.16, 1.0], [0.16, 3.45]]], { segs: 20 }));
    lay(fork, { outline: [[-0.3, -0.22], [-0.16, -0.9], [-0.13, -1.95], [-0.34, -2.3], [-0.24, -2.42], [-0.08, -2.22], [0.08, -2.22], [0.24, -2.42], [0.34, -2.3], [0.13, -1.95], [0.16, -0.9], [0.3, -0.22], [1.35, 0.12], [1.72, 0.48], [1.5, 0.66], [1.1, 0.42], [0.3, 0.3], [-0.3, 0.3], [-1.1, 0.42], [-1.5, 0.66], [-1.72, 0.48], [-1.35, 0.12]], z0: 2.5, z1: 2.66, b0: 0.03, b1: 0.03 }, 'lever fork', [S.brushed, mat.wall, S.polished]);
    for (const s of [1, -1]) lay(fork, { outline: [[-0.12, -0.3], [0.12, -0.3], [0.16, 0.3], [-0.1, 0.36]].map(([u, v]) => [s * (1.5 + u), 0.46 + v]), z0: 2.28, z1: 2.52, b1: 0.02 }, 'pallet stones', [mat.ruby, mat.ruby, mat.ruby]); put(fork, 'lever arbor', S.soft, lathe([[[0.12, 1.2], [0.12, 3.3], [0.001, 3.32]]], { segs: 16 }));

    // 1988 MC, filled black, along the bridge's middle arm as you read it from behind with the crown at the right
    const word = document.createElement('canvas'); word.width = 1024; word.height = 256; const px = 1024 / 4.0, c2 = word.getContext('2d'); c2.setTransform(px, 0, 0, -px, 512, 128); c2.fillStyle = c2.strokeStyle = '#0c0b0b'; sans(c2, '1988 MC', 0, -0.235, 0.47, 3.15, 0.075);
    const map = mine(new THREE.CanvasTexture(word)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const text = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.0), mine(new THREE.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: 0.5 })));
    text.name = '1988 MC'; text.rotation.y = Math.PI; text.position.set(-0.75, 0.215, 0.76); text.renderOrder = 2; group.add(text);

    const part = (name, bag, at) => { const g = new THREE.Group(); g.name = name; g.position.set(...at, 0); close(bag, g); group.add(g); return g; };
    close(still, group); close(wheels, group); const swing = part('balance', balance, b.at), ticking = part('escape wheel', esc, e.at), rock = part('lever', fork, [0, -8.55]), run = part('fourth wheel', spin.fourth, K.WHEELS.fourth.at);
    /** 28,800 half swings an hour: the balance swings, the lever rocks, the escape wheel goes on half a tooth at each of them. All from the time alone. */
    const tick = (now) => {
      const t = (now.getSeconds() + now.getMilliseconds() / 1000) + 60 * (now.getMinutes() % 10), beat = Math.floor(t * 2 * b.hz + 0.5), into = t * 2 * b.hz + 0.5 - beat, step = Math.min(1, Math.max(0, (into - 0.42) / 0.16));
      swing.rotation.z = b.swing * DEG * Math.sin(Math.PI * (t * 2 * b.hz)); ticking.rotation.z = -(beat + step) * Math.PI / e.teeth; rock.rotation.z = (beat % 2 ? 1 : -1) * (1 - 2 * step) * 6 * DEG; run.rotation.z = (beat + step) * Math.PI / e.teeth / 12;
    };
    tick(new Date(2000, 0, 1, 10, 8, 30));
    report.dial = { triangles: 0 }; group.traverse((o) => { if (o.isMesh) report.dial.triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
    return { group, tick, dispose() { group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); for (const o of own) o.dispose(); } };
  },
});
