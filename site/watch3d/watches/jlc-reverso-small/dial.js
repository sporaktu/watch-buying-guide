// The dial, on the same plate in three dresses. All: a silvery outer field brushed from 12 to 6, black numerals a little proud of it, a sunk
// rectangular track whose strokes run along the minutes' true rays, a row of tiny raised squares along the edge. Hand-wound: a centre of
// 72 rays, bright and grey in turn, with the emblem applied (steel, or gold on the gold watch). Quartz: a plain opaline centre, the emblem
// printed in grey.
// The print is one canvas, coverage only (red: ink, green: the grey emblem). Brushing, rays, grain and the numerals' relief are slopes worked out
// for each pixel from the place on the dial, so they stay sharp at any distance.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, rng, bevelPlate } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { DIAL, widest } from './finish.js';
import { emblemOutline, drawWordmark } from './logo.js';

const HALF_X = 7.4, HALF_Y = 9.25;        // what the canvas covers
const RAD = Math.PI / 180;
// [R] front, 89.9 px a mm: the track's strokes, half sizes of the band they fill; their widths
const TICK = { x0: 3.77, x1: 4.21, y0: 5.17, y1: 5.57, w: 0.105, hour: 0.3 };
const SINK = 0.1, BEVEL_OUT = 0.07, BEVEL_IN = 0.15;       // [E] the track's depth; [R] the widths of its two bevels
const RAYS = 72;                          // [R] light and dark pairs: a Fourier count at three distances from the middle gives 72.1 to 72.3
const BEAD = { pitch: 0.4366, long: 0.27, wide: 0.17, high: 0.07 };     // [R] pitch by the same count along the upper and lower rows; [E] height

// --- the numerals, drawn over the maker's front enlarged to 179.8 px a mm. Each in the square it was drawn in: 413 across, y down, its middle at D.numerals
const PX = 179.8, MID = 206.5;
const one = (x0, x1, y0 = 33, y1 = 377) => `M${x0 - 11} ${y0 - 1}L${x1 + 10} ${y0 - 1}L${x1 + 8} ${y0 + 7}Q${x1} ${y0 + 12} ${x1} ${y0 + 23}L${x1} ${y1 - 22}Q${x1} ${y1 - 10} ${x1 + 9} ${y1 - 6}L${x1 + 9} ${y1}L${x0 - 12} ${y1}L${x0 - 12} ${y1 - 6}Q${x0} ${y1 - 10} ${x0} ${y1 - 22}L${x0} ${y0 + 23}Q${x0} ${y0 + 12} ${x0 - 9} ${y0 + 7}Z`;
const TWO = 'M154 137C175 60 215 30 277 30C345 30 394 70 394 130C394 185 365 212 325 236C275 266 225 290 206 325L372 325Q382 322 384 312L393 312L393 386L386 386Q382 377 372 377L162 377L162 315C163 275 190 255 245 221C305 184 334 172 334 135C334 105 310 86 277 86C240 86 220 100 214 128L216 137Z';
const SIX = 'M328 123L257 128C251 95 235 83 210 83C165 83 140 130 140 205C160 180 190 167 220 167C285 167 323 210 323 272C323 335 275 379 208 379C125 379 87 310 87 220C87 105 135 33 215 33C270 33 303 65 318 112Z';
const el = (cx, cy, rx, ry) => ({ cx, cy, rx, ry });
const GLYPHS = {       // ink: what is filled; holes: what is left out of it again; dx: moves the lot; turn: half a turn
  12: { ink: [one(35, 93), TWO] },
  1: { ink: [one(180, 238, 36, 380)] },
  2: { ink: [TWO], dx: -70 },
  3: { ink: ['M97 124C112 60 150 32 212 32C280 32 319 65 319 115C319 150 300 175 268 191C305 205 327 235 327 278C327 340 280 381 214 381C150 381 105 345 89 285L159 285L150 297C165 320 185 328 212 328C248 328 268 305 268 270C268 235 245 217 215 214L199 217L199 169L222 172C250 168 264 150 264 126C264 100 245 86 212 86C185 86 167 98 160 116L165 124Z'] },
  4: { ink: ['M181 33L309 33L306 41Q299 44 299 52L299 262L318 262Q328 258 331 248L339 248L339 312L331 312Q328 301 318 300L299 300L299 362Q299 370 308 374L308 380L235 380L235 374Q245 370 245 362L245 300L80 300L80 234L189 48Q189 42 181 39Z'], holes: ['M217 97L245 97L245 268L125 268Z'] },
  5: { ink: ['M111 36L296 36Q306 36 309 31L314 31L314 93L309 93Q306 84 296 84L159 84L158 158C180 148 205 146 225 146C290 148 333 195 333 262C333 335 285 383 212 383C150 383 105 350 82 292L156 291L152 302C165 327 185 337 210 337C250 337 276 308 276 262C276 222 252 199 215 199C190 199 172 205 155 219L104 188Z'] },
  6: { ink: [SIX], holes: [el(207, 277, 59, 61)] },
  7: { ink: ['M80 33L92 38L314 38L328 33L326 45L323 90C290 160 252 235 247 362Q247 370 251 378L174 378Q186 372 188 362C195 235 240 150 275 81L135 81L135 138L138 148L80 148L86 138L86 48Z'] },
  8: { ink: [el(209, 118, 104, 87), el(208, 278, 120, 102)], holes: [el(209, 123, 53, 47), el(207, 273, 66, 59)] },
  9: { ink: [SIX], holes: [el(207, 277, 59, 61)], turn: true },
  10: { ink: [one(45, 100), el(261, 206, 116, 174)], holes: [el(261, 205.5, 63, 120.5)] },
  11: { ink: [one(103, 160), one(263, 321)] },
};
function numeral(x, hour, px, py) {
  const g = GLYPHS[hour];
  x.save(); x.translate(px, py); x.scale(1 / PX, -1 / PX);
  if (g.turn) { x.rotate(Math.PI); x.translate(1, -0.5); }
  x.translate((g.dx || 0) - MID, -MID);
  const draw = (s) => { if (typeof s === 'string') x.fill(new Path2D(s)); else { x.beginPath(); x.ellipse(s.cx, s.cy, s.rx, s.ry, 0, 0, 2 * Math.PI); x.fill(); } };
  g.ink.forEach(draw); if (g.holes) { x.fillStyle = '#000'; g.holes.forEach(draw); }
  x.restore();
}

