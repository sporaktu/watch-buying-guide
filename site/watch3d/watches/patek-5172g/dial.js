// The 5172G's two dials, painted by one program: varnished navy with white print (5172G-001) and rose-gilt opaline with black print (5172G-010), two sunk
// sub-dials, and the applied white gold numerals with their luminous paste. Outlines and places of every figure are in numerals.js; what the two versions
// have that differs comes in `look` (faces.js) and in FACE below.
//
// The print is drawn flat in millimetres by one painter that runs twice: once with colours, once with what the surface is like (red: how high the ink
// stands, green: roughness, blue: metalness). The numerals are solids: a rounded rim swept round the traced edge of the paste.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, flatRing, planarUV, merge, xform, rng } from '../../kit/geo.js';
import { widest } from './finish.js';
import { GLYPHS, loops, SUB_R, SECONDS_R, TACH_R, SWISS_R, NINE, THREE as COUNTER, SECONDS, SWISS, TACH, WORDMARK, SPEEDS, speedAngle, SHAPES, APPLIED, DOTS, edge, roundEdge, offsetEdge, sweep } from './numerals.js';

// NOT IN DIMS: the sub-dials' step, read off the maker's close picture of the 5172G-010 (maker-010-dial-04-3840.jpg, leaning 26.7 degrees by the shape of the
// railway ring): seen in the ring's own plane its outer edge stands 5.52 from the middle on the far side and 5.35 on the near one, so it lies 0.16 higher.
const STEP = { out: 5.45, in: 5.24, deep: 0.16 };
const PITCH = 0.1;                                       // [R] the sub-dials' turned grooves: 0.1005 on both versions' front pictures
const HOLE = { centre: 0.6, small: 0.3 };                // [E] hidden under the hands' bosses
const RIM = { wide: 0.16, under: 0.05, gap: 0.018 };     // [R] the metal round the paste; [E] how far the paste lies under it; the dark line between them
const SURFACE_PX = 2048, TILE = 4;                     // mm across one tile of grain

// What the two finishes are like. lit: the paint against the colour the eye should see, by channel, so that the site's two lights fall either side of the
// maker's picture; paste: the same for the luminous paste; ground, print: [roughness, metalness]; coat: the varnish; grain, groove: slopes; rings: how dark
// a groove's bottom is; relief: the slope at the ink's edge; soft: how far the step's corners are rounded; crown: how round the numerals' rim is, degrees;
// tint, specks: how strong the specks in the paint are, light and dark ones; floor: how much darker the sub-dials are painted; edge: how far the paint goes over to `deep` at the dial's edge.
const FACE = {
  varnish: { lit: [1.3, 1.05, 0.92], paste: [0.76, 0.75, 0.82], ground: [0.46, 0.55], print: [0.5, 0], coat: 0.4, grain: 0.19, groove: 0.035, rings: 0.05, relief: 0.32, soft: 0.05, fan: 0, crown: 9, rim: 0.2, tint: 0.05, specks: ['#dfe8ff', '#000000'], floor: 0.94, edge: 0.6 },
  opaline: { lit: [1, 1.03, 1.05], paste: [0.93, 0.93, 0.95], ground: [0.52, 0.55], print: [0.55, 0], coat: 0, grain: 0.06, groove: 0.3, rings: 0.3, relief: 0.12, soft: 0.015, fan: 0.55, crown: 24, rim: 0.26, tint: 0.13, specks: ['#fff0dc', '#7a3c1c'], floor: 1, edge: 0.15 },
};

const rgb = (hex) => { const c = parseInt(hex.slice(1), 16); return [c >> 16, c >> 8 & 255, c & 255]; };
const polar = (r, deg) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];

// ------------------------------------------------------------------------------------------------ print

/** Fills a character, its own middle where the canvas's axes now stand. One at a time: the E and V of GENEVE touch, as they do on the watch. */
function glyph(x, name) {
  x.beginPath();
  for (const l of loops(GLYPHS[name])) {
    for (const [k, ...v] of l) { if (k === 'M') x.moveTo(...v); else if (k === 'L') x.lineTo(...v); else if (k === 'Q') x.quadraticCurveTo(...v); else if (k === 'C') x.bezierCurveTo(...v); }
    x.closePath();
  }
  x.fill('evenodd');
}
const place = (x, px, py, deg, fn) => { x.save(); x.translate(px, py); x.rotate(-deg * DEG); fn(); x.restore(); };

