// The fluted bezel, solid 18 ct yellow gold: 76 straight V cuts up a slope, with a plain polished ring inside them and a
// plain shoulder, rim and wall outside. A ridge stands at 12, 3, 6 and 9 o'clock.
//
// Each facet is a true plane. That is only possible if the ridge lines and the valley lines all run to one point on the
// watch's axis, so the flutes are given as that point and two slopes. The zigzags at both ends are not drawn: they are
// where those planes meet the ring and the shoulder.
//
// Sizes: radii from the maker's front picture (corners of 90 flutes fitted to a tilted camera, 0.009 mm rms), heights from
// the profile photograph (24 flutes, 0.6 px rms at 36 px to the mm). The bevels' widths are estimates.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { D } from './dims.js';

// NOT IN DIMS: dims.js has the ridge lines rising 2.3 mm over 1.6 (55 degrees). Both pictures give 1.24 over 1.62.
const RIDGE = 0.7618, VALLEY = 0.7720;      // slope of the ridge and valley lines, 37.3 and 37.7 degrees
const RIDGE_R = 15.849;                     // where a ridge runs out on the ring
const APEX = 12.073;                        // the lines' common point, above that spot
// NOT IN DIMS: the shoulder the cuts run out through, 64.4 degrees, from the rim's edge up.
const SHOULDER = 2.0896, RIM_DROP = 1.744;  // its slope; the rim's edge below RIDGE_R's height
const RIM_R = 17.715;                       // NOT IN DIMS: the rim's outermost radius on the front picture (dims: 17.68)
const RING = Math.tan(3 * Math.PI / 180);   // the ring rises inwards a little: 0 to 5 degrees fit, its tone changes round the dial
const RING_R0 = 15.52;                      // the ring's inner edge, where its bevel to the inner wall starts

// The ends measured on the front picture, to check the planes against: ridge and valley, inner and outer.
const MEASURED = { ridgeIn: 15.849, valleyIn: 15.64, ridgeOut: 17.474, valleyOut: 17.611 };

const HAIR = 0.03;         // width of the round along a ridge
const EDGE = 0.014;        // half the width of the round where a cut meets the ring or the shoulder, measured radially
const RIM_ROUND = 0.05;    // radius of the rim's edge
const STEPS = 3;           // columns across one facet: they matter only for the round parts
const BUDGET = 40000;

// The studio's lamps, floor and walls are each one even panel, wide enough for up to 40 neighbouring facets to mirror the
// same one and lose their contrast. So the flutes, and only they, see cards hung in the room, as a photographer hangs strips
// round a soft box: slanting bars, pale and black by turns, crossed by a weaker set, and the two change places between
// ceiling and floor. A card is placed by the direction it is mirrored from, so it stays put in the room as the watch turns.
// Straight up the black ones are only tan, as on the maker's picture at 12. All are scaled by the room's light: night dims
// them. The figures are chosen by tracing the facets, not read from a picture.
const CARDS = `
#ifdef USE_ENVMAP
  {
    vec3 cardDir = inverseTransformDirection( reflect( - normalize( vViewPosition ), normal ), viewMatrix );
    float cardBars = 0.42 * vCardSide + cardDir.y * cos( dot( cardDir, vec3( 5.1, 4.8, 0.9 ) ) - 1.4 )
      + 0.45 * cos( dot( cardDir, vec3( 5.9, - 7.4, - 0.8 ) ) );
    vec3 cardLight = diffuseColor.rgb * envMapIntensity;
    vec3 cardPale = max( outgoingLight, 0.6 * cardLight );
    vec3 cardBlack = min( outgoingLight, mix( 0.07, 0.42, smoothstep( 0.6, 0.85, cardDir.y ) ) * cardLight );
    outgoingLight = mix( cardBlack, cardPale, smoothstep( - 0.6, 0.6, cardBars ) );
  }
#endif
#include <opaque_fragment>`;

/** The flutes' own copy of the mirror gold: the cards first, then whatever the gold does to its light. */
function withCards(gold) {
  const m = gold.clone(), before = gold.onBeforeCompile, key = gold.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => {
    s.vertexShader = 'varying float vCardSide;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCardSide = uv.x;');
    s.fragmentShader = 'varying float vCardSide;\n' + s.fragmentShader.replace('#include <opaque_fragment>', CARDS);
    before.call(m, s, renderer);
  };
  m.customProgramCacheKey = () => `${key}|bezel cards`;
  return m;
}

