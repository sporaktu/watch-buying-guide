// The loose stones and the crown's: a round brilliant as it is cut, 57 facets, and what the eye sees in it.
//
// The shape is the whole stone: table, 8 stars, 8 kites and 16 upper girdle facets over the girdle, 16 lower girdle facets and 8 mains under
// it. A cut stone looks like one because light goes in at the top, is thrown back by the facets below and comes out at the top somewhere
// else. So its shader does that: for every point it bends the line of sight into the stone, follows it from facet to facet (they are the
// planes of the same shape), and reads the light of the room where it comes out, red and blue a little apart. A line that leaks out at the
// bottom ends in the metal cup.
//
// It is built on one of the kit's materials, so the light of the page, the wrist, the display case and night reach it as any other part.
import * as THREE from '../../vendor/three.module.js';

const DEG = Math.PI / 180;
// proportions of a well cut stone, in girdle radii: [E] the usual ones, the maker's pictures show the pattern and not the angles
const CUT = { table: 0.57, crown: 34.5, pavilion: 40.8, star: 0.5, lower: 0.78, girdle: 0.03 };

/** The corners and the flat faces of the stone, girdle radius 1, middle of the girdle at z 0, table up. */
export function facets(c = CUT) {
  const g = c.girdle, tc = Math.tan(c.crown * DEG), tp = Math.tan(c.pavilion * DEG), half = Math.cos(22.5 * DEG);
  const at = (r, deg, z) => [r * Math.cos(deg * DEG), r * Math.sin(deg * DEG), z];
  const starR = c.table * half + c.star * (1 - c.table * half), lowR = 1 - c.lower;
  const top = g + (1 - c.table) * tc, starZ = g + tc * (1 - starR * half), lowZ = -g - tp * (1 - lowR * half), culet = [0, 0, -g - tp], faces = [];
  faces.push(Array.from({ length: 8 }, (_, k) => at(c.table, 45 * k, top)));
  for (let k = 0; k < 8; k++) {
    const a = 45 * k, m = a + 22.5, T = at(c.table, a, top), T1 = at(c.table, a + 45, top), S = at(starR, m, starZ), S0 = at(starR, a - 22.5, starZ);
    const G = at(1, a, g), Gm = at(1, m, g), G1 = at(1, a + 45, g), H = at(1, a, -g), Hm = at(1, m, -g), H1 = at(1, a + 45, -g), L = at(lowR, m, lowZ), L0 = at(lowR, a - 22.5, lowZ);
    faces.push([T, S, T1], [T, S0, G, S], [S, G, Gm], [S, Gm, G1], [G, H, Hm, Gm], [Gm, Hm, H1, G1], [H, L, Hm], [Hm, L, H1], [H, L0, culet, L]);
  }
  return { faces, top, culet: culet[2] };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]);
/** Each face's plane, [nx, ny, nz, w]: inside is n . p < w. A face wound the wrong way round is turned. */
function planes(faces) {
  return faces.map((f) => {
    let n = cross(sub(f[1], f[0]), sub(f[2], f[0])); const l = Math.hypot(...n); n = n.map((v) => v / l);
    let w = n[0] * f[0][0] + n[1] * f[0][1] + n[2] * f[0][2];
    if (w < 0) { n = n.map((v) => -v); w = -w; f.reverse(); }
    return [...n, w];
  });
}

