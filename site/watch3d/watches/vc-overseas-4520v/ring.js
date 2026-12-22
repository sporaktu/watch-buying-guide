// The screwed back ring and the sapphire over the movement. Drawn as you look at the back, facing +Z with 12 up and the
// crown on the left; back.js turns the group round. Heights here are up from the mid-case's underside (z = -height).
//
// The face is cut into narrow strips along the radii so that its grain runs round the ring, and the strips stop at the
// seven key pockets. A pocket's floor is a ramp: deepest at its rounded inner end, running out to nothing at the outer
// edge, as the maker's picture shows. The wording has its own canvas in millimetres, on the second set of coordinates.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { D, BACK } from './dims.js';
import { arcText, cross, hallmark, mmCanvas, mmTexture } from './engrave.js';

const FACE = -D.backZ, GLASS = -BACK.glassOut, UNDER = -BACK.glassIn;
const SEG = 480, HALF = 18.8, EDGE = 0.12;
const RIM = BACK.ringR - EDGE, IN = BACK.ringFlatIn;
const REPS = Math.round(TAU * 17 / BRUSH_TILE);              // whole tiles of grain round the ring
const POCKET = { out: BACK.notchOut - 0.05, in: BACK.notchIn, wOut: 1.12, wIn: 0.96, round: 0.36, deep: 0.62 };  // [R], depth [E]

const at = (r, a, z) => [r * Math.sin(a), r * Math.cos(a), z];   // a clockwise from 12, in radians
/** A pocket's outline at 12, clockwise from its outer left corner: [x, y]; the inner corners are rounded. */
function pocket() {
  const { out, in: y0, wOut, wIn, round: q } = POCKET, P = [[-wOut, out], [wOut, out]];
  const corner = (s) => { // from the side wall into the end wall for s = 1, the other way for -1
    const list = [];
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; list.push([s * (wIn - q + q * Math.cos(a)), y0 + q - q * Math.sin(a)]); }
    return s > 0 ? list : list.reverse();
  };
  return [...P, ...corner(1), ...corner(-1)];
}
/** Where the radius at angle a (from the pocket's middle) enters and leaves the outline; one shared point outside it. */
function crossing(P, a) {
  const s = Math.sin(a), c = Math.cos(a), hits = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], d0 = p[0] * c - p[1] * s, d1 = q[0] * c - q[1] * s;
    if ((d0 <= 0) === (d1 <= 0)) return;
    const k = d0 / (d0 - d1); hits.push((p[0] + (q[0] - p[0]) * k) * s + (p[1] + (q[1] - p[1]) * k) * c);
  });
  return hits.length < 2 ? null : [Math.min(...hits), Math.max(...hits)];
}

function sheet(P, N, U, U1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (U1) g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2));
  return g;
}

function face() {
  const P = [], N = [], U = [], U1 = [], out = pocket(), wide = Math.atan2(POCKET.wOut, POCKET.out);
  const put = (a, r) => { const p = at(r, a, FACE); P.push(...p); N.push(0, 0, 1); U.push(-a / TAU * REPS, r / BRUSH_TILE); U1.push(p[0], p[1]); };
  const quad = (a, b, la, ha, lb, hb) => {   // a before b, clockwise as seen: wind it to face +Z
    put(a, la); put(b, lb); put(b, hb); put(a, la); put(b, hb); put(a, ha);
  };
  BACK.notchAt.forEach((deg, k) => {
    const mid = deg * DEG, next = (k + 1 < 7 ? BACK.notchAt[k + 1] : 360) * DEG, M = 44, F = 30, e = wide - 1e-6;
    for (let i = 0; i < M; i++) {
      const a = -e + 2 * e * i / M, b = -e + 2 * e * (i + 1) / M, ca = crossing(out, a) || [17, 17], cb = crossing(out, b) || [17, 17];
      quad(mid + a, mid + b, IN, ca[0], IN, cb[0]); quad(mid + a, mid + b, ca[1], RIM, cb[1], RIM);
    }
    for (let i = 0; i < F; i++) { const a = mid + wide, s = (next - wide - a) / F; quad(a + s * i, a + s * (i + 1), IN, RIM, IN, RIM); }
  });
  return sheet(P, N, U, U1);
}

