// The Tank Américaine's crown: a prism with eight flat sides, a ring and a collar, and a faceted stone. It turns about +X.
// [M] maker, [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { lathe, xform, TAU } from '../../kit/geo.js';
import { skin, lerp, steps, unit } from './case.js';
import { lifted } from './finish.js';

const { PI, sin, cos, hypot, min, max } = Math;

// NOT IN DIMS, all in mm [R] WSTA0083-3, WSTA0117-3, WSTA0116-3, WGTA0300-6, WGTA0296-4:
const CORNER = 0.3;            // the round of the prism's long edges: a soft edge 0.25 wide in the maker's three fronts (his close-ups WGTA0300-6 and WGTA0296-4 show a crisper one)
const EDGE = { front: 0.15, back: 0.2 };   // the rounds at its two ends
const BOW = 0.1;               // [E] how far the normal turns over a flat side to each of its edges: the soft gradient within a face
const LOW = { steel: 0.36, platinum: 0.36, yellow: 0.68, rose: 0.68 };   // [R] what is left of the light on a face that looks down (it counts twice): 46 to 84 of 255 on steel, a warm half tone on gold
const SEAM = 0.5;              // [R] the dark line in the middle of each long edge, 0.1 wide: fronts of WSTA0116, WSTA0117, WGTA0300
const RING = 0.27;             // the ring's length along the crown
const TUBE = 0.75;             // [E] the tube behind it, as a share of its radius
// The stone's cut, as shares of its radius: the table's corners, and the points where three facets meet
const TABLE = 0.63, POINT = 0.9;
// Each colour: what the stone takes of red, green and blue on a way as long as its radius, and the tone of a facet that mirrors a lamp.
// [R] fronts of WSTA0116, WSTA0117, WGTA0300, WGTA0296, WGTA0371: green to blue 0.53, 0.51, 0.51; green and blue to red 0.23, 0.28.
const COLOURS = {
  spinel: { takes: [2.4, 1.05, 0.35], pale: [0.5, 0.66, 0.88] },
  sapphire: { takes: [2.4, 1.14, 0.42], pale: [0.5, 0.66, 0.88] },
  ruby: { takes: [0.3, 1.6, 1.55], pale: [0.9, 0.52, 0.58] },
};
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
 * In the maker's pictures each facet is of one tone, most of them deep, a few nearly black and one or two small ones nearly white, and the hue is the same in a small stone
 * and a large one [R]. So all rays of a facet start close to one point, and most of the way counts as a fixed share of the stone's radius.
 */
