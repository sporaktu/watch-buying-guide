// The 6190's bezel and crystal. The bezel is one steel ring with three faces: an upright band brushed along the height, a
// polished bevel, and a flat top brushed straight from 12 to 6. The crystal is a double-domed sapphire standing a little
// above it: two thin shells that only add light, so the dial under them stays black.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, arc, gridGeo, lathe } from '../../kit/geo.js';
import { D, glassZ } from './dims.js';

const SEGS = 256;

/** A band of revolution whose brushing runs along the height: r and z over t, u along the band's height. */
function uprightBand(r0, z0, r1, z1) {
  const reps = Math.round(TAU * r0 / BRUSH_TILE), h = Math.hypot(r1 - r0, z1 - z0);
  return gridGeo(3, SEGS, (i, j, o) => {
    const t = i / 2, a = TAU * j / SEGS, r = r0 + (r1 - r0) * t;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z0 + (z1 - z0) * t;
  }, (i, j, o) => { o[0] = i / 2 * h / BRUSH_TILE; o[1] = j / SEGS * reps; }, { closedJ: true, flip: true });
}

/** A flat ring facing up whose brushing runs from 12 to 6: u along y, v along x. */
function straightRing(r0, r1, z) {
  return gridGeo(5, SEGS, (i, j, o) => {
    const r = r0 + (r1 - r0) * i / 4, a = TAU * j / SEGS;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z;
  }, (i, j, o) => {
    const r = r0 + (r1 - r0) * i / 4, a = TAU * j / SEGS;
    o[0] = r * Math.sin(a) / BRUSH_TILE; o[1] = r * Math.cos(a) / BRUSH_TILE;
  }, { closedJ: true });
}

export function buildBezel({ M }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const add = (g, m, { cast = true } = {}) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  const e = 0.07;   // softened edges between the faces

  add(uprightBand(D.bezelR, D.bezelZ0 - 0.25, D.bezelR, D.bezelBand - e), M.brushed);
  // polished: the soft edge over the band, the bevel, the edge round the flat top, the bright ring at its inner edge and
  // the wall down to the dial
  const slope = Math.atan2(D.bezelTop - D.bezelBand, D.bezelTopR - D.bezelR);
  add(lathe([
    [[D.bezelR, D.bezelBand - e], ...arc(D.bezelR - e, D.bezelBand - e, e, 0, slope - Math.PI / 2, 4, true),
      ...arc(D.bezelTopR - 0.02, D.bezelTop - e, e, slope - Math.PI / 2, Math.PI / 2, 4)],
    [[D.bezelR0 + 0.16, D.bezelTop], [D.bezelR0 + 0.05, D.bezelTop - 0.03], [D.bezelR0, D.bezelTop - 0.12], [D.bezelR0, D.dialZ - 0.3]],
  ], { segs: SEGS }), M.polished);
  add(straightRing(D.bezelR0 + 0.16, D.bezelTopR - 0.02, D.bezelTop), M.brushed);

  // crystal: the outer dome with its rounded edge and side, then the inner face
  const top = [], n = 24;
  for (let i = 0; i <= n; i++) { const r = (D.glassR - 0.22) * (1 - i / n); top.push([r, glassZ(r)]); }
  const zEdge = glassZ(D.glassR - 0.22);
  const side = [[D.glassR, D.bezelTop - 0.6], [D.glassR, zEdge - 0.24], ...arc(D.glassR - 0.22, zEdge - 0.22, 0.22, 0, Math.PI / 2, 6, true)];
  const outer = new THREE.Mesh(lathe([[...side, ...top.slice(1)]], { segs: 160 }), M.crystal);
  outer.name = 'crystal outer'; outer.renderOrder = 11; group.add(outer);
  const under = [];
  for (let i = 0; i <= n; i++) { const r = (D.glassR - 0.05) * (1 - i / n); under.push([r, glassZ(r, true)]); }
  const inner = new THREE.Mesh(lathe([under], { segs: 128 }), M.crystalInner);
  inner.name = 'crystal inner'; inner.renderOrder = 10; group.add(inner);
  // the gasket the crystal is pressed into: a dark line round its edge
  add(lathe([[[D.glassR + 0.06, D.bezelTop - 0.1], [D.glassR - 0.12, D.bezelTop - 0.1]]], { segs: 160 }), M.gasket, { cast: false });
  return { group };
}
