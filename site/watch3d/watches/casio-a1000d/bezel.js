// The A1000D-7's bezel: the mirror-polished band in two tiers, the ring brushed 12 to 6, the dark polished frame that
// slopes from it down to the mother-of-pearl (the rehaut), and the flat mineral glass.
//
// Everything here is one drawn section carried round a shape with cut corners (loft, which dial.js uses too). Each of the
// eight sides is its own plane, and each edge of the section is a true small round with a polish of its own.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { D, tier } from './dims.js';

const STEPS = 8;              // a corner's round, in steps
const CORNER = 0.5;           // [E] the lower tier's corners, as a share of TIER's radii, so that its eight mitres stay crisp
// NOT IN DIMS: the fine line between the two tiers. In Casio's front picture it is a dark line 1 to 2 px wide (19.34 px/mm)
// with a light one inside it; in Ben's macro (bens_full_stainless_steel) a groove under the ring's bright chamfer.
const GROOVE = { w: 0.09, deep: 0.07 };
const CHAMFER = 0.10;         // [E] the ring's polished chamfers, seen from the front
const GLASS = { gap: 0.04, bevel: 0.13, drop: 0.09 };   // [E] air to the ring; the glass's polished edge

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const lean = (n, way, by) => unit(n.map((v, i) => v * Math.cos(by) + way[i] * Math.sin(by)));

/** A closed shape [x, y, r] (anticlockwise) as points that carry the direction of travel: [x, y, angle]. The angle opens by
 *  `dome` towards both ends of each side, so that a flat mirror shows a run of tones and not one point of the room. */
