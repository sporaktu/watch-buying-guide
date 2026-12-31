// The case back. From the outside in: a wall straight down out of the case, a rounded shoulder turned in fine circles, a steep polished cone whose lower
// edge is cut all round into teeth for the maker's opening tool, a plain polished ring, and the sapphire the movement is seen through. Nothing is
// written on it. It faces -Z. Its outline is the maker's side view's (S) [R], in dims.js; the teeth are read off a dealer's square-on picture (P) and,
// for the 36, the maker's picture of the Everose back (U).
//
// A tooth space is a V cut slantwise through the edge between cone and ring: seen square-on a kite, its points outward and inward, touching the next at
// its widest, on the edge. One wall of each V takes the light and the other loses it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { FULL, keepLight } from './finish.js';

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size;
  // NOT IN DIMS: the count. [R] P: counted one by one round the straightened ring, 35 + 36 + 37 + 36. The 36: 141, give or take 3, on U, so [E] the same.
  const TEETH = size.own('back', 'TEETH', 144);
  const EDGE = [D.backToothR1, D.backToothZ];                              // the edge between cone and ring, where the teeth are widest
  // NOT IN DIMS: the outer point of a tooth space, near the top of the cone. [R] P and U: the points lie about 0.8 (40) and 1.1 (36) apart in height.
  const TIP = [D.backR1 - 0.06, D.backR1Z - 0.05];
  // NOT IN DIMS: the glass's edge and how far in its bevel runs. The 36's is wider [R] U.
  const GLASS_R = size.own('back', 'GLASS_R', D.backGlassR), BEVEL = size.own('back', 'BEVEL', 0.3);
  const CLEAR_R = D.moveR + 0.12;                                          // the dark wall round the movement
  const LIP = 0.07;                                                        // the ring's rounded inner edge
  const SEAT_ROOM = 'float room( vec3 d ) { return 1.6; }';
  const TUCK = 0.25;                                                       // the wall runs this far up inside the case

  const unit = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); }, mix = (a, b, t) => a + (b - a) * t;
  const polar = (r, z, a) => [r * Math.cos(a), r * Math.sin(a), z], turn = ([r, z], a) => [r * Math.cos(a), r * Math.sin(a), z];
  /** The ring is a hair lower at the glass than at the teeth. */
  const ringZ = (r) => mix(D.backToothZ, D.backZ, Math.min(1, (EDGE[0] - r) / (EDGE[0] - D.backToothR0)));
  const coneZ = (r) => mix(D.backR1Z, EDGE[1], (D.backR1 - r) / (D.backR1 - EDGE[0]));
  const POINT = [D.backToothR0, ringZ(D.backToothR0)];                     // the inner point, on the ring
  const floorZ = (r) => mix(TIP[1], POINT[1], (TIP[0] - r) / (TIP[0] - POINT[0])), DEEP = floorZ(EDGE[0]) - EDGE[1];
  /** Where the V's wall, u of the way from its floor to the edge, comes out: in the ring and in the cone, as [r, z]. */
  const mouth = (u) => [[mix(POINT[0], EDGE[0], u), ringZ(mix(POINT[0], EDGE[0], u))], [mix(TIP[0], EDGE[0], u), coneZ(mix(TIP[0], EDGE[0], u))]];

  /** Sheets of points that carry their normals and grays, joined into one mesh; each is turned to face the way its normals do. */
  function sheets() {
    const P = [], N = [], C = [], U = [], idx = [];
    return {
      add(rows) {
        const base = P.length / 3, w = rows[0].length;
        for (const row of rows) for (const { p, n, g } of row) { P.push(...p); N.push(...n); C.push(g, g, g); U.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); }
        const v = (k, i) => P[3 * k + i];
        const tri = (a, b, c) => {
          const e = [0, 1, 2].map((i) => v(b, i) - v(a, i)), f = [0, 1, 2].map((i) => v(c, i) - v(a, i));
          const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          if (Math.hypot(...x) < 1e-7) return;
          if (x[0] * N[3 * a] + x[1] * N[3 * a + 1] + x[2] * N[3 * a + 2] >= 0) idx.push(a, b, c); else idx.push(a, c, b);
        };
        for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = base + i * w + j; tri(a, a + 1, a + w); tri(a + 1, a + w + 1, a + w); }
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
        g.setIndex(idx); return g;
      },
    };
  }

  const INNER = GLASS_R + 0.02 + LIP;                                      // where the plain ring turns up to the glass
  function toothedRing() {
    const s = sheets(), half = Math.PI / TEETH, CONE = unit([EDGE[1] - D.backR1Z, EDGE[0] - D.backR1].map((v) => -v)).map(Math.abs), out = [CONE[0], -CONE[1]];
    const slant = (D.backZ - D.backToothZ) / (EDGE[0] - D.backToothR0), flat = unit([slant, -1]);
    const US = [0, 0.5, 1], TS = [0, 0.3, 0.65, 1];
    for (let k = 0; k < TEETH; k++) {
      const mid = (k + 0.5) * 2 * half;
      for (const side of [-1, 1]) {
        const a = (u) => mid + side * u * half;
        // one wall of the V: flat, so one normal, from three of its corners
        const [p0, q0] = mouth(0), A = polar(...p0, a(0)), B = polar(...q0, a(0)), K = polar(...EDGE, a(1)), e = B.map((v, i) => v - A[i]), f = K.map((v, i) => v - A[i]);
        let n = unit([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]); if (n[2] > 0) n = n.map((v) => -v);
        s.add(US.map((u) => { const [p, q] = mouth(u); return TS.map((t) => ({ p: polar(mix(p[0], q[0], t), mix(p[1], q[1], t), a(u)), n, g: 0.5 + 0.5 * u })); }));
        s.add(US.map((u) => { const [p] = mouth(u); return [INNER, p[0]].map((r) => ({ p: polar(r, ringZ(r), a(u)), n: turn(flat, a(u)), g: 1 })); }));
        s.add(US.map((u) => { const [, q] = mouth(u); return [q, [D.backR1, D.backR1Z]].map(([r, z]) => ({ p: polar(r, z, a(u)), n: turn(out, a(u)), g: 1 })); }));
      }
    }
    return s.geometry();
  }

  /** One gray for a face that shares a mesh with shaded ones. */
  const gray = (g, v = 1) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3)); return g; };
  const arc = (r, z, R, from, to, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(from, to, i / n) * Math.PI / 180; return [r + R * Math.cos(t), z + R * Math.sin(t)]; });

  async function buildBack({ M, F, report }) {
    const group = new THREE.Group(); group.name = 'back';
    const add = (geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.castShadow = m.receiveShadow = !order; group.add(m); };
    // the shoulder: upright at the case, then a quarter turn in to the cone
    const bend = Array.from({ length: 13 }, (_, i) => { const t = i / 12, k = [(1 - t) ** 2, 2 * t * (1 - t), t * t]; return [D.backR1 * k[0] + (D.backR - 0.1) * k[1] + D.backR * k[2], D.backR1Z * k[0] + (D.backR1Z + 0.06) * k[1] + (D.backStepZ + 0.05) * k[2]]; });
    add(lathe([[...bend, [D.backR, TUCK]]], { segs: 288 }), F.satin, 'case back, shoulder');
    const lip = lathe([arc(INNER, ringZ(INNER) + LIP, LIP, 180, 270).concat([[INNER + 0.001, ringZ(INNER)]]), [[GLASS_R + 0.02, D.backGlassIn + 0.05], [GLASS_R + 0.02, ringZ(INNER) + LIP]]], { segs: 288 });
    add(merge([toothedRing(), gray(lip)]), F.polishAO, 'case back, teeth and ring');
    // Behind the glass: a gray seat under its edge [R] P, a dark wall up round the movement, and a floor that shuts what is left between movement and wall.
    const top = D.moveZ1 + 0.1, seat = D.backGlassIn + 0.02;
    add(lathe([[[CLEAR_R, top], [CLEAR_R, seat]], [[D.moveR - 0.6, top], [CLEAR_R, top]]], { segs: 144 }), M.dark, 'case back, dark wall round the movement');
    const seatMetal = M.gasket.clone(); seatMetal.color.set(0x8a888a); seatMetal.roughness = 0.6; seatMetal.envMap = F.satin.envMap; keepLight(seatMetal, SEAT_ROOM, 'land-dweller back seat', FULL);
    add(lathe([[[CLEAR_R, seat], [CLEAR_R + 0.06, seat - 0.05], [GLASS_R + 0.05, seat]]], { segs: 192 }), seatMetal, 'case back, gasket under the glass');
    // The glass: two shells that only add light, wound to face out and in, and its bevel, which is the part of it one sees.
    const face = M.crystal.clone(), inner = M.crystalInner.clone(), rim = M.crystal.clone(); face.specularIntensity = 0.03; inner.specularIntensity = 0.006; rim.specularIntensity = 0.7;
    const flatR = GLASS_R - BEVEL, drop = Math.min(0.22, BEVEL * 0.5), z = D.backGlassZ;
    add(lathe([[[0, D.backGlassIn], [0.2, D.backGlassIn], [GLASS_R - 0.02, D.backGlassIn]]], { segs: 144 }), inner, 'crystal of the back, inside', 18);
    add(lathe([[[0, z], [0.2, z], [flatR, z]]], { segs: 192 }), face, 'crystal of the back', 19);
    add(lathe([[[flatR, z], [mix(flatR, GLASS_R, 0.5), z + drop * 0.35], [GLASS_R, z + drop]]], { segs: 192 }), rim, 'crystal of the back, bevel', 19);

    let triangles = 0; for (const m of group.children) triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    const { min, max } = new THREE.Box3().setFromObject(group);
    if (Math.abs(min.z - D.backZ) > 0.06 || Math.abs(max.x - D.backR) > 0.01) (report.warnings ||= []).push('back: it is not the size of dims.js');
    report.back = { deepest: +min.z.toFixed(3), across: +(2 * max.x).toFixed(3), teeth: TEETH, toothDepth: +DEEP.toFixed(3), triangles };
    return { group, dispose() { for (const m of [seatMetal, face, inner, rim]) m.dispose(); } };
  }

  return { buildBack };
};