/** Walls and ramp floors of the seven pockets. Vertex colours darken the deep end, where the walls keep the light out. */
function pockets() {
  const outline = pocket(), P = [], N = [], U = [], C = [], { out, in: y0, deep } = POCKET;
  const fall = (y) => FACE - deep * Math.min(1, (out - y) / (out - y0)), shade = (y, foot) => 1 - (foot ? 0.62 : 0.3) * (out - y) / (out - y0);
  const slope = new THREE.Vector3(0, -deep / (out - y0), 1).normalize();
  const rings = 5, middle = [0, (out + y0) / 2 + 0.1];
  for (const deg of BACK.notchAt) {
    const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG);
    const put = (x, y, z, nx, ny, nz, k) => { P.push(x * c + y * s, -x * s + y * c, z); N.push(nx * c + ny * s, -nx * s + ny * c, nz); U.push(x / 2, y / 2); C.push(k, k, k); };
    // the floor in rings out from its middle, so the shade can deepen along the foot of the walls
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length], mix = (v, k) => [middle[0] + (v[0] - middle[0]) * k, middle[1] + (v[1] - middle[1]) * k];
      const tone = (v, k) => 1 - (1 - shade(v[1], true)) * (0.35 + 0.65 * k * k);
      for (let j = 0; j < rings; j++) {
        const k0 = j / rings, k1 = (j + 1) / rings, V = [[mix(p, k0), k0], [mix(q, k0), k0], [mix(q, k1), k1], [mix(p, k1), k1]];
        for (const t of j ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 3]]) for (const n of t) { const [v, k] = V[n]; put(v[0], v[1], fall(v[1]), slope.x, slope.y, slope.z, tone(v, k)); }
      }
    });
    // the walls: normals look into the pocket, smooth round the corners
    const nrm = outline.map((p, i) => {
      if (i < 2) return null;
      if (i === 2 || i === outline.length - 1) { const sx = Math.sign(p[0]); return [-sx * 0.996, 0.09]; }
      const cx = Math.sign(p[0]) * (POCKET.wIn - POCKET.round), cy = y0 + POCKET.round, d = [cx - p[0], cy - p[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l];
    });
    for (let i = 1; i < outline.length; i++) {
      const p = outline[i], q = outline[(i + 1) % outline.length], np = nrm[i] || nrm[2], nq = nrm[(i + 1) % outline.length] || nrm[outline.length - 1];
      const a = [p[0], p[1], FACE, ...np, 0, 0.92], b = [q[0], q[1], FACE, ...nq, 0, 0.92];
      const d = [q[0], q[1], fall(q[1]), ...nq, 0, shade(q[1], true)], e = [p[0], p[1], fall(p[1]), ...np, 0, shade(p[1], true)];
      for (const v of [a, d, b, a, e, d]) put(...v);
    }
  }
  const g = sheet(P, N, U);
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

/** The wording: dark cuts whose lower right lip catches the light. The case number belongs to one watch: left off. */
function wording(aniso) {
  const { c, x } = mmCanvas(4096, HALF);
  x.fillStyle = '#dfe0e2'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  const all = (fat) => {
    for (const w of BACK.words) arcText(x, w.text, w.r, w.at, w.cap, { inward: w.inward, span: w.span, t: (w.cap > 0.9 ? 0.15 : 0.135) + fat / w.cap, w: 0.62, track: 0.2 });
    const on = (o, fn) => { x.save(); x.rotate(-o.at * DEG); x.translate(0, o.r); fn(); x.restore(); };
    on(BACK.cross, () => cross(x, 0, 0, BACK.cross.span, { line: 0.12 + fat }));
    on(BACK.hallmark, () => { x.rotate(Math.PI); hallmark(x, BACK.hallmark.h); });
  };
  const pass = (style, dx, dy, fat) => { x.save(); x.translate(dx, dy); x.fillStyle = style; all(fat); x.restore(); };
  pass('#ffffff', 0.035, -0.035, 0.02);
  pass('#2b2d31', 0, 0, 0);
  pass('#5b5e63', 0.022, -0.022, -0.045);
  return mmTexture(c, true, aniso, HALF);
}

export function buildRing({ M, F, report }) {
  const group = new THREE.Group(), made = [];
  const add = (geo, mat, name, opt = {}) => { const m = new THREE.Mesh(geo, mat); m.name = name; Object.assign(m, opt); group.add(m); return m; };

  const map = wording(M.maxAniso), steel = M.brushed.clone(), blast = F.lever.clone(), sapphire = M.crystal.clone();
  map.channel = 1; steel.map = map; made.push(map, steel, blast, sapphire);
  blast.color.set(0xb4b6b9); blast.roughness = 0.46; blast.vertexColors = true;
  add(face(), steel, 'ring-face');
  add(pockets(), blast, 'ring-pockets');

  const R = BACK.ringR, r = BACK.ringIn, lap = 0.06;
  add(merge([
    lathe([[[R, FACE - EDGE], [RIM, FACE]]], { segs: SEG }),                                     // the broken outer edge
    lathe([[[IN, FACE], [r + lap, GLASS + 0.03], [r + lap, GLASS - 0.25]]], { segs: SEG }),      // the polished step down to the glass
  ]), M.polished, 'ring-polish');
  add(lathe([[[R, -0.3], [R, FACE - EDGE]]], { segs: SEG }), M.brushed, 'ring-wall');
  // what the window looks past: the ring's inner wall, down to the movement
  add(lathe([[[r + lap, GLASS - 0.2], [r + lap, -0.75]]], { segs: 240 }), F.dark, 'ring-bore');

  // the sapphire: two faint additive skins and a thin bevel, so the movement behind keeps its colour
  sapphire.envMapIntensity = 0.5; sapphire.side = THREE.FrontSide;
  add(lathe([[[r + lap, GLASS - 0.16], [r - 0.1, GLASS]], [[r - 0.1, GLASS], [0, GLASS]]], { segs: 160 }), sapphire, 'crystal-back', { renderOrder: 5 });
  if (UNDER >= GLASS) report.warnings.push('back: the sapphire has no thickness');
  for (const w of BACK.words) {
    const half = w.span / 2 + 4.2, hit = Math.abs(w.r - 17.2) < 1.2 && BACK.notchAt.find(n => Math.abs(((w.at - n + 540) % 360) - 180) < half - 0.9);
    if (hit !== undefined && hit !== false) report.warnings.push(`back: ${w.text} runs into the pocket at ${hit} degrees`);
  }
  report.ring = { pockets: BACK.notchAt.length, words: BACK.words.length };
  return { group, dispose: () => made.forEach(m => m.dispose()) };
}
