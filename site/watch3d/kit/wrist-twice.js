// A strap that goes round the wrist twice, laid in the open hand. Off the wrist its long piece is one straight strap, but as it was modelled two
// turns of it share the same places round the loop, one beside the other, so it cannot be hung from there. The strap says how it lies when it is
// laid out straight, and wrist-palm.js hangs that. Which side the second turn passes the case on, and where it crosses itself, makes no difference.
//
// What such a strap has to do: every mesh of its long piece carries
//   mesh.userData.straight = () => geometry
// a geometry with the same corners in the same order, laid out straight: x across the strap from its middle, y along it from the lug (0 where it
// leaves its bar), z out from the wrist, 0 anywhere inside the leather; with normals. It is asked for once, the first time the watch is laid in a
// hand, and never drawn. The short piece, its keepers and its buckle carry nothing. A strap without it is laid as it always was.

const NEAR = 4, MISS = 0.8, straights = new WeakMap();      // NEAR: how much of the strap, from the lug, tells where the straight one starts and which way it goes. MISS: how far the two may lie apart there, in mm
const straightOf = (o) => { let g = straights.get(o.geometry); if (!g) { g = o.userData.straight(); straights.set(o.geometry, g); } return g.attributes; };

/**
 * parts: what taken() found of the band. corners: the kit's. s: 1 dial up, -1 turned over. reach: how much of it is hung joint by joint, in mm;
 * what is beyond goes on straight from there. Returns null for a strap that goes round once, or
 *   half     which half the long piece is: 0 from 6, 1 from 12
 *   parts    its parts, each with (i) => { x, y, z, l, n }: corner i on the straight strap set on at the lug, how far along it is, and its normal
 *   root     its bar, as wrist-palm.js keeps it for a half
 *   line     (l, up) => [y, u]: the straight strap's line, up mm over its inside, y counted outwards
 *   fill     (part, bin, O, N): how thick and how wide it is, millimetre by millimetre
 */
export function twiceRound(parts, corners, s, reach) {
  const own = parts.filter((p) => p.o.userData.straight); if (!own.length) return null;
  const near = []; let sum = 0;
  for (const p of own) {
    const { position: a } = straightOf(p.o); if (a.count !== p.o.geometry.getAttribute('position').count) throw new Error(`${p.o.name}: its straight shape has other corners than the strap`);
    corners(p.o, (x, y, z, i) => { const l = a.getY(i); if (l < 0 || l > NEAR) return; near.push([l, a.getZ(i) * s, y, z * s]); sum += y; });
  }
  if (!near.length) throw new Error('a strap that goes round twice has nothing at its lug');
  // The straight strap is set on where the modelled one leaves the lug: moved and turned there, and not stretched.
  const half = sum < 0 ? 0 : 1, side = half ? 1 : -1, mean = [0, 1, 2, 3].map((k) => near.reduce((v, q) => v + q[k], 0) / near.length); mean[2] *= side;
  let c = 0, d = 0; for (const q of near) { const a = q[0] - mean[0], b = q[1] - mean[1], e = q[2] * side - mean[2], f = q[3] - mean[3]; c += a * e + b * f; d += a * f - b * e; }
  const r = Math.hypot(c, d) || 1; c /= r; d /= r;
  const set = (l, h) => { const a = l - mean[0], b = h * s - mean[1]; return [mean[2] + a * c - b * d, mean[3] + a * d + b * c]; };
  const miss = Math.max(...near.map((q) => { const [y, u] = set(q[0], q[1] * s); return Math.hypot(y - q[2] * side, u - q[3]); }));
  if (miss > MISS) throw new Error(`${own[0].o.name}: laid out straight it lies ${miss.toFixed(2)} mm off the strap at its lug`);
  const found = new Map(), bar = []; let least = Infinity, inside = Infinity;
  for (const p of own) {
    const { position: a, normal: m } = straightOf(p.o);
    for (let i = 0; i < a.count; i++) { const l = a.getY(i); least = Math.min(least, l); if (l > 10 && l < 55) inside = Math.min(inside, a.getZ(i)); }
    found.set(p, (i) => { const l = a.getY(i), [y, u] = set(l, a.getZ(i)), nl = m.getY(i), nh = m.getZ(i) * s; return { x: a.getX(i), y: y * side, z: u * s, l, n: [m.getX(i), (nl * c - nh * d) * side, (nl * d + nh * c) * s] }; });
  }
  for (const p of own) { const { position: a } = straightOf(p.o), at = found.get(p); for (let i = 0; i < a.count; i++) if (a.getY(i) < least + 8) { const q = at(i); bar.push([q.y, q.z, q.l]); } }
  return {
    half, parts: found, root: { bar: true, least, start: Math.max(-6, Math.min(3, least + 2)), tongue: false, near: bar },
    line: (l, up) => set(l, inside + up),
    fill: (p, b, O, N) => { const { position: a } = straightOf(p.o); for (let i = 0; i < a.count; i++) { const l = a.getY(i), g = a.getZ(i) - inside, j = Math.round(l) + O; if (l < -O || l >= Math.min(N - O, reach)) continue; b.lo[j] = Math.min(b.lo[j], g); b.hi[j] = Math.max(b.hi[j], g); if (l > b.end) b.end = l; if (l > 12) b.wide = Math.max(b.wide, Math.abs(a.getX(i))); } },
  };
}
