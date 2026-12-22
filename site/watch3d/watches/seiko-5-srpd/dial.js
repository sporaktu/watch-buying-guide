// The dial of the SRPD51: sunray plate, sloped chapter ring with the minute marks, the dark polished wall above it, the
// applied plots, SEIKO and the 5, the printed script and fine print, and the day and date wheels in their window.
//
// The sunray's thin rays are painted; its bright fan and dark wedges are worked out from the brushing, the eye and a lamp
// (sunray() and the anisotropy map), so the fan travels round the dial as the watch turns. Plate, chapter ring and wall share one picture
// laid on them from straight above. Every colour comes from look (models.js) or the finishes (finish.js).
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, planarUV, rng, TAU, DEG } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { smooth, stroke, outline, area, circle } from './dial-shapes.js';
import { SEIKO, FIVE, AUTOMATIC, FOOT, DAYS, POINTED, letter, dayWord, dateFigures } from './letters.js';

const HALF = 15.3;                 // the picture reaches this far from the middle, mm
const LARGE = 4096, SMALL = 2048;  // the colours' canvas; the surface's and the brushing's. Smaller where the renderer says so (phones)
const FOOT_R = 13.6;               // NOT IN DIMS: the fine print's feet; 13.62 against the minute marks' inner ends at 13.96, TBWS Photo5 straightened
const LOGO_TOP = D.dialZ + 0.25, FIVE_TOP = D.dialZ + 0.14;   // [E] the 5 shows no side wall where SEIKO does (Worn & Wound 20)
const INK = 0x000000;              // the wheels' print is full black, darker than COL.ink
const WALL_R = 15.2;               // the wall's top edge, at seatZ
const FRAME = 0.28;                // NOT IN DIMS: the window's sloped edge, 0.25 to 0.3 wide (maker's front, x 12.12 to 12.4)
const SPLIT = 8.95;                // NOT IN DIMS (winSplit 9.3): the seam lies at 0.55 to 0.56 of the window's width in Worn & Wound 14 and 8 and in TBWS Photo5
const DAY_X = 6.95, DATE_X = 10.53, WHEEL_Y = -0.03;          // NOT IN DIMS: middles of the day and the date (MON and 6 in the maker's front, SUN 23 in TBWS Photo5)
const SUNRAY = { anisotropy: 0.88, rays: 42000, bump: 0.03, lean: [[1440, 3], [2880, 5]] };   // lean: [rays round the dial, degrees]
// The sunray's fan: the plate's colour in it and in the wedges, between dialLit (0) and dialDark (1), under the light of the
// studio from the front; how wide it is; and where the lamp stands that makes it (from the front the fan runs from 12 to 6).
const FAN = { lit: 0.52, wedge: 0.95, width: 0.19, lamp: [0.7, 0.03, 0.7] };
const MARKS = 0.62;                // the chapter ring's slope lifts its marks by about half
const BUDGET = { triangles: 120000, calls: 16 };

const css = (hex) => `#${new THREE.Color(hex).getHexString()}`;
const dim = (hex, gain) => new THREE.Color(hex).multiplyScalar(gain).getHex();
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// ------------------------------------------------------------------------------------------------ the markers' outlines
const arcPts = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const T0 = D.capsuleTail, TAIL = 0.25;
// all three stand upright, 12 o'clock up; [steel, lume]
const TRIANGLE = [
  [[-TAIL, 7.1, 0.24], [TAIL, 7.1, 0.24], [0.27, 8.5, 0.35], [2.42, 12.45, 0.12], [2.12, 13.05, 0.12], [-2.12, 13.05, 0.12], [-2.42, 12.45, 0.12], [-0.27, 8.5, 0.35]],
  [[0, 8.8, 0.06], [2.08, 12.45, 0.06], [1.8, 12.75, 0.06], [-1.8, 12.75, 0.06], [-2.08, 12.45, 0.06]],
];
const R = D.capsuleHalf, C0 = D.capsuleR0 + R, C1 = D.capsuleR1 - R, r = 0.95;
const BAR = [
  [[-TAIL, T0, 0.24], [TAIL, T0, 0.24], [TAIL, C0 - 1.235, 0.1], ...arcPts(0, C0, R, -72, 0, 14), ...arcPts(0, C1, R, 0, 180, 34), ...arcPts(0, C0, R, 180, 252, 14), [-TAIL, C0 - 1.235, 0.1]],
  [...arcPts(0, 9.15 + r, r, 180, 360, 32), ...arcPts(0, 13.15 - r, r, 0, 180, 32)],
];
const turned = (loop, hour) => { const a = -hour * 30 * DEG, c = Math.cos(a), s = Math.sin(a); return loop.map(([x, y, ...q]) => [x * c - y * s, x * s + y * c, ...q]); };
const PLOTS = [1, 2, 4, 5, 7, 8, 10, 11].map((h) => [D.plotR * Math.sin(h * 30 * DEG), D.plotR * Math.cos(h * 30 * DEG)]);
const SHAPED = [[TRIANGLE, 0], [BAR, 6], [BAR, 9]].map(([[steel, lume], h]) => [turned(steel, h), turned(lume, h)]);