/** Collects four-sided patches with their own normals. a, b, c, d run anticlockwise seen from outside. */
function patches() {
  const P = [], N = [], U = [];
  let wrong = 0;
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), v = new THREE.Vector3();
  const tri = (p, n, side) => {
    e1.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    e2.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    if (v.crossVectors(e1, e2).dot(e1.set(...n[0]).add(e2.set(...n[1])).add(e2.set(...n[2]))) <= 0) wrong++;
    for (let i = 0; i < 3; i++) { P.push(...p[i]); N.push(...n[i]); U.push(side, 0); }
  };
  return {
    /** side: which face of a flute this is, -1 or 1, for the cards; 0 for the rest. */
    quad(a, b, c, d, na, nb = na, nc = na, nd = na, side = 0) { tri([a, b, c], [na, nb, nc], side); tri([a, c, d], [na, nc, nd], side); },
    get wrong() { return wrong; },
    get triangles() { return P.length / 9; },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      return g;
    },
  };
}

// Angles run clockwise from 12 o'clock, as on a dial.
const at = (r, phi, z) => [r * Math.sin(phi), r * Math.cos(phi), z];
const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
/** A normal in the plane through the axis at phi: out along the radius by r, up by z. */
const radial = (r, z, phi) => unit(r * Math.sin(phi), r * Math.cos(phi), z);

