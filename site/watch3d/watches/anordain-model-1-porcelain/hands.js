// The three hands of a Model 1, from the outlines in look.hands (hand-shapes.js says what is in them): polished, heat-coloured steel
// with every edge rolled over, as the loose hands in porcelain-dsc08589.jpg show, each with its round hub, one above the
// other, and the steel end of the pinion in the middle with its small hole.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';

const BEAT = 8;          // 4 Hz: eight steps a second [M]
const ROLL = 5;          // steps in a rolled edge
const HOLE_N = 40;

const circle = (y, r) => Array.from({ length: HOLE_N }, (_, i) => { const a = -2 * Math.PI * i / HOLE_N; return [r * Math.cos(a), y + r * Math.sin(a), r]; });
/** An opening with round ends, clockwise. */
function slot(y0, y1, w) {
  const out = [], n = 10;
  for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; out.push([-w * Math.cos(a), y1 - w + w * Math.sin(a), w]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; out.push([w * Math.cos(a), y0 + w - w * Math.sin(a), w]); }
  return out;
}

/** An opening of any width: [y, half width] from its lower end to its upper one, clockwise. */
const open = (rows) => [...rows.map(([y, w]) => [-w, y, w]), ...rows.slice().reverse().filter(([, w]) => w > 0).map(([y, w]) => [w, y, w])];
const between = (rows, y) => { for (let i = 1; i < rows.length; i++) if (y >= rows[i - 1][0] && y <= rows[i][0]) return rows[i - 1][1] + (rows[i][1] - rows[i - 1][1]) * (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0] || 1); return 0; };

/** The hand's flat body from z0 to z1: { top, edge }. Contours are [x, y, room]: how much metal there is for the edge to roll over. */
function plate({ half, holes, round }, z0, z1) {
  const right = half.filter(([, w]) => w > 0), tip = half[half.length - 1];
  const outer = [...right.map(([y, w]) => [w, y, w]), [0, tip[0], 0.02], ...right.slice().reverse().map(([y, w]) => [-w, y, w])];
  // rolled edges use at most this share of the metal beside them, so that a needle keeps a flat of some width
  const wall = (y) => between(half, y);
  const bored = holes.map((h) => (h.circle ? circle(...h.circle) : h.open ? open(h.open) : slot(...h.slot)));
  const inner = (y) => { for (const h of holes) { if (h.open && y > h.open[0][0] && y < h.open[h.open.length - 1][0]) return between(h.open, y); if (h.circle && Math.abs(y - h.circle[0]) < h.circle[1]) return Math.sqrt(h.circle[1] ** 2 - (y - h.circle[0]) ** 2); if (h.slot && y > h.slot[0] && y < h.slot[1]) return h.slot[2]; } return 0; };
  const contours = [outer, ...bored].map((c) => c.map(([x, y]) => [x, y, Math.max(0.02, Math.min(round, 0.42 * (wall(y) - inner(y))))]));
  const P = [], N = [], U = [], idx = [], rims = [];
  for (const c of contours) {
    const n = c.length, normal = c.map((_, i) => {
      const a = c[(i + n - 1) % n], b = c[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [dy / l, -dx / l];                                  // away from the metal: outer is anticlockwise, holes are clockwise
    });
    const first = P.length / 3, rows = ROLL + 2;
    for (let k = 0; k < rows; k++) {
      const a = k === 0 ? 0 : (k - 1) / ROLL * Math.PI / 2;
      c.forEach(([x, y, e], i) => {
        const [nx, ny] = normal[i], d = e * (1 - Math.cos(a)), z = k === 0 ? z0 : z1 - e + e * Math.sin(a);
        P.push(x - nx * d, y - ny * d, z); N.push(nx * Math.cos(a), ny * Math.cos(a), Math.sin(a)); U.push(x / 9, y / 9);
      });
    }
    for (let k = 0; k < rows - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = first + k * n + i, b = first + k * n + j;
      idx.push(a, b, b + n, a, b + n, a + n);
    }
    rims.push(c.map((_, i) => { const o = (first + (rows - 1) * n + i) * 3; return new THREE.Vector2(P[o], P[o + 1]); }));
  }
  const geo = (p, nn, u, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; };
  const flat = rims.flat(), tris = THREE.ShapeUtils.triangulateShape(rims[0].slice(), rims.slice(1).map((r) => r.slice()));
  const face = (z, up) => geo(flat.flatMap((v) => [v.x, v.y, z]), flat.flatMap(() => [0, 0, up]), flat.flatMap((v) => [v.x / 9, v.y / 9]), tris.flatMap(([a, b, c]) => (up > 0 ? [a, b, c] : [a, c, b])));
  return { top: face(z1, 1), edge: merge([geo(P, N, U, idx), face(z0, -1)]) };
}

/** A hub: a round boss of radius r from z0 to z1 with a rolled edge and a bore. */
function hub(r, bore, z0, z1) {
  const e = 0.08, roll = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI / 2; return [r - e + e * Math.cos(a), z1 - e + e * Math.sin(a)]; });
  return { top: lathe([[[r - e, z1], [bore, z1]]], { segs: 72 }), edge: lathe([[[r, z0], ...roll], [[bore, z0], [r, z0]]], { segs: 72 }) };
}

export function buildHands({ F, D, look }) {
  const group = new THREE.Group(), H = look.hands;
  group.name = 'hands';
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  const make = (name, shape, z, t, boss) => {
    const g = new THREE.Group(), p = plate(shape, z, z + t), h = hub(shape.hub, H.post, z - 0.02, z + t + boss);
    g.name = name;
    g.add(mesh(merge([p.top, h.top]), F.hand, `${name} hand`), mesh(merge([p.edge, h.edge]), F.handEdge, `${name} hand's edges`));
    group.add(g);
    return g;
  };
  const hour = make('hour', H.hour, D.hourZ, D.hourT, 0.09), minute = make('minute', H.minute, D.minuteZ, D.minuteT, 0.1), seconds = make('seconds', H.seconds, D.secondZ, D.secondT, 0.1);
  // the pinion's end: a small steel tube with a rounded lip
  const z = D.dialTop + D.postTop, r = H.post * 0.62, b = r * 0.45;
  const cap = mesh(lathe([[[r, D.secondZ], [r, z - 0.05], [r - 0.02, z - 0.015], [r - 0.06, z], [b + 0.02, z], [b, z - 0.03]], [[b, z - 0.03], [b, z - 0.2], [0, z - 0.2]]], { segs: 40 }), F.post, 'cap');
  const collar = mesh(lathe([[[H.post, z - 0.16], [r, z - 0.16]]], { segs: 40 }), F.handEdge, 'collar');
  cap.add(collar);
  group.add(cap);
  const turn = (g, share) => { g.rotation.z = -2 * Math.PI * share; };
  const tick = (date) => {
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT) / BEAT, m = date.getMinutes() + s / 60;
    turn(seconds, s / 60); turn(minute, m / 60); turn(hour, ((date.getHours() % 12) + m / 60) / 12);
  };
  return { group, tick };
}
