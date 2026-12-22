// Dial: a blue sunray plate printed in gilt, eight round gilt prints each with a pad of lume, a 12 in lume, and three triangles
// cut right through the plate at 3, 6 and 9, with the lume on a second plate below them.
//
// The blue is a STATED TRICK. A brushed plate is lit only where its rays lie square to a lamp, which gives two bright fans that
// swing round as the watch turns, and near black between them. The kit's rooms hold many lamps, and between them they turned a
// dark blue plate grey, so the plate is lit by two soft lamps of its own, reckoned in the shader for every ray (PLATE, below).
// The fans swing as fast as they would under a real lamp; what is not real is that they never merge or go out when the eye
// meets the lamp's mirror image. They keep the hands' shadows, go down with the room at night, and cannot pass the colours here.
//
// Lume is always real geometry, never a picture with clear parts: at night the stage draws a lume mesh whole for its halo. The
// 12 and the bezel's figures are therefore traced: painted small by glyphs.js, and their edges followed (traced, below).
// bezel.js and hands.js use the helpers exported here.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge, planarUV, polyArea, rng, roundPoly } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D } from './dims.js';
import { baltic, caps, twelve } from './glyphs.js';
import { alike, buffer, canvasTexture, circle, part } from './shapes.js';

const HALF = 14.85, PLATE_R = 14.78;          // the plate runs on under the black wall
// [R] front-beads-of-rice at 26.85 px/mm, mm from the middle
const TRACK = { r0: 14.09, r1: 14.33, tickR: 13.14, tick: 0.1, hourR: 12.1, hour: 0.215 };
const DOTS = { r: 10.63, rim: 0.83, pad: 0.645, hours: [1, 2, 4, 5, 7, 8, 10, 11] };
const CUT = { tip: 8.1, base: 11.5, half: 1.05, hours: [90, 180, 270] };
const TWELVE_Y = 10.23;
const RAYS = 44000;
// Paint, sRGB. The studio lights matt paint about half as bright again as it is painted, so these are darker than what they
// must look like beside Baltic's picture: gilt (205,175,120), its rims (190,165,115), pads (207,183,138), the 12 (216,191,148).
const PAINT = { gilt: [189, 167, 123], track: [157, 141, 108], rim: '#af9e75', pad: '#b5a380', twelve: '#beaa89', edge: '#d9c9a6' };

// ---------------------------------------------------------------- helpers, also for bezel.js and hands.js
/** A canvas in millimetres, +Y up, kept in memory: a large one on the graphics card can come out blank without a word. */
export function softCanvas(size, half) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