/** Everything printed, in the ink the canvas now holds. dots: the version with luminous dots at 4 and 8 has no 20 and 40 there. */
function print(x, D, dots) {
  const ring = (cx, cy, r, w) => { x.beginPath(); x.lineWidth = w; x.arc(cx, cy, r, 0, TAU); x.stroke(); };
  /** Strokes on a circle's radii: list of [degrees, from, to]. */
  const ticks = (cx, cy, w, list, round = false) => {
    x.beginPath(); x.lineWidth = w; x.lineCap = round ? 'round' : 'butt';
    for (const [deg, r0, r1] of list) { const a = polar(r0, deg), b = polar(round ? r1 + w / 2 : r1, deg); x.moveTo(cx + a[0], cy + a[1]); x.lineTo(cx + b[0], cy + b[1]); }
    x.stroke();
  };
  // the tachymeter: units per hour of something timed over a base of 1000
  ring(0, 0, D.tachR, 0.092);
  ticks(0, 0, 0.085, SPEEDS.filter((s) => !s[1]).map(([v]) => [speedAngle(v), D.tachR, 14.995]));
  ticks(0, 0, 0.225, SPEEDS.filter((s) => s[1]).map(([v]) => [speedAngle(v), D.tachR, 14.995]));
  // the seconds in fifths; the strokes give way to the sub-dials and to SWISS MADE
  ring(0, 0, D.trackR, 0.098);
  const fifths = [], seconds = [], fives = [], shortened = { 16: 13.745, 17: 13.855, 18: 13.745, 42: 13.745, 43: 13.855, 44: 13.745 };
  for (let i = 0; i < 300; i++) {
    const s = i / 5, deg = i * 1.2;
    if (i % 25 === 0) fives.push([deg, D.trackR, 14.23]);
    else if (i % 5 || [28, 29, 31, 32].includes(s)) fifths.push([deg, D.trackR, 14.235]);
    else seconds.push([deg, D.trackR, shortened[s] || 13.636]);
  }
  ticks(0, 0, 0.09, fifths, true); ticks(0, 0, 0.105, seconds, true); ticks(0, 0, 0.23, fives);
  // the two railway rings
  for (const [cx, n, bold] of [[-D.subX, 60, 10], [D.subX, 30, 5]]) {
    ring(cx, D.subY, D.subOut - 0.005, 0.095); ring(cx, D.subY, D.subIn - 0.005, 0.1);
    const all = Array.from({ length: n }, (_, i) => [i * 360 / n, D.subIn, D.subOut]);
    ticks(cx, D.subY, 0.1, all.filter((_, i) => i % bold)); ticks(cx, D.subY, 0.25, all.filter((_, i) => i % bold === 0));
    if (n === 60) ticks(cx, D.subY, 0.1, [30, 90, 150, 210, 270, 330].map((a) => [a, D.subIn, 3.595]), true);
  }
  // figures and words
  const strings = (list, cx, cy, r) => { for (const [deg, out, chars] of list) { const [px, py] = polar(r, deg); place(x, cx + px, cy + py, deg + (out ? 180 : 0), () => { for (const [name, a, b] of chars) place(x, a, b, 0, () => glyph(x, name)); }); } };
  const arcs = (list, r) => { for (const [, out, chars] of list) for (const [name, deg] of chars) place(x, ...polar(r, deg), deg + (out ? 180 : 0), () => glyph(x, name)); };
  strings(NINE, -D.subX, D.subY, SUB_R); strings(COUNTER, D.subX, D.subY, SUB_R);
  strings(SECONDS.filter(([deg]) => !(dots && (deg === 120 || deg === 240))), 0, 0, SECONDS_R);
  arcs(TACH, TACH_R); arcs(SWISS, SWISS_R);
  for (const [name, a, b] of WORDMARK) place(x, a, b, 0, () => glyph(x, name));
}

