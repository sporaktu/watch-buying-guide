// The Calatrava's bezel and glass: the fine groove over the case, the upright polished flange, two rows of Clous de Paris, the polished rail,
// the wall between dial and glass, and the box shaped sapphire.
//
// The hobnails, read off the maker's pictures. Both fronts unrolled and folded on 2.5 degrees (39.3 px a mm, sixteen points averaged): 144 to a
// row, the two rows lined up. The outlines of the four side pictures at 12 and 6 give the profile: each row is a sawtooth. Its outer face climbs
// steeply from the row's lower edge to the point; its inner face runs back level with the point to the next row's foot, so seen from the front it
// mirrors the camera and is the dark triangle under every point. V-shaped grooves part the points; a groove begins a little way up the outer
// face, which leaves a strip of that face unbroken along the foot: the fine line between the rows.
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';
import { lathe, merge, TAU } from '../../kit/geo.js';
import { roomy, glow, KEEP } from './case.js';

const SEGS = 288;
// [R] radii off the folded fronts (+-0.01), heights off the side pictures' outlines (+-0.03, set to end at dims' nailZ1).
//   foot   the row's lower outer edge     tip   where a groove begins on the outer face     top  the point     back  where the groove ends
const ROWS = [
  { foot: [19.44, 4.17], tip: 19.385, top: [19.06, 4.462], back: 18.715, end: [18.695, 4.45] },
  { foot: [18.695, 4.45], tip: 18.635, top: [18.315, 4.722], back: 17.965, end: [17.94, 4.71] },
];

/** All the points as flat faces: positions, normals, shades. Eight triangles a point. */
function hobnails(n, turn) {
  const P = [], N = [], C = [], step = TAU / n;
  const at = (r, a, z) => [r * Math.sin(a), r * Math.cos(a), z];
  const face = (pts, greys, row) => {
    const [a, b, c] = pts, u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const up = m[2] > 0 ? 1 : -1, l = Math.hypot(...m) * up; m = m.map((x) => x / l);
    for (let i = 1; i + 1 < pts.length; i++) for (const k of up > 0 ? [0, i, i + 1] : [0, i + 1, i]) { P.push(...pts[k]); N.push(...m); C.push(row, greys[k]); }
  };
  /** Height at (r, a) of the plane through three points. */
  const onPlane = ([a, b, c], r, w) => { const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], [x, y] = at(r, w, 0); return a[2] - (m[0] * (x - a[0]) + m[1] * (y - a[1])) / m[2]; };
  const LOW = 0.9;                        // [E] the corners at the bottom of a groove see less of the room than a point does
  for (const row of ROWS) for (let i = 0; i < n; i++) {
    const a = turn * Math.PI / 180 + i * step, b = a + step, top = at(row.top[0], (a + b) / 2, row.top[1]);
    const f0 = at(row.foot[0], a, row.foot[1]), f1 = at(row.foot[0], b, row.foot[1]), e0 = at(row.end[0], a, row.end[1]), e1 = at(row.end[0], b, row.end[1]);
    const out = [f0, f1, top], inn = [e0, e1, top], zt = onPlane(out, row.tip, a), zb = onPlane(inn, row.back, a);
    const t0 = at(row.tip, a, zt), t1 = at(row.tip, b, zt), b0 = at(row.back, a, zb), b1 = at(row.back, b, zb);
    face([top, t0, f0, f1, t1], [1, LOW, 1, 1, LOW], 0); face([top, b0, e0, e1, b1], [1, 1, 1, 1, 1], 1);
    face([top, t0, b0], [1, LOW, LOW], 2); face([top, t1, b1], [1, LOW, LOW], 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(C, 2));
  return g;
}

/**
 * What a point's four faces mirror. [R] both straight fronts, 39.4 px a mm: the brightness of every face of all 288 points, set against the
 * compass direction it mirrors (72 steps of 5 degrees from 12, clockwise), as a share of the metal's own. The rose and the white gold picture
 * agree to 0.997, so it is the light of Patek's studio and one table serves both. Two hex digits a step: the square root of the share, 1.7 is ff.
 * Rows: the outer face, the level inner one (by its place on the ring, for it mirrors the camera), the groove's face towards 12 going round, and the other.
 */
