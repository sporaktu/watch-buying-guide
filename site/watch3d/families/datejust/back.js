// The case back: plain, screwed, with nothing engraved on it, as the dealer's photograph (K) shows it. From the outside in: a
// ring brushed in circles that slopes in, a narrow flat step, the steep ring of gutters for the maker's key, a polished cone
// and a flat disc with a straight grain. Radii and heights are the maker's side view's (S), in dims.js. It faces -Z.
//
// The gutters are cut parallel to the steep cone they stand on, so they run out through the polished cone in a row of small
// arches, as on K; where they reach the step they simply dive under it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, flatRing, lathe, merge } from '../../kit/geo.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  // NOT IN DIMS: the number of gutters. S shows them over 124 degrees; turned into angles, their spacing beats at 143 to 144.
  const GUTTERS = size.own('back', 'GUTTERS', 144);
  const DEEP = 0.17;            // [E] a gutter's depth, square to the cone
  const LAND = 0.2;             // [E] the ridge left between two, as a share of the spacing
  const GRAIN = 37 * DEG;       // [R] K: the disc's grain lies this far off the bracelet's line, corrected for the slanting view
  const EDGE = 0.05;            // the small bevels
  const TUCK = 0.3;             // the ring's wall runs this far up inside the case

  const unit = (v) => { const l = Math.hypot(...v); return v.map(a => a / l); };
  const blend = (a, b, t) => unit(a.map((v, i) => v * (1 - t) + b[i] * t));

  /** Sheets of points that carry their own normals and greys, joined into one mesh. */
  function sheets() {
    const P = [], N = [], C = [], U = [], idx = [];
    return {
      /** rows[i][j] = { p, n, g }; seen from the side the normals point to, whichever way round the rows run. */
      add(rows) {
        const base = P.length / 3, w = rows[0].length;
        for (const row of rows) for (const { p, n, g } of row) { P.push(...p); N.push(...n); C.push(g, g, g); U.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); }
        const v = (k, i) => P[3 * k + i];
        const tri = (a, b, c) => {
          const e = [0, 1, 2].map(i => v(b, i) - v(a, i)), f = [0, 1, 2].map(i => v(c, i) - v(a, i));
          const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          if (x[0] * N[3 * a] + x[1] * N[3 * a + 1] + x[2] * N[3 * a + 2] >= 0) idx.push(a, b, c); else idx.push(a, c, b);
        };
        for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
          const a = base + i * w + j;
          tri(a, a + 1, a + w); tri(a + 1, a + w + 1, a + w);
        }
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
        g.setIndex(idx);
        return g;
      },
    };
  }

  // In the plane through the axis, [r, z]: along the gutters (from the polished cone up to the step), out of their cone, along
  // the polished cone (outward), and out of that.
  const ALONG = unit([D.backFluteR1 - D.backFluteR0, D.backRingZ - D.backFluteZ]), OUT = [ALONG[1], -ALONG[0]];
  const CONE = unit([D.backFluteR0 - D.backFlatR, D.backFluteZ - D.backZ]), CONE_OUT = [CONE[1], -CONE[0]];
  const RUN = Math.hypot(D.backFluteR1 - D.backFluteR0, D.backRingZ - D.backFluteZ);
  /** How far below the cone's edge a line d deep comes out through the polished cone, measured along the gutters. */
  const runOut = (d) => d * (OUT[0] * CONE_OUT[0] + OUT[1] * CONE_OUT[1]) / -(ALONG[0] * CONE_OUT[0] + ALONG[1] * CONE_OUT[1]);

  const around = ([r, z], a) => [r * Math.cos(a), r * Math.sin(a), z];
  /** A direction in the plane at the angle a, tilted sideways by `side`. */
  const turn = ([r, z], side, a) => { const c = Math.cos(a), s = Math.sin(a); return unit([r * c - side * s, r * s + side * c, z]); };

  function cutParts() {
    const gutters = sheets(), cone = sheets(), pitch = TAU / GUTTERS, half = (1 - LAND) / 2, wide = pitch * (D.backFluteR0 + D.backFluteR1) / 2;
    const depth = (x) => DEEP * Math.max(0, 1 - (x / half) ** 2), lean = (x) => 2 * DEEP * x / (half * half) / wide;   // x: a share of the spacing from the middle
    const at = (s, d, a) => around([D.backFluteR0 + ALONG[0] * s - OUT[0] * d, D.backFluteZ + ALONG[1] * s - OUT[1] * d], a);
    const hollow = [-1, -0.8, -0.54, -0.27, 0, 0.27, 0.54, 0.8, 1].map(t => t * half), land = [-1, -0.45, 0.45, 1];
    // darker toward its floor, and dark at both ends, where K shows a row of small black arches: the foot and under the step
    const shade = (d, t) => (1 - 0.4 * d / DEEP) * (t === 0 ? 0.12 : t === 1 ? 0.2 : 1);
    for (let k = 0; k < GUTTERS; k++) {
      const mid = k * pitch;
      // the gutter's middle leans neither way; its walls face in toward it
      gutters.add([0, 0.14, 0.74, 1].map(t => hollow.map((x) => {
        const d = depth(x), s = -runOut(d) + (RUN + 0.12 + runOut(d)) * t, a = mid + x * pitch;
        return { p: at(s, d, a), n: turn(OUT, -lean(x), a), g: shade(d, t) };
      })));
      gutters.add([0, 1].map(t => land.map((u) => {
        const a = mid + (0.5 + u * LAND / 2) * pitch;
        return { p: at(RUN * t, 0, a), n: turn(OUT, 0.5 * u, a), g: 1 };
      })));
      // the polished cone, its outer edge cut into by the gutter
      const xs = [...hollow, 0.5, 1 - half];
      cone.add([0, 1, 2, 3].map(i => xs.map((x) => {
        const a = mid + x * pitch, d = x > half ? 0 : depth(x), r1 = D.backFluteR0 - OUT[0] * d - ALONG[0] * runOut(d);
        const r = [D.backFlatR, D.backFlatR + EDGE, r1 - 0.03, r1][i], z = D.backZ + (r - D.backFlatR) * CONE[1] / CONE[0];
        const n = i === 0 ? unit([CONE_OUT[0] * 0.5, -1]) : i === 3 ? blend(CONE_OUT, OUT, 0.35) : CONE_OUT;
        return { p: around([r, z], a), n: turn(n, 0, a), g: i === 3 && d > 0 ? 0.3 : 1 };
      })));
    }
    return { gutters: gutters.geometry(), cone: cone.geometry() };
  }

  /** The disc: flat, with its grain straight across. */
  function disc() {
    const g = flatRing(0, D.backFlatR, D.backZ, { segs: 192, down: true, tile: BRUSH_TILE, rings: 2 });
    const p = g.attributes.position, uv = g.attributes.uv, s = Math.sin(GRAIN), c = Math.cos(GRAIN);
    for (let i = 0; i < p.count; i++) uv.setXY(i, (-s * p.getX(i) + c * p.getY(i)) / BRUSH_TILE, (c * p.getX(i) + s * p.getY(i)) / BRUSH_TILE);
    return g;
  }

  async function buildBack({ M, F, report }) {
    const group = new THREE.Group();
    group.name = 'back';
    const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); };
    const { gutters, cone } = cutParts();

    const R = D.backRingR, R1 = D.backRingR1, z1 = D.backRingZ, [dr, dz] = unit([R - R1, -z1]).map(v => v * EDGE);
    const ring = lathe([[[R1 + dr, z1 + dz], [R - dr, -dz]], [[D.backFluteR0 + 0.2, z1], [R1 - EDGE, z1]]], { segs: 256 });
    const edges = lathe([[[R1 - EDGE, z1], [R1 + dr, z1 + dz]], [[R - dr, -dz], [R, EDGE], [R, TUCK]]], { segs: 256 });

    add(disc(), M.brushed, 'case back, disc');
    add(ring, F.solid ? F.case : M.brushed, 'case back, ring');      // [R] brushed on a steel back, polished on a gold one
    add(merge([cone, graded(edges, (r) => r > R - 0.1 ? 0.1 : 1)]), F.backAO, 'case back, polished cone and edges');
    add(gutters, F.backAO, 'case back, gutters');
    // On the smallest case the ring reaches well past the wall between the lugs, so its upper face shows there beside the end links.
    if (size.own('back', 'LID', false)) add(flatRing(D.backR - 0.2, R - 0.005, 0.02, { segs: 192, tile: BRUSH_TILE, rings: 1 }), M.brushed, 'case back, upper face of the ring');
    // closes the case from behind the dial
    const drum = size.own('back', 'DRUM', 15.45);                 // inside the hole in the seat's floor (case.js)
    add(lathe([[[drum, 0.35], [drum, 5]], [[drum, 5], [0, 5]], [[0, 0.35], [drum, 0.35]]], { segs: 96 }), M.dark, 'dark drum behind the dial');

    let triangles = 0;
    for (const m of group.children) triangles += m.geometry.index.count / 3;
    const { min, max } = new THREE.Box3().setFromObject(group);
    if (Math.abs(min.z - D.backZ) > 0.01 || Math.abs(max.x - R) > 0.01) (report.warnings ||= []).push('back: it is not the size of dims.js');
    report.back = { deepest: +min.z.toFixed(3), across: +(2 * max.x).toFixed(3), gutters: GUTTERS, triangles };
    return { group };
  }

  /** Greys by radius, for a face that shares a mesh with shaded ones: K has a dark line between the ring and the case. */
  function graded(g, light) {
    const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const v = light(Math.hypot(p.getX(i), p.getY(i))); c.push(v, v, v); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }

  return { buildBack };
};