/** A canvas in millimetres, +Y up, drawn in memory: a 4096 canvas drawn on the graphics card can come out blank. */
function softCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}
/** Fine specks to lay over a ground, about 0.03 mm across: light and dark, `strength` 0..1. */
function specks(x, strength, colours, seed) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n;
  const y = c.getContext('2d'), d = y.createImageData(n, n), h = grainHeights(n, seed), [light, dark] = colours.map(rgb);
  for (let i = 0; i < n * n; i++) { const v = h[i]; for (let k = 0; k < 3; k++) d.data[i * 4 + k] = (v > 0 ? light : dark)[k]; d.data[i * 4 + 3] = Math.min(1, Math.abs(v) * 2) * 255 * strength; }
  y.putImageData(d, 0, 0);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(c, 'repeat'); x.fillRect(0, 0, x.canvas.width, x.canvas.height); x.restore();
}

// ------------------------------------------------------------------------------------------------ slopes

const dataTexture = (data, size, aniso) => {
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
};
/** A tile of grain, lumps three or four points across: heights as n x n numbers of either sign, seamless. */
function grainHeights(n, seed) {
  const rand = rng(seed), a = new Float32Array(n * n), b = new Float32Array(n * n), M = n - 1;
  for (let i = 0; i < n * n; i++) a[i] = rand() + rand() - 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = i - 1 & M, r = i + 1 & M, u = (j - 1 & M) * n, d = (j + 1 & M) * n, o = j * n;
    b[o + i] = (4 * a[o + i] + 2 * (a[o + l] + a[o + r] + a[u + i] + a[d + i]) + a[u + l] + a[u + r] + a[d + l] + a[d + r]) / 9;
  }
  return b;
}
const lean = (data, o, sx, sy) => { const l = Math.hypot(1, sx, sy); data[o] = 127.5 - 127.5 * sx / l; data[o + 1] = 127.5 - 127.5 * sy / l; data[o + 2] = 127.5 + 127.5 / l; data[o + 3] = 255; };
/** The plain dial's grain; `strong` is the usual slope. */
function grainMap(h, n, strong, aniso) {
  const data = new Uint8Array(n * n * 4), M = n - 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) lean(data, (j * n + i) * 4, 2 * strong * (h[j * n + (i + 1 & M)] - h[j * n + (i - 1 & M)]), 2 * strong * (h[(j + 1 & M) * n + i] - h[(j - 1 & M) * n + i]));
  return dataTexture(data, n, aniso);
}
/** A sub-dial's floor: turned rings under the same grain. It covers +-FLOOR about the sub-dial and is read by uv1. */
const FLOOR = 5.25;
function floorMap(h, n, strong, groove, aniso) {
  const size = 1024, data = new Uint8Array(size * size * 4), step = 2 * FLOOR / size, M = n - 1, K = TAU / PITCH;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5) * step - FLOOR, y = (j + 0.5) * step - FLOOR, r = Math.hypot(x, y) || 1e-3, s = r < 5.2 ? groove * Math.cos(K * r) : 0, a = i & M, b = j & M;
    lean(data, (j * size + i) * 4, s * x / r + 2 * strong * (h[b * n + (a + 1 & M)] - h[b * n + (a - 1 & M)]), s * y / r + 2 * strong * (h[(b + 1 & M) * n + a] - h[(b - 1 & M) * n + a]));
  }
  const t = dataTexture(data, size, aniso); t.channel = 1;
  return t;
}

// ------------------------------------------------------------------------------------------------ light

const RAY = 'vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );';
/**
 * Adds to a painted material: ink that stands up from its ground, print read a little sharper than usual, and on a turned floor the fan of light that fine
 * rings throw. A ring mirrors the room not from one spot but from an arc across it, so the light of many directions along the radius is gathered.
 */
