// Every hand. Hour and minute: dauphine kites with a ridge, the half on the right (looking to the tip) polished, the other brushed
// along its length, and a narrow lume strip let in beside the ridge. The three chronograph hands are blued, the date hand is steel.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { readCalendar } from './calendar.js';
import { facet } from './facets.js';

const T = Math.PI * 2;

/**
 * One dauphine hand, pointing to +Y, its underside at z0 and ridge at z1. shoulder [y, half width], tail y, tip half width.
 * strip [from, to, width]: the lume, on the brushed side of the ridge. Shapes read off the maker's front picture.
 */
function dauphine(F, brushed, name, L, [z0, z1], { shoulder: [ys, ws], tail, tip, strip }) {
  const g = new THREE.Group(), E = z0 + 0.09, dz = z1 - z0 - 0.09;                                             // E: the thin edge's height
  const ridge = { t: [0, -tail, E + dz * 0.22], s: [0, ys, z1], e: [0, L, E + dz * 0.2] }, edge = (s) => ({ t: [0, -tail, E], s: [s * ws, ys, E], e: [s * tip, L, E] });
  const half = (s) => { const q = edge(s), up = [s * 0.3, 0, 1]; return [facet(ridge.s, q.s, q.e, ridge.e, up, { n: [16, 5], bow: [1.8, 2.2], jitter: s * 0.31 }), facet(ridge.t, q.t, q.s, ridge.s, up, { n: [6, 4], bow: [1, 1.5], jitter: s * 0.31 })]; };
  const low = (p) => [p[0], p[1], z0], wall = (a, b, out) => facet(low(a), a, b, low(b), out, { n: [6, 1], bow: [1, 6] });
  const r = edge(1), l = edge(-1), sides = [wall(r.t, r.s, [1, -0.5, 0]), wall(r.s, r.e, [1, 0.1, 0]), wall(l.t, l.s, [-1, -0.5, 0]), wall(l.s, l.e, [-1, 0.1, 0]), wall(l.e, r.e, [0, 1, 0]), facet(low(l.s), low(r.s), low(r.e), low(l.e), [0, 0, -1], { bow: [0, 0] }), facet(low(l.t), low(r.t), low(r.s), low(l.s), [0, 0, -1], { bow: [0, 0] })];
  const add = (n, list, m, cast = true) => { const o = new THREE.Mesh(merge(list), m); o.name = `${name} ${n}`; o.castShadow = cast; o.receiveShadow = !cast; g.add(o); };
  add('polished half', [...half(1), ...sides], F.rhodium); add('brushed half', half(-1), brushed);
  // The strip follows the brushed face: height of that face at (x, y), then a hair proud, in a dark cut line.
  const zAt = (x, y) => { const f = (y - ys) / (L - ys), w = ws + (tip - ws) * f, top = z1 + (ridge.e[2] - z1) * f; return top + (E - top) * Math.min(1, -x / w); };
  const [a, b, w] = strip, stadium = (o) => { const R = w / 2 + o, P = []; for (let i = 0; i <= 12; i++) P.push([-w / 2 + R * Math.cos(Math.PI * i / 12), b - w / 2 + R * Math.sin(Math.PI * i / 12)]); for (let i = 0; i <= 12; i++) P.push([-w / 2 - R * Math.cos(Math.PI * i / 12), a + w / 2 - R * Math.sin(Math.PI * i / 12)]); return P.map(p => new THREE.Vector2(Math.min(p[0], 0.012), p[1])); };
  const laid = (o, up) => { const s = new THREE.ShapeGeometry(new THREE.Shape(stadium(o))), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, zAt(Math.min(0, p.getX(i)), p.getY(i)) + up); s.computeVertexNormals(); return s; };
  add('strip seat', [laid(0.022, 0.014)], F.shadow, false); add('lume strip', [laid(0, 0.028)], F.lumeStrip, false);
  return g;
}

