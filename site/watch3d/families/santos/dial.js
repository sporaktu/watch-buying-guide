// The dial in its seven faces (faces.js) and two sizes: the plate with its print and its date window, the date under it (large only), and the
// raised steel numerals of the green, blue and gray dials. The hands are hands.js.
// - The plate is painted once as a plan, one thing to a channel: where the print is, where something shades the ground, how high the print
//   stands. The shader gives every point the color read off the maker's pictures and works back from it through the stage's tone curve
//   (families/rolex-sunray.js: sent()), so a white dial never burns out and a dark one never turns gray. The light on a matt white dial at
//   that point, with the hands' shadows and the night in it, dims it. The weaves are drawn from one small tile of grain.
// - Outlines of numerals and words: lettering.js, in mm. The raised numerals are cut from the same outlines; their dome is a normal map.
import * as THREE from '../../vendor/three.module.js';
import { mmCanvas } from '../../kit/type.js';
import { SENT, sent, DAY } from '../rolex-sunray.js';
import { faceOf, polish } from './faces.js';
import { DIAL, trace } from './lettering.js';
import { TILE, STROKES as WEAVING, grainTile, figure, smallWord, plates, raised, domes } from './print.js';
import { roundRect } from './size.js';

const DEG = Math.PI / 180;

// The figures of the date, as lines down the middle of their strokes in a box 1 wide and 1 high.
const FIGURES = {
  0: 'M0 .68C0 .87 .2 1 .5 1C.8 1 1 .87 1 .68L1 .32C1 .13 .8 0 .5 0C.2 0 0 .13 0 .32Z', 1: 'M.5 0L.5 1',
  2: 'M.02 .76C.04 .92 .24 1 .5 1C.8 1 .98 .9 .98 .74C.98 .56 .75 .45 .4 .28C.15 .16 .02 .1 0 0L1 0',
  3: 'M.04 .8C.06 .92 .25 1 .5 1C.78 1 .94 .9 .94 .77C.94 .63 .78 .54 .45 .54M.45 .54C.82 .54 1 .42 1 .27C1 .12 .82 0 .5 0C.22 0 .02 .1 0 .24',
  4: 'M.74 0L.74 1L0 .3L1 .3', 5: 'M.92 1L.12 1L.04 .5C.14 .58 .3 .62 .5 .62C.82 .62 1 .5 1 .31C1 .12 .8 0 .5 0C.24 0 .04 .08 0 .22',
  6: 'M.94 .8C.9 .93 .75 1 .52 1C.2 1 0 .85 0 .6L0 .31C0 .12 .18 0 .5 0C.82 0 1 .12 1 .3C1 .48 .82 .6 .5 .6C.2 .6 0 .48 0 .31',
  7: 'M0 1L1 1C.7 .65 .42 .35 .34 0',
  8: 'M.5 1C.78 1 .94 .9 .94 .77C.94 .64 .78 .54 .5 .54C.22 .54 .06 .64 .06 .77C.06 .9 .22 1 .5 1ZM.5 .54C.82 .54 1 .42 1 .27C1 .12 .82 0 .5 0C.18 0 0 .12 0 .27C0 .42 .18 .54 .5 .54Z',
  9: 'M.06 .2C.1 .07 .25 0 .48 0C.8 0 1 .15 1 .4L1 .69C1 .88 .82 1 .5 1C.18 1 0 .88 0 .7C0 .52 .18 .4 .5 .4C.8 .4 1 .52 1 .69',
};