function dressed(m, { relief, crisp, fan, rings = 0, finish = '', key }) {
  if (rings) finish += `
    float turned = ${(TAU / PITCH * 2 * FLOOR).toFixed(3)} * length( vNormalMapUv - 0.5 ), blurred = fwidth( turned );
    outgoingLight *= 1.0 - bare * ${rings.toFixed(3)} * ( 0.5 - 0.5 * sin( turned ) * ( 1.0 - smoothstep( 1.2, 3.4, blurred ) ) );`;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;')
      .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, -${crisp.toFixed(2)} )`))
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        {
          vec2 e = vec2( ${(1 / SURFACE_PX).toFixed(8)}, 0.0 );
          vec3 rise = normalMatrix * vec3( texture2D( roughnessMap, vRoughnessMapUv + e.xy ).r - texture2D( roughnessMap, vRoughnessMapUv - e.xy ).r, texture2D( roughnessMap, vRoughnessMapUv + e.yx ).r - texture2D( roughnessMap, vRoughnessMapUv - e.yx ).r, 0.0 ) * ${relief.toFixed(3)};
          normal = normalize( mix( normal, nonPerturbedNormal, 0.8 * texture2D( roughnessMap, vRoughnessMapUv ).r ) - rise );   // ink fills the grain
          #ifdef USE_CLEARCOAT
            clearcoatNormal = normalize( clearcoatNormal - rise );
          #endif
        }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        { float dull = 1.0 - 0.65 * texture2D( roughnessMap, vRoughnessMapUv ).r; material.specularF90 *= dull; material.specularColorBlended *= dull; }`)
      .replace('#include <opaque_fragment>', `{ float bare = 1.0 - texture2D( roughnessMap, vRoughnessMapUv ).r; ${finish} }\n#include <opaque_fragment>`);
    if (fan) {
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(RAY, `
        vec3 iblRadiance = vec3( 0.0 );
        {
          vec2 d = vNormalMapUv - 0.5; float far = length( d ); d /= max( far, 1e-4 );
          vec3 across = normalMatrix * vec3( d, 0.0 );
          float sum = 0.0, open = ${fan.toFixed(3)} * smoothstep( 0.0, 0.05, far ) * metalnessFactor;
          for ( int i = -6; i <= 6; i ++ ) {
            float t = float( i ) / 6.0, w = 1.0 / ( 1.0 + 4.0 * t * t );
            iblRadiance += w * getIBLRadiance( geometryViewDir, normalize( geometryNormal + across * t * open ), material.roughness );
            sum += w;
          }
          iblRadiance /= sum;
        }`));
    }
  };
  m.customProgramCacheKey = () => `patek-5172g dial ${key}`;
  return m;
}

/** The varnish stays navy where a bright room lies on it: past a limit it levels off, and its red and green may not catch up with the blue. */
const DEEP = `
    float top = outgoingLight.b, held = top > 0.13 ? 0.13 + 0.13 * ( 1.0 - exp( ( 0.13 - top ) / 0.13 ) ) : top;
    vec3 navy = outgoingLight * ( held / max( top, 1e-4 ) );
    navy.rg = min( navy.rg, navy.b * vec2( 0.46, 0.56 ) );
    outgoingLight = mix( outgoingLight, navy, bare );`;

// ------------------------------------------------------------------------------------------------ shapes

const circle = (r, n, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => new THREE.Vector2(cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)));