/** What is wrong with the cut: a hole, a face that is not flat, a corner outside. Empty when it is a whole, convex stone. */
export function checkGem() {
  const bad = [], { faces } = facets(), P = planes(faces), edges = new Map();
  faces.forEach((f, i) => f.forEach((p, j) => {
    const q = f[(j + 1) % f.length], key = (a, b) => [a, b].map((v) => v.map((x) => (x + 0).toFixed(5).replace('-0.00000', '0.00000')).join()).join(' ');
    edges.set(key(p, q), (edges.get(key(p, q)) || 0) + 1); edges.set(key(q, p), (edges.get(key(q, p)) || 0) - 1);
    const [a, b, c, w] = P[i]; if (Math.abs(a * p[0] + b * p[1] + c * p[2] - w) > 1e-6) bad.push(`facet ${i} is not flat`);
  }));
  if ([...edges.values()].some((n) => n !== 0)) bad.push('the stone is not closed');
  for (const f of faces) for (const p of f) if (P.some(([a, b, c, w]) => a * p[0] + b * p[1] + c * p[2] - w > 1e-6)) { bad.push('the stone is not convex'); return bad; }
  return bad;
}

let shape = null;
function shared() {
  if (shape) return shape;
  const { faces, top, culet } = facets(), P = planes(faces), pos = [], nor = [];
  faces.forEach((f, i) => { for (let j = 1; j + 1 < f.length; j++) for (const p of [f[0], f[j], f[j + 1]]) { pos.push(...p); nor.push(P[i][0], P[i][1], P[i][2]); } });
  return (shape = { pos: new Float32Array(pos), nor: new Float32Array(nor), planes: P.map((p) => new THREE.Vector4(...p)), top, culet });
}
/** How far the table stands over the girdle's middle and the point under it, in girdle radii. */
export const gemHeights = () => ({ top: shared().top, culet: shared().culet });

// ior; spread: how far red and blue part on the way out (a little over the truth, for stones this small); eat: what the stone swallows of
// red, green and blue in a girdle radius of its body; cup: the metal it sits in, as light comes back from it;
// gain: how much brighter the maker's lamp makes a pale stone than this room does. eat and gain [R]: the crowns' _05 pictures
const KINDS = {
  diamond: { ior: 2.417, spread: 0.03, eat: [0, 0, 0] },
  ruby: { ior: 1.77, spread: 0.01, eat: [0.06, 3.4, 2.1], gain: 0.85 },                  // the loose ones: a purer red than the crown's
  crownRuby: { ior: 1.77, spread: 0.01, eat: [0.02, 3.4, 0.85], gain: 0.88 },
  sapphire: { ior: 1.77, spread: 0.01, eat: [2.2, 0.95, 0.18], gain: 0.8 },
  aquamarine: { ior: 1.58, spread: 0.008, eat: [0.34, 0.12, 0.03], gain: 1.75 },
  tourmaline: { ior: 1.63, spread: 0.01, eat: [0.62, 0.36, 0.95], gain: 0.85 },
};

/**
 * A stone's material. base: a clear-cut metal of the watch's (F.steel.polished); cup: the colour of its setting. Free it with the part.
 */
