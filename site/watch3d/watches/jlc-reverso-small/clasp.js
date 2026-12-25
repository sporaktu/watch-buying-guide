// The bracelet's clasp. [E] No picture of it was found and the maker's page does not name one, so this is the plainest thing that fits what is seen: a
// double folding clasp hidden under the links. The bricks run on across it unbroken; the seam runs along their joints. Underneath, a long arched
// blade lies against the wrist, a leaf folds out of it at either end on a barrel, and a post on each leaf snaps into the blade. Nothing is engraved,
// because nothing could be read.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge } from '../../kit/geo.js';
import { linkGeo, outline, plan, seat } from './bracelet.js';
import { BRACELET } from './links.js';

const P = BRACELET.pitch;
const BLADE = { half: 10.6, wide: 7.6, thick: 0.75, arch: 95 }, LEAF = { from: 1.2, wide: 6.6, thick: 0.55 }, AIR = 0.05;       // [E]

/** A bent strip with rounded edges between two half lengths, its underside (towards the links) at z(y). */
function blade(y0, y1, wide, thick, z, round) {
  const e = 0.16, prof = []; for (const [sx, sz] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2 + { '-1,0': Math.PI, '1,0': 1.5 * Math.PI, '1,1': 0, '-1,1': Math.PI / 2 }[`${sx},${sz}`]; prof.push([sx, sx * (wide / 2 - e) + e * Math.cos(a), (sz ? thick - e : e) + e * Math.sin(a)]); }
  const N = 29, body = gridGeo(N, prof.length, (i, j, out) => { const y = y0 + (y1 - y0) * i / (N - 1), d = Math.min(y - y0, y1 - y), k = d < round ? Math.sqrt(Math.max(0, 1 - (1 - d / round) ** 2)) * 0.45 + 0.55 : 1; out[0] = prof[j][1] * k; out[1] = y; out[2] = z(y) + prof[j][2]; }, null, { closedJ: true });
  const parts = [body.toNonIndexed()];
  for (const [y, s] of [[y0, -1], [y1, 1]]) { const Q = []; for (let j = 0; j < prof.length; j++) { const a = prof[j], b = prof[(j + 1) % prof.length], t = [[0, y, z(y) + thick / 2], [a[1] * 0.55, y, z(y) + a[2]], [b[1] * 0.55, y, z(y) + b[2]]]; for (const p of s > 0 ? [t[0], t[2], t[1]] : t) Q.push(...p); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(Q.length / 3 * 2), 2)); g.computeVertexNormals(); parts.push(g); }
  return parts;
}
const barrel = (r, x0, x1, y, z) => { const g = lathe([[[0.01, x0], [r - 0.08, x0]], [[r - 0.08, x0], [r, x0 + 0.08]], [[r, x0 + 0.08], [r, x1 - 0.08]], [[r, x1 - 0.08], [r - 0.08, x1]], [[r - 0.08, x1], [0.01, x1]]], { segs: 28, flip: false }); g.rotateY(Math.PI / 2); g.translate(0, y, z); return g.index ? g.toNonIndexed() : g; };

export async function buildClasp({ F, B, look }) {
  const group = new THREE.Group(), { L, o } = B, N = o.segments, { ends, row, edgeOf } = plan(B), dress = look.calibre === 'quartz' ? 'quartz' : 'manual', geos = [], z0 = L.pins[N][1], under = z0 + o.thicknessDown;
  group.name = 'clasp';
  const mesh = (name, list, m) => { const e = new THREE.Mesh(merge(list), m); e.name = name; e.castShadow = e.receiveShadow = true; group.add(e); };
  // the bricks run on: three rows, two rows, and in the middle three rows that lie across the seam
  for (const half of [1, -1]) for (const [k, rows] of [[0, [0, 2, 4]], [1, [1, 3]], ...(half > 0 ? [[2, [0, 2, 4]]] : [])]) for (const r of rows)
    geos.push(...linkGeo({ profile: outline(...ends, 0.06), side: row(r, (N + k) * P), dress, edge: edgeOf(r), at: seat([L.pins[N][0] - k * P, z0], Math.PI, half) }));
  mesh('clasp cover', geos, F.brightAO);
  const arch = (lift) => (y) => under + lift + (y * y) / (2 * BLADE.arch), leaf = arch(AIR), base = arch(AIR + LEAF.thick + AIR);
  mesh('clasp leaves', [...blade(LEAF.from, BLADE.half - 0.7, LEAF.wide, LEAF.thick, leaf, 1.2), ...blade(-BLADE.half + 0.7, -LEAF.from, LEAF.wide, LEAF.thick, leaf, 1.2)], F.satin);
  mesh('clasp blade', blade(-BLADE.half, BLADE.half, BLADE.wide, BLADE.thick, base, 2.2), F.bright);
  const pins = []; for (const s of [-1, 1]) { const y = s * (BLADE.half - 0.4); pins.push(barrel(0.62, -2.6, 2.6, y, base(y) + 0.1)); }
  mesh('clasp hinges', pins, F.bright);
  return { group };
}