/** The step's height under the dial's face at radius r: a slope with both its corners rounded over `soft`. */
function fall(r, soft) {
  const q = (u) => (u < -soft ? 0 : u > soft ? u : (u + soft) ** 2 / (4 * soft));
  return STEP.deep * ((q(r - STEP.in) - q(r - STEP.out)) / (STEP.out - STEP.in) - 1);
}
/** The dial's face with the slopes down to both sub-dials, one sheet. */
function plate(D, soft) {
  const lip = STEP.out + soft + 0.01, foot = STEP.in - soft - 0.01, shape = new THREE.Shape(circle(D.dialR, 256)), list = [], rs = [lip];
  for (const mid of [STEP.out, STEP.in]) for (let i = 4; i >= -4; i--) rs.push(mid + soft * i / 4);
  rs.push(foot);
  shape.holes.push(new THREE.Path(circle(HOLE.centre, 48).reverse()));
  for (const s of [-1, 1]) {
    shape.holes.push(new THREE.Path(circle(lip, 160, s * D.subX, D.subY).reverse()));
    list.push(xform(lathe([rs.map((r) => [r, D.dialTop + fall(r, soft)])], { segs: 160 }), { t: [s * D.subX, D.subY, 0] }));
  }
  return planarUV(merge([xform(new THREE.ShapeGeometry(shape), { t: [0, 0, D.dialTop] }), ...list]), D.dialR);
}
/** Both floors in one: uv reads the dial's print, uv1 the turned rings. */
const floors = (D, soft) => merge([-1, 1].map((s) => {
  const cx = s * D.subX, g = xform(flatRing(HOLE.small, STEP.in - soft - 0.01, D.dialTop - STEP.deep, { segs: 160 }), { t: [cx, D.subY, 0] });
  planarUV(g, FLOOR, cx, D.subY); g.setAttribute('uv1', g.attributes.uv);
  return planarUV(g, D.dialR);
}));
/** Its back, its rim and the walls of its three holes. */
function underside(D) {
  const z1 = D.dialTop, z0 = z1 - D.dialT, wall = (r, top, x = 0, y = 0) => xform(lathe([[[r, top], [r, z0]]], { segs: 48 }), { t: [x, y, 0] });
  return merge([flatRing(0, D.dialR, z0, { segs: 128, down: true }), lathe([[[D.dialR, z0], [D.dialR, z1]]], { segs: 128 }), wall(HOLE.centre, z1), wall(HOLE.small, z1 - STEP.deep, -D.subX, D.subY), wall(HOLE.small, z1 - STEP.deep, D.subX, D.subY)]);
}

/** The rim's cross-section from the dark line beside the paste, over a top arched by `crown` degrees either way and down the outer side: rows for sweep(). */
function rimRows(D, crown) {
  const top = D.dialTop + D.raise, low = top - RIM.under - 0.03, w = RIM.wide, r = (o) => 0.02 + 0.035 * Math.max(0, o) / w, rows = [];
  const put = (o, z, out, up, tone) => { const l = Math.hypot(out, up); rows.push([o, z, out / l, up / l, tone, r(o)]); };
  const a = crown * DEG, s = Math.sin(a), c = Math.cos(a), in0 = 0.01, ri = 0.028, ro = 0.05;              // the two shoulders' radii
  const x0 = in0 + ri * (1 - s), x1 = w - ro * (1 - s), R = (x1 - x0) / (2 * s), mid = (x0 + x1) / 2, zTop = top - R;   // the arch between them
  const zi = zTop + R * c - ri * c, zo = zTop + R * c - ro * c;
  put(-0.03, low, 0, 1, 0.35); put(in0, low, 0, 1, 0.35); put(in0, low, -1, 0, 0.35); put(in0, zi, -1, 0, 0.8);
  for (let i = 1; i <= 3; i++) { const t = (90 - (90 - crown) * i / 3) * DEG; put(in0 + ri - ri * Math.sin(t), zi + ri * Math.cos(t), -Math.sin(t), Math.cos(t), 1); }
  for (let i = 1; i <= 4; i++) { const t = -a + 2 * a * i / 4; put(mid + R * Math.sin(t), zTop + R * Math.cos(t), Math.sin(t), Math.cos(t), 1); }
  for (let i = 1; i <= 4; i++) { const t = a + (90 * DEG - a) * i / 4; put(w - ro + ro * Math.sin(t), zo + ro * Math.cos(t), Math.sin(t), Math.cos(t), 1); }
  put(w + 0.004, D.dialTop + 0.03, 1, 0, 1); put(w + 0.004, D.dialTop - 0.03, 1, 0, 0.6);
  return rows;
}

