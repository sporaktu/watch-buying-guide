// The Tank Américaine's crown: a prism with eight flat sides, a ring and a collar, and a faceted stone. It turns about +X.
// [M] maker, [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { lathe, xform, TAU } from '../../kit/geo.js';
import { skin, lerp, steps, unit } from './case.js';
import { STONES } from './crown.js';

const { PI, sin, cos, hypot } = Math;

// NOT IN DIMS, all in mm [R] WSTA0083-3, WSTA0117-3, WSTA0116-3, WGTA0300-6, WGTA0296-4:
const CORNER = 0.12;           // the round of the prism's long edges
const STEP = { in: 0.09, l: 0.1 };   // the fine step on its front edge
const BOW = 0.05;              // [E] how far the normal turns over a flat side to either edge, so that it is not one tone
const RING = 0.27;             // the ring's length along the crown
const TUBE = 0.75;             // [E] the tube behind it, as a share of its radius
// The stone's cut, as shares of its radius: the table's corners, and the points where three facets meet
const TABLE = 0.63, POINT = 0.9;
const CLEAR = 0.5;             // [R] WGTA0300-4, WGTA0296-3: the light goes to and fro in a cut stone, so its colour per mm is this much weaker than the cabochon's
const BELOW = 0.95;            // [E] the depth of its cut under the setting, seen only as the light it throws back

/** The stone's facets, x from its setting: the table, eight kites from the table's corners to the setting, eight triangles on the table's
 *  sides and eight that stand on the setting between the kites. planes: their [normal along x, normal outwards, distance, turn]. */
function cut(L, r) {
  const h = PI / 8, rt = TABLE * r, flat = r * cos(h / 2), rp = POINT * r, xp = L * (flat - rp * cos(h)) / (flat - rt);   // so that a kite is flat
  const at = (x, q, a) => [x, q * sin(a), q * cos(a)], faces = [], table = steps(7, (t) => at(L, rt, t * 14 * h));
  const plane = (p, a) => { const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]; let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); if (n[1] * sin(a) + n[2] * cos(a) < 0) n = n.map((c) => -c); return { n, d: n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2] }; };
  faces.push({ p: table, n: [1, 0, 0] });
  const kinds = [];
  for (let k = 0; k < 8; k++) {
    const a = 2 * k * h, b = a + h, foot = (g) => [at(0, r, g - h / 2), at(-0.12, r, g - h / 2), at(-0.12, r, g + h / 2), at(0, r, g + h / 2)];
    const list = [[at(L, rt, a), at(xp, rp, a - h), at(0, r, a - h / 2), at(0, r, a + h / 2), at(xp, rp, a + h)], [at(xp, rp, b), at(L, rt, a), at(L, rt, a + 2 * h)], [at(xp, rp, b), at(0, r, a + h / 2), at(0, r, b + h / 2)]];
    list.forEach((p, i) => { const g = i ? b : a, q = i ? plane(p, g) : plane([p[0], p[2], p[3]], g); faces.push({ p, n: q.n }); if (!k) kinds.push([q.n[0], hypot(q.n[1], q.n[2]), q.d, i ? h : 0]); });
    for (const g of [a, b]) faces.push({ p: foot(g), n: [0, sin(g), cos(g)] });
  }
  const low = unit([-r * cos(h), BELOW * r]);
  return { faces, planes: [...kinds, [low[0], low[1], low[1] * r * cos(h), 0]] };
}

/**
 * A clear cut stone without a second render pass: each view ray is bent into it and followed from facet to facet, let out into the room where
 * it meets one steeply enough, and dimmed by the colour over the length of its way. Its cut under the setting throws the light back.
 */