export function buildBezel({ F, report }) {
  const group = new THREE.Group();
  const warn = text => (report.warnings ||= []).push(`bezel: ${text}`);

  const half = Math.PI / D.flutes;                            // ridge to valley
  const zRing = r => D.bezelRingZ - RING * (r - RING_R0);
  const z0 = zRing(RIDGE_R), apex = z0 + APEX, zRim = z0 - RIM_DROP;
  const zShoulder = r => zRim + SHOULDER * (RIM_R - r);

  // A facet seen from its ridge: height = apex - (RIDGE u + lean |v|), u along the ridge's radius and v across it.
  const lean = (VALLEY - RIDGE * Math.cos(half)) / Math.sin(half);
  const slopeAt = a => RIDGE * Math.cos(a) + lean * Math.sin(Math.abs(a));
  // Where the facet's line at angle a meets the ring's cone and the shoulder's.
  const inner = a => (apex - D.bezelRingZ - RING * RING_R0) / (slopeAt(a) - RING);
  const outer = a => (apex - zRim - SHOULDER * RIM_R) / (slopeAt(a) - SHOULDER);

  const got = { ridgeIn: inner(0), valleyIn: inner(half), ridgeOut: outer(0), valleyOut: outer(half) };
  for (const k in MEASURED) {
    if (Math.abs(got[k] - MEASURED[k]) > 0.03) warn(`${k} comes out at ${got[k].toFixed(3)}, measured ${MEASURED[k]}`);
  }

  // The round profile below the shoulder and inside the ring: [r, z, normal r, normal z], outside first, downwards.
  const steep = Math.atan(1 / SHOULDER);                      // the shoulder normal's angle above the horizontal
  const wallR = RIM_R, cr = wallR - RIM_ROUND;
  const cz = zShoulder(cr + RIM_ROUND * Math.cos(steep)) - RIM_ROUND * Math.sin(steep);
  const rim = [];
  for (let i = 0; i <= 5; i++) {
    const a = steep * (1 - i / 5);
    rim.push([cr + RIM_ROUND * Math.cos(a), cz + RIM_ROUND * Math.sin(a), Math.cos(a), Math.sin(a)]);
  }
  const foot = 0.06, c45 = Math.SQRT1_2;
  const OUT = [
    ...rim.slice(1).map((p, i) => [rim[i], p]),
    [[wallR, cz, 1, 0], [wallR, D.bezelZ0 + foot, 1, 0]],
    [[wallR, D.bezelZ0 + foot, c45, -c45], [wallR - foot, D.bezelZ0, c45, -c45]],
    [[wallR - foot, D.bezelZ0, 0, -1], [D.bezelInnerR, D.bezelZ0, 0, -1]],
  ];
  const lip = RING_R0 - D.bezelInnerR;
  const up = [Math.sin(Math.atan(RING)), Math.cos(Math.atan(RING))];
  const IN = [
    [[D.bezelInnerR, D.bezelZ0, -1, 0], [D.bezelInnerR, D.bezelRingZ - lip, -1, 0]],
    [[D.bezelInnerR, D.bezelRingZ - lip, -1, 0], [RING_R0, D.bezelRingZ, ...up]],
  ];

  const flats = patches(), rounds = patches();
  const strip = (runs, a0, a1) => {
    for (const [p, q] of runs) {
      rounds.quad(at(p[0], a0, p[1]), at(q[0], a0, q[1]), at(q[0], a1, q[1]), at(p[0], a1, p[1]),
        radial(p[2], p[3], a0), radial(q[2], q[3], a0), radial(q[2], q[3], a1), radial(p[2], p[3], a1));
    }
  };

  const hair = HAIR / 2 / ((RIDGE_R + RIM_R) / 2);            // half the ridge's round, as an angle
  const cols = [];
  for (let i = 0; i <= STEPS; i++) cols.push(hair + (half - hair) * i / STEPS);
  const angles = [...cols.map(a => -a).reverse(), ...cols];

  for (let k = 0; k < D.flutes; k++) {
    const ridge = k * 2 * half, s = Math.sin(ridge), c = Math.cos(ridge);
    const facet = side => unit(RIDGE * s + side * lean * c, RIDGE * c - side * lean * s, 1);
    const nl = facet(-1), nr = facet(1);
    for (let i = 0; i + 1 < angles.length; i++) {
      const a0 = angles[i], a1 = angles[i + 1], p0 = ridge + a0, p1 = ridge + a1;
      const onRidge = a0 < 0 && a1 > 0;
      const n0 = a0 < 0 ? nl : nr, n1 = a1 > 0 ? nr : nl;     // they differ only across the ridge's round
      const i0 = inner(a0), i1 = inner(a1), o0 = outer(a0), o1 = outer(a1);
      const face = (r, a, p) => at(r, p, apex - slopeAt(a) * r);

      const f0 = face(i0 + EDGE, a0, p0), f1 = face(i1 + EDGE, a1, p1);
      const g0 = face(o0 - EDGE, a0, p0), g1 = face(o1 - EDGE, a1, p1);
      (onRidge ? rounds : flats).quad(f0, f1, g1, g0, n0, n1, n1, n0, a0 < 0 ? -1 : 1);

      // The ring and its round edge along the zigzag.
      const u0 = radial(...up, p0), u1 = radial(...up, p1);
      const r0 = at(i0 - EDGE, p0, zRing(i0 - EDGE)), r1 = at(i1 - EDGE, p1, zRing(i1 - EDGE));
      rounds.quad(at(RING_R0, p0, D.bezelRingZ), at(RING_R0, p1, D.bezelRingZ), r1, r0, u0, u1, u1, u0);
      rounds.quad(r0, r1, f1, f0, u0, u1, n1, n0);

      // The shoulder and its round edge.
      const w0 = radial(SHOULDER, 1, p0), w1 = radial(SHOULDER, 1, p1), e = EDGE / 2;
      const s0 = at(o0 + e, p0, zShoulder(o0 + e)), s1 = at(o1 + e, p1, zShoulder(o1 + e));
      rounds.quad(g0, g1, s1, s0, n0, n1, w1, w0);
      const [tr, tz] = rim[0];
      rounds.quad(s0, s1, at(tr, p1, tz), at(tr, p0, tz), w0, w1, w1, w0);

      strip(OUT, p1, p0);
      strip(IN, p1, p0);
    }
  }

  const add = (list, mat, name) => {
    const mesh = new THREE.Mesh(merge(list.map(p => p.geometry())), mat);
    mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  add([flats], withCards(F.goldMirror), 'bezel-flutes');
  add([rounds], F.gold, 'bezel-body');

  const triangles = flats.triangles + rounds.triangles;
  report.bezel = { triangles, facets: D.flutes * 2, facetLean: +(Math.atan(lean / Math.hypot(RIDGE, 1)) * 180 / Math.PI).toFixed(1) };
  if (flats.wrong + rounds.wrong) warn(`${flats.wrong + rounds.wrong} triangles face inwards`);
  if (triangles > BUDGET) warn(`${triangles} triangles, over ${BUDGET}`);
  if (D.crownX0 < RIM_R + 0.2) warn('the crown reaches the rim');
  if (zRim - D.bezelZ0 < 0.3) warn('no wall is left under the flutes');
  return { group };
}
