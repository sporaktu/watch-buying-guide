// The two hands: slim lances that widen from the hub to square shoulders and end in a blunt point, a hair domed across; blued on the steel watches, gold
// on the gold one. Each carries its own round hub, the minute hand's
// smaller: a plain disc with a rounded rim, where the lance joins it. Measured on the maker's front (89.9 px a mm):
// hour hand 0.28 wide at the hub, 0.56 at its shoulders 3.86 out, tip at 4.27; minute hand 0.26, 0.49 at 5.89, tip at 6.28.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge } from '../../kit/geo.js';

const HOUR = { from: 0.79, w0: 0.15, r0: 1.3, w1: 0.28, shoulder: 3.86 }, MINUTE = { from: 0.68, w0: 0.128, r0: 1.5, w1: 0.244, shoulder: 5.89 };

/** One lance along +Y from its hub to L, its underside at z, t thick in its middle. */
function lance(s, L, z, t) {
  const rows = [s.from, s.r0, (s.r0 + s.shoulder) / 2, s.shoulder - 0.05, s.shoulder, s.shoulder + 0.02, (s.shoulder + L) / 2, L - 0.02, L], half = (y) => (y <= s.shoulder ? Math.max(s.w0 * 0.9, s.w0 + (s.w1 - s.w0) * (y - s.r0) / (s.shoulder - s.r0)) : s.w1 * Math.max(0.03, 1 - (y - s.shoulder) / (L - s.shoulder)));
  const N = 14, edge = t * 0.4, put = (f) => (i, j, out) => { const p = f(i, j); for (let q = 0; q < p.length; q++) out[q] = p[q]; };
  // across: the upright edge, the dome, the other edge; then the flat underside as its own sheet
  const top = gridGeo(N + 1, rows.length, put((i, j) => { const u = 2 * i / N - 1, y = rows[j], w = half(y); return [u * w, y, z + edge + (t - edge) * (1 - u * u) * Math.min(1, w / s.w0)]; }), put((i, j) => [i / N, rows[j]]));
  const side = (k) => gridGeo(2, rows.length, put((i, j) => { const y = rows[j]; return [k * half(y), y, z + (k > 0 ? 1 - i : i) * edge]; }), put((i, j) => [i, rows[j]]));
  const under = gridGeo(2, rows.length, put((i, j) => { const y = rows[j]; return [(1 - 2 * i) * half(y), y, z]; }), put((i, j) => [i, rows[j]]));
  return [top, side(1), side(-1), under];
}
/** A hub: an upright edge, a rounded rim, and a face that rises by a hair to its middle, so that it shades across as the real one does. */
const hub = (r, z, t, rise = 0) => {
  const e = 0.05, rim = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI / 2; return [r - e + e * Math.cos(a), z + t - e + e * Math.sin(a)]; }), face = Array.from({ length: 6 }, (_, i) => { const q = r - e - (r - e - 0.18) * i / 5; return [q, z + t + rise * (1 - (q / (r - e)) ** 2)]; });
  return lathe([[[0.18, z], [r, z]], [[r, z], [r, z + t - e]], [...rim, ...face.slice(1)]], { segs: 72 });
};

export async function buildHands({ F, D }) {
  const group = new THREE.Group(); group.name = 'hands';
  const make = (name, s, L, z, r, rise) => {
    const o = new THREE.Mesh(merge([...lance(s, L, z, D.handT - 0.012), hub(r, z, D.handT, rise)].map((g) => (g.index ? g.toNonIndexed() : g))), F.hand);
    o.name = name; o.castShadow = true; o.receiveShadow = true; group.add(o); return o;
  };
  const hour = make('hour', HOUR, D.hourL, D.hourZ, D.hubR), minute = make('minute', MINUTE, D.minuteL, D.minuteZ, D.capR, 0.05);
  const tick = (date) => {
    const m = date.getMinutes() + date.getSeconds() / 60, h = (date.getHours() % 12) + m / 60;
    hour.rotation.z = -h * Math.PI / 6; minute.rotation.z = -m * Math.PI / 30;
  };
  return { group, tick };
}
