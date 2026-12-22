// The Essence's hands: hour and minute with a brushed flat down the middle, a sunk line of lume in it and a cut facet either
// side; the seconds hand a brushed needle with a facetted counterweight; three hubs and the steel pin. Blue all over.
// Outlines read off the flattened macro (57.6 px/mm), each hand turned upright.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { Faces } from './dial-shapes.js';

// NOT IN DIMS: [R] [distance from the centre, half width over all, half width of the flat], from the hub out
const HOUR = [[0.6, 0.45, 0.28], [1.7, 0.45, 0.28], [2.12, 0.76, 0.28], [3.5, 0.76, 0.28], [7.86, 0.41, 0.29], [7.95, 0.35, 0.29]];
const MINUTE = [[0.6, 0.42, 0.28], [1.42, 0.42, 0.28], [1.82, 0.74, 0.28], [3.25, 0.74, 0.28], [10, 0.43, 0.28], [12.02, 0.37, 0.28], [12.1, 0.32, 0.28]];
const SECOND = [[0.4, 0.2, 0.2], [5, 0.18, 0.18], [9, 0.1, 0.1], [13.2, 0.045, 0.045]];
const WEIGHT = [[0.4, 0.2, 0.2], [1.15, 0.2, 0.2], [1.55, 0.52, 0.2], [2.95, 0.52, 0.2], [3.35, 0.2, 0.2], [3.85, 0.2, 0.2]];
const SLOT = { hour: [2.25, 7.2, 0.185], minute: [2.1, 11.2, 0.185] };   // NOT IN DIMS: [R] ends and half width of the lume
const HUB = { hour: 1.14, minute: 0.98, second: 0.755 };                 // NOT IN DIMS: [R]

/** One blade along +y (dir -1: along -y). Adds to { flat, facet, lume }; drop: how far the facets fall. */
function blade(out, prof, [z0, z1], { dir = 1, slot = null, drop = 0.17 } = {}) {
  const n = prof.length, f = (x, s, z) => [x * dir, s * dir, z], zf = z1 - drop;
  const inner = [...prof.map(([s, , i]) => [i, s]), ...[...prof].reverse().map(([s, , i]) => [-i, s])].map(([x, s]) => [x * dir, s * dir]), holes = [];
  if (slot) {
    const [a, b, h] = slot, l = [], zl = z1 - 0.06, k = 10;
    for (let i = 0; i <= k; i++) { const t = Math.PI * i / k; l.push([h * Math.cos(t), b - h + h * Math.sin(t)]); }
    for (let i = 0; i <= k; i++) { const t = Math.PI + Math.PI * i / k; l.push([h * Math.cos(t), a + h + h * Math.sin(t)]); }
    holes.push([...l].reverse()); out.lume.flat(l, [], zl);
    l.forEach((p, i) => { const q = l[(i + 1) % l.length]; out.facet.face([[...p, z1], [...q, z1], [...q, zl], [...p, zl]], [-(q[1] - p[1]), q[0] - p[0], 0]); });
  }
  out.flat.flat(inner, holes, z1);
  // the underside: seen from no side, but the page's shadows are drawn from it
  for (let i = 0; i < n - 1; i++) { const [s, w] = prof[i], [s2, w2] = prof[i + 1]; out.facet.face([f(-w, s, z0), f(w, s, z0), f(w2, s2, z0), f(-w2, s2, z0)], [0, 0, -1]); }
  for (let i = 0; i < n - 1; i++) for (const k of [-1, 1]) {
    const [s, w, t] = prof[i], [s2, w2, t2] = prof[i + 1], hint = [k * dir, 0, 0.6], a = w > t + 1e-3, b = w2 > t2 + 1e-3;
    if (a || b) {
      const lo = [f(k * w, s, a ? zf : z1), f(k * w2, s2, b ? zf : z1)], hi = [f(k * t2, s2, z1), f(k * t, s, z1)];
      if (!a) out.facet.face([lo[1], hi[0], hi[1]], hint); else if (!b) out.facet.face([lo[0], hi[0], hi[1]], hint); else { out.facet.face([lo[0], lo[1], hi[0]], hint); out.facet.face([lo[0], hi[0], hi[1]], hint); }
    }
    out.facet.face([f(k * w, s, z0), f(k * w2, s2, z0), f(k * w2, s2, b ? zf : z1), f(k * w, s, a ? zf : z1)], [k * dir, 0, 0]);
  }
  const [s, w, t] = prof[n - 1], a = w > t + 1e-3;
  out.facet.face(a ? [f(-w, s, z0), f(w, s, z0), f(w, s, zf), f(t, s, z1), f(-t, s, z1), f(-w, s, zf)] : [f(-w, s, z0), f(w, s, z0), f(w, s, z1), f(-w, s, z1)], [0, dir, 0]);
}