/**
 * One thin hand cut from a single sheet: its outline as a half width along y, from -tail to L, with a round boss at the pivot.
 * wide: [half width at the boss, at the tip, at the tail's root, at the tail's end]. The edges are rolled over.
 */
function needle(mat, name, L, tail, [z0, z1], boss, [wb, wt, tb, te], { roundTip = true, roll = 0.06 } = {}) {
  const arm = (y) => {
    const f = y >= 0 ? wb + (wt - wb) * y / L : tb + (te - tb) * -y / tail;
    let w = f; if (y > 0 && roundTip) { const d = L - y, r = wt * 1.3; if (d < r) w = Math.min(f, wt * Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2))); }
    if (y < 0) { const d = tail + y, r = 0.09; if (d < r) w = f - r + r * Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2)); }
    const c = Math.abs(y) < boss ? Math.sqrt(boss * boss - y * y) : 0, k = 26;                                 // a smooth maximum: the little fillet where arm meets boss
    return Math.abs(y) < boss + 0.35 ? Math.log(Math.exp(k * w) + Math.exp(k * c)) / k - Math.min(0.02, 1 / (Math.exp(k * Math.abs(w - c)) + 1) * 0.04) : w;
  };
  const ys = []; const put = (a, b, n, f = (t) => t) => { for (let i = 0; i < n; i++) ys.push(a + (b - a) * f(i / n)); };
  put(-tail, -tail + 0.1, 5, t => 1 - Math.cos(t * Math.PI / 2)); put(-tail + 0.1, -boss - 0.35, 5); put(-boss - 0.35, boss + 0.35, 44); put(boss + 0.35, L - wt * 1.4, 10); put(L - wt * 1.4, L, 9, t => Math.sin(t * Math.PI / 2)); ys.push(L);
  // Across: up the left wall, over the rolled edge, a very slightly full top, and down again.
  const S = [[-1, 0, 0], [-1, 0, 0.6], [-1, 0.13, 0.87], [-1, 0.5, 1], [-1, 1, 1], [0, 0, 1.12], [1, 1, 1], [1, 0.5, 1], [1, 0.13, 0.87], [1, 0, 0.6], [1, 0, 0]], h = z1 - z0 - roll, P = [], U = [], I = [], n = S.length;
  ys.forEach((y, i) => { const w = Math.max(0.004, arm(y)), e = Math.min(roll, w * 0.8); S.forEach(([s, k, q], j) => { P.push(s * (w - e * k), y, q <= 0 ? z0 : z0 + h + roll * (q <= 0.6 ? 0 : (q - 0.6) / 0.4) * 0.98); U.push(y / 9, s * w / 9); if (i && j) { const a = (i - 1) * n + j - 1, b = i * n + j - 1; I.push(a, a + 1, b + 1, a, b + 1, b); } }); });
  // The two ends are closed with a face of their own.
  for (const [row, turn] of [[0, 0], [ys.length - 1, 1]]) { const q = P.length / 3; S.forEach((_, j) => { const k = 3 * (row * n + j); P.push(P[k], P[k + 1], P[k + 2]); U.push(j / n, 0); }); for (let j = 1; j < n - 1; j++) I.push(q, q + j + (turn ? 0 : 1), q + j + (turn ? 1 : 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (g.attributes.normal.getZ(n * 20 + 5) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = true;
  return m;
}
/** The steel pipe's end on top of a boss, with its hole. */
function cap(F, name, r, z0, z1) {
  const g = new THREE.Group(), hole = r * 0.42, e = r * 0.16;
  const ring = new THREE.Mesh(lathe([[[r, z0], [r, z1 - e]], [[r, z1 - e], [r - e * 0.3, z1 - e * 0.3], [r - e, z1]], [[r - e, z1], [hole + e, z1]], [[hole + e, z1], [hole, z1 - e]], [[hole, z1 - e], [hole, z0]]], { segs: 40 }), F.polished);
  const pin = new THREE.Mesh(new THREE.CircleGeometry(hole * 1.05, 24), F.polished); pin.position.z = z0 + (z1 - z0) * 0.45;
  const gap = new THREE.Mesh(new THREE.RingGeometry(hole * 0.72, hole * 1.02, 24), F.shadow); gap.position.z = z0 + (z1 - z0) * 0.5;
  ring.name = `${name} cap`; pin.name = `${name} pivot`; gap.name = `${name} cap gap`; g.add(ring, pin, gap); return g;
}

export function buildHands({ M, F }) {
  const group = new THREE.Group(), small = new THREE.Group();
  const brushed = F.rhodiumBrushed.clone(); brushed.normalMap = M.brushN; brushed.map = M.brushC; brushed.normalScale = new THREE.Vector2(0.32, 0.32);   // the lines run along the hand
  const at = (name, x, y, ...parts) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, 0); g.add(...parts); return g; };
  const shoulder = [-0.3, 1.17];
  const hour = at('hour hand', 0, 0, dauphine(F, brushed, 'hour hand', D.hourL, D.hourHand, { shoulder, tail: 2.1, tip: 0.03, strip: [1.8, 5.32, 0.23] }));
  const minute = at('minute hand', 0, 0, dauphine(F, brushed, 'minute hand', D.minuteL, D.minuteHand, { shoulder, tail: 2.2, tip: 0.05, strip: [1.8, 7.15, 0.21] }));
  const subWide = [0.15, 0.065, 0.14, 0.155], sub = (name, x) => at(name, x, D.sub.y, needle(F.blued, name, D.subL, D.subTail, D.subHand, 0.555, subWide), cap(F, name, 0.255, D.subHand[1] - 0.02, D.subHand[1] + 0.09));
  const run = sub('running seconds hand', -D.sub.x), counter = sub('30-minute hand', D.sub.x);
  const sec = at('chronograph seconds hand', 0, 0, needle(F.blued, 'chronograph seconds hand', D.chronoL, D.chronoTail, D.chronoHand, 0.72, [0.21, 0.062, 0.2, 0.335]), cap(F, 'chronograph seconds hand', 0.33, D.chronoHand[1] - 0.02, D.chronoHubZ));
  const day = at('date hand', 0, D.moon.y, needle(F.rhodium, 'date hand', D.dateL, D.dateTail, D.dateHand, 0.54, [0.15, 0.085, 0.14, 0.15]), cap(F, 'date hand', 0.25, D.dateHand[1] - 0.02, D.dateHand[1] + 0.09));
  // What the hands sit on: the pipe in the middle, and a post under each small hand.
  const post = (r, z0, z1, x, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, z1 - z0, 32), F.polished); m.rotation.x = Math.PI / 2; m.position.set(x, y, (z0 + z1) / 2); m.name = 'hand post'; return m; };
  small.add(sec, counter, day, post(0.6, D.dialZ - 0.2, D.chronoHand[0] + 0.02, 0, 0), ...[[-D.sub.x, D.sub.y], [D.sub.x, D.sub.y], [0, D.moon.y]].map(([x, y]) => post(0.2, D.dialZ - 0.4, D.subHand[0] + 0.02, x, y)));
  group.add(hour, minute, run);
  return {
    group, small,
    /** Degrees clockwise from zero. */
    setChrono({ seconds, minutes }) { sec.rotation.z = -seconds * T / 360; counter.rotation.z = -minutes * T / 360; },
    tick(date) {
      const s = date.getSeconds() + Math.floor(date.getMilliseconds() / 125) / 8, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;    // 28,800 an hour: 8 steps a second
      hour.rotation.z = -h / 12 * T; minute.rotation.z = -m / 60 * T; run.rotation.z = -s / 60 * T; day.rotation.z = -readCalendar(date).dateDeg * T / 360;
    },
  };
}