function travel(shape, dome, steps) {
  const n = shape.length, way = shape.map((p, i) => { const q = shape[(i + 1) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }), out = [];
  shape.forEach((p, i) => {
    const a = way[(i + n - 1) % n];
    let turn = way[i] - a; while (turn <= -Math.PI) turn += 2 * Math.PI; while (turn > Math.PI) turn -= 2 * Math.PI;
    const r = p[2], back = r * Math.tan(turn / 2), s = [p[0] - back * Math.cos(a), p[1] - back * Math.sin(a)], c = [s[0] - r * Math.sin(a), s[1] + r * Math.cos(a)];
    for (let k = 0; k <= steps; k++) { const t = a + turn * k / steps; out.push([c[0] + r * Math.sin(t), c[1] - r * Math.cos(t), a + dome + (turn - 2 * dome) * k / steps]); }
  });
  return out;
}

/**
 * Carry a section round a shape. section: from the outside at the bottom, up, over and down the inside:
 *   { at: the shape there, z, r: round of this edge, finish: of the face that begins here (null: not drawn), dome, lift, tone }
 * dome and lift are how far the normals open along and across the face, in radians. tone (0..1, or [r, g, b, a]) colours
 * that edge, for materials with vertexColors. Returns { finish: geometry }; the rounds come under 'edge', or `roundsAs`.
 */
export function loft(section, { steps = STEPS, roundsAs = 'edge', roundSteps = 4 } = {}) {
  const N = section.length, rows = section.map(s => travel(s.at, 0, steps)), cols = rows[0].length, lists = {};
  const face = section.slice(0, -1).map((s) => travel(s.at, s.dome || 0, steps).map(p => p[2]));
  const along = (t) => [Math.cos(t), Math.sin(t), 0], P = (m, j) => [rows[m][j][0], rows[m][j][1], section[m].z];
  const toned = section.some(s => s.tone != null), rgba = (s) => { const t = s.tone ?? 1; return Array.isArray(t) ? t : [t, t, t, 1]; };
  // per column: where each face starts and ends once its edges are rounded, and the rounds themselves
  const cut = Array.from({ length: cols }, (_, j) => {
    const dir = [], nor = [], len = [];
    for (let m = 0; m < N - 1; m++) { const a = P(m, j), b = P(m + 1, j), d = b.map((v, i) => v - a[i]); len.push(Math.hypot(...d)); dir.push(unit(d)); nor.push(unit(cross(along(face[m][j]), dir[m]))); }
    const start = [], end = [], rounds = [];
    for (let m = 0; m < N - 1; m++) { start.push(P(m, j)); end.push(P(m + 1, j)); }
    for (let m = 1; m < N - 1; m++) {
      const r = section[m].r || 0, turn = Math.acos(Math.max(-1, Math.min(1, dir[m - 1].reduce((s, v, i) => s + v * dir[m][i], 0))));
      if (!r || turn < 1e-3) { rounds[m] = null; continue; }
      const set = Math.min(r * Math.tan(turn / 2), 0.46 * len[m - 1], 0.46 * len[m]), p = P(m, j);
      const a = p.map((v, i) => v - dir[m - 1][i] * set), b = p.map((v, i) => v + dir[m][i] * set), list = [];
      end[m - 1] = a; start[m] = b;
      const na = lean(nor[m - 1], dir[m - 1], section[m - 1].lift || 0), nb = lean(nor[m], dir[m], -(section[m].lift || 0));
      const c = Math.acos(Math.max(-1, Math.min(1, na.reduce((s, v, i) => s + v * nb[i], 0)))) || 1e-6;
      for (let k = 0; k <= roundSteps; k++) {
        const t = k / roundSteps, w = turn, f0 = Math.sin((1 - t) * w) / Math.sin(w), f1 = Math.sin(t * w) / Math.sin(w);   // a true arc: tangents turn evenly
        const q = Math.tan(w / 2), R = set / q, u0 = dir[m - 1], bend = unit(dir[m].map((v, i) => v - u0[i] * Math.cos(w)));
        const pos = a.map((v, i) => v + R * (Math.sin(t * w) * u0[i] + (1 - Math.cos(t * w)) * bend[i]));
        list.push([pos, unit(na.map((v, i) => (v * Math.sin((1 - t) * c) + nb[i] * Math.sin(t * c)) / Math.sin(c)))]);
      }
      rounds[m] = list;
    }
    return { dir, nor, start, end, rounds };
  });
  const strip = (name, A, B, ca, cb) => {     // A, B: j -> [position, normal]
    if (!name) return;
    const L = lists[name] || (lists[name] = { P: [], N: [], U: [], C: [], I: [] }), base = L.P.length / 3;
    for (let j = 0; j <= cols; j++) for (const [f, c] of [[A, ca], [B, cb]]) { const [p, n] = f(j % cols); L.P.push(...p); L.N.push(...n); L.U.push(p[1] / BRUSH_TILE, p[0] / BRUSH_TILE); if (toned) L.C.push(...(typeof c === 'function' ? c(j % cols) : c)); }
    for (let j = 0; j < cols; j++) { const a = base + 2 * j; L.I.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  };
  const tone = (m) => (typeof section[m].tone === 'function' ? (j) => section[m].tone(rows[m][j]) : rgba(section[m]));
  for (let m = 0; m < N - 1; m++) {
    const lift = section[m].lift || 0;
    strip(section[m].finish, j => [cut[j].start[m], lean(cut[j].nor[m], cut[j].dir[m], -lift)], j => [cut[j].end[m], lean(cut[j].nor[m], cut[j].dir[m], lift)], tone(m), tone(m + 1));
    if (m && cut[0].rounds[m] && (section[m].finish || section[m - 1].finish)) for (let k = 0; k < roundSteps; k++) strip(section[m].roundAs || roundsAs, j => cut[j].rounds[m][k], j => cut[j].rounds[m][k + 1], tone(m), tone(m));
  }
  const out = {};
  for (const [name, { P: p, N: n, U: u, C: c, I: i }] of Object.entries(lists)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    if (toned) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
    g.setIndex(i); out[name] = g;
  }
  return out;
}

/** A flat sheet in a shape with holes: [x, y, r] corners each. down: it faces the back. */
export function sheet(shape, z, { holes = [], down = false, steps = STEPS } = {}) {
  const v = (s) => travel(s, 0, steps).map(p => new THREE.Vector2(p[0], p[1])), S = new THREE.Shape(v(shape));
  S.holes = holes.map(h => new THREE.Path(v(h)));
  const g = new THREE.ShapeGeometry(S, 1);
  g.translate(0, 0, z);
  if (down) { const i = g.index; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } g.attributes.normal.array.forEach((_, k, a) => { if (k % 3 === 2) a[k] = -1; }); }
  return g;
}
export function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  const sharp = (name, d, k = CORNER) => tier(name, d).map(([x, y, r]) => [x, y, Math.max(0.05, r * k)]);
  // ---- the steel
  const band = { finish: 'polished', dome: 0.09, lift: 0.08 };
  const steel = loft([
    { at: sharp('foot', -0.3), z: D.ledgeZ - 0.2, finish: 'polished' },
    { at: sharp('foot', 0), z: D.ledgeZ - 0.01, finish: 'edge', r: 0 },
    { at: sharp('foot', 0), z: D.ledgeZ + 0.07, ...band, r: 0.05 },
    { at: sharp('step', 0, 1), z: D.stepZ, finish: 'edge', r: 0.05 },
    { at: sharp('step', -GROOVE.w * 0.6, 1), z: D.stepZ - 0.01, finish: 'groove', r: 0.02 },
    { at: sharp('step', -GROOVE.w, 1), z: D.stepZ - GROOVE.deep, finish: 'polished', dome: 0.04, lift: 0.05 },
    { at: tier('ring', CHAMFER), z: D.ringZ - 0.055, finish: 'polished', dome: 0.04, lift: 0.04, r: 0.05 },
    { at: tier('ring'), z: D.ringZ, finish: 'brushed', dome: 0.02, lift: 0.012, r: 0.03 },
    { at: tier('inner', CHAMFER), z: D.ringZ, finish: 'polished', dome: 0.04, lift: 0.04, r: 0.03 },
    { at: tier('inner'), z: D.ringZ - 0.085, finish: 'groove', r: 0.03 },
    { at: tier('inner'), z: D.glassUnder - 0.12 },
  ]);
  // ---- the frame between the glass and the mother-of-pearl: dark at the top under the ring, lighter towards the dial, and a
  // thin bright lip where it meets it (Casio's front picture; Helveti's macro 78117)
  const seat = D.glassUnder - 0.09;
  const frame = loft([
    { at: tier('inner', 0.05), z: seat - 0.02, finish: 'rehaut', tone: 0.03 },
    { at: tier('inner', -0.19), z: seat - 0.02, finish: 'rehaut', tone: 0.03 },
    { at: tier('inner', -0.21), z: seat, finish: 'rehaut', dome: 0.07, lift: 0.10, r: 0.02, tone: 0.70 },
    { at: tier('pearl', 0.07), z: D.pearlZ + 0.10, finish: 'lip', dome: 0.04, r: 0.05, tone: 1 },
    { at: tier('pearl'), z: D.pearlZ + 0.04, finish: 'rehaut', tone: 0.8 },
    { at: tier('pearl', 0.01), z: D.pearlZ - 0.05, tone: 0.3 },
  ], { roundsAs: 'lip' });
  const rehaut = F.polished.clone();
  rehaut.color.set(0xb9b8b4); rehaut.roughness = 0.16; rehaut.metalness = 0.72;   // a dark mirror from the side, a mid grey from the front, as in Casio's picture
  rehaut.vertexColors = true;
  // The display case has warm lamps close by, and there the wall came out cream where Casio's is a cool grey: a second colour for that light
  // (the case gives every material a room of its own), and a broader reflection, so that no side of it burns.
  const day = rehaut.color.clone(), shown = day.clone().multiply(new THREE.Color().setRGB(0.47, 0.53, 0.58));
  rehaut.onBeforeRender = () => { const c = !!rehaut.envMap; rehaut.color.copy(c ? shown : day); rehaut.roughness = c ? 0.44 : 0.16; };
  group.add(
    part(steel.polished, F.polished, 'bezel polished'), part(steel.edge, F.edge, 'bezel edges', { cast: false }), part(steel.brushed, F.brushed, 'bezel ring'), part(steel.groove, F.dark, 'bezel lines', { cast: false }),
    part(merge([frame.rehaut, frame.lip]), rehaut, 'rehaut', { cast: false }),
  );
  // ---- the glass: flat, 0.15 proud, two shells that only add their reflections
  const g = GLASS, rim = loft([
    { at: tier('inner', -g.gap), z: D.ringZ - 0.25, finish: 'edge' },
    { at: tier('inner', -g.gap), z: D.glassZ - g.drop, finish: 'edge', r: 0.03 },
    { at: tier('inner', -g.gap - g.bevel), z: D.glassZ },
  ]).edge;
  const bevel = M.crystal.clone(); bevel.specularIntensity = 0.6;
  [part(sheet(tier('inner', -g.gap - 0.02), D.glassUnder, { down: true }), M.crystalInner, 'crystal underside'), part(sheet(tier('inner', -g.gap - g.bevel), D.glassZ), M.crystal, 'crystal'), part(rim, bevel, 'crystal edge')]
    .forEach((m, i) => { m.castShadow = m.receiveShadow = false; m.renderOrder = 19 + i; group.add(m); });

  const box = new THREE.Box3().setFromObject(group), want = [D.glassZ, tier('foot')[0][0], tier('foot')[2][1]], got = [box.max.z, box.max.x, box.max.y];
  want.forEach((v, i) => { if (Math.abs(v - got[i]) > 0.01) report.warnings.push(`bezel: its ${['top', 'width', 'height'][i]} is ${got[i].toFixed(3)}, not ${v}`); });
  return { group, dispose() { rehaut.dispose(); bevel.dispose(); } };
}
