// The ten diamonds and their gold settings, at every hour but 12 (the coronet) and 3 (the date).
//
// Each setting is a square with its corners cut to an arc, a polished bevel round it, four shallow panels that fall
// towards the stone, and in each corner a claw in three steps: a ledge, a fan, and a round tip that laps the girdle.
//
// A diamond is what it does to light that has been inside it, which no standard material draws. Only the crown is built;
// the shader follows each pixel's ray into the stone and round its 57 facets until it is out again, and looks up what it
// then meets in a small studio of its own. That studio stands still in the world, so the facets flash as the view turns.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, bevelPlate, gridGeo, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';

const HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];

// NOT IN DIMS, all read off _front.png at 262 px to the mm unless marked [E]:
const CUT_R = 1.465;                      // the corners are cut by a circle round the setting's middle, not straight
const TABLE_CUT_R = 1.215;                // the same circle at the inner edge of the bevel
const PANEL = 0.53;                       // half width of a side panel; the claws fill the corners beyond it
const FAN_R = [0.95, 1.15];               // the claw's middle step
const TIP_R = [0.645, 0.95], TIP_HALF = [0.12, 0.175];
const BEVEL_TILT = 42 * DEG;              // [E]
const PANEL_FALL = Math.tan(8 * DEG);     // [E] the macros show the four panels in four tones, so they are not one flat
const FAN_RISE = Math.tan(15 * DEG);      // [E]
const OPEN_R = 0.8;                       // the opening for the stone: the panels run right up to it

const Z0 = D.dialZ - 0.05, Z1 = D.setTop;

// ---- the stone's cut, with its girdle's radius as 1 and z = 0 at the girdle's top ------------------------------------
// Lower halves shorter than the usual 0.77 give the broad patches seen in the macros.
const CUT = { table: 0.57, crown: 34.5, pavilion: 40.8, star: 0.5, lower: 0.62, girdle: 0.045 };

function brilliant({ table: T, crown, pavilion, star, lower, girdle }) {
  const tc = Math.tan(crown * DEG), tp = Math.tan(pavilion * DEG), c = Math.cos(Math.PI / 8);
  const at = (r, k, z) => new THREE.Vector3(r * Math.cos(k * Math.PI / 4), r * Math.sin(k * Math.PI / 4), z);
  const top = (1 - T) * tc, rs = T * c + star * (1 - T * c), zs = (1 - rs * c) * tc;
  const rl = 1 - lower, zl = -girdle - (1 - rl * c) * tp, culet = new THREE.Vector3(0, 0, -girdle - tp);
  const faces = [];
  const face = (up, ...pts) => {
    const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
    if (n.dot(pts[0]) < 0) { n.negate(); pts.reverse(); }
    faces.push({ pts, n, h: n.dot(pts[0]), up });
  };
  const e = [0, 1, 2, 3, 4, 5, 6, 7];
  face(true, ...e.map(k => at(T, k, top)));
  for (const k of e) face(true, at(T, k, top), at(rs, k + 0.5, zs), at(T, k + 1, top));
  for (const k of e) face(true, at(T, k, top), at(rs, k - 0.5, zs), at(1, k, 0), at(rs, k + 0.5, zs));
  for (const k of e) {
    face(true, at(rs, k + 0.5, zs), at(1, k, 0), at(1, k + 0.5, 0));
    face(true, at(rs, k + 0.5, zs), at(1, k + 0.5, 0), at(1, k + 1, 0));
  }
  for (const k of e) face(false, culet, at(rl, k + 0.5, zl), at(1, k, -girdle), at(rl, k - 0.5, zl));
  for (const k of e) {
    face(false, at(rl, k + 0.5, zl), at(1, k + 0.5, -girdle), at(1, k, -girdle));
    face(false, at(rl, k + 0.5, zl), at(1, k + 1, -girdle), at(1, k + 0.5, -girdle));
  }
  const rim = [];
  for (let k = 0; k < 16; k++) rim.push([at(1, k / 2, -girdle), at(1, (k + 1) / 2, -girdle), at(1, (k + 1) / 2, 0), at(1, k / 2, 0)]);
  return { faces, rim, top };
}