// SWISS and MADE as outlines, the same narrow heavy capitals as on the Master Control dial of the jlc-master-control-chronometre-date folder; feet at 0, 393 units tall, their middles at 0.
const SWISS = [[-466,393,-458,392,-447,381,-445,354,-471,253,-472,227,-484,183,-492,130,-497,122,-508,121,-517,127,-516,156,-498,246,-497,269,-484,316,-475,374],[-344,334,-329,332,-325,323,-357,301,-362,292,-362,281,-347,255,-302,205,-294,172,-305,147,-324,120,-359,110,-401,126,-421,126,-424,132,-427,159,-422,186,-417,191,-412,186,-394,149,-371,132,-361,130,-344,134,-328,158,-329,173,-365,211,-393,250,-399,274,-394,296,-384,314,-370,324],[-252,315,-208,312,-199,305,-197,255,-187,187,-184,178,-179,174,-169,179,-150,215,-147,228,-152,279,-155,285,-168,293,-164,303,-130,302,-106,294,-105,288,-111,267,-105,204,-96,173,-90,167,-79,172,-60,211,-56,228,-40,260,-42,280,-23,286,-1,278,-1,268,-14,254,-45,205,-50,185,-70,154,-90,104,-106,75,-110,74,-113,78,-131,181,-138,190,-148,184,-192,94,-198,91,-204,95,-230,225,-230,245,-244,294,-255,307],[21,277,60,277,85,270,90,266,75,249,68,226,53,121,50,84,54,76,67,65,67,58,63,56,42,55,25,60,8,56,-4,65,-3,72,11,79,15,85,34,227,31,257,19,271],[163,263,180,264,210,253,231,256,232,199,229,191,222,192,200,236,181,248,168,246,153,226,152,212,159,197,219,132,225,119,227,99,226,90,203,55,185,47,158,43,102,56,98,104,101,113,108,113,129,82,158,60,178,66,189,80,192,94,187,107,168,130,129,166,119,186,117,214,129,242,142,255],[325,253,354,242,377,247,384,241,386,211,380,185,372,188,348,222,332,232,322,231,312,223,304,203,316,178,373,121,383,100,383,90,366,51,351,37,306,30,261,38,255,44,252,64,254,95,258,102,266,100,284,67,307,51,333,51,345,68,348,85,344,98,310,130,292,142,274,167,269,189,271,203,282,231],[497,277,509,274,518,256,512,220,500,12,496,4,489,0,478,7,475,21,478,116,482,142,484,259,488,270]];
const MADE = [[-501,275,-493,273,-484,263,-482,232,-483,190,-478,102,-481,83,-476,64,-481,45,-479,8,-486,0,-499,3,-504,15,-511,178,-509,215,-514,251,-511,264],[-243,254,-211,255,-201,247,-202,241,-214,227,-218,196,-208,67,-204,57,-190,47,-189,43,-221,35,-239,36,-256,32,-262,36,-261,44,-247,59,-243,81,-248,142,-246,176,-249,184,-254,186,-263,178,-271,142,-311,34,-317,36,-322,44,-375,157,-381,162,-388,160,-390,151,-383,102,-386,75,-377,46,-362,36,-361,31,-370,25,-410,23,-418,25,-419,31,-407,40,-404,48,-405,145,-409,163,-407,178,-415,214,-420,221,-434,229,-435,238,-428,241,-391,242,-377,235,-361,210,-315,112,-305,105,-299,109,-298,129,-259,241],[-90,268,-80,266,-64,245,-51,213,-33,181,-1,113,16,81,28,71,25,63,-11,60,-28,55,-37,57,-40,65,-28,75,-26,86,-43,116,-54,125,-62,127,-108,118,-117,113,-123,76,-119,67,-108,57,-111,50,-126,44,-150,42,-158,46,-157,57,-144,78,-141,98,-133,120,-114,198,-106,216,-95,262],[-87,201,-95,194,-96,177,-105,153,-105,143,-98,138,-69,141,-62,149,-77,193],[142,294,156,294,191,275,213,248,229,198,225,154,205,116,175,90,117,72,88,73,59,66,56,75,68,86,71,95,67,150,53,239,46,262,32,278,36,282,65,290],[109,274,137,271,161,255,169,244,192,192,191,159,177,126,152,104,118,92,108,97,102,121,89,213,88,263,95,271],[360,332,376,333,385,325,387,293,380,293,368,307,357,314,321,312,303,306,294,293,298,275,298,253,306,228,316,223,355,236,363,243,370,259,377,260,384,237,386,193,379,189,367,206,357,211,326,210,316,207,307,189,315,135,320,126,328,123,369,133,387,142,417,177,421,172,421,153,414,130,409,124,400,120,337,106,271,99,267,105,281,120,282,149,273,192,267,247,256,291,239,300,237,306,268,318,288,319,305,324],[458,391,465,392,470,387,479,368,514,137,512,126,504,120,495,123,487,137,479,175,477,198,472,213,458,327,446,374,448,384]];