// --------------------------------------------------------------------------------------------------- outlines into metal
/**
 * A surface that follows an outline: profile lists [d, z] from the outside in (d: how far in from the outline). Normals
 * are the profile's own, so it is round where the profile is; a point given twice makes an edge, and [d, z, out, up] names
 * its normal itself.
 */
function sweep(out, profile) {
  const P = [], N = [], I = [], rows = profile.length, n = out.at(0).P.length, seg = [];
  for (let k = 0; k < rows - 1; k++) { const dd = profile[k + 1][0] - profile[k][0], dz = profile[k + 1][1] - profile[k][1], l = Math.hypot(dd, dz); seg.push(l < 1e-9 ? null : [dz / l, dd / l]); }   // [outward, up]
  profile.forEach(([d, z, no, nu], k) => {
    const a = seg[k - 1] || seg[k], b = seg[k] || seg[k - 1], l = Math.hypot(a[0] + b[0], a[1] + b[1]), o = no ?? (a[0] + b[0]) / l, u = nu ?? (a[1] + b[1]) / l, ring = out.at(d);
    ring.P.forEach((p, i) => { P.push(p[0], p[1], z); N.push(ring.N[i][0] * o, ring.N[i][1] * o, u); });
  });
  for (let k = 0; k < rows - 1; k++) if (seg[k]) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j, c = a + n, e = b + n; I.push(a, b, e, a, e, c); }
  return geometry(P, N, I);
}
/** The face inside an outline (less its holes) at height z. crown [x, y, over x, over y]: its normals lean away from that
 *  middle by so much a mm, as on a face polished very slightly round. */
function face(outer, holes, d, z, dHoles = d, crown = [0, 0, 0, 0]) {
  const rings = [outer.at(d), ...holes.map((o) => o.at(dHoles))], v2 = (q) => q.P.map((p) => new THREE.Vector2(p[0], p[1])), P = [], N = [], I = [];
  for (const q of rings) for (const p of q.P) { const nx = (p[0] - crown[0]) * crown[2], ny = (p[1] - crown[1]) * crown[3], l = Math.hypot(nx, ny, 1); P.push(p[0], p[1], z); N.push(nx / l, ny / l, 1 / l); }
  for (const t of THREE.ShapeUtils.triangulateShape(v2(rings[0]), rings.slice(1).map(v2))) I.push(...t);
  return geometry(P, N, I);
}
function geometry(P, N, I) {
  const g = new THREE.BufferGeometry();
  // every triangle is wound to agree with its normals
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.setIndex(I);
  return planarUV(g, HALF);
}
const roll = (d, z, w, h, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [d + w * (1 - Math.cos(a)), z - h + h * Math.sin(a), Math.cos(a), Math.sin(a)]; });

const Z0 = D.dialZ - 0.05, TOP = D.markerTop, LUME0 = TOP - 0.17, RIM = [0.17, 0.12], THIN = [0.11, 0.08];   // how wide a rim's edges are rolled, outside and in; THIN for the bars, whose rim is 0.2 wide at the outer end
/** The steel of one marker: a wall, a rounded band and a slope down to the lume. */
function rim(steel, lume, edge = RIM) {
  const out = outline(steel), hole = outline([...lume].reverse().map((p) => [...p]));
  return [sweep(out, [[0, Z0], ...roll(0, TOP, edge[0], 0.12, 6)]), face(out, [hole], edge[0], TOP, edge[1]),
    sweep(hole, [[-0.02, LUME0], [0.02, TOP - 0.09], ...roll(0.02, TOP, edge[1] - 0.02, 0.08, 5).slice(1)])];
}
/** The lume of one marker: domed over the first `soft` mm from its edge. */
function dome(lume, soft) {
  const out = outline(lume), rise = TOP + 0.1 - LUME0, n = 9, profile = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [soft * t * t, LUME0 + rise * (1 - (1 - t * t) ** 2.6)]; });
  return [sweep(out, profile), face(out, [], soft, TOP + 0.1)];
}
/** A flat-topped piece with rounded edges, cut to one outline and its counters. */
function plate(loops, top, w, crown) {
  const [out, ...holes] = loops.map((l) => outline(smooth(l)));
  return [...[out, ...holes].map((o) => sweep(o, [[0, Z0], ...roll(0, top, w, w)])), face(out, holes, w, top, w, crown)];
}

