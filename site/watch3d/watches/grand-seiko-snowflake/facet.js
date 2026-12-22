// Diamond-cut parts of the dial side: solids whose every face is exactly flat, for markers, hands and frames.
import * as THREE from '../../vendor/three.module.js';

/**
 * A solid through a stack of rings with the same number of corners, each corner [x, y, z], anticlockwise seen from the
 * front, lowest ring first. Every side face is flat shaded; the last ring is closed with a flat cap (cap false: left open).
 * under: close the lowest ring too. A part that hangs clear of the dial needs it: shadows are drawn from the faces turned
 * away from the lamp, so a hand without an underside throws only a hairline.
 */
export function facets(rings, cap = true, under = false) {
  const P = [], n = rings[0].length, tri = (a, b, c) => P.push(...a, ...b, ...c);
  for (let k = 0; k + 1 < rings.length; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[j]); tri(A[i], B[j], B[i]); }
  }
  for (const [T, face] of [cap && [rings[rings.length - 1], 1], under && [rings[0], -1]].filter(Boolean)) {
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(T.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const up = (T[b][0] - T[a][0]) * (T[c][1] - T[a][1]) - (T[c][0] - T[a][0]) * (T[b][1] - T[a][1]) > 0;
      if (up === face > 0) tri(T[a], T[b], T[c]); else tri(T[a], T[c], T[b]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.computeVertexNormals();
  // faces that came out as slivers have no normal; drop the watch's own up in, so none is black
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) if (!(N.getX(i) ** 2 + N.getY(i) ** 2 + N.getZ(i) ** 2 > 0.5)) N.setXYZ(i, 0, 0, 1);
  return g;
}
/** An indexed geometry as plain triangles with the attributes facets() gives, so the two can be merged. */
export function plain(g) {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k);
  return o;
}