// ---- the light the stones are seen by --------------------------------------------------------------------------------
// [degrees off the front, direction round the dial from 3 o'clock, radius, softness, power, tint]. Chosen so that the
// stones' tones spread as they do in the macros; the gaps between the lamps matter as much as the lamps.
const WARM = [1.04, 0.99, 0.92], COOL = [0.95, 0.99, 1.05], PLAIN = [1, 1, 1];
const LAMPS = [
  [36, 130, 26, 8, 1.6, WARM], [36, 15, 19, 6, 1.6, COOL], [38, -85, 21, 6, 1.3, WARM],
  [64, 85, 28, 8, 1.4, COOL], [66, 185, 22, 7, 1.4, WARM], [62, -45, 20, 7, 1.4, PLAIN],
  [13, -30, 8, 3, 1.7, PLAIN], [13, 100, 6, 2, 1.9, PLAIN], [15, 195, 5, 2, 1.4, PLAIN],
];
const ROOM = [0.268, 0.26, 0.247];
const HEAD = [9, 1, 0.7];     // the viewer's head: degrees where its dark begins, where it is full, and how dark
const g = (v) => { const s = String(+v.toFixed(6)); return /[.e]/.test(s) ? s : `${s}.0`; };
const lampCode = LAMPS.map(([off, round, r, soft, p, tint]) => {
  const d = [Math.sin(off * DEG) * Math.cos(round * DEG), Math.sin(off * DEG) * Math.sin(round * DEG), Math.cos(off * DEG)];
  return `  v += dot( ch, vec3( ${tint.map(t => g(p * t)).join(', ')} ) ) * smoothstep( ${g(Math.cos((r + soft) * DEG))}, ${g(Math.cos((r - soft) * DEG))}, dot( d, vec3( ${d.map(g).join(', ')} ) ) );`;
}).join('\n');

const BOUNCES = 5;

const vertexShader = `
#include <common>
attribute vec3 aLocal;    // the point in the stone's own axes, girdle radius 1
attribute vec3 aFacet;    // the facet's normal in the same axes
attribute vec4 aStone;    // the stone's origin in the watch's axes, and its turn
varying vec3 vLocal;
varying vec3 vFacet;
varying vec3 vEye;
varying vec2 vTurn;
void main() {
  vec3 transformed = position;
  #include <project_vertex>
  vec2 t = vec2( cos( aStone.w ), sin( aStone.w ) );
  vec3 e = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - aStone.xyz;
  vEye = vec3( t.x * e.x + t.y * e.y, t.x * e.y - t.y * e.x, e.z ) / ${g(D.stoneR)};
  vTurn = t;
  vLocal = aLocal;
  vFacet = aFacet;
}
`;