/** All rims as one geometry and all paste as another. */
function applied(D, blue, crown) {
  const rows = rimRows(D, crown), P = [], N = [], C = [], I = [], pasteZ = D.dialTop + D.raise - RIM.under, paste = [];
  const rim = (e, x, y) => { const g = sweep(e, rows, x, y), o = P.length / 3; P.push(...g.position); N.push(...g.normal); for (const t of g.tone) C.push(t, t, t); for (const i of g.index) I.push(i + o); };
  const edges = Object.fromEntries(Object.entries(SHAPES).map(([k, t]) => [k, loops(t).map((l, i) => edge(l, i > 0))]));
  for (const [shape, x0, y0, dx, dy] of APPLIED) {
    const x = x0 + (blue ? dx : 0), y = y0 + (blue ? dy : 0);
    for (const e of edges[shape]) rim(e, x, y);
    const [out, ...holes] = edges[shape].map((e) => offsetEdge(e, -RIM.gap, 0.02).map(([a, b]) => new THREE.Vector2(a + x, b + y))), all = [out, ...holes].flat();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((p) => [p.x, p.y, pasteZ]), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(all.flatMap(() => [0, 0, 1]), 3));
    g.setIndex(THREE.ShapeUtils.triangulateShape(out, holes).flat());
    paste.push(planarUV(g, D.dialR));
  }
  if (!blue) for (const [x, y] of DOTS.at) {
    rim(roundEdge(DOTS.r), x, y);
    const r = DOTS.r - RIM.gap, dome = [0, 0.25, 0.5, 0.75, 1].map((t) => [r * Math.cos(t * Math.PI / 2), pasteZ + 0.06 * Math.sin(t * Math.PI / 2)]);
    paste.push(planarUV(xform(lathe([dome], { segs: 40 }), { t: [x, y, 0] }), D.dialR));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return { rims: planarUV(g, D.dialR), paste: merge(paste) };
}

// ------------------------------------------------------------------------------------------------ the part