export default function (size) {
  const { D } = size;
  // NOT IN DIMS, all [R] off m/rect-large.png and m/rect-medium.png, mm. SET: whose lettering; the large set is the one with a date at 6.
  const SET = size.own('dial', 'SET', 'large'), glyphs = DIAL[SET], dated = !glyphs.VI;
  const LINE = 0.065, STROKE = 0.055;                                         // the two lines of the track, and its minute strokes
  const BLOCK = size.own('dial', 'BLOCK', 0.59);                              // the solid blocks at the hours, across
  const SECRET = size.own('dial', 'SECRET', { x: -5.83, y: -10.98, w: 1.84, deg: 50.6 });   // the tiny CARTIER: its middle, length and slope
  const THIN = size.own('dial', 'THIN', [[-5.07, -10.0], [-6.48, -11.84]]);  // the plain thin leg in its place, 0.09 wide
  const SWISS = size.own('dial', 'SWISS', { cap: 0.34, y: -12.53, at: [[-3.73, -1.76], [1.85, 3.6]] });    // SWISS and MADE: height, middle, left and right end
  const WIN = { frame: [-1.41, 1.43, -12.3, -8.6, 0.3], line: 0.07, step: [-1.17, 1.21, -11.99, -8.85, 0.1], open: [-0.96, 1.01, -11.81, -9.08, 0.15], drop: 0.14, disc: 0.35 };
  // of a figure's middle line: height and width, stroke, gap between two figures, and the width when both are wide. The bold ones are 2.1 high in all
  const DATE = { thin: { h: 1.42, w: 0.85, stroke: 0.13, gap: 0.22, both: 0.58, y: -10.44 }, bold: { h: 1.87, w: 0.4, stroke: 0.27, gap: 0.2, both: 0.4, y: -10.44 } };
  const HALF = Math.max(D.dialX, D.dialY) + 0.05, SUNK = 0.05;
  const sunk = [D.trackX - D.trackW - 0.16, D.trackY - D.trackW - 0.16, 0.22];   // [R] the sunk square of the black dial, a little inside the track
  const boxed = ([x0, x1, y0, y1, r], grow = 0) => roundRect((x1 - x0) / 2 + grow, (y1 - y0) / 2 + grow, Math.max(0.02, r + grow), 6, 1).map(([a, b]) => [a + (x0 + x1) / 2, b + (y0 + y1) / 2]);
  const numerals = Object.keys(glyphs).filter((g) => /^[IVX]+$/.test(g));
  const leg = () => { const [[ax, ay], [bx, by]] = THIN, l = Math.hypot(bx - ax, by - ay), u = (ay - by) / l * 0.045, w = (bx - ax) / l * 0.045; return [[ax + u, ay + w], [bx + u, by + w], [bx - u, by - w], [ax - u, ay - w]]; };

  // -------------------------------------------------------------------------------------------------------------- the print
  const path = (x, p) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); };
  /** The strokes of the track, each the piece of a line to the center that lies between the track's two edges. */
  const STROKES = Array.from({ length: 60 }, (_, i) => {
    const s = Math.sin(i * 6 * DEG), c = Math.cos(i * 6 * DEG), hx = D.trackX, hy = D.trackY, w = D.trackW;
    const reach = (x, y) => Math.min(x / Math.max(1e-9, Math.abs(s)), y / Math.max(1e-9, Math.abs(c)));
    const flat = hy / Math.max(1e-9, Math.abs(c)) < hx / Math.max(1e-9, Math.abs(s));     // it crosses the upper or lower side
    if (i % 5) { const a = reach(hx - LINE / 2, hy - LINE / 2), b = reach(hx - w + LINE / 2, hy - w + LINE / 2); return { a: [s * a, c * a], b: [s * b, c * b] }; }
    const cut = (side, inn) => { const px = c * side * BLOCK / 2, py = -s * side * BLOCK / 2, t = flat ? (Math.sign(c) * (hy - inn) - py) / c : (Math.sign(s) * (hx - inn) - px) / s; return [px + s * t, py + c * t]; };
    return { block: [cut(1, 0.01), cut(-1, 0.01), cut(-1, w - 0.01), cut(1, w - 0.01)] };
  });
  /** Everything printed, each piece drawn by put(fill or stroke width): once for the ink, and wider for the slope of its edge. */
  function print(x, face, grow = 0) {
    const fill = (rule = 'nonzero') => { x.fill(rule); if (grow) { x.lineWidth = grow; x.stroke(); } };
    const line = (w) => { x.lineWidth = w + grow; x.stroke(); };
    x.lineJoin = 'round'; x.lineCap = 'butt';
    if (face.track) {
      path(x, roundRect(D.trackX - LINE / 2, D.trackY - LINE / 2, D.trackR - LINE / 2, 10, 1)); line(LINE);
      path(x, roundRect(D.trackX - D.trackW + LINE / 2, D.trackY - D.trackW + LINE / 2, D.trackR * 0.62, 10, 1)); line(LINE);
      x.beginPath(); for (const s of STROKES) if (s.a) { x.moveTo(...s.a); x.lineTo(...s.b); } line(STROKE);
      for (const s of STROKES) if (s.block) { path(x, s.block); fill(); }
    }
    const words = [glyphs.CARTIER]; if (face.auto) words.push(glyphs.AUTOMATIC);
    if (face.numerals && face.numerals !== 'steel') for (const n of numerals) words.push(glyphs[n]);
    for (const w of words) { x.beginPath(); trace(x, w); fill('evenodd'); }
    if (face.secret) {
      const all = glyphs.CARTIER.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), k = SECRET.w / (x1 - x0);
      x.save(); x.translate(SECRET.x, SECRET.y); x.rotate(SECRET.deg * DEG); x.beginPath(); trace(x, glyphs.CARTIER, k, -(x0 + x1) / 2 * k, -(Math.min(...ys) + Math.max(...ys)) / 2 * k); x.fill('evenodd');
      x.lineWidth = 0.012; x.stroke(); x.restore();
    }
    if (dated && face.track) { path(x, boxed(WIN.frame, -WIN.line / 2)); line(WIN.line); }
    if (!grow) ['SWISS', 'MADE'].forEach((w, i) => smallWord(x, w, SWISS.at[i], SWISS.y, SWISS.cap, 0.05));
  }
  /** The plan of the plate. Red: 255 less the ink. Green: 255 less the shade. Blue: how high the print stands. */
  function paint(px, face) {
    const { c, x, k } = mmCanvas(px, HALF);
    x.fillStyle = '#ffff00'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    // the shade of the bezel's ring along the edge, and close round what stands on the dial or is sunk in it
    x.globalCompositeOperation = 'multiply'; x.lineJoin = 'round';
    path(x, roundRect(D.dialX + 0.1, D.dialY + 0.1, D.dialR, 12, 1));
    for (const w of [3.4, 2.7, 2.1, 1.6, 1.2, 0.85, 0.55, 0.3]) { x.strokeStyle = 'rgba(255,0,255,0.028)'; x.lineWidth = w; x.stroke(); }
    if (face.numerals === 'steel') {
      x.fillStyle = '#ff00ff';
      for (const [blur, d, a] of [[0.07, 0.015, 0.75], [0.3, 0.1, 0.4]]) { x.shadowColor = `rgba(255,0,255,${a})`; x.shadowBlur = blur * k; x.shadowOffsetX = d * 0.6 * k; x.shadowOffsetY = d * k; x.beginPath(); for (const n of numerals) trace(x, glyphs[n]); x.fill('evenodd'); }
      x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetX = x.shadowOffsetY = 0;
    }
    if (face.weave === 'lines') { path(x, roundRect(...sunk, 8, 1)); for (const w of [0.22, 0.12, 0.05]) { x.strokeStyle = 'rgba(255,0,255,0.22)'; x.lineWidth = w; x.stroke(); } }
    x.globalCompositeOperation = 'darken'; x.fillStyle = x.strokeStyle = '#00ffff'; print(x, face);
    x.globalCompositeOperation = 'lighten';
    for (const [grow, h] of [[0.075, 70], [0.035, 160], [0, 255]]) { x.fillStyle = x.strokeStyle = `rgb(0,0,${h})`; print(x, face, grow); }
    return c;
  }
  const texture = (c, renderer) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };

  // ------------------------------------------------------------------------------------------------------------- the plate
  function plateGeometry(face) {
    const m = plates(HALF), z = D.dialZ, holes = [];
    if (dated) {
      const step = boxed(WIN.step), open = boxed(WIN.open);
      holes.push(step); m.band(step, z, open, z - WIN.drop, -1); m.band(open, z - WIN.drop, open, z - WIN.disc - 0.05, -1);
    }
    if (face.weave === 'lines') {
      const a = roundRect(...sunk, 8, 1), b = roundRect(sunk[0] - 0.05, sunk[1] - 0.05, sunk[2] - 0.05, 8, 1);
      holes.push(a); m.band(a, z, b, z - SUNK, -1); m.face(b, [], z - SUNK);
    }
    m.face(roundRect(D.dialX, D.dialY, D.dialR, 16, 1), holes, z);
    return m.geometry();
  }

  // lamps, in the dial's axes: the first to the upper left as the stage's key lamp, the second to the upper right. A groove shines when it lies
  // square to the way half between lamp and eye, so the fans swing as the watch turns [R] where they stand from straight on
  const SHADER = `uniform sampler2D uGrain; uniform vec3 uPale; uniform vec3 uDark; uniform vec3 uRim; uniform vec3 uInk; uniform vec4 uFans; uniform float uNoise;
    varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;
    ${SENT}
    ${WEAVING}`;
  const WEAVE = {
    // satin: a wide, weak light over the grain, which goes from the upper left to the other side as the watch is tipped
    opaline: 'tone = uPale * ( 1.0 + uNoise * grain ); tone *= 0.9 + 0.1 * smoothstep( - 1.1, 0.9, dot( at, normalize( vec2( - 0.5, 0.65 ) - 2.0 * eye.xy ) ) / HALF );',
    plain: 'tone = uPale * ( 1.0 + uNoise * grain ) * ( 1.0 + 0.5 * pow( max( half1.z, 0.0 ), 40.0 ) );',
    sun: `{
      float s = 0.6 * strokes( at, far, 0.03, 1.1 ) + 0.4 * strokes( at, far, 0.09, 2.5 ), fade = 1.0 - smoothstep( 0.68, 1.5, far / ${D.trackX.toFixed(3)} );
      vec2 swung = normalize( ray + vec2( - ray.y, ray.x ) * s * 0.16 );
      float f = clamp( uFans.x * fan( swung, half1, uFans.y ) + uFans.z * fan( swung, half2, uFans.w ), 0.0, 1.1 );
      tone = mix( uDark, uPale, f ) * ( 1.0 + 0.55 * s );
      tone = mix( uRim * ( 1.0 + 0.25 * f ), tone, fade ) * ( 1.0 + uNoise * grain * mix( 1.6, 0.7, fade ) );
    }`,
    lines: `if ( max( abs( at.x ) - ${sunk[0].toFixed(3)}, abs( at.y ) - ${sunk[1].toFixed(3)} ) < 0.0 ) {
      float s = texture2D( uGrain, vec2( at.x / ${(TILE * 0.035).toFixed(3)}, at.y / ${(TILE * 6).toFixed(1)} ) ).r + texture2D( uGrain, vec2( at.x / ${(TILE * 0.11).toFixed(3)} + 0.3, at.y / ${(TILE * 9).toFixed(1)} + 0.4 ) ).r - 1.0;
      float shine = pow( max( 0.0, 1.0 - half1.y * half1.y ), 14.0 ) + 0.6 * pow( max( 0.0, 1.0 - half2.y * half2.y ), 14.0 );
      tone = uPale * ( 0.95 + 0.75 * s ) * ( 1.0 + 1.3 * shine );
    } else {
      float turn = atan( at.y, at.x ) / 6.2832, d = 1.0 / ( 6.2832 * far * far ), l = 1.0 / ( 0.03 * ${TILE}.0 );
      vec2 dx = dFdx( at ), dy = dFdy( at ), side = vec2( - at.y, at.x ) * d;
      float s = textureGrad( uGrain, vec2( far * l, turn ), vec2( dot( ray, dx ) * l, dot( side, dx ) ), vec2( dot( ray, dy ) * l, dot( side, dy ) ) ).r - 0.5;
      vec2 tangent = vec2( - ray.y, ray.x );
      tone = uPale * ( 1.0 + 0.4 * s + uNoise * grain ) * ( 0.92 + 1.1 * fan( tangent, half1, 9.0 ) + 0.7 * fan( tangent, half2, 9.0 ) );
    }`,
    patent: `{
      vec2 slope = ( texture2D( uGrain, at / 5.2 ).gb - 0.5 ) * 2.0; vec3 n = normalize( vec3( - slope * 0.16, 1.0 ) );
      tone = uPale * ( 1.0 + 0.5 * dot( slope, vec2( 0.62, - 0.78 ) ) * ( 1.0 - ink ) ) + vec3( 0.3 ) * pow( max( dot( n, half1 ), 0.0 ), 70.0 ) + vec3( 0.16 ) * pow( max( dot( n, half2 ), 0.0 ), 70.0 );
    }`,
  };
  /** m, a white matt material, made to show the face. date: it is the disc under the window, whose picture is painted in color. */
  function seen(m, face, uniforms, date) {
    Object.assign(m, { clearcoat: 0, specularIntensity: 0, roughness: 1 });
    const LIT = `float lit = min( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY}, ${face.weave === 'opaline' ? '1.0' : '1.05'} );${face.weave === 'opaline' ? ' lit *= 1.0 + 0.6 * smoothstep( 0.2, 0.5, lit ) * ( 1.0 - lit );' : ''}`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      if (date) {
        s.fragmentShader = `uniform sampler2D uGrain; ${SENT}\n${s.fragmentShader.replace('#include <map_fragment>', 'vec4 plan = texture2D( map, vMapUv );')
          .replace('#include <opaque_fragment>', `{ ${LIT} float g = texture2D( uGrain, vMapUv * 0.35 ).r - 0.5; outgoingLight = sent( plan.rgb * ( 1.0 + ${face.figures === 'thin' ? '0.35' : '0.12'} * g ) ) * lit; }\n#include <opaque_fragment>`)}`;
        return;
      }
      s.vertexShader = 'varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vDialX = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vDialY = ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; vDialN = normal;
        vDialEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${D.dialZ.toFixed(2)}, 1.0 ) ).xyz;`);
      s.fragmentShader = `#define HALF ${HALF.toFixed(4)}\n${SHADER}\n${s.fragmentShader
        .replace('#include <map_fragment>', 'vec4 plan = texture2D( map, vMapUv, - 0.7 );')
        .replace('#include <opaque_fragment>', `{
          vec2 at = ( vMapUv - 0.5 ) * 2.0 * HALF; float far = max( length( at ), 0.3 ), ink = 1.0 - plan.r; vec2 ray = at / far;
          vec3 dialZ = cross( vDialX, vDialY ), look = normalize( vDialEye ), eye = vec3( dot( look, vDialX ), dot( look, vDialY ), dot( look, dialZ ) );
          vec3 half1 = normalize( eye + normalize( vec3( - 0.6, 0.715, 0.62 ) ) ), half2 = normalize( eye + normalize( vec3( 0.68, 0.612, 0.62 ) ) ), facing = normalize( vDialN );
          float grain = 2.0 * texture2D( uGrain, at / ${(TILE * 0.03).toFixed(3)} ).r - 1.0, cut = 1.0 - smoothstep( 0.9, 0.99, facing.z );
          vec3 tone; ${WEAVE[face.weave]}
          // the sides of the date window and of the sunk square: the light comes from the upper left
          float side = dot( facing.xy, vec2( - 0.8, 0.6 ) );
          tone = mix( tone, tone * ( 0.8 + 0.2 * side ) + ${face.weave === 'opaline' ? '0.0' : '0.12'} * pow( max( side, 0.0 ), 2.0 ), cut );
          // the slope of the print's edge
          vec2 e = vec2( ${(0.018 / (2 * HALF)).toFixed(6)}, 0.0 );
          vec2 slope = vec2( texture2D( map, vMapUv - e.xy ).b - texture2D( map, vMapUv + e.xy ).b, texture2D( map, vMapUv - e.yx ).b - texture2D( map, vMapUv + e.yx ).b );
          float edge = dot( slope, normalize( half1.xy + vec2( - 0.3, 0.4 ) ) ) * ( 1.0 - cut );
          ${face.struck
            ? 'vec3 done = mix( tone, tone * 0.62 + uInk * 0.32, ink ); done = edge > 0.0 ? mix( done, vec3( 0.8 ), min( 1.3 * edge, 0.9 ) ) : done * ( 1.0 + 0.9 * max( 1.2 * edge, - 0.85 ) );'
            : `vec3 done = mix( tone, uInk, pow( ink, ${face.ink.startsWith('#1') ? '0.7' : '1.0'} ) ) + ${face.ink.startsWith('#1') ? '0.05 * max( edge, 0.0 ) * ink' : '0.0'};`}
          ${LIT}
          outgoingLight = sent( max( done, 0.0 ) ) * plan.g * lit;
        }
        #include <opaque_fragment>`)}`;
    };
    m.customProgramCacheKey = () => `santos dial ${SET} ${date ? `date ${face.figures}` : `${face.weave} ${!!face.struck} ${face.ink}`}`;
    return m;
  }

  // ---------------------------------------------------------------------------------------------------- the raised numerals
  // their tops at D.markerH, the thin leg of the V a hair lower, so that no two tops lie in one plane
  const TOP = D.dialZ + D.markerH, NIP = 0.014;    // [E] the broken edge round their tops
  const steel = () => raised([...numerals.map((g) => ({ outlines: glyphs[g], z: TOP })), { outlines: [leg()], z: TOP - 0.012 }], { low: D.dialZ - 0.03, nip: NIP, half: HALF });

  // ------------------------------------------------------------------------------------------------------------- the date
  const PAD = 0.25, PATCH = [WIN.open[0] - PAD, WIN.open[1] + PAD, WIN.open[2] - PAD, WIN.open[3] + PAD];
  /** The piece of the disc that shows, with one day on it. Only that piece is made: it is painted again when the date turns. */
  function paintDay(c, face, day) {
    const [x0, x1, y0, y1] = PATCH, k = c.width / (x1 - x0), x = c.getContext('2d'), F = DATE[face.figures], text = String(day), wide = [...text].filter((d) => d !== '1').length;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = face.disc; x.fillRect(0, 0, c.width, c.height);
    // the opening's edge shades the disc under it, from above and from the left
    for (const [ex, ey] of [[0, 0.75], [0.45, 0]]) {
      const far = PAD + ex + ey, g = x.createLinearGradient(0, 0, ex && far * k, ey && far * k);
      for (const [d, a] of [[0, 0.5], [PAD / far, 0.45], [(PAD + far) / 2 / far, 0.16], [1, 0]]) g.addColorStop(d, `rgba(0,0,0,${a})`);
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    }
    x.setTransform(k, 0, 0, -k, -x0 * k, y1 * k);
    x.strokeStyle = x.fillStyle = face.digits; x.lineWidth = F.stroke; x.lineJoin = 'round'; x.lineCap = face.figures === 'thin' ? 'round' : 'butt';
    const w = wide > 1 ? F.both : F.w, each = [...text].map((d) => (d === '1' ? 0 : w)), total = each.reduce((s, q) => s + q + F.stroke, F.gap * (text.length - 1));
    let left = (WIN.open[0] + WIN.open[1]) / 2 - total / 2 + F.stroke / 2;
    [...text].forEach((d, i) => {
      const y = F.y - F.h / 2;
      if (d === '1' && face.figures === 'bold') { const e = F.stroke / 2, foot = y - e, top = y + F.h + e; path(x, [[left - e, foot], [left + e, foot], [left + e, top], [left - e * 0.35, top], [left - e * 0.95, top - 0.24], [left - e * 1.8, top - 0.36], [left - e * 1.8, top - 0.53], [left - e, top - 0.53]]); x.fill(); }
      else if (d === '1') { x.beginPath(); x.moveTo(left, y); x.lineTo(left, y + F.h); x.stroke(); }
      else figure(x, FIGURES[d], left, y, w, F.h);
      left += each[i] + F.stroke + F.gap;
    });
  }

  function buildDial({ renderer, report, model, metals }) {
    if (dated && -WIN.frame[2] > D.dialY) report.warnings.push(`dial: the date window lies outside the dial: this size's dims.js gives no dial SET`);
    const face = faceOf(model.dial), group = new THREE.Group(), free = [];
    group.name = 'dial';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; group.add(o); return o; };
    const grain = grainTile(); grain.anisotropy = renderer.capabilities.getMaxAnisotropy(); free.push(grain);
    const map = texture(paint(Math.min(4096, renderer.capabilities.maxTextureSize), face), renderer);
    const color = (c) => ({ value: new THREE.Color(c) }), ground = face.pale || face.ground, fans = face.fans || [[0, 1], [0, 1]];
    const uniforms = { uGrain: { value: grain }, uPale: color(ground), uDark: color(face.dark || ground), uRim: color(face.rim || ground), uInk: color(face.ink), uFans: { value: new THREE.Vector4(...fans.flat()) }, uNoise: { value: face.grain } };
    const white = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0 });
    add(plateGeometry(face), Object.assign(seen(white(), face, uniforms), { map }), 'dial');

    if (face.numerals === 'steel') {
      const m = polish(metals.steel.polished.clone(), 0.1, 0.9, 0.4);
      m.roughness = 0.16; m.normalMap = domes([...numerals.map((g) => glyphs[g]), [leg()]], { half: HALF, soft: 0.15 });     // [E] soft m.normalMap.anisotropy = map.anisotropy;
      add(steel(), m, 'numerals');
    }

    let shown = 0, turnTo = () => {};
    if (dated) {
      const [x0, x1, y0, y1] = PATCH, c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * (y1 - y0) / (x1 - x0));
      const day = new THREE.CanvasTexture(c); day.colorSpace = THREE.SRGBColorSpace; day.anisotropy = map.anisotropy;
      add(new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, D.dialZ - WIN.disc), Object.assign(seen(white(), face, { uGrain: { value: grain } }, true), { map: day }), 'date disc');
      turnTo = (d) => { if (d === shown) return; shown = d; paintDay(c, face, d); day.needsUpdate = true; };
      turnTo(1);
    }
    return { group, tick: (date) => turnTo(date.getDate()), dispose() { for (const t of free) t.dispose(); } };
  }
  return { buildDial };
}