/** The print: red where there is black ink, green where the quartz watch has its grey emblem. */
function print(D, h) {
  const w = Math.round(h * HALF_X / HALF_Y), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }), k = h / (2 * HALF_Y);       // painted in software: a large fill on the graphics card can come out empty
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  x.setTransform(k, 0, 0, -k, w / 2, h / 2);
  x.fillStyle = '#f00';
  for (const [hour, px, py] of D.numerals) numeral(x, hour, px, py);
  // the strokes: along the ray of their minute, their ends cut along the frame; the hours broad
  for (let m = 0; m < 60; m++) {
    const a = m * 6 * RAD, sx = Math.sin(a), sy = Math.cos(a), top = Math.abs(sy) * 4.21 / 5.57 > Math.abs(sx) * 0.999;      // which side of the frame the ray leaves by
    const [q0, q1] = top ? [TICK.y0, TICK.y1] : [TICK.x0, TICK.x1], along = top ? Math.abs(sy) : Math.abs(sx), r0 = q0 / along, r1 = q1 / along;
    const half = m % 5 ? TICK.w / 2 / along : TICK.hour / 2, e = 0.02;        // half the width along the frame; e: rounds the corners
    const p = [[r0, -1], [r0, 1], [r1, 1], [r1, -1]].map(([r, s]) => { const g = s * (half - e), i = r === r0 ? 1 : -1; return top ? [r * sx + g, r * sy + i * e * Math.sign(sy)] : [r * sx + i * e * Math.sign(sx), r * sy + g]; });
    x.beginPath(); p.forEach((v, i) => (i ? x.lineTo(...v) : x.moveTo(...v))); x.closePath();
    x.fill(); x.strokeStyle = '#f00'; x.lineWidth = 2 * e; x.lineJoin = 'round'; x.stroke();
  }
  drawWordmark(x, D.nameX, D.nameY, D.nameW);
  const word = (list, mx) => { const s = D.swissCap / 393; x.beginPath(); for (const l of list) { for (let i = 0; i < l.length; i += 2) x[i ? 'lineTo' : 'moveTo'](mx + l[i] * s, D.swissY - D.swissCap / 2 + l[i + 1] * s); x.closePath(); } x.fill('evenodd'); };
  word(SWISS, -D.swissX); word(MADE, D.madeX);
  // the printed emblem. It lies clear of all ink, so a plain fill keeps the channels apart
  x.fillStyle = '#0f0'; x.beginPath();
  emblemOutline(D.emblemW, 12).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](D.emblemX + a, D.emblemY + b)); x.closePath(); x.fill();
  return c;
}