export async function buildDial({ M, F, D, look, renderer, report }) {
  const group = new THREE.Group(), warnings = report.warnings, own = [], ms = {};
  const kind = FACE[look.dial.kind], blue = look.dial.kind === 'varnish', aniso = M.maxAniso || 8;
  const settle = (x) => x.getImageData(0, 0, 1, 1);      // the browser only notes the strokes down until the canvas is read: the time is the true one after this
  const timed = (name, fn) => { const t = performance.now(), v = fn(); ms[name] = Math.round(performance.now() - t); return v; };
  group.name = 'dial';

  const colour = softCanvas(widest(renderer), D.dialR), surface = softCanvas(Math.min(SURFACE_PX, widest(renderer)), D.dialR);
  const ink = (x, c) => { x.fillStyle = x.strokeStyle = c; };
  timed('colour', () => {
    const { x } = colour, r = D.dialR, g = x.createRadialGradient(0, 0, 0, 0, 0, r), [seen, deep] = [look.dial.seen, look.dial.deep].map(rgb);
    const c = (m, k = 1) => `rgb(${seen.map((v, i) => Math.round(Math.min(255, (v + (deep[i] - v) * m) * kind.lit[i] * k))).join()})`;
    g.addColorStop(0, c(0)); g.addColorStop(0.6, c(0.08 * kind.edge)); g.addColorStop(1, c(kind.edge));
    x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r);
    if (kind.floor < 1) for (const s of [-1, 1]) { x.fillStyle = c(0, kind.floor); x.beginPath(); x.arc(s * D.subX, D.subY, STEP.in, 0, TAU); x.fill(); }
    specks(x, kind.tint, kind.specks, 5172);
    ink(x, look.dial.print); print(x, D, !blue); settle(x);
  });
  const spec = (h, [rough, metal]) => `rgb(${h},${Math.round(255 * rough)},${Math.round(255 * metal)})`;
  timed('surface', () => { const { x } = surface, r = D.dialR; ink(x, spec(0, kind.ground)); x.fillRect(-r, -r, 2 * r, 2 * r); ink(x, spec(255, kind.print)); print(x, D, !blue); settle(x); });

  const canvasTexture = (c, space) => { const t = new THREE.CanvasTexture(c); t.colorSpace = space; t.anisotropy = aniso; own.push(t); return t; };
  const map = canvasTexture(colour.c, THREE.SRGBColorSpace), surf = canvasTexture(surface.c, THREE.NoColorSpace);
  const [grain, rings] = timed('slopes', () => { const n = 512, h = grainHeights(n, 29535); return [grainMap(h, n, kind.grain, aniso), floorMap(h, n, kind.grain, kind.groove, aniso)]; });
  grain.repeat.set(2 * D.dialR / TILE, 2 * D.dialR / TILE);
  own.push(grain, rings);

  const painted = (normalMap, fan, rings, key) => dressed(new THREE.MeshPhysicalMaterial({
    map, roughnessMap: surf, metalnessMap: surf, roughness: 1, metalness: 1, normalMap, clearcoat: kind.coat, clearcoatRoughness: 0.2,
  }), { relief: kind.relief, crisp: 0.6, fan, rings, finish: blue ? DEEP : '', key: `${look.dial.kind} ${key}` });
  const face = painted(grain, 0, 0, 'face'), floor = painted(rings, kind.fan, kind.rings, 'floor');
  if (!THREE.ShaderChunk.lights_fragment_maps.includes(RAY)) warnings.push('dial: three.js no longer takes the reflection where the turned floors look for it');
  const metal = M.polished.clone(); metal.name = 'applied gold'; metal.color.set(look.applied.metal); metal.vertexColors = true; metal.roughness = kind.rim;
  const lume = new THREE.MeshStandardMaterial({ name: 'dial paste', color: look.applied.lume, roughness: 0.68, normalMap: grain, normalScale: new THREE.Vector2(0.6, 0.6) });
  lume.color.multiply(new THREE.Color(...kind.paste));
  lume.userData.lume = { color: look.glow.color, strength: look.glow.strength };

  let triangles = 0;
  const add = (name, geometry, material, cast = false) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true;
    triangles += geometry.index.count / 3;
    group.add(mesh);
  };
  timed('shapes', () => {
    add('dial plate', plate(D, kind.soft), face);
    add('sub-dial floors', floors(D, kind.soft), floor);
    add('dial underside', underside(D), F.dark, true);   // it keeps the lamp off everything behind the dial
    const { rims, paste } = applied(D, blue, kind.crown);
    add('applied numerals', rims, metal, true);
    add('numeral paste', paste, lume);
  });

  // --- own checks: the print is there and in its colours, and the budgets hold
  const paper = rgb(look.dial.seen), black = rgb(look.dial.print);
  const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const at = (px, py) => colour.x.getImageData(Math.round(colour.c.width / 2 + colour.k * px), Math.round(colour.c.height / 2 - colour.k * py), 1, 1).data;
  const [ex, ey] = polar(SECONDS_R, 120), zero = SECONDS.find((s) => s[0] === 120)[2][1], [c300, s300] = [Math.cos(300 * DEG), Math.sin(300 * DEG)];
  for (const [what, x, y, inked] of [
    ['the tachymeter circle', ...polar(D.tachR, 20), true], ['the stroke at 200', ...polar(15.2, speedAngle(200)), true], ['the bold second at 10', ...polar(14.4, 60), true],
    ['the ring at 9', -D.subX, D.subY - D.subIn, true], ['the long stroke at 15 on the small seconds', -D.subX + 4, D.subY, true], ['the upright of the T of PATEK', WORDMARK[2][1], WORDMARK[2][2] - 0.2, true],
    ['the hole of the 20 at 4 o\'clock', ex + zero[1] * c300 + zero[2] * s300, ey - zero[1] * s300 + zero[2] * c300, false], ['bare dial under the pivot', 0, -4, false],
  ]) { const c = at(x, y); if ((dist(c, black) < dist(c, paper)) !== inked) warnings.push(`dial: ${what} is not where it should be (${c[0]}, ${c[1]}, ${c[2]})`); }
  for (const k of ['colour', 'surface']) if (ms[k] > 2000) warnings.push(`dial: the ${k} canvas took ${ms[k]} ms to paint`);
  if (triangles > 140000) warnings.push(`dial: ${triangles} triangles, over 140,000`);
  report.dial = { triangles, meshes: group.children.length, pxPerMm: +colour.k.toFixed(1), ms };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