// ----------------------------------------------------------------------------------------------------------- the pictures
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}
function texture(c, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}
function trace(x, pts) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
function lines(x, path, width, pointed) {
  x.lineWidth = width; x.lineCap = 'butt'; x.lineJoin = pointed ? 'round' : 'miter'; x.miterLimit = 3;
  x.stroke(new Path2D(path));
}
/** Everything printed on the plate: the script and the fine print. */
function print(x, ink) {
  x.fillStyle = x.strokeStyle = ink;
  // each piece is one path with its own hole, so where two overlap nothing is cut out
  for (const s of AUTOMATIC) {
    if (s.pen) { trace(x, stroke(s.pen)); x.fill(); continue; }
    x.beginPath();
    for (const l of [s.loop, s.hole]) if (l) { smooth(l).forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
    x.fill('evenodd');
  }
  for (const word of FOOT) for (const [c, a, b] of word.at) {
    const w = (a - b) * DEG * FOOT_R;
    x.save(); x.rotate((180 - (a + b) / 2) * DEG); x.translate(-w / 2, -FOOT_R);
    lines(x, letter(c, 0, w, word.cap, word.line), word.line, POINTED.includes(c));
    x.restore();
  }
}
const mark = (x, k) => { const w = k % 5 ? 0.22 : 0.5; x.save(); x.rotate(-k * 6 * DEG); x.fillRect(-w / 2, D.markR0, w, D.markR1 - D.markR0); x.restore(); };
const disc = (x, r0) => { x.beginPath(); x.arc(0, 0, r0, 0, TAU); x.fill(); };

/** The one painter, run twice: the colours, and the surface (red: height, green: roughness, blue: metal). */
function paint(size, look, surface) {
  const { c, x } = canvas(size, size), k = size / (2 * HALF), R0 = rng(5151);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  x.fillStyle = surface ? 'rgb(128,255,255)' : css(look.wall); x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  if (!surface) { x.fillStyle = css(dim(look.chapter, 0.8)); disc(x, D.chapterR + 0.02); x.fillStyle = css(mix(look.dialLit, look.dialDark, FAN.lit)); disc(x, D.dialR + 0.02); }
  // the rays: thousands of hair-thin lines from the middle out, some lighter and some darker than the plate
  const tones = surface ? ['rgb(255,255,255)', 'rgb(0,255,255)'] : [css(dim(look.dialLit, 1.3)), css(dim(look.dialDark, 0.7))];
  for (let i = 0; i < SUNRAY.rays; i++) {
    const a = R0() * TAU, r0 = 0.6 + 11 * R0() ** 1.6, r1 = Math.min(D.dialR, r0 + 1.5 + 9 * R0()), t = R0();
    x.globalAlpha = (0.03 + 0.09 * R0()) * 0.55; x.lineWidth = 0.008 + 0.012 * R0(); x.strokeStyle = tones[t < 0.5 ? 0 : 1];
    x.beginPath(); x.moveTo(r0 * Math.cos(a), r0 * Math.sin(a)); x.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)); x.stroke();
  }
  x.globalAlpha = 1;
  if (!surface) {
    // contact shadows of the applied pieces, falling a little toward 6; shadowBlur and shadowOffset are in pixels
    x.save(); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 0.2 * k; x.shadowOffsetY = 0.05 * k; x.fillStyle = css(look.dialDark);
    const pieces = [...PLOTS.map(([px, py]) => circle(px, py, D.plotOuter - 0.06)), ...SHAPED.map(([s]) => outline(s).at(0.06).P)];
    for (const p of pieces) { trace(x, p); x.fill(); }
    x.shadowBlur = 0.12 * k; x.shadowOffsetY = 0.035 * k;
    for (const loops of [SEIKO, FIVE]) { x.beginPath(); for (const l of loops) { outline(smooth(l)).at(0.03).P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } x.fill('evenodd'); }
    x.restore();
    // under the plots, where only the wall's mirror sees it: the plots themselves
    x.fillStyle = css(look.rim); for (const p of pieces) { trace(x, p); x.fill(); }
    x.fillStyle = css(COL.lumeDay); for (const [px, py] of PLOTS) { trace(x, circle(px, py, D.plotLume)); x.fill(); }
    for (const [, l] of SHAPED) { trace(x, outline(l).at(0.03).P); x.fill(); }
  }
  // ink: a hair proud of the dial, matt and no metal
  x.fillStyle = surface ? 'rgb(150,255,0)' : css(dim(look.minute, MARKS)); for (let m = 0; m < 60; m++) mark(x, m);
  print(x, surface ? 'rgb(150,255,0)' : css(look.print));
  return { c, x, k };
}