const inside = (p, l) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };
/** Leaves out the points of a closed line that lie within `tol` of the line without them. */
function thin(l, tol) {
  const keep = new Uint8Array(l.length), far = l.reduce((b, p, i) => (Math.hypot(p[0] - l[0][0], p[1] - l[0][1]) > Math.hypot(l[b][0] - l[0][0], l[b][1] - l[0][1]) ? i : b), 0);
  const run = (a, b) => {
    const p = l[a], q = l[b % l.length], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; let w = tol, at = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((l[i][0] - p[0]) * dy - (l[i][1] - p[1]) * dx) / n; if (d > w) { w = d; at = i; } }
    if (at > 0) { keep[at] = 1; run(a, at); run(at, b); }
  };
  keep[0] = keep[far] = 1; run(0, far); run(far, l.length);
  return l.filter((_, i) => keep[i]);
}
/** The outlines of what draw(x) paints within +-half mm: [{ outer, holes }], outers anticlockwise. */
export function traced(draw, half, px = 150) {
  const n = Math.round(2 * half * px), { x, k } = softCanvas(n, half);
  x.fillStyle = x.strokeStyle = '#fff'; draw(x);
  const d = x.getImageData(0, 0, n, n).data, f = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : d[((n - 1 - j) * n + i) * 4 + 3] / 255);
  const next = new Map(), at = new Map(), W = n + 2;
  // each cell between four pixels: the edge of the paint crosses it from one side to another, the paint on its left
  for (let j = -1; j < n; j++) for (let i = -1; i < n; i++) {
    const v = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], on = v.map(q => q >= 0.5), c = on.filter(Boolean).length;
    if (!c || c === 4) continue;
    const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], base = (j + 1) * W + i + 1;
    const key = [base * 2, (base + 1) * 2 + 1, (base + W) * 2, base * 2 + 1];
    const point = (e) => { const a = e, b = (e + 1) % 4, t = (0.5 - v[a]) / (v[b] - v[a]); at.set(key[e], [(C[a][0] + (C[b][0] - C[a][0]) * t + 0.5) / k - half, (C[a][1] + (C[b][1] - C[a][1]) * t + 0.5) / k - half]); return key[e]; };
    for (let e = 0; e < 4; e++) if (on[e] && !on[(e + 1) % 4]) { let m = e; while (on[(m + 3) % 4]) m = (m + 3) % 4; next.set(point(e), point((m + 3) % 4)); }
  }
  const loops = [];
  while (next.size) {
    const l = []; let e = next.keys().next().value;
    while (next.has(e)) { l.push(at.get(e)); const to = next.get(e); next.delete(e); e = to; }
    if (l.length > 8) loops.push(thin(l, 0.0028));
  }
  const outers = loops.filter(l => polyArea(l) > 0.002).map(outer => ({ outer, holes: [] }));
  for (const h of loops) if (polyArea(h) < -0.002) { const o = outers.find(q => inside(h[0], q.outer)); if (o) o.holes.push(h); }
  return outers;
}
/** A flat raised shape with upright walls. put(x, y, h) -> the point at height h over the shape's own plane. */
export function raised(shapes, h0, h1, put = (x, y, h) => [x, y, h]) {
  const P = [], U = [], tri = (...v) => { for (const [x, y, h] of v) { P.push(...put(x, y, h)); U.push(x / 2, y / 2); } };
  for (const { outer, holes } of shapes) {
    const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [outer, ...holes].flat();
    for (const f of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) {
      const [a, b, c] = f.map(i => all[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      tri([...a, h1], [...(up ? b : c), h1], [...(up ? c : b), h1]);
    }
    if (h0 < h1) for (const l of [outer, ...holes]) l.forEach((p, i) => { const q = l[(i + 1) % l.length]; tri([...p, h0], [...q, h0], [...q, h1]); tri([...p, h0], [...q, h1], [...p, h1]); });
  }
  return buffer(P, null, U);
}

/** Lume in a colour, a paste of grains: a fine mottle, one tile to 2 mm. uv = mm / 2 (raised gives them; else grainUV). */
export function grained(mat, M, color, seed = 5, amount = 0.06) {
  const n = 256, r = rng(seed), a = Float32Array.from({ length: n * n }, () => r() - 0.5), d = new Uint8Array(n * n * 4);
  const g = (i, j, s) => { let t = 0; for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) t += a[((j + v) % n) * n + (i + u) % n]; return t / s; };   // s wide grains, all as strong
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = 1 - amount + amount * (g(i, j, 2) * 1.5 + g(i, j, 5) * 1.6), k = (j * n + i) * 4;
    d[k] = 255 * Math.min(1, v); d[k + 1] = 255 * Math.min(1, v * 0.995); d[k + 2] = 255 * Math.min(1, v * 0.98); d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso; t.needsUpdate = true;
  const m = mat.clone(); m.map = t; m.color.set(color);
  m.userData.sparkle = { room: 'soft', strength: 1 };        // as light in the display case as in the studio
  m.addEventListener('dispose', () => t.dispose());
  return m;
}
export const grainUV = (g) => planarUV(g, 1);

/**
 * Gives a material light of its own, written in GLSL and added after the room's: `body` sets `vec3 drawn` and may use
 * geometryNormal, geometryViewDir, viewMatrix, keyShadow (0 in the hands' shadow) and roomShare, by which the room's and the
 * lamps' own light is scaled. The stage changes a material's room for the display case and the wrist and dims it at night;
 * `uDrawn` follows it: `studio` in the studio, `shop` in the case, `wrist` on a wrist, and near 0 in the dark.
 */
export function drawnLight(m, key, body, { studio = 1, shop = 1, wrist = 1, pars = '', vertexPars = '', vertex = '' } = {}) {
  const home = m.envMap, day = m.envMapIntensity, u = { value: 1 };
  const cased = day * ((m.userData.sparkle || {}).strength ?? 1);       // what the case makes of this material's strength (kit/display.js)
  m.onBeforeRender = (r, scene) => {
    if (m.envMap === home || !scene || !scene.isScene) { u.value = studio * m.envMapIntensity / day; return; }
    // Both the case and the wrist hang a room of theirs on the material. The case holds its rooms eight times too bright and the
    // strengths at an eighth, and keeps the material's own share; the wrist does neither. Both sink by one share as night falls
    const s = scene.environmentIntensity, inCase = m.envMap !== scene.environment || Math.abs(m.envMapIntensity / s - cased) < 1e-3;
    u.value = inCase ? shop * Math.min(1, 8 * s) : wrist * Math.min(1, s);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.uDrawn = u;
    if (vertex) s.vertexShader = vertexPars + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`);
    s.fragmentShader = `uniform float uDrawn;\n${pars}${s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    {
      float keyShadow = 1.0, roomShare = 1.0; vec3 drawn = vec3( 0.0 );
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        if ( receiveShadow ) keyShadow = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
      #endif
      ${body}
      reflectedLight.directSpecular *= roomShare; reflectedLight.indirectSpecular *= roomShare;
      reflectedLight.indirectSpecular += drawn * uDrawn;
    }`)}`;
  };
  m.customProgramCacheKey = () => `baltic-${key}`;
  return m;
}
const vec = (a) => `vec3( ${a.map(v => v.toFixed(5)).join(', ')} )`;
/** A colour as the shader counts it, times k. */
export const glsl = (hex, k = 1) => { const c = new THREE.Color(hex); return vec([c.r * k, c.g * k, c.b * k]); };

// ---------------------------------------------------------------- the plate
// Each lamp: the slope a ray's own facets need to send it to an eye straight in front, how far that slope moves as the eye
// goes up, strength. The first stands over the front and gives the fans at 3 and 9; the second, below, fills their lower sides.
// Fitted to front-beads-of-rice.png: at 95 points of it the blue comes out 6 of 255 off in the middle case and 14 at nine in ten; the
// most, 26, under the glare that Baltic's picture has above the 12.
const LAMPS = [[0.268, 0.2, 0.8], [-0.205, 0.12, 0.21]];
const FAN = { along: 0.078, wide: 0.185, skirt: 0.128 };                       // how far the brushing spreads the light, as slopes
// [R] in front, and turned away as on three-quarter-beads-of-rice.png, where the fans read (15,50,82) to (25,79,130); `still` is always there
const BLUE = { front: '#0b466b', turned: '#12466f', lowFront: '#000c50', lowTurned: '#04204a', still: '#00050b' };
const PLATE = `
  float plate = smoothstep( 0.7, 0.95, metalnessFactor );
  vec2 ray = normalize( vMapUv - 0.5 + 1e-5 );
  float lean = ( texture2D( roughnessMap, vRoughnessMapUv ).r - 0.5 ) * 0.36;
  ray = vec2( ray.x - ray.y * lean, ray.y + ray.x * lean );
  vec2 eye = vec2( dot( geometryViewDir, normalize( vDialX ) ), dot( geometryViewDir, normalize( vDialY ) ) );
  float away = smoothstep( 0.02, 0.27, 1.0 - abs( dot( geometryViewDir, geometryNormal ) ) ), wide = 1.0 + 0.35 * away;
  vec2 fan = vec2( 0.0 );
  ${LAMPS.map(([y, k, s], i) => `{
    vec2 q = vec2( 0.62 * eye.x, ${y.toFixed(3)} + ${k.toFixed(3)} * eye.y ); float m = length( q );
    float x = dot( ray, q ) / m * clamp( m, 0.2, 0.33 ) / wide;
    fan.${'xy'[i]} = ${s.toFixed(3)} * ( ${(1 - FAN.skirt).toFixed(3)} * exp( - x * x / ${(FAN.along ** 2).toFixed(5)} ) + ${FAN.skirt.toFixed(3)} * exp( - x * x / ${(FAN.wide ** 2).toFixed(4)} ) );
  }`).join('\n  ')}
  vec3 lit = fan.x * ( 1.0 + 0.3 * away ) * mix( ${glsl(BLUE.front)}, ${glsl(BLUE.turned)}, away ) + fan.y * mix( ${glsl(BLUE.lowFront)}, ${glsl(BLUE.lowTurned)}, away );
  drawn = diffuseColor.rgb * ( ${glsl(BLUE.still)} + lit * mix( 0.3, 1.0, keyShadow ) ) * plate;
  roomShare = 1.0 - plate;      // the room's own light only on the print
`;

/** The gilt as a pattern: ink with bright flakes in it, for a canvas of k pixels to the millimetre. */
function sparkling(x, k, [a, b, c], r) {
  const n = 192, t = document.createElement('canvas'), y = t.getContext('2d'); t.width = t.height = n;
  y.fillStyle = `rgb(${a},${b},${c})`; y.fillRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++) { const w = 2 + r() * 4; y.fillStyle = r() < 0.45 ? `rgba(255,236,190,${0.2 * r()})` : `rgba(70,52,28,${0.14 * r()})`; y.fillRect(r() * n, r() * n, w, w); }
  const p = x.createPattern(t, 'repeat'); p.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
  return p;
}
/** Everything printed in gilt. `ring` colours the minute ring and its ticks: [R] duller than the words, (170,152,117) on average. */
function print(x, ring, gilt) {
  x.lineCap = 'butt'; x.fillStyle = x.strokeStyle = ring;
  x.lineWidth = TRACK.r1 - TRACK.r0 - 0.03; x.beginPath(); x.arc(0, 0, (TRACK.r0 + TRACK.r1) / 2, 0, TAU); x.stroke();
  for (let m = 0; m < 60; m++) {
    const h = m % 5 === 0, w = h ? TRACK.hour : TRACK.tick, r = h ? TRACK.hourR : TRACK.tickR;
    x.save(); x.rotate(-m * 6 * DEG); x.fillRect(-w / 2, r + w / 2, w, TRACK.r0 + 0.05 - r - w / 2);
    x.beginPath(); x.arc(0, r + w / 2, w / 2, 0, TAU); x.fill(); x.restore();      // the ticks' ends are round
  }
  x.fillStyle = x.strokeStyle = gilt;
  for (const h of DOTS.hours) { const [a, b] = polar(DOTS.r, h * 30); x.beginPath(); x.arc(a, b, DOTS.rim, 0, TAU); x.fill(); }
  const at = (y, draw) => { x.save(); x.translate(0, y); draw(); x.restore(); };
  at(5.04, () => baltic(x, 1.01, 5.88, 0.097));
  at(-4.9, () => caps(x, 'AQUASCAPHE', 0.6, 5.26, 0.112));
  at(-5.87, () => caps(x, '200M', 0.6, 2.07, 0.112));
}
/** The plate's canvases. Colour: how much light each spot sends back (the blue is the shader's), and the gilt. Surface: red the
 *  lean of each ray, green roughness, blue 1 on the plate and less on the print. */
function paint(size, surface) {
  const { c, x, k } = softCanvas(size, HALF), r = rng(surface ? 11 : 7);
  if (surface) x.fillStyle = 'rgb(128,140,255)';
  else {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, HALF);     // [R] brightest two thirds of the way out, dim at the rim
    for (const [at, v] of [[0, 0.62], [0.2, 0.67], [0.34, 0.74], [0.42, 0.8], [0.57, 0.94], [0.71, 0.96], [0.83, 0.89], [0.93, 0.76], [1, 0.62]]) { const t = Math.round(255 * v); g.addColorStop(at, `rgb(${t},${t},${t})`); }
    x.fillStyle = g;
  }
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  for (let i = 0; i < RAYS; i++) {
    const a = r() * TAU, r0 = Math.sqrt(r()) * D.dialR, r1 = Math.min(PLATE_R, r0 + 0.25 + r() * r() * 2.6), s = Math.sin(a), q = Math.cos(a);
    x.strokeStyle = surface ? ((i & 1) ? 'rgb(255,140,255)' : 'rgb(0,140,255)') : ((i & 1) ? '#fff' : '#000');
    x.globalAlpha = (0.03 + 0.08 * r()) * (surface ? 2.6 : 1.05); x.lineWidth = 0.006 + 0.008 * r();
    x.beginPath(); x.moveTo(r0 * s, r0 * q); x.lineTo(r1 * s, r1 * q); x.stroke();
  }
  x.globalAlpha = 1;
  const ink = (tone) => (surface ? 'rgb(128,120,102)' : sparkling(x, k, tone, r));
  print(x, ink(PAINT.track), ink(PAINT.gilt));
  return c;
}