export function gemMaterial(F, kind, { cup = 0xd3d4d5, bounces = 7 } = {}) {
  const K = KINDS[kind], S = shared(), n = S.planes.length, m = F.copy(F.steel.polished);
  const own = m.onBeforeCompile;
  m.name = kind;
  m.userData.sparkle = { gem: false, room: 'sharp', strength: 1 };      // no glints from the kit: this shader finds the lamps itself, by the stone's true paths
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, { gemPlanes: { value: S.planes }, gemCup: { value: new THREE.Color(cup) }, gemEat: { value: new THREE.Vector3(...K.eat) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGem; varying vec3 vGemEye; varying mat3 vGemOut;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGem = position; vGemEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; vGemOut = mat3( modelMatrix );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGem; varying vec3 vGemEye; varying mat3 vGemOut; uniform vec4 gemPlanes[ ${n} ]; uniform vec3 gemCup; uniform vec3 gemEat;`)
      .replace('void main() {', `
      vec3 gemLight( vec3 d, float blur ) {
        #ifdef ENVMAP_TYPE_PMREM
          // the case is black between its lamps: this watch's own room stays under them, as it does for the metal (finish.js)
          vec3 far = normalize( vGemOut * d ), lamp = textureLod( envMap, envMapRotation * far, blur ).rgb * envMapIntensity; float own = 1.5 * caseFill * room( far, 0.0 );
          return sqrt( lamp * lamp + own * own );
        #else
          return vec3( 0.0 );
        #endif
      }
      vec3 gemSeen( vec3 eye ) {
        vec3 view = normalize( vGem - eye ), n = vec3( 0.0, 0.0, 1.0 ), p = vGem; float most = -1e3;
        for ( int i = 0; i < ${n}; i ++ ) { float e = dot( gemPlanes[ i ].xyz, p ) - gemPlanes[ i ].w; if ( e > most && dot( gemPlanes[ i ].xyz, view ) < 0.0 ) { most = e; n = gemPlanes[ i ].xyz; } }
        const float ior = ${K.ior.toFixed(3)};
        float f0 = pow( ( ior - 1.0 ) / ( ior + 1.0 ), 2.0 ), gloss = f0 + ( 1.0 - f0 ) * pow( 1.0 - max( - dot( view, n ), 0.0 ), 5.0 );
        vec3 seen = gloss * min( gemLight( reflect( view, n ), 0.0 ), vec3( 4.0 ) ), left = vec3( ${(K.gain || 1).toFixed(2)} * ( 1.0 - gloss ) ), d = refract( view, n, 1.0 / ior );
        for ( int b = 0; b < ${bounces}; b ++ ) {
          float far = 1e3; vec3 m = n;
          for ( int i = 0; i < ${n}; i ++ ) {
            float down = dot( gemPlanes[ i ].xyz, d );
            if ( down > 1e-4 ) { float t = ( gemPlanes[ i ].w - dot( gemPlanes[ i ].xyz, p ) ) / down; if ( t < far ) { far = t; m = gemPlanes[ i ].xyz; } }
          }
          far = max( far, 0.0 ); p += d * far; left *= exp( - gemEat * far );
          float c = dot( d, m ), k = 1.0 - ior * ior * ( 1.0 - c * c ), back = 1.0;
          if ( k > 0.0 ) {
            float out1 = sqrt( k ), rs = ( ior * c - out1 ) / ( ior * c + out1 ), rp = ( ior * out1 - c ) / ( ior * out1 + c );
            back = 0.5 * ( rs * rs + rp * rp );
            vec3 way = refract( d, - m, ior ), light;
            if ( way.z < -0.05 && m.z < 0.3 ) light = gemCup * gemLight( vec3( 0.0, 0.0, 1.0 ), 5.0 ) * 0.7;      // out at the bottom: into the cup
            else {
              vec3 red = refract( d, - m, ior - ${(K.spread / 2).toFixed(4)} ), blue = refract( d, - m, ior + ${(K.spread / 2).toFixed(4)} );
              light = vec3( gemLight( red, 0.0 ).r, gemLight( way, 0.0 ).g, gemLight( dot( blue, blue ) > 0.1 ? blue : way, 0.0 ).b );
              light *= 1.0 - 0.88 * smoothstep( 0.935, 0.975, - dot( way, view ) );     // the reader's own head and shoulders stand in the light it came from: the dark arrows in a stone
            }
            seen += left * ( 1.0 - back ) * light;
          }
          left *= back; d = reflect( d, m );
          if ( max( left.r, max( left.g, left.b ) ) < 0.03 ) break;
        }
        return seen + left * gemLight( vec3( 0.0, 0.0, 1.0 ), 5.0 ) * 0.5;
      }
      void main() {`)
      .replace('#include <opaque_fragment>', 'outgoingLight = gemSeen( vGemEye );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `happy sport ${kind} ${bounces}`;
  return m;
}

/** A stone, girdle radius r, its girdle at z 0 and its table towards +Z. One mesh a stone: the display case's glints need its own axis. */
export function buildGem(r, material) {
  const S = shared(), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(S.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(S.nor, 3));
  const mesh = new THREE.Mesh(g, material); mesh.scale.setScalar(r); mesh.name = 'stone';
  return mesh;
}