/** Which way the brushing runs at every point of the plate: along the rays, each leaning a little its own way. */
function rayMap(n, aniso) {
  const data = new Uint8Array(n * n * 4), R0 = rng(77), rings = SUNRAY.lean.map(([m, deg]) => [m, Array.from({ length: m }, () => (R0() + R0() - 1) * deg * DEG)]);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    let a = Math.atan2(j + 0.5 - n / 2, i + 0.5 - n / 2), lean = 0;
    for (const [m, l] of rings) { const u = (a / TAU + 0.5) * m, f = Math.floor(u), t = u - f; lean += l[f % m] * (1 - t) + l[(f + 1) % m] * t; }
    a += lean;
    data[o] = 127.5 - 127.5 * Math.sin(a); data[o + 1] = 127.5 + 127.5 * Math.cos(a); data[o + 2] = 255; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

// What the shaders below share: where a point lies on the dial and where the eye is, in the dial's own millimetres.
const PLACES = ['varying vec3 vAt; varying vec3 vEye; varying vec3 vFace; varying vec3 vUp; varying vec3 vLamp;',
  `vAt = position; vFace = normal; vUp = normalMatrix * vec3( 0.0, 0.0, 1.0 ); vEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz;
  vLamp = normalize( transpose( mat3( modelMatrix ) ) * vec3( ${FAN.lamp.join(', ')} ) );`];
/**
 * Adds to a finish's shader. Every one of the dial's dark colours needs the last line: the stage's tone curve (neutral) takes
 * most of a dark colour's lowest channel away, which turns this blue into a pure one. It is given back beforehand.
 */
function shaded(m, key, uniforms = {}, head = '', parts = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PLACES[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACES[1]}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${PLACES[0]}\n${head}`);
    for (const [after, code] of Object.entries(parts)) f = f.replace(`#include <${after}>`, `#include <${after}>\n{\n${code}\n}`);
    s.fragmentShader = f.replace('#include <opaque_fragment>', `{
      float least = max( min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) ), 0.0 );
      outgoingLight += least < 0.04 ? sqrt( least / 6.25 ) - least : 0.04;
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `srpd-dial-${key}`;
  return m;
}

// The finish's own sheen is white where the dial is seen at a slant, and lies on a dark colour as a grey veil: it takes the
// hue of what is painted there. On white print it stays white.
const NO_VEIL = `
    vec3 hue = diffuseColor.rgb / max( max( diffuseColor.r, diffuseColor.g ), max( diffuseColor.b, 0.001 ) );
    vec3 a = reflectedLight.indirectSpecular, b = reflectedLight.directSpecular;
    reflectedLight.indirectSpecular = mix( a, hue * max( a.r, max( a.g, a.b ) ), 0.8 );
    reflectedLight.directSpecular = mix( b, hue * max( b.r, max( b.g, b.b ) ), 0.8 );`;

/**
 * The plate. Brushed from the middle out, a ray is bright where it lies square to the line half-way between eye and lamp;
 * away from that it falls off to the wedges' colour. So the fan turns with the watch. Tipped, the studio's own reflections
 * make most of the fan, and the wedges are less deep. What is printed stays as it is.
 */
function sunray(F, look, maps) {
  const lit = new THREE.Color(mix(look.dialLit, look.dialDark, FAN.lit)), dark = new THREE.Color(mix(look.dialLit, look.dialDark, FAN.wedge));
  const m = Object.assign(F.dial.clone(), maps, { bumpScale: SUNRAY.bump, anisotropy: SUNRAY.anisotropy });
  return shaded(m, 'sunray', { uWedge: { value: new THREE.Vector3(dark.r / lit.r, dark.g / lit.g, dark.b / lit.b) } }, 'uniform vec3 uWedge;', { color_fragment: `
    vec3 half3 = normalize( vLamp + normalize( vEye - vAt ) );
    float lean = length( half3.xy ), across = abs( dot( normalize( vAt.xy + 1e-5 ), half3.xy / max( lean, 1e-4 ) ) );
    float off = across * ( 0.4 * lean + 0.23 * smoothstep( 0.0, 0.25, lean ) ) / ${FAN.width.toFixed(3)};
    float tipped = 0.65 * smoothstep( 0.12, 0.5, length( normalize( vEye ).xy ) );
    float ink = 1.0 - texture2D( metalnessMap, vMetalnessMapUv ).b;
    diffuseColor.rgb *= mix( uWedge, vec3( 1.0 ), max( mix( exp( - pow( off, 2.4 ) ), 1.0, tipped ), ink ) );`, lights_fragment_end: NO_VEIL });
}

/**
 * The wall is polished, but the studio's reflections know nothing of the dial and would leave it white where it is seen at
 * a flat angle. So each point of it follows its own mirror line down to the plate and shows what is painted there, under
 * the light that falls on the dial: the marks and half plots slide along it as the watch turns.
 */
function mirrorWall(F, look, plan) {
  const m = F.wall.clone();
  m.color.setHex(look.wall);
  return shaded(m, 'wall', { uPlan: { value: plan } }, 'uniform sampler2D uPlan;', { lights_fragment_end: `
    vec3 ray = reflect( normalize( vAt - vEye ), normalize( vFace ) );
    vec2 hit = vAt.xy + ray.xy * ( vAt.z - ${(D.dialZ + 0.15).toFixed(3)} ) / max( - ray.z, 0.05 );
    vec3 there = texture2D( uPlan, 0.5 + hit / ${(2 * HALF).toFixed(3)} ).rgb;
    float lit = 1.0;
    #ifdef USE_ENVMAP
      lit = dot( getIBLIrradiance( normalize( vUp ) ), vec3( 0.3333 ) ) * RECIPROCAL_PI;
    #endif
    float seen = smoothstep( 0.03, 0.2, - ray.z );
    // a lamp's glint takes the wall's colour too (at a flat angle it would be grey), and is never brighter than the light on
    // the dial allows: by night that is next to nothing, so the wall does not shine then
    vec3 hue = diffuseColor.rgb / max( max( diffuseColor.r, diffuseColor.g ), max( diffuseColor.b, 0.001 ) );
    reflectedLight.directSpecular = min( reflectedLight.directSpecular * mix( vec3( 1.0 ), 0.16 * hue, seen ), 0.5 * lit * hue );
    reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, ( there * 0.3 + 0.55 * diffuseColor.rgb ) * lit + 0.12 * hue * reflectedLight.indirectSpecular, seen );` });
}

// -------------------------------------------------------------------------------------------------------------- the part
export function buildDial({ M, F, renderer, report = {}, look }) {
  const group = new THREE.Group(), own = [], keep = (o) => { own.push(o); return o; }, warnings = report.warnings || (report.warnings = []), warn = (t) => warnings.push(`dial: ${t}`);
  const add = (geo, mat, name, cast = false) => { const m = new THREE.Mesh(geo, mat); m.name = `dial ${name}`; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const size = Math.min(LARGE, renderer.capabilities.maxTextureSize), small = Math.min(SMALL, size);
  const colour = paint(size, look, false), surface = paint(small, look, true);
  const map = keep(texture(colour.c, M.maxAniso)), surf = keep(texture(surface.c, M.maxAniso, false)), rays = keep(rayMap(small, M.maxAniso));

  // plate, with the window cut out
  const x0 = D.winX0 - FRAME, x1 = D.winX1 + FRAME, y1 = D.winH / 2 + FRAME, s = new THREE.Shape(), h = new THREE.Path();
  s.absarc(0, 0, D.dialR + 0.1, 0, TAU);
  h.moveTo(x0, -y1); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, -y1); h.closePath(); s.holes.push(h);
  const sun = keep(sunray(F, look, { map, roughnessMap: surf, metalnessMap: surf, bumpMap: surf, anisotropyMap: rays }));
  const g = new THREE.ShapeGeometry(s, 96); g.translate(0, 0, D.dialZ);
  add(planarUV(g, HALF), sun, 'plate');
  // the window's edge slopes down to the wheels and ends in a short lip below them
  const bare = keep(shaded(F.dial.clone(), 'plain', {}, '', { lights_fragment_end: NO_VEIL })); bare.color.setHex(mix(look.dialLit, look.dialDark, 0.75));
  const inner = outline([[D.winX0, D.winH / 2, 0], [D.winX1, D.winH / 2, 0], [D.winX1, -D.winH / 2, 0], [D.winX0, -D.winH / 2, 0]]);
  const lip = D.wheelZ + 0.06;
  add(sweep(inner, [[-0.06, D.wheelZ - 0.1], [0, D.wheelZ - 0.1], [0, lip], [0, lip], [FRAME - 0.05, D.dialZ - 0.05], [FRAME - 0.02, D.dialZ - 0.03], [FRAME + 0.04, D.dialZ - 0.02]]), bare, 'window edge');

  // chapter ring and wall
  const ring = keep(shaded(F.chapter.clone(), 'plain', {}, '', { lights_fragment_end: NO_VEIL })); ring.map = map;
  const slope = (D.chapterZ1 - D.chapterZ0) / (D.chapterR - D.dialR), at = (q) => D.chapterZ0 + slope * (q - D.dialR);
  add(planarUV(lathe([[[D.chapterR + 0.02, D.chapterZ1 + 0.015], [14.4, at(14.4)], [D.dialR + 0.12, at(D.dialR + 0.12)], [D.dialR + 0.05, at(D.dialR + 0.03)], [D.dialR + 0.01, D.chapterZ0 - 0.02], [D.dialR, D.chapterZ0 - 0.06], [D.dialR, Z0]]], { segs: 180 }), HALF), ring, 'chapter ring');
  add(planarUV(lathe([[[WALL_R + 0.12, D.seatZ], [WALL_R, D.seatZ]], [[WALL_R, D.seatZ], [(WALL_R + D.chapterR) / 2, (D.seatZ + D.chapterZ1) / 2], [D.chapterR, D.chapterZ1 - 0.03]]], { segs: 180 }), HALF), keep(mirrorWall(F, look, map)), 'wall');

  // applied markers
  const steel = [], lume = [];
  let lumes = 0;
  for (const [px, py] of PLOTS) { steel.push(...rim(circle(px, py, D.plotOuter), circle(px, py, D.plotLume))); lume.push(...dome(circle(px, py, D.plotLume), 0.8)); lumes++; }
  SHAPED.forEach(([st, lu], i) => { steel.push(...rim(st, lu, THIN)); lume.push(...dome(lu, i ? 0.7 : 0.3)); lumes++; });
  add(merge(steel), F.applied, 'markers', true);
  add(merge(lume), F.lume, 'lume');
  add(merge([...plate(SEIKO, LOGO_TOP, 0.05, [0.09, 5.35, 0.03, 0.12]), ...plate(FIVE, FIVE_TOP, 0.03, [0.07, 3.3, 0.05, 0.08])]), F.logo, 'SEIKO and 5', true);

  // day and date wheels
  const W0 = D.winX0 - 0.2, W1 = D.winX1 + 0.2, WH = D.winH / 2 + 0.2, wk = 170, wheel = canvas((W1 - W0) * wk, 2 * WH * wk), wheelMap = keep(texture(wheel.c, M.maxAniso));
  const white = keep(F.wheel.clone()); white.map = wheelMap;
  const wg = new THREE.PlaneGeometry(W1 - W0, 2 * WH); wg.translate((W0 + W1) / 2, 0, D.wheelZ);
  add(wg, white, 'wheels');
  let shown = '';
  const turnWheels = (date) => {
    const day = date.getDay(), n = date.getDate(), text = `${DAYS[day]} ${n}`;
    if (text === shown) return;
    shown = report.date = text;
    const x = wheel.x, wx = wheel.c.width / (W1 - W0);
    x.setTransform(wx, 0, 0, -wx, -W0 * wx, wheel.c.height / 2);
    x.fillStyle = css(COL.wheel); x.fillRect(W0, -WH, W1 - W0, 2 * WH);
    for (const [row, at, ink] of [[dayWord(day), DAY_X, day === 0 ? COL.sunday : day === 6 ? COL.saturday : INK], [dateFigures(n), DATE_X, INK]]) {
      x.save(); x.translate(at, WHEEL_Y - row.cap / 2); x.strokeStyle = css(ink);
      for (const [p, pointed] of row.paths) lines(x, p, row.line, pointed);
      x.restore();
    }
    x.strokeStyle = css(INK); x.globalAlpha = 0.75; x.lineWidth = 0.035; x.beginPath(); x.arc(0, 0, SPLIT, -0.3, 0.3); x.stroke();      // the seam is a piece of the day wheel's edge
    x.globalAlpha = 1;
    // the dial's edge shades the wheels, most along the top
    for (const [ax, ay, bx, by, dark] of [[0, D.winH / 2, 0, D.winH / 2 - 0.35, 0.34], [0, -D.winH / 2, 0, -D.winH / 2 + 0.15, 0.14], [D.winX0, 0, D.winX0 + 0.25, 0, 0.24], [D.winX1, 0, D.winX1 - 0.2, 0, 0.18]]) {
      const shade = x.createLinearGradient(ax, ay, bx, by); shade.addColorStop(0, `rgba(0,0,0,${dark})`); shade.addColorStop(0.4, `rgba(0,0,0,${dark * 0.35})`); shade.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = shade; x.fillRect(W0, -WH, W1 - W0, 2 * WH);
    }
    wheelMap.needsUpdate = true;
  };
  turnWheels(new Date());

  // checks
  const box = (loops) => { const p = loops.flatMap((l) => outline(smooth(l)).at(0).P); return [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]; };
  const near = (a, b, e, name) => { if (a.some((v, i) => Math.abs(v - b[i]) > e)) warn(`${name} spans ${a.map((v) => v.toFixed(2))}, not ${b}`); };
  near(box(SEIKO), [-3.4, 3.6, 4.7, 5.95], 0.08, 'SEIKO'); near(box(FIVE), [-1.72, 1.93, 2.5, 4.05], 0.08, 'the 5');
  const script = AUTOMATIC.flatMap((q) => (q.pen ? stroke(q.pen) : smooth(q.loop))).map((p) => p[0]), wide = Math.max(...script) - Math.min(...script);
  if (Math.abs(wide - 7.6) > 0.1) warn(`Automatic is ${wide.toFixed(2)} wide, not 7.6`);
  if (lumes !== 11) warn(`${lumes} lume plots, not 11`);
  const pixel = (mx, my) => { const d = colour.x.getImageData(Math.round(size / 2 + mx * colour.k), Math.round(size / 2 - my * colour.k), 1, 1).data; return new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); };
  const far = (a, hex) => { const b = new THREE.Color(hex); return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b); };
  let marks = 0;
  for (let m = 0; m < 60; m++) { const a = m * 6 * DEG, q = (D.markR0 + D.markR1) / 2; if (far(pixel(q * Math.sin(a), q * Math.cos(a)), dim(look.minute, MARKS)) < 0.06) marks++; }
  if (marks !== 60) warn(`${marks} minute marks, not 60`);
  if (far(pixel(-2.45, -5.7), look.print) > 0.06 || far(pixel(2.45, -5.7), look.print) < 0.06 || !map.flipY) warn('the print is mirrored or missing');
  for (let d = 0; d < 7; d++) if (DAY_X + dayWord(d).width / 2 > SPLIT - 0.1 || DAY_X - dayWord(d).width / 2 < D.winX0 + 0.1) warn(`${DAYS[d]} does not fit its side of the window`);
  for (let d = 1; d < 32; d++) if (DATE_X - dateFigures(d).width / 2 < SPLIT + 0.1 || DATE_X + dateFigures(d).width / 2 > D.winX1 - 0.1) warn(`the date ${d} does not fit its side of the window`);
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) { triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; for (const a of ['position', 'normal', 'uv']) if (!o.geometry.attributes[a]) warn(`${o.name} has no ${a}`); } });
  if (triangles > BUDGET.triangles || group.children.length > BUDGET.calls) warn(`${triangles} triangles in ${group.children.length} draw calls, over the budget`);
  report.dial = { triangles, calls: group.children.length };

  return { group, tick: turnWheels, dispose: () => { for (const o of own) o.dispose(); } };
}