const fragmentShader = (planes) => `
#include <common>
uniform vec4 uFacets[ ${planes} ];
uniform vec3 uMiddles[ ${planes} ];
uniform mat4 modelMatrix;
uniform vec3 uAll;       // two colours, multiplied: the night switch leaves a tenth of each, and the stones need a hundredth
uniform vec3 uLight;
uniform vec3 uGold;      // the claws and the lip, seen through the crown
uniform vec3 uCup;       // the dark gold under the stone
varying vec3 vLocal;
varying vec3 vFacet;
varying vec3 vEye;
varying vec2 vTurn;

// What comes from direction d in one channel, or in all three as ch asks.
float gemStudio( vec3 d, vec3 eye, vec3 ch ) {
  float v = dot( ch, vec3( ${ROOM.map(g).join(', ')} ) ) * ( 0.6 + 0.6 * max( d.y, 0.0 ) );
${lampCode}
  return v * ( 1.0 - ${g(HEAD[2])} * smoothstep( ${g(Math.cos(HEAD[0] * DEG))}, ${g(Math.cos(HEAD[1] * DEG))}, dot( d, eye ) ) );
}
vec3 gemWorld( vec3 d ) {
  return normalize( mat3( modelMatrix ) * vec3( vTurn.x * d.x - vTurn.y * d.y, vTurn.y * d.x + vTurn.x * d.y, d.z ) );
}
float gemFresnel( float ci, float n1, float n2 ) {
  float s = n1 / n2, st = s * s * ( 1.0 - ci * ci );
  if ( st >= 1.0 ) return 1.0;
  float ct = sqrt( 1.0 - st );
  float a = ( n1 * ci - n2 * ct ) / ( n1 * ci + n2 * ct ), b = ( n1 * ct - n2 * ci ) / ( n1 * ct + n2 * ci );
  return 0.5 * ( a * a + b * b );
}
// The way out; along the ray where the facet lets nothing of this index through.
vec3 gemOut( vec3 q, vec3 n, float index ) {
  vec3 o = refract( q, - n, index );
  return dot( o, o ) < 0.5 ? q : o;
}
vec3 gemTrace( vec3 p, vec3 d, vec3 n ) {
  vec3 eye = gemWorld( - d );
  float ci = clamp( - dot( d, n ), 0.0, 1.0 );
  float f = gemFresnel( ci, 1.0, 2.42 );
  vec3 r = reflect( d, n );
  vec3 sum = f * ( r.z < 0.12 ? uGold : uLight * gemStudio( gemWorld( r ), eye, vec3( 0.333 ) ) );
  vec3 q = refract( d, n, 1.0 / 2.42 );
  float w = 1.0 - f;
  for ( int b = 0; b < ${BOUNCES}; b ++ ) {
    float t = 1e9;
    vec4 hit = vec4( 0.0, 0.0, 1.0, 0.0 );
    vec3 middle = p;
    for ( int i = 0; i < ${planes}; i ++ ) {
      vec4 c = uFacets[ i ];
      float a = dot( c.xyz, q );
      if ( a > 1e-5 ) {
        float u = ( c.w - dot( c.xyz, p ) ) / a;
        if ( u < t ) { t = u; hit = c; middle = uMiddles[ i ]; }
      }
    }
    // Not physics: each back facet is followed from its middle, so it shows as one clean tone. Followed from the point
    // struck, it breaks into slivers finer than a pixel, and the wedges the macros show are lost.
    p = b == 0 ? middle : p + q * clamp( t, 0.0, 4.0 );
    float co = clamp( dot( q, hit.xyz ), 0.0, 1.0 );
    f = gemFresnel( co, 2.42, 1.0 );
    if ( f < 1.0 ) {
      if ( hit.z < 0.0 ) sum += w * ( 1.0 - f ) * uCup;
      else {
        // One path, let out at three indices: red, green and blue part only as they leave.
        vec3 o1 = gemOut( q, hit.xyz, 2.41 ), o2 = gemOut( q, hit.xyz, 2.42 ), o3 = gemOut( q, hit.xyz, 2.436 );
        vec3 light = vec3( gemStudio( gemWorld( o1 ), eye, vec3( 1.0, 0.0, 0.0 ) ), gemStudio( gemWorld( o2 ), eye, vec3( 0.0, 1.0, 0.0 ) ), gemStudio( gemWorld( o3 ), eye, vec3( 0.0, 0.0, 1.0 ) ) );
        sum += w * ( 1.0 - f ) * ( o2.z < 0.12 ? uGold : uLight * light );
      }
    }
    w *= f;
    if ( w < 0.02 ) break;
    q = reflect( q, hit.xyz );
  }
  return sum;
}
void main() {
  // Four rays to the pixel: the page smooths only the edges of triangles, and most of a stone's edges are inside it.
  vec3 n = normalize( vFacet ), dx = dFdx( vLocal ), dy = dFdy( vLocal ), c = vec3( 0.0 );
  for ( int i = 0; i < 4; i ++ ) {
    vec2 o = i == 0 ? vec2( 0.125, 0.375 ) : i == 1 ? vec2( -0.375, 0.125 ) : i == 2 ? vec2( 0.375, -0.125 ) : vec2( -0.125, -0.375 );
    vec3 p = vLocal + dx * o.x + dy * o.y;
    c += 0.25 * clamp( gemTrace( p, normalize( p - vEye ), n ), 0.0, 8.0 );
  }
  gl_FragColor = vec4( c * uAll, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function stones(cut, places) {
  const P = [], N = [], L = [], S = [];
  const tris = [];
  for (const f of cut.faces) if (f.up) for (let i = 1; i < f.pts.length - 1; i++) tris.push([f.n, f.pts[0], f.pts[i], f.pts[i + 1]]);
  for (const q of cut.rim) {
    const n = new THREE.Vector3().addVectors(q[0], q[1]).setZ(0).normalize();
    tris.push([n, q[0], q[1], q[2]], [n, q[0], q[2], q[3]]);
  }
  const R = D.stoneR, z = D.stoneTop - cut.top * R;
  places.forEach(({ x, y, a }, k) => {
    const turn = a + (((k * 7) % 10) - 4.5) * 1.3 * DEG;   // within 6 degrees, each its own, so they do not flash as one
    const c = Math.cos(turn), s = Math.sin(turn);
    for (const [n, ...pts] of tris) for (const p of pts) {
      P.push(x + R * (c * p.x - s * p.y), y + R * (s * p.x + c * p.y), z + R * p.z);
      L.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); S.push(x, y, z, turn);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('aLocal', new THREE.Float32BufferAttribute(L, 3));
  geo.setAttribute('aFacet', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aStone', new THREE.Float32BufferAttribute(S, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uFacets: { value: cut.faces.map(f => new THREE.Vector4(f.n.x, f.n.y, f.n.z, f.h)) },
      uMiddles: { value: cut.faces.map(f => f.pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(f.pts.length)) },
      uAll: { value: new THREE.Color(1, 1, 1) }, uLight: { value: new THREE.Color(1, 1, 1) },
      uGold: { value: new THREE.Color(0.17, 0.11, 0.045) }, uCup: { value: new THREE.Color(0.25, 0.2, 0.13) },
    },
    vertexShader, fragmentShader: fragmentShader(cut.faces.length),
  });
  return new THREE.Mesh(geo, mat);
}

// ---- one setting, in its own axes: x along the radius from the dial's centre -----------------------------------------
const ARC = 8;   // steps in a cut corner

/** The outline at t: 0 the foot of the bevel, 1 its inner edge. A side, then a corner, four times over. */
function ring(t, z, grow = 0) {
  const half = D.setHalf + (D.setTableHalf - D.setHalf) * t + grow, r = CUT_R + (TABLE_CUT_R - CUT_R) * t + grow;
  const a0 = Math.acos(half / r), out = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i <= ARC; i++) {
    const a = k * Math.PI / 2 + a0 + (Math.PI / 2 - 2 * a0) * i / ARC;
    out.push([r * Math.cos(a), r * Math.sin(a), z]);
  }
  return out;
}

/** Skins between rings: flat on the four sides, round on the corners. */
function skins(rings) {
  const P = [], N = [], v = (p) => new THREE.Vector3(...p);
  for (let j = 0; j < rings.length - 1; j++) {
    const lo = rings[j], hi = rings[j + 1], n = lo.length;
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n, a = v(lo[i]), b = v(lo[k]), c = v(hi[k]), d = v(hi[i]);
      const flat = new THREE.Vector3().subVectors(c, a).cross(new THREE.Vector3().subVectors(d, b)).normalize();
      const side = i % (ARC + 1) === ARC, up = flat.z, out = Math.hypot(flat.x, flat.y);
      const nrm = (p) => side ? flat : new THREE.Vector3(p.x, p.y, 0).normalize().multiplyScalar(out).setZ(up);
      for (const p of [a, b, c, a, c, d]) { P.push(p.x, p.y, p.z); const m = nrm(p); N.push(m.x, m.y, m.z); }
    }
  }
  return soup(P, N);
}

function soup(P, N) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  if (N) geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else geo.computeVertexNormals();
  return geo;
}

const panelZ = (x) => Z1 - (D.setTableHalf - x) * PANEL_FALL;

function settingFlats() {
  const T = D.setTableHalf, drop = (D.setHalf - T) * Math.tan(BEVEL_TILT);
  const list = [skins([ring(0, Z0), ring(0, Z1 - drop - 0.02), ring(0.07, Z1 - drop * 0.95), ring(0.91, Z1 - drop * 0.09), ring(1, Z1)])];
  const r = TABLE_CUT_R, arc0 = Math.acos(T / r), S2 = Math.SQRT2;
  const corner = [[0.79 * S2 - PANEL, PANEL], [T, PANEL]];
  for (let i = 0; i <= ARC; i++) { const a = arc0 + (Math.PI / 2 - 2 * arc0) * i / ARC; corner.push([r * Math.cos(a), r * Math.sin(a)]); }
  corner.push([PANEL, T], [PANEL, 0.79 * S2 - PANEL]);
  const f0 = PANEL + 0.015, f1 = T - 0.045, fa = Math.acos(f1 / FAN_R[1]);
  const fan = [[FAN_R[0] * S2 - f0, f0], [f1, f0]];
  for (let i = 0; i <= 5; i++) { const a = fa + (Math.PI / 2 - 2 * fa) * i / 5; fan.push([FAN_R[1] * Math.cos(a), FAN_R[1] * Math.sin(a)]); }
  fan.push([f0, f1], [f0, FAN_R[0] * S2 - f0]);
  for (let k = 0; k < 4; k++) {
    const rz = k * Math.PI / 2;
    const P = [], n = 12, half = Math.asin(PANEL / OPEN_R);
    for (let i = 0; i < n; i++) {
      const at = (j) => { const a = -half + 2 * half * j / n, x = OPEN_R * Math.cos(a), y = OPEN_R * Math.sin(a); return [[x, y, panelZ(x)], [T, y, Z1]]; };
      const [a, d] = at(i), [b, c] = at(i + 1);
      P.push(...a, ...d, ...c, ...a, ...c, ...b);
    }
    list.push(xform(soup(P), { rz }));
    list.push(xform(bevelPlate(corner, Z1 - 0.3, Z1), { rz }));
    const f = bevelPlate(fan, Z1 - 0.1, Z1 + 0.025, 0.022, { drop: 0.018 }), p = f.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (FAN_R[1] - (p.getX(i) + p.getY(i)) / S2) * FAN_RISE);
    f.computeVertexNormals();
    list.push(xform(f, { rz }));
  }
  return merge(list);
}

function settingRounds() {
  // The lip of the opening: it follows the panels' fall, turns over, and runs down past the girdle to a seat.
  const lip = [[0, 0], [0.004, 0.002], [0.01, 0.008], [0.014, 0.02], [0.016, 0.05], [0.03, 0.2], [0.18, 0.26]];
  const near = (a) => OPEN_R * Math.cos(((a + Math.PI / 4) % (Math.PI / 2)) - Math.PI / 4);
  const list = [gridGeo(64, lip.length, (i, j, o) => {
    const a = TAU * i / 64, r = OPEN_R - lip[j][0];
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = panelZ(near(a)) - lip[j][1];
  }, (i, j, o) => { o[0] = i; o[1] = j; }, { closedI: true, color: (i, j, o) => o.fill(j < 4 ? 1 : 0.4) })];
  // The claws' tips: broad across the top, falling away at the end that laps the stone, dark at the foot so that they
  // part from the panels and the stone.
  const NL = 11, NA = 9;
  for (let k = 0; k < 4; k++) {
    list.push(xform(gridGeo(NL, NA, (i, j, o) => {
      const t = i / (NL - 1), e = Math.min(1, (1 - t) / 0.24), end = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2));
      const back = Math.min(1, t / 0.12), a = Math.PI * j / (NA - 1);
      const x = TIP_R[1] + (TIP_R[0] - TIP_R[1]) * t;
      const w = (TIP_HALF[1] + (TIP_HALF[0] - TIP_HALF[1]) * t) * (0.72 + 0.28 * end);
      const c = Math.cos(a), s = Math.sin(a);
      o[0] = x; o[1] = -w * Math.sign(c) * Math.abs(c) ** 0.5;
      const crest = Z1 + 0.115 - 0.02 * t - 0.03 * (1 - back) ** 2, foot = Z1 - 0.12;
      o[2] = foot + (crest - foot) * s ** 0.32 * (0.35 + 0.65 * end);
    }, (i, j, o) => { o[0] = i; o[1] = j; }, { flip: true, color: (i, j, o) => o.fill([0.3, 0.6, 1, 1, 1, 1, 1, 0.6, 0.3][j] * (i === NL - 1 ? 0.4 : 1)) }), { rz: Math.PI / 4 + k * Math.PI / 2 }));
  }
  return merge(list);
}

function contactShadow() {
  const steps = [[-0.03, 0.22], [0.03, 0.14], [0.08, 0.05], [0.15, 0]];
  const rings = steps.map(([grow]) => ring(0, D.dialZ + 0.02, grow)), n = rings[0].length;
  const P = [], C = [], idx = [];
  rings.forEach((r, j) => r.forEach((p) => { P.push(...p); C.push(1, 1, 1, steps[j][1]); }));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = j * n + i, b = j * n + k;
    idx.push(a, b + n, b, a, a + n, b + n);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  geo.setIndex(idx);
  return geo;
}

export function buildGems({ F, report = {} }) {
  const warn = (text) => (report.warnings ||= []).push(`gems: ${text}`);
  const group = new THREE.Group();
  const places = HOURS.map((h) => { const a = Math.PI / 2 - h * Math.PI / 6; return { a, x: D.gemR * Math.cos(a), y: D.gemR * Math.sin(a) }; });
  const ten = (make) => { const one = make(); return merge(places.map(({ x, y, a }) => xform(one.clone(), { rz: a, t: [x, y, 0] }))); };
  const add = (mesh, name, shadows) => { mesh.name = name; mesh.castShadow = mesh.receiveShadow = shadows; group.add(mesh); return mesh; };

  const cut = brilliant(CUT);
  if (cut.faces.length !== 57) warn(`${cut.faces.length} facets, not 57`);
  if (cut.faces.some(f => f.pts.some(p => cut.faces.some(q => q.n.dot(p) > q.h + 1e-5)) || f.pts.some(p => Math.abs(f.n.dot(p) - f.h) > 1e-5))) warn('the brilliant is not convex, or a facet is not flat');

  add(new THREE.Mesh(ten(settingFlats), F.goldMirror), 'gem settings, flats', true);
  add(new THREE.Mesh(ten(settingRounds), F.goldAO), 'gem settings, claws and lips', true);
  add(stones(cut, places), 'diamonds', false);
  const shade = new THREE.MeshBasicMaterial({ color: 0x1c1206, vertexColors: true, transparent: true, depthWrite: false });
  add(new THREE.Mesh(ten(contactShadow), shade), 'gem settings, contact shadow', false).renderOrder = 1;

  let tris = 0;
  group.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (tris > 30000) warn(`${tris} triangles`);
  return { group };
}
