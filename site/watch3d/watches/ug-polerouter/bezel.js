// The polished bezel, the dark gasket inside it and the domed sapphire, with the small U that stands under its middle.
//
// The bezel is one turned section: an upright side, a narrow band at 45 degrees, the broad face, a narrow bevel falling to the
// crystal, and the inner wall. The broad face is a true slope: its normal leans outward 12.8 degrees at the inner edge and 14.2 at
// the outer one, the same all the way round, and each row carries that normal exactly. Only so does F.bezel show its two dark sweeps.
//
// A STATED TRICK: on the maker's front picture (F) the band and the bevel do not follow the face's light and dark. They mirror the
// case and the crystal, which no room holds. So they carry greys by clock angle, read off F every ten degrees, over F.caseAO.
// The crystal's edge is a tint done the same way: glass that only adds light cannot show the darker band F has there, where the
// sloped edge shows the ribbed ring and the hour markers a second time. That second ring is drawn faint, over the upper half only,
// and fades out when the watch is tipped.
import * as THREE from '../../vendor/three.module.js';
import { roomLevel } from './finish.js';
import { DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const LEAN = [12.8, 14.2];        // [R] the brief's 12 to 15; the slight bow lets the light slide as the watch turns
const BAND_LEAN = 45;             // [E] the narrow band outside the face
const BEVEL_Z = 5.95;             // [E] foot of the inner bevel
// NOT IN DIMS: the dial's ring runs out to 16.65 at z 4.95, 0.05 from the wall at bezelInnerR. The wall stops above it and stands
// back below, so there is 0.15 of air over the ring's edge and 0.2 beside it.
const FOOT_Z = 5.1, BACK_R = 16.85;
const UNDER_SAG = 0.5;            // [E] how far the crystal's underside falls from its middle to its rim
const RIM_ROUND = 0.12;           // [E] the round on the crystal's upper edge
// NOT IN DIMS: the dome ends at radius 15.8 in a small polished edge, F's thin bright line at 15.7 to 15.9 [R]. From there the glass
// slopes down to its rim; dims.js has no height for this edge [E].
const EDGE_R = 15.8, EDGE_Z = 6.9, EDGE_ROUND = 0.4;

// Greys on F, 0 to 255, every ten degrees clockwise from 12 [R]. The bezel's band and bevel: radii 18.65 to 18.85 and 16.8 to 16.95.
const BAND = [186, 189, 198, 206, 213, 214, 200, 157, 144, 127, 199, 191, 177, 183, 193, 198, 190, 196, 178, 153, 154, 152, 154, 150, 143, 161, 189, 156, 70, 196, 205, 200, 190, 184, 178, 177];
const BEVEL = [159, 153, 155, 149, 145, 135, 131, 121, 121, 117, 121, 133, 131, 122, 106, 144, 138, 143, 159, 163, 161, 159, 185, 158, 137, 114, 115, 118, 126, 133, 140, 152, 152, 165, 164, 154];
// The crystal: its polished edge (15.7 to 15.9), the slope outside it (16.05 to 16.35, read between the hours) and its rim (16.5 to 16.7).
const LINE = [242, 244, 242, 240, 250, 245, 223, 212, 191, 181, 185, 195, 201, 208, 215, 219, 224, 224, 221, 225, 217, 199, 192, 184, 182, 165, 159, 159, 173, 206, 204, 218, 238, 233, 239, 238];
const SLOPE = [97, 91, 96, 104, 113, 119, 123, 128, 140, 149, 158, 190, 207, 223, 237, 234, 230, 228, 227, 226, 227, 225, 222, 217, 202, 187, 155, 145, 135, 128, 126, 124, 126, 119, 111, 103];
const RIM = [165, 170, 171, 166, 160, 134, 131, 127, 143, 155, 166, 171, 173, 175, 169, 174, 179, 180, 178, 176, 178, 188, 199, 215, 211, 207, 163, 135, 107, 93, 89, 86, 110, 131, 153, 161];

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const linear = (tone) => { const s = tone / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
/** A table's light at t, an angle in radians from 3 o'clock toward 12 as the rows are turned. */
function lightAt(table, t) {
  const p = ((90 - t / DEG) % 360 + 360) % 360 / 10, i = Math.floor(p), f = p - i;
  return linear(table[i % 36] * (1 - f) + table[(i + 1) % 36] * f);
}
/** The grey that brings a narrow face to F's reading: what F shows over what the case's room gives there, more toward 3 and 9. */
const toned = (table) => (t) => Math.min(1.3, lightAt(table, t) / (0.87 * (0.42 + 0.2 * smooth(0.6, 0.85, Math.abs(Math.cos(t))))));

/**
 * Rows of [r, z, a, grey] turned about the axis. a is the way the surface faces, in degrees: 0 up out of the dial, 90 outward, -90
 * to the axis, 180 down. List them anticlockwise (r to the right, z up). grey is a number or a function of the angle round.
 */
export function turned(rows, segs = 256) {
  const P = [], N = [], C = [], U = [], I = [], w = segs + 1;
  rows.forEach(([r, z, a, grey = 1], i) => {
    for (let j = 0; j <= segs; j++) {
      const t = TAU * (j % segs) / segs, c = Math.cos(t), s = Math.sin(t), g = typeof grey === 'function' ? grey(t) : grey;
      P.push(r * c, r * s, z); N.push(Math.sin(a * DEG) * c, Math.sin(a * DEG) * s, Math.cos(a * DEG)); C.push(g, g, g); U.push(j / segs, i / rows.length);
      // two rows in one place are only a crease or a change of grey, with no face between them
      if (!i || !j || (r === rows[i - 1][0] && z === rows[i - 1][1])) continue;
      const q = i * w + j;
      if (rows[i - 1][0] > 0) I.push(q - 1 - w, q - w, q);
      if (r > 0) I.push(q - 1 - w, q, q - 1);
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  g.setIndex(I);
  return g;
}

/** The corner p between a face looking to a0 and the next looking to a1, as a round of radius rad: n + 1 rows. */
export function round([r, z], a0, a1, rad, n, grey) {
  const v = (a) => [Math.sin(a * DEG), Math.cos(a * DEG)], [x0, y0] = v(a0), [x1, y1] = v(a1), k = rad / (1 + x0 * x1 + y0 * y1);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n, [x, y] = v(a);
    return [r - k * (x0 + x1) + rad * x, z - k * (y0 + y1) + rad * y, a, grey];
  });
}

/** The section in two lists that share their end rows: the narrow faces, and the broad face between them. */
function bezelRows() {
  const big = (D.bezelFaceR1 - D.bezelFaceR0) / (Math.sin(LEAN[1] * DEG) - Math.sin(LEAN[0] * DEG));       // the face's bow, as a radius
  const at = (a) => [D.bezelFaceR0 + big * (Math.sin(a * DEG) - Math.sin(LEAN[0] * DEG)), D.bezelTop - big * (Math.cos(LEAN[0] * DEG) - Math.cos(a * DEG)), a];
  const [turnR, turnZ] = at(LEAN[1]), sideZ = turnZ - (D.bezelR - turnR) * Math.tan(BAND_LEAN * DEG);
  const bevelLean = -Math.atan2(D.bezelTop - BEVEL_Z, D.bezelFaceR0 - D.bezelInnerR) / DEG;
  const band = toned(BAND), bevel = toned(BEVEL);
  const turn = round([turnR, turnZ], BAND_LEAN, LEAN[1], 0.04, 4, band), crest = round([D.bezelFaceR0, D.bezelTop], LEAN[0], bevelLean, 0.03, 4, bevel);
  const face = [turn[4], ...[0.85, 0.7, 0.55, 0.4, 0.25, 0.12].map(t => at(LEAN[0] + (LEAN[1] - LEAN[0]) * t)), crest[0]].map(([r, z, a]) => [r, z, a, 1]);
  return {
    face,
    // the side darkens toward the case, which shades it
    outer: [[D.bezelR, D.bezelZ0, 90, 0.3], [D.bezelR, D.caseTop + 0.05, 90, 0.42], [D.bezelR, D.caseTop + 0.45, 90, 0.95], ...round([D.bezelR, sideZ], 90, BAND_LEAN, 0.06, 5, band), ...turn],
    inner: [...crest, ...round([D.bezelInnerR, BEVEL_Z], bevelLean, -90, 0.03, 3, bevel), [D.bezelInnerR, BEVEL_Z - 0.05, -90, 0.3], [D.bezelInnerR, FOOT_Z, -90, 0.2],
      [D.bezelInnerR, FOOT_Z, 180, 0.05], [BACK_R, FOOT_Z, 180, 0.05], [BACK_R, FOOT_Z, -90, 0.05], [BACK_R, D.bezelZ0, -90, 0.05]],
  };
}

// --- the crystal: two shallow domes, parts of true spheres, and a sloped edge -------------------------------------------------
const sphere = (r, sag) => (r ** 2 + sag ** 2) / (2 * sag);
const OUT_R = sphere(EDGE_R, D.glassTop - EDGE_Z), IN_R = sphere(D.glassR, UNDER_SAG);
const FALL = (EDGE_Z - D.glassEdgeZ) / (D.glassR - EDGE_R), FALL_LEAN = Math.atan(FALL) / DEG;
/** Height of the crystal's upper face at radius r, its small rounds left out. */
const over = (r) => r < EDGE_R ? D.glassTop - OUT_R + Math.sqrt(OUT_R ** 2 - r * r) : EDGE_Z - FALL * (r - EDGE_R);
/** Height of the crystal's underside at radius r. */
export const crystalUnder = (r) => D.glassUnder - IN_R + Math.sqrt(IN_R ** 2 - r * r);

/** The edge's tint, laid over what is behind it, and a silhouette that shows only where the dome is seen nearly edge-on. */
function tintMaterial() {
  return new THREE.ShaderMaterial({
    name: 'crystal edge', uniforms: { lamp: { value: new THREE.Color(1, 1, 1) }, room: { value: 1 } },     // the night view turns lamp down
    vertexShader: `attribute vec3 tone; varying vec3 vTone; varying vec3 vN; varying vec3 vEye; varying vec2 vAt;
      void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vTone = tone; vAt = position.xy; vN = normalMatrix * normal; vEye = - p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 lamp; uniform float room; varying vec3 vTone; varying vec3 vN; varying vec3 vEye; varying vec2 vAt;
      void main() {
        vec3 eye = normalize( vEye );
        float edge = pow( 1.0 - abs( dot( normalize( vN ), eye ) ), 10.0 ), light = vTone.x;
        // the ring seen a second time in the slope: its ribs and hour markers, from about 4 round by 12 to 8, seen from the front only
        float square = smoothstep( 0.9, 0.98, ( vec4( eye, 0.0 ) * viewMatrix ).z );
        float deg = degrees( atan( vAt.x, vAt.y ) ), second = vTone.z * square * smoothstep( - 0.42, 0.0, vAt.y / max( 1e-3, length( vAt ) ) );
        float turn = deg * ${(D.ribs / 360).toFixed(5)}, off = abs( mod( deg + 15.0, 30.0 ) - 15.0 );
        light *= 1.0 - 0.15 * second * cos( ${TAU.toFixed(5)} * turn ) * ( 1.0 - smoothstep( 0.2, 0.42, fwidth( turn ) ) );
        off = abs( deg ) < 15.0 ? abs( off - 3.6 ) : abs( deg - 90.0 ) < 15.0 ? 9.0 : off;      // a pair at 12, none at 3
        light = mix( light, max( light, 0.42 ), 0.75 * second * ( 1.0 - smoothstep( 1.5, 3.1, off ) ) );
        float cover = vTone.y * ( gl_FrontFacing ? 1.0 : 0.4 ) * mix( 1.0, mix( 0.3, 1.0, square ), step( 1e-3, vTone.z ) );
        gl_FragColor = vec4( light * lamp * room, mix( cover, 1.0, 0.4 * edge ) );
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}
/** rows of [r, z, light, cover, share of the second ring] as one smooth face; light may be a function of the angle round. */
function tint(rows, segs = 192) {
  const g = lathe([rows.map(([r, z]) => [r, z])], { segs }), t = [];
  for (const [, , light, cover, second = 0] of rows) for (let j = 0; j <= segs; j++) t.push(typeof light === 'function' ? light(TAU * j / segs) : light, cover, second);
  g.setAttribute('tone', new THREE.Float32BufferAttribute(t, 3));
  return g;
}

/**
 * The U. NOT IN DIMS, and not as the brief has it: on the maker's three tilted pictures it stands upright, clear above the seconds
 * hand's hub, and a camera fitted to the hour dots of two of them puts it 2.4 to 2.5 mm over the dots, at the crystal's underside [R].
 * Two parallel lines, 0.98 wide and 1.08 high, the outer one with a small point at its foot [R, the dial close-up].
 */
function emblem() {
  const parts = [], side = (f) => {
    const w = 0.49 - 0.285 * f, drop = 0.436 - 0.235 * f, out = [[-w, 0.54]];
    for (let i = 0; i <= 28; i++) { const a = Math.PI * (1 + i / 28), x = w * Math.cos(a); out.push([x, -0.1 + drop * Math.sin(a) - 0.04 * (1 - f) * Math.max(0, 1 - Math.abs(x) / 0.08)]); }
    return [...out, [w, 0.54]];
  };
  for (const [f0, f1] of [[0, 0.38], [0.62, 1]]) {
    const A = side(f0), B = side(f1), P = [], N = [], U = [], I = [];
    A.forEach((a, i) => {
      for (const p of [a, B[i]]) { P.push(p[0], p[1], crystalUnder(Math.hypot(...p)) - 0.012); N.push(0, 0, 1); U.push(p[0], p[1]); }
      if (i) I.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
    });
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.setIndex(I);
    parts.push(g);
  }
  return merge(parts);
}

function crystal(F, own) {
  const R = D.glassR, lean = (r) => Math.asin(r / OUT_R) / DEG, rings = [15.5, 14.5, 13, 11, 9, 7, 5, 3, 1.5, 0];
  const outer = turned([[R, crystalUnder(R), 90], ...round([R, D.glassEdgeZ], 90, FALL_LEAN, RIM_ROUND, 5), ...round([EDGE_R, EDGE_Z], FALL_LEAN, lean(EDGE_R), EDGE_ROUND, 5),
    ...rings.map(r => [r, over(r), lean(r)])], 160);
  const inner = turned([...rings].reverse().concat(16, R).map(r => [r, crystalUnder(r), 180 + Math.asin(r / IN_R) / DEG]), 128);
  const u = 0.02, top = (r) => over(r) - u, of = (table) => (t) => lightAt(table, t), foot = [R - u, D.glassEdgeZ - RIM_ROUND];
  const rim = merge([
    tint([[R - u, crystalUnder(R) + u, 0.3, 0.28], [...foot, 0.3, 0.28]]),
    tint([[...foot, of(RIM), 0.6], [R - 0.1, top(R - 0.1), of(RIM), 0.65], [16.5, top(16.5), of(RIM), 0.6]]),
    // the slope, soft at both ends; the second ring fades in from the outside. It covers most of the bright ring behind it: at 0.6 it read
    // 155 to 205 over the upper half, where F has 90 to 135
    tint([[16.5, top(16.5), of(SLOPE), 0.6, 0.002], [16.36, top(16.36), of(SLOPE), 0.86, 0.8], [16.15, top(16.15), of(SLOPE), 0.86, 1], [15.97, top(15.97), of(SLOPE), 0.86, 1], [15.89, top(15.89), of(SLOPE), 0.6, 0.002]], 288),
    // the polished edge: a thin bright line that is gone before radius 15.65, where the ring is still seen plainly
    tint([[15.89, top(15.89), of(LINE), 0.6], [15.84, top(15.84) - 0.01, of(LINE), 0.8], [15.76, top(15.76) - 0.01, of(LINE), 0.8], [15.66, top(15.66), of(LINE), 0]]),
    tint([15.66, 14, 11, 8, 5, 2.5, 0.01].map(r => [r, top(r), 0.42, 0]), 96),
  ]);
  const mark = F.applied.clone();                   // a dull metal film
  mark.color.set(0xd6d8da); mark.roughness = 0.32;
  own.push(mark);
  const g = new THREE.Group();
  g.name = 'crystal';
  const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; g.add(m); return m; };
  add(emblem(), mark, 'crystal emblem', 0);
  const film = tintMaterial();
  own.push(film);
  // Night leaves a tint a tenth of its light, so the edge shone as a grey ring round the dark dial.
  add(rim, film, 'crystal edge', 18).onBeforeRender = (renderer, scene) => { film.uniforms.room.value = roomLevel(scene); };
  add(inner, F.glassInner, 'crystal underside', 19);
  add(outer, F.glass, 'crystal', 20);
  return g;
}

export function buildBezel({ M, F, report = {} }) {
  const group = new THREE.Group(), rows = bezelRows(), own = [], warn = (text) => (report.warnings ||= []).push(`bezel: ${text}`);
  group.name = 'bezel';
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const face = add(turned(rows.face, 320), F.bezel, 'bezel face');
  const edges = add(merge([turned(rows.outer, 320), turned(rows.inner, 320)]), F.caseAO, 'bezel edges');
  // Black: the hairline between the bezel and the crystal, and a floor under the dial's edge so that no case shows through there.
  add(turned([[D.bezelInnerR + 0.02, BEVEL_Z - 0.06, 0], [D.glassR - 0.02, BEVEL_Z - 0.06, 0]], 160), M.gasket, 'gasket');
  add(turned([[BACK_R + 0.02, D.ringZ1 - 0.15, 0], [D.ringR1 + 0.05, D.ringZ1 - 0.15, 0]], 160), M.gasket, 'gasket under the dial');
  group.add(crystal(F, own));

  const N = face.geometry.attributes.normal, leans = Array.from({ length: N.count }, (_, i) => Math.acos(N.getZ(i)) / DEG);
  const { max, min } = new THREE.Box3().setFromObject(edges).union(new THREE.Box3().setFromObject(face));
  report.bezel = { across: +(2 * max.x).toFixed(3), top: +max.z.toFixed(3), lean: [Math.min(...leans), Math.max(...leans)].map(v => +v.toFixed(2)) };
  if (Math.abs(max.x - D.bezelR) > 0.01 || Math.abs(max.z - D.bezelTop) > 0.02 || Math.abs(min.z - D.bezelZ0) > 0.01) warn('the ring is not the size of dims.js');
  if (report.bezel.lean[0] < 12 || report.bezel.lean[1] > 15) warn(`the face leans ${report.bezel.lean.join(' to ')} degrees, not 12 to 15`);
  if (crystalUnder(D.markerR1) - D.markerTop < 0.2) warn('the markers are under 0.2 mm from the crystal');
  return { group, dispose: () => own.forEach(m => m.dispose()) };
}
