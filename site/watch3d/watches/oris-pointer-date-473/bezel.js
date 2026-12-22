// The Big Crown's bezel and crystal: everything of steel above D.bezelZ0 and outside the dial's flange, and the domed sapphire.
//
// The bezel is a plain polished ring turned about the watch's axis: a low upright edge, one long gentle slope, a fine dark
// groove, and an inner lip up to the crystal. A cone in a mirror shows one patch of the room and nothing else, so the
// slope is slightly round, and rounder where it meets the edge and the groove: on the maker's pictures the borders of the
// dark reflections run straight across the middle of the slope and curl away at both its sides.
//
// The crystal only adds its reflections (two shells, no refraction, so the dial's edge is not doubled in the rim of the glass
// as it is on the pictures). A faint veil, seen only where the glass is met edge on, gives the dome its outline from the side.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D, glassOuter, glassInner } from './dims.js';

// NOT IN DIMS: the ring's small shapes, by eye from the two closest pictures (press-ablogtowatch-crown-closeup, link-closeup).
const FOOT = 0.06, EDGE_BOW = 0.02;     // the foot's chamfer; the upright edge is a hair round, so its light runs off
const SLOPE = { bow: 1.5, ends: 9, reach: 0.07 };   // degrees: how round the slope is, how much more at its ends, over what share of it
const GROOVE = { w: 0.08, ledge: 0.07, deep: 0.13 };   // two dark lines with a fine bright ledge between them
const LIP_BOW = 4, LIP_IN = 0.07;       // degrees; the lip's round into the crystal's seat
const SEAT_Z = D.flangeZ1 - 0.04;       // the ledge under the glass, just below the top of the dial's flange
const GLASS_BEVEL = 0.12;
// How much light each face of the glass throws back. The real one is coated inside; more than this veils the dial.
const GLASS = { face: 0.04, inner: 0.012, bevel: 0.3, veil: 0.42 };
const SEGS = 240;

/** A slightly round line from a to b ([r, z]): it turns by `bow` degrees each way, and by `ends` more close to its ends. */
function eased(a, b, bow, ends = 0, reach = 0.1, n = 18) {
  const P = [[0, 0]], head = Math.atan2(b[1] - a[1], a[0] - b[0]);
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n, t = head + Math.PI / 180 * (bow * (1 - 2 * s) + ends * (Math.exp(-s / reach) - Math.exp(-(1 - s) / reach)));
    P.push([P[i][0] - Math.cos(t), P[i][1] + Math.sin(t)]);
  }
  const [x, z] = P[n];
  return P.map(p => [a[0] + p[0] * (b[0] - a[0]) / x, a[1] + p[1] * (b[1] - a[1]) / z]);
}

function ring() {
  const R = D.bezelR, Z0 = D.bezelZ0, ZE = D.bezelEdgeZ, S = D.bezelStepR, SZ = D.bezelStepZ, { w, ledge, deep } = GROOVE;
  const edge = Array.from({ length: 6 }, (_, i) => { const u = i / 5, v = 2 * u - 1; return [R - EDGE_BOW * v * v, Z0 + FOOT + (ZE - 0.05 - Z0 - FOOT) * u]; });
  const slope = eased([R - 0.06, ZE + 0.01], [S + 0.03, SZ - 0.02], SLOPE.bow, SLOPE.ends, SLOPE.reach);
  const g1 = S - w, g2 = g1 - ledge, g3 = g2 - w * 0.6;
  const lip = eased([g3, SZ + 0.05], [D.bezelLipR + LIP_IN, D.bezelLipZ - 0.012], LIP_BOW, 0, 0.1, 8);
  const polished = lathe([
    [[D.bezelBoreR + 0.1, Z0], [R - EDGE_BOW - FOOT, Z0]],
    [[R - EDGE_BOW - FOOT, Z0], [R - EDGE_BOW, Z0 + FOOT]],
    edge,
    [edge[5], [R - 0.03, ZE - 0.015], slope[0]],
    slope,
    [slope[slope.length - 1], [S + 0.008, SZ - 0.012], [S, SZ - 0.035]],
    [[g1, SZ - 0.03], [g1 - 0.02, SZ - 0.012], [g2 + 0.02, SZ - 0.005], [g2, SZ - 0.02]],
    lip,
    [lip[lip.length - 1], [D.bezelLipR, D.bezelLipZ - 0.02], [D.bezelBoreR, D.bezelLipZ - 0.09]],
  ], { segs: SEGS });
  const dark = lathe([
    [[S, SZ - 0.035], [S, SZ - deep]], [[S, SZ - deep], [g1, SZ - deep]], [[g1, SZ - deep], [g1, SZ - 0.03]],
    [[g2, SZ - 0.02], [g2, SZ - deep]], [[g2, SZ - deep], [g3, SZ - deep]], [[g3, SZ - deep], [g3, SZ + 0.05]],
  ], { segs: SEGS });
  // steel in shadow: the wall round the glass and the ledge it rests on
  const seat = lathe([[[D.bezelBoreR, D.bezelLipZ - 0.09], [D.bezelBoreR, SEAT_Z]], [[D.bezelBoreR + 0.02, SEAT_Z], [D.flangeR1 - 0.1, SEAT_Z]]], { segs: SEGS });
  return { polished, dark, seat };
}