const SEEN = [
  'cbc2bbb4b2b3bcc9d5dfe7eef2f1e191291037b8eceee8e1d9d4cfcccbcccdd4dae1e5e9ecf0f4f6f6f2ede5d2b896755f585f8abce1f2f8f19b7192bed9e4ebeff1f1eeeae4ded5',
  '3a3a37322e2a25211f1d1a171514131311101011121211111112131414141415181e202020211c17161c4d707171716f6f71737675642f141312121416191c202325282c3034393a',
  'c3bbb7b5b6bbc3cad4d9dcd3b77c3116357baecfcdc8c5c6c5c5c6c6cbd0d6dadddfe1e4e4e4e2dbd6cdc2b19b86756b65646466491f314a6facd6e7f1f6f7f6f5f4f1ede8e0d7cd',
  'e7e2dcd4cbc4c1bdbababdc2cacfd2cbb68a3815206e78afbdbcbdbebebcb8bbbfc5cbd1d7dbe0e3e7e6e3e1ddd8d1c9baa58f7b6e6a6b68571c243a507eb6d7e6eef0f2f4f2eeeb',
];
const DARKEST = 0.022;     // the owner's rule: no polished face goes black in the six views. Patek's darkest are at 0.006

/** The points' gold. glow.x is the face's row in SEEN, glow.y what a corner deep in a groove keeps. */
function facets(m, own) {
  const px = new Uint8Array(72 * 4); SEEN.forEach((row, j) => { for (let i = 0; i < 72; i++) px[j * 72 + i] = parseInt(row.slice(2 * i, 2 * i + 2), 16); });
  const t = new THREE.DataTexture(px, 72, 4, THREE.RedFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; own.push(t);
  m.onBeforeCompile = (s) => {
    s.uniforms.uSeen = { value: t }; fade(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 glow; varying vec2 vGlow, vPlace; varying vec3 vAxX, vAxY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vPlace = position.xy; vAxX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vAxY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vGlow, vPlace; varying vec3 vAxX, vAxY; uniform sampler2D uSeen;
      float seen( vec2 to, float row ) { float b = texture2D( uSeen, vec2( atan( to.x, to.y ) / 6.2831853, ( row + 0.5 ) / 4.0 ) ).r; return 1.7 * b * b; }`)
      .replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { const vec3 eye = vec3( 0.2126, 0.7152, 0.0722 ); vec3 back = reflect( - geometryViewDir, normal );
        vec2 way = vec2( dot( back, normalize( vAxX ) ), dot( back, normalize( vAxY ) ) ); float off = length( way ), row = floor( vGlow.x + 0.5 );
        // a face that mirrors the camera shows its dark; turned away from it, it takes the light of that side
        float share = row == 1.0 ? mix( seen( vPlace, 1.0 ), seen( way, 0.0 ), smoothstep( 0.2, 0.6, off ) ) : mix( 0.1, seen( way, row ), smoothstep( 0.1, 0.4, off ) );
        share *= 1.0 + 0.2 * smoothstep( 0.5, 1.3, share );      // the brightest faces came out a tenth under the picture's
        float light = max( dot( outgoingLight, eye ), 1e-5 ), mine = max( dot( diffuseColor.rgb, eye ), 1e-4 );
        float lit = smoothstep( 0.05, 0.1, envMapIntensity ), room = step( 0.6, envMapIntensity / left );
        float bright = mine * left * max( share, ${DARKEST} ) * vGlow.y + 0.05 * max( min( light, mine ) - 0.3 * mine, 0.0 ), box = pow( pow( light, 4.0 ) + pow( mine * left * 0.5 * max( share, 0.16 ), 4.0 ), 0.25 );
        float up = mix( box, bright, room ), over = up / mine;
        vec3 tone = pow( diffuseColor.rgb, vec3( 1.0 + 0.85 * clamp( 1.0 - over, 0.0, 1.0 ) - 0.45 * clamp( over - 0.75, 0.0, 1.0 ) ) );
        vec3 drawn = tone / max( dot( tone, eye ), 1e-4 ) * up;
        // the page's tone curve presses bright light together and takes a little off the dark: both are given back here
        float peak = min( max( drawn.r, max( drawn.g, drawn.b ) ), 0.955 ); drawn = min( drawn, vec3( 0.955 ) ); drawn *= peak > 0.76 ? ( 0.0576 / ( 1.0 - peak ) + 0.52 ) / peak : 1.0;
        float low = max( min( drawn.r, min( drawn.g, drawn.b ) ), 0.0 ); drawn += low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04;
        outgoingLight = mix( outgoingLight, drawn, lit ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => '6119 hobnails 2';
  return fading(m);
}

/**
 * The wall between dial and glass, by radius. [R] both fronts, medians at four places round the ring. On the rose gold its foot has the dial's own
 * tone up to a fine gold line at 16.42, so that only what lies outside the line reads as a ring; on the white it is a grey with two dark lines.
 */
const WALLS = {
  rose: [[16.1, 0xe6d0bd], [16.24, 0xe8d3c1], [16.38, 0xebd4c0], [16.43, 0xc58f62], [16.48, 0xe6c6a6], [16.54, 0xe5cebb], [16.62, 0xeeddcd], [16.84, 0xe9dacd], [17.04, 0xedddcf], [17.1, 0xedd6c3], [17.16, 0xdcaa80], [17.4, 0xc08a60]],
  white: [[16.1, 0xc2bebe], [16.24, 0xc9c4c5], [16.38, 0xcdc9ca], [16.44, 0xb4b0af], [16.49, 0x6a6666], [16.54, 0xaba7a6], [16.6, 0xb6b3b2], [16.66, 0xd6d1d2], [16.78, 0xd8d3d3], [16.86, 0xb3afaf], [16.91, 0x686464], [16.96, 0xc6c2c2], [17.02, 0xcecaca], [17.14, 0xb3b0af], [17.4, 0x7c7978]],
};
function painted(m, metal, own) {
  const N = 128, R0 = 16.05, R1 = 17.4, px = new Float32Array(N * 4), stops = WALLS[metal], c = new THREE.Color(), d = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = R0 + (R1 - R0) * (i + 0.5) / N; let k = 0; while (k < stops.length - 2 && r > stops[k + 1][0]) k++;
    c.setHex(stops[k][1]).lerp(d.setHex(stops[k + 1][1]), THREE.MathUtils.clamp((r - stops[k][0]) / (stops[k + 1][0] - stops[k][0]), 0, 1));
    const top = Math.max(c.r, c.g, c.b), k0 = top > 0.76 ? (0.0576 / (1 - Math.min(top, 0.97)) + 0.52) / top : 1;      // the page's tone curve presses bright light together and takes 0.04 off: both are given back
    px.set([c.r * k0 + 0.04, c.g * k0 + 0.04, c.b * k0 + 0.04, 1], i * 4);
  }
  const t = new THREE.DataTexture(px, N, 1, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; own.push(t);
  m.onBeforeCompile = (s) => {
    s.uniforms.uWall = { value: t }; fade(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFrom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFrom = length( position.xy );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFrom; uniform sampler2D uWall;').replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { vec3 wall = texture2D( uWall, vec2( ( vFrom - ${R0.toFixed(2)} ) / ${(R1 - R0).toFixed(2)}, 0.5 ) ).rgb;
        outgoingLight = mix( outgoingLight, wall * left * mix( 0.5, 1.0, step( 0.6, envMapIntensity / left ) ) + 0.04 * min( outgoingLight, vec3( 1.0 ) ), smoothstep( 0.05, 0.1, envMapIntensity ) ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => '6119 wall 2';
  return fading(m);
}

/** A face of the glass that mirrors with strength k, and less the flatter you look at it: a real one would turn white there and hide the dial. */
export function calm(m, k, most = 0.07) {      // most: light the glass may add; without a limit a lamp mirrored in it turned the silver dial pure white
  m.specularIntensity = k;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.1, 1.0, smoothstep(0.12, 0.62, abs(dot(normalize(normal), normalize(vViewPosition)))));\noutgoingLight /= 1.0 + max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / ' + most.toFixed(3) + ';\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `6119 calm glass ${most}`;
  return m;
}

/** A quarter round from a to b that leaves a along the way to the corner c. */
const round = (a, c, b, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });

export function buildBezel({ M, F, D, report }) {
  const group = new THREE.Group(), own = []; group.name = 'bezel';
  const mine = (x) => { own.push(x); return x; };
  const add = (g, m, name, glass = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); return o; };
  const R = D.caseR, z0 = D.seam1, zf = D.flangeTop, RAIL_IN = D.railR1, WALL_EDGE = D.wallEdge, WALL = [[D.wallR, 0], [D.wallR + 0.05, 0.3], [WALL_EDGE - 0.04, 0.86]];

  // --- the hobnails
  const nails = mine(facets(F.goldSharp.clone(), own));
  add(hobnails(D.nailCount, D.nailTurn), nails, 'bezel hobnails');

  // --- the flange below them and the rail inside them
  const wallTop = 4.96, z1 = D.railTop;    // [R] the side pictures' outline: the rail stands upright to here, then rolls over within 0.15
  const flange = [
    [[18.8, z0], [R - 0.03, z0]], round([R - 0.03, z0], [R, z0], [R, z0 + 0.03], 3), [[R, z0 + 0.03], [R, zf - 0.07]],
    [...round([R, zf - 0.07], [R, zf], [R - 0.05, zf + 0.01], 5), [19.42, zf + 0.012]],
  ];
  const rail = [
    [[17.96, D.railZ0 - 0.012], [17.85, D.railZ0 - 0.006]], round([17.85, D.railZ0 - 0.006], [17.82, D.railZ0], [17.815, D.railZ0 + 0.03], 3),
    [[17.815, D.railZ0 + 0.03], ...round([17.8, wallTop], [17.785, 5.075], [17.66, 5.105], 8), [17.56, 5.146], [17.45, 5.183], [17.36, z1 - 0.032], ...round([17.31, z1 - 0.02], [RAIL_IN + 0.005, z1], [RAIL_IN, z1 - 0.06], 5)],
    [[RAIL_IN, z1 - 0.06], [RAIL_IN, D.wallTop]],
  ];
  // the groove's floor is gold too, in the shade of its walls
  const floor = glow(lathe([[[R - 0.08, D.seam0 - 0.1], [R - 0.08, z0 + 0.08]]], { segs: SEGS }), 0.3, 0.4);
  add(merge([glow(lathe([...flange, ...rail], { segs: SEGS })), floor]), mine(roomy(F.gold.clone(), { shade: KEEP })), 'bezel');

  // --- the seal round the glass
  add(lathe([[[RAIL_IN + 0.05, 5.07], [D.glassR + 0.01, 5.07]]], { segs: 160 }), F.gasket, 'bezel gasket');

  // --- between dial and glass: it mirrors the dial, the glass's edge and the rail, in rings of tone that lie by radius (WALLS); a crisp step half way up
  const pale = mine(painted(F.goldFlat.clone(), F.metal, own)); pale.roughness = 0.42;
  const zw = (h) => D.dialTop + h, low = WALL.map(([r, h]) => [r, zw(h)]), last = low[low.length - 1];
  const wall = add(lathe([[[low[0][0], D.dialTop - 0.2], low[0]], [...low], [last, [WALL_EDGE + 0.05, last[1] + 0.012]], [[WALL_EDGE + 0.05, last[1] + 0.012], [16.7, 3.9], [D.wallTopR, D.wallTop]], [[D.wallTopR, D.wallTop], [RAIL_IN + 0.1, D.wallTop]]].map((run) => [...run].reverse()), { segs: 200 }), pale, 'wall round the dial');
  wall.receiveShadow = wall.castShadow = false;

  // --- the sapphire. [R] the side pictures' outline: out of the rail the edge leans in at 45 degrees up to (16.5, 5.87) and there turns
  // on a small round into the top, which is domed by 0.18
  const shell = (m, k, most = F.metal === 'white' ? 0.07 : 0.025) => calm(mine(m.clone()), k, most), rim = D.glassEdgeR, top = (r) => D.glassTop - (D.glassTop - D.glassEdge) * (r / rim) ** 2;
  const sheet = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, f(r)]; });
  const G = D.glassR, turnIn = round([16.6, 5.78], [16.49, 5.905], [16.32, top(16.32)], 8);
  add(lathe([sheet(() => D.glassTop - D.glassT, 0, 16.75, 6)], { segs: 128 }), shell(M.crystalInner, 0.03), 'crystal underside', 19);
  add(lathe([sheet(top, 16.32, 0, 20)], { segs: 160 }), shell(M.crystal, 0.07), 'crystal', 20);
  add(lathe([[[G, D.wallTop + 0.02], [G, 5.17]], [[G, 5.17], [16.6, 5.78]], turnIn], { segs: 240 }), shell(M.crystal, 0.2, 0.03), 'crystal edge', 21);

  const triangles = group.children.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), need = (ok, text) => { if (!ok) report.warnings.push(`bezel: ${text}`); };
  need(triangles <= 60000, `${triangles} triangles, over 60000`);
  need(D.minuteL < WALL[0][0] - 0.1, 'the minute hand touches the wall');
  need(Math.abs(ROWS[1].end[1] - D.nailZ1) < 0.02 && ROWS[0].foot[1] > zf, 'the hobnails do not meet the rail or the flange');
  report.bezel = { triangles };
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
