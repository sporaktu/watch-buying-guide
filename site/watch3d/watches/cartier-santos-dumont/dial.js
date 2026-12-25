// The dial in its four faces (faces.js): the plate with its track and print, the squares sunk or cut into it, and the raised numerals.
// - As on the Santos (families/santos/dial.js) the plate is painted once as a plan, one thing to a channel: where the print is, where something
//   shades the ground, how high the ground stands. The shader gives every point the color read off the maker's pictures and works back from it
//   through the stage's tone curve, and the light on a matt white dial at that point dims it.
// - The square round the hands of the gray and blue dials really lies lower, and the name stands in it on a plate; the 180 rays in it are drawn
//   as light on their two flanks, so they stay clean where they run together at the hands. The black dial's grooves are drawn the same way.
import * as THREE from '../../vendor/three.module.js';
import { mmCanvas } from '../../kit/type.js';
import { SENT, DAY } from '../../families/rolex-sunray.js';
import { polish } from '../../families/santos/faces.js';
import { trace } from '../../families/santos/lettering.js';
import { TILE, grainTile, STROKES, smallWord, plates, raised, domes } from '../../families/santos/print.js';
import { roundRect } from '../../families/santos/size.js';
import { faceOf } from './faces.js';
import { DIAL, TINY } from './lettering.js';

const DEG = Math.PI / 180, NUMERALS = Object.keys(DIAL).filter((g) => /^[IVX]+$/.test(g));