/** The glass's outline: nothing where it is looked through, a thin grey blue where it is met edge on. */
function veil(gain) {
  return new THREE.ShaderMaterial({
    name: 'crystal veil', uniforms: { tint: { value: new THREE.Color(0x7e919f) }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, gain * f * f * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

function crystal(M) {
  const g = new THREE.Group(), R = D.glassR, r1 = R - GLASS_BEVEL, own = [];
  const dome = (h, r, n) => Array.from({ length: n + 1 }, (_, i) => { const q = r * (1 - i / n); return [q, h(q)]; });
  // copies, so that the kit's glass is left as it is; each keeps the blending the stage gave it
  const glass = (from, k, name) => { const m = from.clone(); m.specularIntensity = k; m.name = name; own.push(m); return m; };
  const add = (runs, mat, name, order) => { const m = new THREE.Mesh(lathe(runs, { segs: 160 }), mat); m.name = name; m.renderOrder = order; g.add(m); };
  const wall = [[R, SEAT_Z + 0.02], [R, glassOuter(r1) - GLASS_BEVEL]], bevel = [wall[1], [r1, glassOuter(r1)]];
  add([dome(glassInner, r1, 10)], glass(M.crystalInner, GLASS.inner, 'crystal inside'), 'crystal underside', 19);
  const v = veil(GLASS.veil); own.push(v);
  add([wall, bevel, dome(glassOuter, r1, 14)].map(run => run.map(([r, z]) => [Math.max(0, r - 0.01), z - 0.01])), v, 'crystal veil', 18);
  add([dome(glassOuter, r1, 18)], glass(M.crystal, GLASS.face, 'crystal face'), 'crystal', 20);
  add([wall, bevel], glass(M.crystal, GLASS.bevel, 'crystal bevel'), 'crystal edge', 21);
  return { g, own };
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), { polished, dark, seat } = ring(), { g, own } = crystal(M);
  group.name = 'bezel';
  for (const [name, geo, mat] of [['bezel ring', merge([polished]), M.polished], ['bezel groove', dark, F.dark], ['bezel seat', seat, M.rehaut]]) {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m);
  }
  group.add(g);

  const warn = (t) => report.warnings.push(`bezel: ${t}`);
  let triangles = 0; group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
  if (triangles > 40000) warn(`${triangles} triangles, over the 40000 allowed`);
  const box = new THREE.Box3().setFromBufferAttribute(polished.attributes.position);
  if (Math.abs(2 * box.max.x - 38) > 0.05) warn(`${(2 * box.max.x).toFixed(2)} across, not 38.0`);
  if (glassOuter(D.glassR - GLASS_BEVEL) - GLASS_BEVEL < SEAT_Z + 0.1) warn("the glass's edge has no height above its seat");
  report.bezel = { triangles, across: +(2 * box.max.x).toFixed(2), glass: GLASS };
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