/** A hub: a flat brushed disc with an eased, polished edge and an upright side down to zLow. */
function hub(out, r, z1, zLow) {
  const ring = Array.from({ length: 72 }, (_, i) => [(r - 0.06) * Math.cos(2 * Math.PI * i / 72), (r - 0.06) * Math.sin(2 * Math.PI * i / 72)]);
  out.flat.flat(ring, [], z1); out.facet.face(ring.map(p => [...p, zLow]), [0, 0, -1]);
  out.round.push(lathe([[[r, zLow], [r, z1 - 0.06]], [[r, z1 - 0.06], [r - 0.012, z1 - 0.03], [r - 0.03, z1 - 0.012], [r - 0.06, z1]]], { segs: 72 }).toNonIndexed());
}

export async function buildHands({ M, F }) {
  const group = new THREE.Group(), own = [];
  group.name = 'hands';
  const make = (name, fill) => {
    const h = new THREE.Group(), out = { flat: new Faces(), facet: new Faces(), lume: new Faces(), round: [] }; h.name = name; fill(out);
    const add = (g, m, what) => { const o = new THREE.Mesh(g, m); o.name = `${name} ${what}`; o.castShadow = true; o.receiveShadow = true; h.add(o); };
    add(out.flat.geometry(), F.hand, 'brushed'); add(merge([out.facet.geometry(), ...out.round]), F.handPol, 'cut'); if (out.lume.P.length) add(out.lume.geometry(), F.lume, 'lume');
    group.add(h); return h;
  };
  const hour = make('hour', (o) => { blade(o, HOUR, D.hourZ, { slot: SLOT.hour }); hub(o, HUB.hour, D.hourZ[1] + 0.012, D.dialZ + 0.05); });
  const minute = make('minute', (o) => { blade(o, MINUTE, D.minuteZ, { slot: SLOT.minute }); hub(o, HUB.minute, D.minuteZ[1] + 0.012, D.hourZ[1]); });
  const second = make('second', (o) => { blade(o, SECOND, D.secZ, { drop: 0.06 }); blade(o, WEIGHT, D.secZ, { dir: -1, drop: 0.085 }); hub(o, HUB.second, D.secZ[1] + 0.01, D.minuteZ[1]); });

  // the pin the seconds hand sits on: a bright dome with a small dark centre
  const z = D.pinTop, pin = new THREE.Mesh(lathe([[[0.34, D.secZ[1]], [0.34, z - 0.05], [0.31, z - 0.02], [0.24, z], [0.15, z + 0.005], [0.12, z - 0.02], [0.11, z - 0.05]]], { segs: 48 }), M.polished);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), F.gap); dot.position.z = z - 0.05; pin.name = 'pin'; dot.name = 'pin centre'; pin.add(dot); group.add(pin);

  /** The time date gives; the seconds hand moves eight times a second, as the movement beats. */
  const tick = (date) => {
    const s = date.getSeconds() + Math.floor(date.getMilliseconds() / 125) / 8, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
    hour.rotation.z = -h * 30 * DEG; minute.rotation.z = -m * 6 * DEG; second.rotation.z = -s * 6 * DEG;
  };
  tick(new Date(2026, 5, 8, 10, 9, 37));
  return { group, tick, dispose: () => own.forEach(m => m.dispose()) };
}