export default function (size) {
  const { D } = size, HALF = Math.max(D.dialX, D.dialY) + 0.05;
  // NOT IN DIMS, all [R] off the straightened dials (m/sd-rect-s.png, m/sd-dial-a, b and c.png), mm
  const BLOCK = 0.52, STROKE = 0.075;                       // the blocks at the hours, across; the minute strokes
  const SWISS = { cap: 0.35, pen: 0.055, at: [[-2.02, -0.42], [0.47, 2.0]] };
  const NAME = { x: 3.05, y0: 2.86, y1: 3.94 };             // the plate under the name
  const SINK = { x: 5.35, y: 5.49, r: 0.12, deep: 0.09 };   // [E] the depth
  // half sides of the squares cut into the black dial; those the numerals stand on stop short of them
  const GROOVE = 0.15, GROOVES = [10.3, 6.6, 5.72, 4.93, 4.24, 3.7, 3.13, 2.6, 2.1, 1.67, 1.25], BROKEN = [8.98, 7.7];

  const path = (x, p) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); };
  const box = (hx, hy, r) => roundRect(hx, hy, r, 10, 1);
  /** The outline round a numeral, a little outside it: where the broken squares stop. */
  function hull(outlines) {
    const p = outlines.flat().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return [...half(p), ...half([...p].reverse())];
  }

  /** The strokes of the track: pieces of lines to the middle that lie between its two edges. The two beside 6 make room for SWISS and MADE. */
  function track(x) {
    const hx = D.trackX, hy = D.trackY, w = D.trackW, line = D.trackLine;
    x.lineWidth = line; x.lineJoin = 'round';
    path(x, box(hx - line / 2, hy - line / 2, D.trackR - line / 2)); x.stroke();
    path(x, box(hx - w + line / 2, hy - w + line / 2, D.trackR - w + line / 2)); x.stroke();
    // what lies between the two edges, corners and all
    x.save(); x.beginPath();
    for (const p of [box(hx, hy, D.trackR), box(hx - w, hy - w, D.trackR - w)]) { p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); }
    x.clip('evenodd'); x.beginPath();
    for (let i = 0; i < 60; i++) {
      if (i === 29 || i === 31) continue;
      const s = Math.sin(i * 6 * DEG), c = Math.cos(i * 6 * DEG), half = (i % 5 ? STROKE : BLOCK) / 2, a = 9, b = 18;
      x.moveTo(s * a + c * half, c * a - s * half); x.lineTo(s * b + c * half, c * b - s * half); x.lineTo(s * b - c * half, c * b + s * half); x.lineTo(s * a - c * half, c * a + s * half); x.closePath();
    }
    x.fill(); x.restore();
  }
  function print(x, face) {
    track(x);
    const words = [DIAL.CARTIER, ...(face.numerals === 'black' ? NUMERALS.map((n) => DIAL[n]) : [])];
    for (const w of words) { x.beginPath(); trace(x, w); x.fill('evenodd'); }
    if (face.secret) {
      const all = DIAL.CARTIER.flat(), mid = (k) => { const v = all.map((p) => p[k]); return (Math.min(...v) + Math.max(...v)) / 2; };
      x.save(); x.translate(...TINY.at); x.rotate(TINY.slope * DEG); x.beginPath(); trace(x, DIAL.CARTIER, TINY.k, -mid(0) * TINY.k, -mid(1) * TINY.k); x.fill('evenodd'); x.lineWidth = 0.012; x.stroke(); x.restore();
    }
    ['SWISS', 'MADE'].forEach((w, i) => smallWord(x, w, SWISS.at[i], -(D.trackY - D.trackW / 2), SWISS.cap, SWISS.pen));
  }
  /** The plan of the plate. Red: 255 less the ink. Green: 255 less the shade. Blue: how high the ground stands, 128 being the plate. */
  function paint(px, face) {
    const { c, x, k } = mmCanvas(px, HALF), high = (v) => `rgb(255,255,${v})`;
    x.fillStyle = high(128); x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); x.lineJoin = 'round';
    const shade = (p, widths, a) => { x.globalCompositeOperation = 'multiply'; path(x, p); for (const w of widths) { x.strokeStyle = `rgba(255,0,255,${a})`; x.lineWidth = w; x.stroke(); } x.globalCompositeOperation = 'source-over'; };
    if (face.weave === 'squares') {
      const cut = (list) => { for (const [w, v] of [[GROOVE + 0.05, 96], [GROOVE, 60], [GROOVE - 0.05, 30]]) for (const h of list) { x.strokeStyle = `rgb(255,${v === 30 ? 120 : 255},${v})`; x.lineWidth = w; path(x, box(h, h * 1.012, 0.05)); x.stroke(); } };
      cut(BROKEN);
      x.fillStyle = x.strokeStyle = high(128); x.lineWidth = 0.44;
      for (const n of NUMERALS) { path(x, hull(DIAL[n])); x.fill(); x.stroke(); }
      cut(GROOVES);
    } else {   // two soft steps down toward the middle
      const step = (hx, hy, r, from, to) => { for (let i = 0; i <= 5; i++) { x.fillStyle = high(Math.round(from + (to - from) * i / 5)); path(x, box(hx - i * 0.016, hy - i * 0.016, r)); x.fill(); } };
      step(D.borderX, D.borderY, 0.2, 128, 104); step(D.squareX, D.squareY, 0.2, 104, 80);
      if (face.weave === 'sun') for (const [hx, hy] of [[D.squareX, D.squareY], [D.borderX, D.borderY]]) shade(box(hx, hy, 0.12), [0.2, 0.14, 0.08], 0.17);   // [R] on the silver dial both are pressed lines, gray from every side
      if (face.weave === 'rays') { x.fillStyle = high(80); path(x, box(SINK.x, SINK.y, SINK.r)); x.fill(); shade(box(SINK.x, SINK.y, SINK.r), [0.5, 0.3, 0.14], 0.2); }
    }
    shade(box(D.dialX + 0.1, D.dialY + 0.1, D.dialR), [2.8, 2.2, 1.7, 1.3, 0.95, 0.65, 0.4, 0.2], 0.03);   // the ring round the dial
    if (face.numerals !== 'black') {   // close round the raised numerals
      x.globalCompositeOperation = 'multiply'; x.fillStyle = '#ff00ff';
      for (const [blur, d, a] of [[0.07, 0.015, 0.75], [0.3, 0.1, 0.4]]) { x.shadowColor = `rgba(255,0,255,${a})`; x.shadowBlur = blur * k; x.shadowOffsetX = d * 0.6 * k; x.shadowOffsetY = d * k; x.beginPath(); for (const n of NUMERALS) trace(x, DIAL[n]); x.fill('evenodd'); }
      x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetX = x.shadowOffsetY = 0;
    }
    x.globalCompositeOperation = 'darken'; x.fillStyle = x.strokeStyle = '#00ffff'; print(x, face);
    return c;
  }

  function plateGeometry(face) {
    const m = plates(HALF), z = D.dialZ, edge = roundRect(D.dialX, D.dialY, D.dialR, 16, 1);
    if (face.weave !== 'rays') { m.face(edge, [], z); return m.geometry(); }
    const a = box(SINK.x, SINK.y, SINK.r), b = box(SINK.x - 0.05, SINK.y - 0.05, SINK.r - 0.05), low = z - SINK.deep;
    m.face(edge, [a], z); m.band(a, z, b, low, -1);
    const p = [[NAME.x, NAME.y0], [NAME.x, NAME.y1], [-NAME.x, NAME.y1], [-NAME.x, NAME.y0]];
    m.face(b, [p], low); m.band(p, low, p, z - 0.015, 1); m.face(p, [], z - 0.015);
    return m.geometry();
  }

  // lamps, in the dial's axes: the first to the upper left as the stage's key lamp, the second to the upper right
  const WEAVE = {
    plain: `float s = 0.5 * strokes( at, far, 0.03, 1.1 ) + 0.5 * strokes( at, far, 0.09, 2.5 );
      vec2 swung = normalize( ray + vec2( - ray.y, ray.x ) * s * 0.16 );
      float f = clamp( uFans.x * fan( swung, half1, uFans.y ) + uFans.z * fan( swung, half2, uFans.w ), 0.0, 1.1 );
      tone = mix( uDark, uPale, f ) * ( 1.0 + uGrit.x * s ) * ( 1.0 + uGrit.y * grain );`,
    rays: `if ( max( abs( at.x ) - ${SINK.x}, abs( at.y ) - ${SINK.y} ) < 0.0 && ! ( abs( at.x ) < ${NAME.x} && at.y > ${NAME.y0} && at.y < ${NAME.y1} ) ) {
        // a ray's two flanks lean to either side of it, its crest is a thin line; where rays grow finer than the picture they become one tone
        float turn = atan( at.y, at.x ) / 6.2832 * 180.0, part = fract( turn ), side = part < 0.5 ? 1.0 : - 1.0, up = 1.0 - 2.0 * abs( part - 0.5 );
        vec2 along = vec2( - ray.y, ray.x ), g = vec2( dot( along, dFdx( at ) ), dot( along, dFdy( at ) ) ) * 28.648 / far; float fine = smoothstep( 0.3, 0.9, length( g ) );
        vec3 a1 = normalize( vec3( - along * 0.42 * side, 1.0 ) ), b1 = normalize( vec3( along * 0.42, 1.0 ) ), b2 = normalize( vec3( - along * 0.42, 1.0 ) );
        float one = pow( max( dot( a1, half1 ), 0.0 ), 14.0 ) + 0.5 * pow( max( dot( a1, half2 ), 0.0 ), 14.0 );
        float both = 0.5 * ( pow( max( dot( b1, half1 ), 0.0 ), 14.0 ) + pow( max( dot( b2, half1 ), 0.0 ), 14.0 ) ) + 0.25 * ( pow( max( dot( b1, half2 ), 0.0 ), 14.0 ) + pow( max( dot( b2, half2 ), 0.0 ), 14.0 ) );
        float lamp = mix( one * ( 0.35 + 1.1 * up * up ), both * 0.75, fine );
        tone = mix( uValley, uRidge, clamp( lamp, 0.0, 1.2 ) ) * ( 1.0 + 2.0 * uGrit.y * grain );
      }`,
  };
  function seen(m, face, uniforms) {
    Object.assign(m, { clearcoat: 0, specularIntensity: 0, roughness: 1 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vDialX = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vDialY = ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; vDialN = normal;
        vDialEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${D.dialZ.toFixed(2)}, 1.0 ) ).xyz;`);
      s.fragmentShader = `#define HALF ${HALF.toFixed(4)}
        uniform sampler2D uGrain; uniform vec3 uPale, uDark, uInk, uRidge, uValley; uniform vec4 uFans; uniform vec3 uGrit;
        varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;
        ${SENT}\n${STROKES}\n${s.fragmentShader
        .replace('#include <map_fragment>', 'vec4 plan = texture2D( map, vMapUv, - 0.7 );')
        .replace('#include <opaque_fragment>', `{
          vec2 at = ( vMapUv - 0.5 ) * 2.0 * HALF; float far = max( length( at ), 0.3 ), ink = 1.0 - plan.r; vec2 ray = at / far;
          vec3 dialZ = cross( vDialX, vDialY ), look = normalize( vDialEye ), eye = vec3( dot( look, vDialX ), dot( look, vDialY ), dot( look, dialZ ) );
          vec3 half1 = normalize( eye + normalize( vec3( - 0.6, 0.715, 0.62 ) ) ), half2 = normalize( eye + normalize( vec3( 0.68, 0.612, 0.62 ) ) ), facing = normalize( vDialN );
          float grain = 2.0 * texture2D( uGrain, at / ${(TILE * 0.03).toFixed(3)} ).r - 1.0, wall = 1.0 - smoothstep( 0.9, 0.99, facing.z );
          vec3 tone; ${WEAVE.plain}
          ${face.weave === 'rays' ? WEAVE.rays : ''}
          tone *= mix( 1.0, 0.75 + 0.5 * dot( facing.xy, vec2( - 0.64, 0.76 ) ), wall );
          // the slope of the steps and grooves, in the light from the upper left
          vec2 e = vec2( ${(0.028 / (2 * HALF)).toFixed(6)}, 0.0 );
          vec2 slope = vec2( texture2D( map, vMapUv - e.xy ).b - texture2D( map, vMapUv + e.xy ).b, texture2D( map, vMapUv - e.yx ).b - texture2D( map, vMapUv + e.yx ).b );
          float edge = clamp( dot( slope, normalize( half1.xy + vec2( - 0.3, 0.4 ) ) ) * 3.0, - 1.0, 1.0 ) * uGrit.z * ( 1.0 - wall );
          tone = edge > 0.0 ? tone * ( 1.0 + edge ) + 0.06 * edge : tone * ( 1.0 + edge );
          vec3 done = mix( tone, uInk, pow( ink, ${face.ink.startsWith('#1') || face.ink.startsWith('#0') ? '0.7' : '1.0'} ) );
          float lit = min( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY}, 1.05 );
          outgoingLight = sent( max( done, 0.0 ) ) * plan.g * lit;
        }
        #include <opaque_fragment>`)}`;
    };
    m.customProgramCacheKey = () => `santos-dumont dial ${face.weave} ${face.ink}`;
    return m;
  }

  function buildDial({ renderer, report, model, metals }) {
    const face = faceOf(model.dial), group = new THREE.Group(), took = {}, clock = (name, f) => { const t = performance.now(), v = f(); took[name] = Math.round(performance.now() - t); if (took[name] > 1000) report.warnings.push(`dial: ${name} took ${took[name]} ms`); return v; };
    group.name = 'dial';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; group.add(o); return o; };
    const grain = clock('grain', grainTile), sharp = renderer.capabilities.getMaxAnisotropy(); grain.anisotropy = sharp;
    const map = new THREE.CanvasTexture(clock('print', () => paint(Math.min(4096, renderer.capabilities.maxTextureSize), face))); map.colorSpace = THREE.NoColorSpace; map.anisotropy = sharp;
    const color = (c) => ({ value: new THREE.Color(c || '#000') });
    const uniforms = { uGrain: { value: grain }, uPale: color(face.pale), uDark: color(face.dark), uInk: color(face.ink), uRidge: color(face.ridge), uValley: color(face.valley), uFans: { value: new THREE.Vector4(...face.fans.flat()) }, uGrit: { value: new THREE.Vector3(face.strokes, face.grain, face.cut) } };
    add(plateGeometry(face), Object.assign(seen(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0 }), face, uniforms), { map }), 'dial');
    if (face.numerals !== 'black') {
      const m = polish(metals[face.numerals].polished.clone(), 0.42, 0.98, 0.4), z = D.dialZ + D.markerH, all = NUMERALS.map((n) => DIAL[n]);
      m.roughness = 0.16; m.normalMap = clock('domes', () => domes([...all, DIAL.LEG], { half: HALF, wide: 0.1 })); m.normalMap.anisotropy = sharp;
      add(raised([...all.map((outlines) => ({ outlines, z })), { outlines: DIAL.LEG, z: z - 0.012 }], { low: D.dialZ - 0.03, nip: 0.014, half: HALF }), m, 'numerals');
    }
    report.dialMs = took;
    return { group, dispose() { grain.dispose(); } };
  }
  return { buildDial };
}