/** The hole at a clock angle, its tip toward the middle, corners rounded. d widens it. Anticlockwise. */
function hole(deg, d = 0) {
  const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG), k = d * Math.hypot(CUT.half, CUT.base - CUT.tip) / CUT.half;
  const h = CUT.half * (1 + (d + k) / (CUT.base - CUT.tip));
  return roundPoly([[-h, CUT.base + d, 0.16], [0, CUT.tip - k, 0.05], [h, CUT.base + d, 0.16]], 0.1, 5).map(([x, y]) => [x * c + y * s, -x * s + y * c]);
}
/** A band between two outlines of as many points, at two heights, with a grey level for each edge. */
function band(a, za, ga, b, zb, gb, P, C) {
  a.forEach((p, i) => {
    const j = (i + 1) % a.length, q = a[j], s = b[i], t = b[j];
    for (const [v, z, g] of [[p, za, ga], [q, za, ga], [t, zb, gb], [p, za, ga], [t, zb, gb], [s, zb, gb]]) { P.push(v[0], v[1], z); C.push(g, g, g); }
  });
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), own = [], z = D.dialZ, t0 = performance.now(); group.name = 'dial';
  const map = canvasTexture(paint(4096, false), M), surface = canvasTexture(paint(2048, true), M, { srgb: false }), painted = performance.now() - t0;
  own.push(map, surface);

  const plate = new THREE.MeshPhysicalMaterial({ map, roughnessMap: surface, metalnessMap: surface, metalness: 1, roughness: 0.62, envMap: F.broad, envMapIntensity: 1 });
  plate.userData.sparkle = { room: 'soft', strength: 0.9 };
  drawnLight(plate, 'plate', PLATE, { shop: 0.95, wrist: 0.95, pars: 'varying vec3 vDialX, vDialY;\n', vertexPars: 'varying vec3 vDialX, vDialY;\n', vertex: 'vDialX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vDialY = normalMatrix * vec3( 0.0, 1.0, 0.0 );' });
  own.push(plate);
  const holes = CUT.hours.map(a => hole(a));
  const face = planarUV(raised([{ outer: circle(PLATE_R, 240), holes: holes.map(h => h.slice().reverse()) }], 0, 0), HALF);
  face.translate(0, 0, z);
  group.add(part(face, plate, 'dial plate'));

  // the cut edges, and the plate of lume below, darker under the edges as on every picture
  const wall = [], tone = [], below = [], shade = [];
  holes.forEach((h, i) => {
    const out = hole(CUT.hours[i], 0.12), mid = hole(CUT.hours[i], -0.05), inn = hole(CUT.hours[i], -0.2), c = [h.reduce((s, p) => s + p[0], 0) / h.length, h.reduce((s, p) => s + p[1], 0) / h.length];
    band(h, z, 1, h, D.plateZ - 0.02, 0.35, wall, tone);
    band(out, D.plateZ, 0.25, mid, D.plateZ, 0.5, below, shade); band(mid, D.plateZ, 0.5, inn, D.plateZ, 1, below, shade);
    band(inn, D.plateZ, 1, inn.map(() => c), D.plateZ, 1, below, shade);
  });
  // the plate again a little lower, out of sight: turned both ways, it throws the plate's shadow on the lume, which the lit side of
  // a plain sheet does not
  const card = raised([{ outer: circle(PLATE_R - 0.2, 60), holes: holes.map(h => h.slice().reverse()) }], 0, 0).attributes.position.array;
  for (let i = 0; i < card.length; i += 3) { wall.push(card[i], card[i + 1], z - 0.07); tone.push(0.1, 0.1, 0.1); }
  const uv = (P) => { const U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i] / 2, P[i + 1] / 2); return U; };
  const edge = new THREE.MeshStandardMaterial({ color: '#0d2438', metalness: 0.4, roughness: 0.5, vertexColors: true, side: THREE.DoubleSide }); own.push(edge);
  group.add(part(buffer(wall, null, uv(wall), tone), edge, 'dial cut edges'));
  const lume = grained(F.lume, M, PAINT.pad), deep = lume.clone(); deep.vertexColors = true; own.push(lume, deep);
  group.add(part(buffer(below, null, uv(below), shade), deep, 'lume plate', { cast: false }));

  // each round print has a rim that stands up a little, and the pad on it
  const rims = [], pads = [];
  for (const h of DOTS.hours) {
    const [x, y] = polar(DOTS.r, h * 30), put = (runs, segs) => lathe(runs, { segs }).translate(x, y, z);
    rims.push(put([[[DOTS.rim, -0.01], [DOTS.rim - 0.012, 0.02], [DOTS.rim - 0.05, 0.032], [DOTS.pad - 0.03, 0.032]]], 48));
    pads.push(grainUV(put([[[DOTS.pad, 0.02], [DOTS.pad - 0.004, 0.075], [DOTS.pad - 0.03, 0.102], [DOTS.pad - 0.085, 0.112], [DOTS.pad * 0.5, 0.128], [0, 0.133]]], 40)));
  }
  const gilt = new THREE.MeshPhysicalMaterial({ color: PAINT.rim, metalness: 0.4, roughness: 0.42, envMap: F.broad, envMapIntensity: 0.9 });
  gilt.userData.sparkle = { room: 'soft', strength: 0.9 }; own.push(gilt);
  group.add(part(merge(alike(rims)), gilt, 'gilt rims', { cast: false }));

  // the 12: a pale edge, and the cream standing a hair above it
  const shape = (grow) => traced((x) => twelve(x, grow), 1.7, 220);
  const pale = grained(F.lumeBezel, M, PAINT.edge, 9, 0.03), cream = grained(F.lume, M, PAINT.twelve, 13); own.push(pale, cream);
  const rim12 = raised(shape(0), -0.01, 0.045), core12 = raised(shape(-0.05), 0.03, 0.062);
  for (const g of [rim12, core12]) g.translate(0, TWELVE_Y, z);
  group.add(part(rim12, pale, 'twelve edge', { cast: false }), part(core12, cream, 'twelve', { cast: false }), part(merge(pads), lume, 'dial lume', { cast: false }));

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.dial = { triangles, calls: group.children.length, paintMs: Math.round(painted) };
  if (triangles > 40000) report.warnings.push(`dial: ${triangles} triangles`);
  if (core12.attributes.position.count < 300) report.warnings.push('dial: the 12 did not reach its canvas');
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