function cutStone(name, foot, z, L, r, planes) {
  const { takes, pale } = COLOURS[name];
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.06, ior: 1.76, specularIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    s.uniforms.stoneAt = { value: new THREE.Vector3(foot, 0, z) }; s.uniforms.stoneTop = { value: L }; s.uniforms.stoneCut = { value: planes.map((p) => new THREE.Vector4(...p)) }; s.uniforms.stoneTakes = { value: new THREE.Vector3(...takes) }; s.uniforms.stonePale = { value: new THREE.Vector3(...pale) }; s.uniforms.stoneR = { value: r };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 stoneAt; varying vec3 vStone, vStoneEye, vStoneNormal; varying mat3 vStoneTurn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vStone = position - stoneAt; vStoneNormal = normal; vStoneEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - stoneAt;
        vStoneTurn = mat3( modelMatrix ); vStoneTurn /= length( vStoneTurn[ 0 ] );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 stoneCut[ 4 ]; uniform float stoneTop, stoneR; uniform vec3 stoneTakes, stonePale; varying vec3 vStone, vStoneEye, vStoneNormal; varying mat3 vStoneTurn;')
      .replace('#include <opaque_fragment>', `
      #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
      {
        vec3 look = normalize( vStone - vStoneEye ), n = normalize( vStoneNormal ), P = mix( vStone, n * dot( vStone, n ) + stoneR * vec3( 0.0, 0.0094, 0.0593 ), 0.98 ), d = refract( look, n, 1.0 / 1.76 ), glow = vec3( 0.0 );
        float way = 0.0, day = smoothstep( 0.05, 0.1, envMapIntensity ), left = 1.0 - pow( 1.0 - clamp( -dot( look, n ), 0.0, 1.0 ), 5.0 );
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
            vec3 room = mix( textureLod( envMap, way3, roughnessToMip( 0.2 ) ).rgb, textureLod( envMap, way3, roughnessToMip( 0.6 ) ).rgb, 0.3 ) * envMapIntensity;
            room = max( room, vec3( 0.04 * day ) ) * ( below ? 0.6 : 1.2 );
            glow += left * ( 1.0 - back ) * exp( -stoneTakes * ( 0.4 * way / stoneR + 1.02 ) ) * min( room, vec3( 1.0 ) );
          }
          left *= back; d = reflect( d, -m );
        }
        glow += left * exp( -stoneTakes * ( 0.4 * way / stoneR + 1.02 ) ) * 0.05 * day;   // what is still going to and fro
        // the maker's lamps are as wide as a wall: a small facet that looks towards one of ours is pale all over
        vec3 seen = textureLod( envMap, envMapRotation * ( vStoneTurn * reflect( look, n ) ), roughnessToMip( 0.4 ) ).rgb * envMapIntensity;
        float lamp = day * smoothstep( 0.9, 1.9, dot( seen, vec3( 0.2126, 0.7152, 0.0722 ) ) );
        lamp *= n.x > 0.99 ? 0.0 : abs( n.x - stoneCut[ 0 ].x ) < 0.01 ? 0.15 : 0.9;    // the table and the eight kites stay deep, the small facets flash [R] WGTA0300-4, WSTA0083-3
        outgoingLight += mix( glow, glow * 0.3 + stonePale, lamp );
      }
      #else
      outgoingLight += exp( -stoneTakes * 1.7 ) * 0.4;
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tank cut stone deep';
  return m;
}

/** The polish with its drawn shade laid over the lift too, which would else fill it again. */
function drawn(from, room) {
  const m = lifted(from.clone(), 0.42, 0.24), lift = m.onBeforeCompile, key = m.customProgramCacheKey(); m.roughness = 0.14; if (room) m.envMap = room;
  // in the crown's own room the shade is the room's to give: the painted one is taken out again and only the seams (alpha) stay
  m.onBeforeCompile = (s, r) => { lift(s, r); s.fragmentShader = s.fragmentShader.replace('vec3 tankRaw = outgoingLight;', 'vec3 tankRaw = outgoingLight * mix( 1.0, vColor.a / max( vColor.r, 0.05 ), tankRoom );').replace('#include <opaque_fragment>', 'outgoingLight *= mix( vColor.rgb, vec3( vColor.a ), tankRoom );\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => `${key} drawn`;
  return m;
}

export default (size) => ({
  buildCrown({ metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), s = skin(), N = D.crownSides, half = PI / N, X0 = D.crownX0, X1 = D.crownX1, X2 = D.crownX2, R = D.crownR / cos(half); group.name = 'crown';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
    /** The prism's outline drawn in by d: [y, z from the axis, the normal's angle from +Z, the light that is left]. A flat side faces the front. */
    const ring = (d) => {
      const core = R - (CORNER + d) / cos(half), out = [], c = CORNER;
      for (let k = 0; k <= N; k++) {
        const a = (k + 0.5) * TAU / N, b = a + 2 * half, at = (g, w) => [core * sin(g) + c * sin(w), core * cos(g) + c * cos(w)];
        for (const t of steps(9, (t) => 2 * t - 1)) out.push([...at(a, a + t * half), a + t * (half - BOW), 1 - SEAM * Math.exp(-((t / 0.3) ** 2))]);
        const p = at(a, a + half), q = at(b, b - half); if (k < N) for (const t of steps(7, (t) => t).slice(1, -1)) out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t), a + half + (2 * t - 1) * BOW, 1]);
      }
      return out;
    };
    const level = (d, x, up) => ring(d).map(([y, z, a]) => ({ p: [x, y, D.crownZ + z], n: [sin(up), sin(a) * cos(up), cos(a) * cos(up)] })), H = PI / 2, b = EDGE.back, e = EDGE.front;
    const rows = [
      ...steps(5, (t) => level(b * (1 - sin(t * H)), X0 + b * (1 - cos(t * H)), lerp(-H, -BOW, t))),
      ...steps(4, (t) => level(0, lerp(X0 + b, X1 - e, t), lerp(-BOW, BOW, t))).slice(1, -1),
      ...steps(6, (t) => level(e * (1 - cos(t * H)), X1 - e * (1 - sin(t * H)), lerp(BOW, H - 0.09, t))),
    ];
    s.grid(rows);
    const face = (d, x, r, dir) => s.grid(steps(3, (t) => ring(d).map(([y, z]) => { const l = hypot(y, z), o = [y / l, z / l], q = lerp(l, r, t), k = dir > 0 ? 0.09 * (1 - t) : 0; return { p: [x, q * o[0], D.crownZ + q * o[1]], n: unit([dir, k * o[0], k * o[1]]) }; })));
    face(b, X0, TUBE * D.crownR - 0.05, -1); face(e, X1, D.ringR - 0.05, 1);
    // the faces that look down lie in the shade of the case and the arm; the long edges mirror a dark gap between two lamps
    const prism = s.geo(), up = prism.attributes.normal, tone = new Float32Array(up.count * 4), seams = ring(0).map((q) => q[3]), sides = rows.length * seams.length;
    for (let i = 0; i < up.count; i++) { const t = min(1, max(0, (-up.getY(i) - 0.35) / 0.3)); const seam = i < sides ? seams[i % seams.length] : 1; tone.fill(lerp(1, LOW[model.metal], t * t * (3 - 2 * t)) * seam, 4 * i, 4 * i + 3); tone[4 * i + 3] = seam; }
    prism.setAttribute('color', new THREE.BufferAttribute(tone, 4));
    const metalOf = drawn(F.polishedAO, F.crownRoom);
    add(prism, metalOf, 'crown prism');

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
    const name = model.stone || 'spinel', L = D.crownX3 - X2, { faces, planes } = cut(L, D.stoneR), stone = cutStone(name, X2, D.crownZ, L, D.stoneR, planes), g = skin();
    for (const f of faces) { const id = f.p.map((p) => g.put([X2 + p[0], p[1], D.crownZ + p[2]], f.n)); for (let i = 1; i < id.length - 1; i++) g.face(id[0], id[i], id[i + 1]); }
    add(g.geo(), stone, 'crown stone');
    return { group, dispose() { stone.dispose(); } };
  },
});