function cutStone(name, foot, z, L, planes) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.06, ior: 1.76, specularIntensity: 0.7 });
  m.onBeforeCompile = (s) => {
    s.uniforms.stoneAt = { value: new THREE.Vector3(foot, 0, z) }; s.uniforms.stoneTop = { value: L }; s.uniforms.stoneCut = { value: planes.map((p) => new THREE.Vector4(...p)) }; s.uniforms.stoneTakes = { value: new THREE.Vector3(...STONES[name]).multiplyScalar(CLEAR) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 stoneAt; varying vec3 vStone, vStoneEye, vStoneNormal; varying mat3 vStoneTurn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vStone = position - stoneAt; vStoneNormal = normal; vStoneEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - stoneAt;
        vStoneTurn = mat3( modelMatrix ); vStoneTurn /= length( vStoneTurn[ 0 ] );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 stoneCut[ 4 ]; uniform float stoneTop; uniform vec3 stoneTakes; varying vec3 vStone, vStoneEye, vStoneNormal; varying mat3 vStoneTurn;')
      .replace('#include <opaque_fragment>', `
      #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
      {
        vec3 P = vStone, look = normalize( vStone - vStoneEye ), n = normalize( vStoneNormal ), d = refract( look, n, 1.0 / 1.76 ), glow = vec3( 0.0 );
        float way = 0.0, left = 1.0 - pow( 1.0 - clamp( -dot( look, n ), 0.0, 1.0 ), 5.0 );
        for ( int i = 0; i < 6; i ++ ) {
          // the nearest facet ahead
          float t = 1e5; vec3 m = vec3( 1.0, 0.0, 0.0 ); bool below = false;
          if ( d.x > 1e-4 ) t = max( stoneTop - P.x, 0.0 ) / d.x;
          for ( int k = 0; k < 4; k ++ ) {
            vec4 c = stoneCut[ k ];
            for ( int j = 0; j < 8; j ++ ) {
              float a = c.w + float( j ) * 0.78539816; vec3 q = vec3( c.x, c.y * sin( a ), c.y * cos( a ) ); float go = dot( d, q );
              if ( go > 1e-4 ) { float far = max( c.z - dot( P, q ), 0.0 ) / go; if ( far < t ) { t = far; m = q; below = k == 3; } }
            }
          }
          P += d * t; way += t;
          vec3 go = refract( d, -m, 1.76 );
          float back = 1.0;
          if ( dot( go, go ) > 0.5 ) {
            back = 0.076 + 0.924 * pow( 1.0 - clamp( dot( go, m ), 0.0, 1.0 ), 5.0 );
            // the room a little out of focus, never quite dark by day; the setting behind it throws some of the light back
            vec3 way3 = envMapRotation * ( vStoneTurn * go );
            vec3 room = mix( textureLod( envMap, way3, roughnessToMip( 0.2 ) ).rgb, textureLod( envMap, way3, roughnessToMip( 0.6 ) ).rgb, 0.4 ) * envMapIntensity;
            room = max( room, vec3( 0.16 * smoothstep( 0.05, 0.1, envMapIntensity ) ) ) * ( below ? 0.5 : 1.0 );
            glow += left * ( 1.0 - back ) * exp( -stoneTakes * way ) * min( room, vec3( 4.0 ) );
          }
          left *= back; d = reflect( d, -m );
        }
        glow += left * exp( -stoneTakes * way ) * 0.18 * smoothstep( 0.05, 0.1, envMapIntensity );   // what is still going to and fro
        outgoingLight += glow;
      }
      #else
      outgoingLight += exp( -stoneTakes * 1.6 ) * 0.4;
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tank cut stone';
  return m;
}

export default (size) => ({
  buildCrown({ metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), s = skin(), N = D.crownSides, half = PI / N, X0 = D.crownX0, X1 = D.crownX1, X2 = D.crownX2, R = D.crownR / cos(half); group.name = 'crown';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
    /** The prism's outline drawn in by d: [y, z from the axis, the normal's angle from +Z]. A flat side faces the front. */
    const ring = (d) => {
      const core = R - (CORNER + d) / cos(half), out = [], c = CORNER;
      for (let k = 0; k <= N; k++) {
        const a = (k + 0.5) * TAU / N, b = a + 2 * half, at = (g, w) => [core * sin(g) + c * sin(w), core * cos(g) + c * cos(w)];
        for (const t of steps(5, (t) => 2 * t - 1)) out.push([...at(a, a + t * half), a + t * (half - BOW)]);
        const p = at(a, a + half), q = at(b, b - half); if (k < N) for (const t of [1 / 3, 2 / 3]) out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t), a + half + (2 * t - 1) * BOW]);
      }
      return out;
    };
    const level = (d, x, up) => ring(d).map(([y, z, a]) => ({ p: [x, y, D.crownZ + z], n: [sin(up), sin(a) * cos(up), cos(a) * cos(up)] })), turn = (d, x, e, n, a, b) => steps(n, (t) => level(d + e * (1 - cos(t * PI / 2)), x - e * (1 - sin(t * PI / 2)), lerp(a, b, t)));
    const b = 0.1, e = 0.03, x1 = X1 - STEP.l, H = PI / 2;
    s.grid([...steps(3, (t) => level(b * (1 - sin(t * H)), X0 + b * (1 - cos(t * H)), (t - 1) * H)), ...turn(0, x1, 0.04, 3, 0, H)]);
    s.grid([level(0.04, x1, H), level(STEP.in, x1, H)]);
    s.grid([level(STEP.in, x1, 0), ...turn(STEP.in, X1, e, 2, 0, H)]);
    const face = (d, x, r, dir) => s.grid(steps(3, (t) => ring(d).map(([y, z]) => { const l = hypot(y, z), o = [y / l, z / l], q = lerp(l, r, t), k = dir > 0 ? 0.09 * (1 - t) : 0; return { p: [x, q * o[0], D.crownZ + q * o[1]], n: unit([dir, k * o[0], k * o[1]]) }; })));
    face(b, X0, TUBE * D.crownR - 0.05, -1); face(STEP.in + e, X1, D.ringR - 0.05, 1);
    add(s.geo(), F.polished, 'crown prism');

    // --- the ring, the collar, the lip round the stone and the tube behind, turned
    const round = (A, C, B, n = 5) => steps(n, (t) => [0, 1].map((i) => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * C[i] + t * t * B[i])), r = TUBE * D.crownR, xr = X1 + RING, lip = D.stoneR + 0.09, c = D.collarR, mid = [lerp(c, lip, 0.42) + 0.05, lerp(xr, X2, 0.6)];
    const lay = (g) => xform(g, { ry: PI / 2, t: [0, 0, D.crownZ] });
    add(lay(lathe([
      [[r, D.outerX - 0.9], [r, X0 + 0.02]],
      [[D.ringR - 0.04, X1 - 0.03], ...round([D.ringR - 0.01, X1 + 0.02], [D.ringR + 0.02, lerp(X1, xr, 0.5)], [D.ringR - 0.02, xr - 0.05]), ...round([D.ringR - 0.03, xr - 0.02], [D.ringR - 0.05, xr], [D.ringR - 0.07, xr], 3)],
      [[D.ringR - 0.07, xr], [c - 0.05, xr - 0.01]],
      [[c - 0.05, xr - 0.01], ...round([c - 0.03, xr + 0.03], [c - 0.01, xr + 0.08], [lerp(c, mid[0], 0.35), lerp(xr, mid[1], 0.45)]), ...round(mid, [lip + 0.08, X2 - 0.02], [lip + 0.01, X2], 7)],
      [[lip + 0.01, X2], [D.stoneR * 0.975, X2 - 0.01]],
      [[D.stoneR * 0.975, X2 - 0.01], [D.stoneR * 0.97, X2 - 0.1]],
    ], { segs: 112 })), F.polished, 'crown collar');

    // --- the stone
    const name = model.stone || 'spinel', L = D.crownX3 - X2, { faces, planes } = cut(L, D.stoneR), stone = cutStone(name, X2, D.crownZ, L, planes), g = skin();
    for (const f of faces) { const id = f.p.map((p) => g.put([X2 + p[0], p[1], D.crownZ + p[2]], f.n)); for (let i = 1; i < id.length - 1; i++) g.face(id[0], id[i], id[i + 1]); }
    add(g.geo(), stone, 'crown stone');
    return { group, dispose() { stone.dispose(); } };
  },
});