/** A tile that repeats without a seam: r and g hold the slope across and up, b a tone; long > 1 draws the grain out along y. */
function tile(n, long, seed) {
  const rnd = rng(seed); let h = Float32Array.from({ length: n * n }, () => rnd() * 2 - 1);
  const run = (src, alongY, w) => {
    const out = new Float32Array(n * n);
    for (let l = 0; l < n; l++) {
      const id = (i) => { const k = ((i % n) + n) % n; return alongY ? k * n + l : l * n + k; };
      let sum = 0; for (let i = -w; i <= w; i++) sum += src[id(i)];
      for (let i = 0; i < n; i++) { out[id(i)] = sum / (2 * w + 1); sum += src[id(i + w + 1)] - src[id(i - w)]; }
    }
    return out;
  };
  h = long > 1 ? run(run(h, true, long), true, Math.round(long * 0.6)) : run(run(h, false, 1), true, 1);
  let rms = 0; for (const v of h) rms += v * v; rms = Math.sqrt(rms / h.length);
  const px = new Uint8Array(n * n * 4), b = (v) => Math.max(0, Math.min(255, Math.round(128 + 42 * v)));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, at = (a, c) => h[((c + n) % n) * n + (a + n) % n] / rms;
    px[4 * k] = b((at(i + 1, j) - at(i - 1, j)) * 0.7); px[4 * k + 1] = b((at(i, j + 1) - at(i, j - 1)) * 0.7); px[4 * k + 2] = b(at(i, j)); px[4 * k + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** The silver of the dial. rays: the hand-wound watch's centre, else the quartz one's. */
function silver(D, map, streak, grain, rays) {
  const m = new THREE.MeshPhysicalMaterial({ color: DIAL.ground, map, metalness: 0.5, roughness: 0.46 });
  const col = (hex) => ({ value: new THREE.Color(hex) }), f = (v) => v.toFixed(4);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uStreak: { value: streak }, uGrain: { value: grain }, uInk: col(DIAL.ink), uCentre: col(rays ? 0xf0f0f0 : DIAL.opaline), uRay: col(DIAL.ray), uPrinted: col(DIAL.printedEmblem) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vAtX, vAtY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xy; vAtX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vAtY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vAtX, vAtY; uniform sampler2D uStreak, uGrain; uniform vec3 uInk, uCentre, uRay, uPrinted;')
      .replace('#include <map_fragment>', `
        vec2 seen = texture2D( map, vMapUv, -0.8 ).rg; float inked = 1.0 - pow( 1.0 - seen.r, 1.7 );      // black strokes seen from afar stay black and do not thin out to grey
        vec2 dGrad = vec2( 0.0 ); float tone = 1.0;
        vec2 in2 = step( abs( vAt ), vec2( ${f(D.trackInX)}, ${f(D.trackInY)} ) ); float centre = in2.x * in2.y;
        vec2 ou2 = step( abs( vAt ), vec2( ${f(D.trackX)}, ${f(D.trackY)} ) ); float field = 1.0 - ou2.x * ou2.y;
        vec3 fine = texture2D( uGrain, vAt / 4.1 ).rgb * 2.0 - 1.0, fine2 = texture2D( uGrain, vAt.yx / 9.7 + 0.31 ).rgb * 2.0 - 1.0;
        vec3 b1 = texture2D( uStreak, vAt / vec2( 6.1, 17.0 ) ).rgb * 2.0 - 1.0, b2 = texture2D( uStreak, vAt / vec2( 14.3, 31.0 ) + 0.37 ).rgb * 2.0 - 1.0;
        // the outer field: brushed from 12 to 6, fine and a little grainy
        dGrad = field * ( vec2( b1.x * 0.16 + b2.x * 0.07, 0.0 ) + fine.xy * 0.08 ) + ( 1.0 - field ) * fine.xy * 0.07;
        tone = 1.0 + field * ( 0.10 * b1.z + 0.07 * b2.z + 0.05 * fine.z ) + ( 1.0 - field ) * 0.03 * fine.z;
        vec3 ground = diffuseColor.rgb;
        ${rays ? `
        float far = max( length( vAt ), 1e-3 ), turn = atan( vAt.x, vAt.y ) * ${f(RAYS / (2 * Math.PI))}, wide = clamp( length( fwidth( vAt ) ) / far * ${f(RAYS / (2 * Math.PI))}, 0.02, 1.0 );
        float q = abs( fract( turn ) - 0.5 ), dark = 1.0 - smoothstep( 0.25 - 0.5 * wide, 0.25 + 0.5 * wide, q ); dark = mix( dark, 0.5, smoothstep( 0.35, 0.9, wide ) );
        ground = mix( ground, mix( uCentre, uRay, dark ), centre );
        dGrad += centre * ( vec2( vAt.y, - vAt.x ) / far * 0.10 * ( 2.0 * dark - 1.0 ) + dark * ( fine.xy * 0.12 + fine2.xy * 0.05 ) );
        tone += centre * dark * ( 0.07 * fine.z + 0.03 * fine2.z );`
      : `
        ground = mix( ground, uCentre, centre );
        dGrad += centre * ( fine.xy * 0.08 + fine2.xy * 0.04 ); tone += centre * ( 0.025 * fine.z + 0.015 * fine2.z );`}
        diffuseColor.rgb = ground * tone;
        ${rays ? '' : 'diffuseColor.rgb = mix( diffuseColor.rgb, uPrinted, seen.g );'}
        diffuseColor.rgb = mix( diffuseColor.rgb, uInk, inked );
        // the ink stands a little proud: its edges are rounded, read off the same picture two pixels blurred
        vec2 px = vec2( 0.03 / ${f(2 * HALF_X)}, 0.03 / ${f(2 * HALF_Y)} );
        vec2 rim = vec2( texture2D( map, vMapUv + vec2( px.x, 0.0 ), 1.0 ).r - texture2D( map, vMapUv - vec2( px.x, 0.0 ), 1.0 ).r, texture2D( map, vMapUv + vec2( 0.0, px.y ), 1.0 ).r - texture2D( map, vMapUv - vec2( 0.0, px.y ), 1.0 ).r );
        dGrad = mix( dGrad, rim * 0.9, inked );`)
      // a hand's shadow falls hard and dark from the page's one lamp; the maker's shows a soft shade
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('directionalLightShadow.shadowIntensity', 'directionalLightShadow.shadowIntensity * 0.45'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.32, inked );')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - max( inked, 0.8 * seen.g * ' + (rays ? '0.0' : '1.0') + ' );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal - normalize( vAtX ) * dGrad.x - normalize( vAtY ) * dGrad.y );')
      // where a lamp's whole glow falls on the dial it would wash out: bright light is held back, dim light left alone
      .replace('#include <opaque_fragment>', `
        { float light = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), top = 0.74; outgoingLight *= ( light > top ? top + 0.08 * ( 1.0 - exp( ( top - light ) / 0.08 ) ) : light ) / max( light, 1e-4 ); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `reverso dial ${rays}`;
  return m;
}

/** Rectangular rings, each [half x, half y, z], one inside the next: flat faces with mitred corners, the last one closed. */
function rings(list) {
  const P = [], tri = (...v) => { for (const p of v) P.push(...p); }, C = ([a, b, z]) => [[-a, -b, z], [a, -b, z], [a, b, z], [-a, b, z]];
  for (let i = 0; i + 1 < list.length; i++) { const o = C(list[i]), n = C(list[i + 1]); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; tri(o[k], o[j], n[j]); tri(o[k], n[j], n[k]); } }
  const e = C(list[list.length - 1]); tri(e[0], e[1], e[2]); tri(e[0], e[2], e[3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}

export async function buildDial({ D, F, look, renderer, frozen, report }) {
  const group = new THREE.Group(), began = performance.now(), manual = look.calibre === 'manual', z = D.dialTop; group.name = 'dial';
  const size = widest(renderer), [c] = await kept('jlc-reverso-small', 'dial', [size, 1], () => [print(D, size)]);      // 4096 tall: 221 pixels a mm
  const map = new THREE.CanvasTexture(c); map.anisotropy = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
  const streak = tile(512, 22, 1931), grain = tile(512, 1, 846);
  const parts = [rings([[D.dialX, D.dialY, z - D.dialT], [D.dialX, D.dialY, z], [D.trackX, D.trackY, z], [D.trackX - BEVEL_OUT, D.trackY - BEVEL_OUT, z - SINK],
    [D.trackInX + BEVEL_IN, D.trackInY + BEVEL_IN, z - SINK], [D.trackInX, D.trackInY, z]])];
  // the raised squares: two rows of 31 and two of 39, pressed out of the plate, their sides sloping
  const bead = (x, y, alongX) => {
    const l = BEAD.long / 2, w = BEAD.wide / 2, s = 0.035, [a, b] = alongX ? [l, w] : [w, l], g = rings([[a, b, z - 0.01], [a - s, b - s, z + BEAD.high]]);
    g.translate(x, y, 0); parts.push(g);
  };
  const nx = 2 * Math.round((D.beadX - 0.2) / BEAD.pitch) + 1, ny = 2 * Math.round((D.beadY - 0.2) / BEAD.pitch) + 1;
  for (let i = 0; i < nx; i++) for (const k of [-1, 1]) bead((i - (nx - 1) / 2) * BEAD.pitch, k * D.beadY, true);
  for (let i = 0; i < ny; i++) for (const k of [-1, 1]) bead(k * D.beadX, (i - (ny - 1) / 2) * BEAD.pitch, false);
  const plate = merge(parts), p = plate.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = 0.5 + p.getX(i) / (2 * HALF_X); uv[2 * i + 1] = 0.5 + p.getY(i) / (2 * HALF_Y); }
  plate.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const face = new THREE.Mesh(plate, silver(D, map, streak, grain, manual)); face.name = 'dial face'; face.castShadow = face.receiveShadow = true; group.add(face);
  if (manual) {
    const g = bevelPlate(emblemOutline(D.emblemW, 10), z - 0.01, z + 0.11, 0.028, { drop: 0.045 }); g.translate(D.emblemX, D.emblemY, 0);
    const o = new THREE.Mesh(g, F.emblem); o.name = 'applied emblem'; o.castShadow = o.receiveShadow = true; group.add(o);
  }
  // the pin the hands turn on
  const r = D.pinR, t = D.handsTop, dome = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [r * Math.cos(a), t - 0.13 + 0.13 * Math.sin(a)]; }); dome[8][0] = 0;
  const pin = new THREE.Mesh(lathe([[[r, z], [r, t - 0.13]], dome], { segs: 40 }), F.steel); pin.name = 'pin'; pin.castShadow = true; group.add(pin);
  report.dial = { texture: [c.width, c.height], pixelsPerMm: +(size / (2 * HALF_Y)).toFixed(1), beads: 2 * (nx + ny), rays: manual ? RAYS : 0, paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: () => { map.dispose(); streak.dispose(); grain.dispose(); } };
}
