// The dials of the small Constellations: the plate with its ground and print, the wall round it, and the round date window of the 29.
//
// A dial is given the colours that must be seen (faces.js), and the shader works back from them through the stage's tone curve and light,
// as on the Datejust: seenPlate(), sent() and SENT are families/rolex-sunray.js's. The grounds are this watch's own:
//   sunray      brushed in rays under clear lacquer. Where the pale and dark rays lie was fitted to about 300 spots on each of the maker's
//               fronts (3.6 to 5.1 levels of 255 off on average) [R]. Each fan answers to a lamp of its own and swings as the watch turns
//   lacquer     black gloss with the soft light of the sky at its top
//   pearl       the shell of kit/pearl.js
//   silk        fine lines ruled two ways, 66 degrees up to either side, in long lozenges: one way, the other, or both [R] 131.10.29.20.52.001
//   crystal     a fine frosted grain [R] 131.20.29.20.02.002
//   aventurine  dark blue glass with flakes at three depths, each at its own slant, so other ones light up as the watch turns [R] 131.20.29.20.53.002
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe } from '../../kit/geo.js';
import { letters, mmCanvas, onCircle } from '../../kit/type.js';
import { relief } from '../../kit/gems.js';
import { pearlTexture, PEARL_SHINE } from '../../kit/pearl.js';
import { DAY, SENT, seenPlate, sent } from '../rolex-sunray.js';
import { OMEGA, STAR, fillShapes, scaled, strokeScript, wordmark } from './letters.js';
import { fit } from './finish.js';

const linear = (c) => (Array.isArray(c) ? new THREE.Color().setRGB(...c.map((v) => v / 255), THREE.SRGBColorSpace) : new THREE.Color(c));

export default (size) => {
  const { D, own } = size;
  const HALF = D.dialR + 0.02, DATED = D.dateY !== undefined;
  // [R] the print of the 28: [middle x, feet y, width] of the wordmark and its pen; the script's length and feet; SWISS and MADE: their middle's
  // distance out, height, and for each word its angle from 6 (clockwise) and its width
  // The dials with diamonds have the wordmark and the omega a little higher and bolder [R]: `diamond` holds what is theirs
  const WORD = own('dial', 'WORD', { x: 0.03, y: 3.26, wide: 4.74, high: 0.87, pen: 0.15, diamond: { y: 3.66, wide: 4.82, high: 0.9, pen: 0.185 } });
  const NAME = own('dial', 'NAME', { x: -0.01, y: -3.94, long: 5.6 });
  const SWISS = own('dial', 'SWISS', { r: 9.72, cap: 0.3, words: [['SWISS', 9.75, 1.73], ['MADE', -8.65, 1.5]] });
  const LINES = own('dial', 'LINES', []);              // the Co-Axial's two lines: [text, middle's y, height, width]
  const TRACK = own('dial', 'TRACK', null);            // the baton 29's minute strokes: { r0, r1, wide, short: [r0, r1] of the one between SWISS and MADE }
  const LOGO = own('markers', 'LOGO', { y: 4.46, high: 1.4, wide: 1.68, diamond: { y: 4.82 } }), SIGN = own('markers', 'SIGN', { y: -5.02, r: 0.685 });
  const BATON = own('markers', 'BATON', { out: 0.34, in: 0.168 }), GEM = own('markers', 'GEM', { r: 8.58, holder: 0.77, stone: 0.6 });
  const lookOf = (table, face) => (face.markers === 'diamond' ? { ...table, ...table.diamond } : table);
  const hours = () => Array.from({ length: 12 }, (_, i) => i).filter((i) => !(DATED && i === 6));

  // ------------------------------------------------------------------------------------------------- the plan: print and shade
  /** Red: the print. Green: the shade round what stands on the dial. 255 is none of either. */
  function paintPlan(px, face) {
    const word = lookOf(WORD, face), logo = lookOf(LOGO, face), swiss = lookOf(SWISS, face);
    const { c, x, k } = mmCanvas(px, HALF);
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, px, px); x.setTransform(k, 0, 0, -k, px / 2, px / 2);
    x.globalCompositeOperation = 'multiply';
    // the shade: the parts themselves drawn far off the canvas, their blurred shadows on it
    const FAR = 4 * px, shade = (draw, blur, keep, dx = 0, dy = 0) => {
      x.save(); x.shadowColor = `rgb(255,${Math.round(255 * keep)},255)`; x.shadowBlur = blur * k; x.shadowOffsetX = FAR + dx * k; x.shadowOffsetY = -dy * k;
      x.fillStyle = '#000'; x.translate(-FAR / k, 0); draw(); x.restore();
    };
    const stands = () => {
      for (const i of hours()) {
        x.save(); x.rotate(-i * 30 * DEG); x.beginPath();
        if (face.markers === 'diamond') x.arc(0, GEM.r, GEM.holder, 0, TAU);
        else { x.moveTo(-BATON.in, D.markerR0); x.lineTo(BATON.in, D.markerR0); x.lineTo(BATON.out, D.markerR1); x.lineTo(-BATON.out, D.markerR1); x.closePath(); }
        x.fill(); x.restore();
      }
      fillShapes(x, [scaled(OMEGA, logo.high, 0, logo.y, logo.wide / 1.15)]);
      fillShapes(x, [{ outline: STAR.map(([a, b]) => [a * SIGN.r, SIGN.y + b * SIGN.r]), holes: [] }]);
      if (DATED) { x.beginPath(); x.arc(0, D.dateY, D.dateFrameR, 0, TAU); x.fill(); }
    };
    shade(stands, 0.12, 0.45); shade(stands, 0.35, 0.8, 0.06, -0.1);
    // the print
    x.fillStyle = x.strokeStyle = 'rgb(0,255,255)';
    const wide = (w) => { const xs = w.flatMap((s) => s.outline.map((p) => p[0])); return Math.max(...xs) - Math.min(...xs); };
    const bare = wide(wordmark(word.pen, 0)), gap = (word.wide / word.high - bare) / 4;
    fillShapes(x, wordmark(word.pen, gap).map((s) => scaled(s, word.high, word.x, word.y)));
    strokeScript(x, NAME.long, NAME.x, NAME.y);
    for (const [text, y, cap, fit] of LINES) { x.save(); x.translate(0, y); letters(x, text, cap, { weight: 500, fit }); x.restore(); }
    // the maker's wide capitals: Jost pulled out to the width read off the pictures
    for (const [text, at, fit] of swiss.words) {
      const STRETCH = 1.42, chars = [...text]; x.save(); x.font = `600 ${swiss.cap / 0.7 * 100}px Jost`;
      const w = chars.map((ch) => x.measureText(ch).width / 100 * STRETCH), space = (fit - w.reduce((a, b) => a + b, 0)) / (chars.length - 1); x.restore();
      let s = -fit / 2;
      chars.forEach((ch, i) => {
        const mid = s + w[i] / 2; s += w[i] + space;
        onCircle(x, swiss.r, 180 + at - mid / swiss.r / DEG, () => { x.scale(STRETCH, 1); letters(x, ch, swiss.cap, { weight: 600 }); }, true);
      });
    }
    if (TRACK && face.markers === 'baton') for (let m = 0; m < 60; m++) {
      if (m % 5 === 0 && m !== 30) continue;
      const [a, b] = m === 30 ? TRACK.short : [TRACK.r0, TRACK.r1];
      if (m === 29 || m === 31) continue;
      x.save(); x.rotate(-m * 6 * DEG); x.fillRect(-TRACK.wide / 2, a, TRACK.wide, b - a); x.restore();
    }
    return c;
  }

  // ------------------------------------------------------------------------------------------------- the grounds
  // Fans of the brushing: [the middle's angle, clockwise from 12; how far it leans on over the dial's radius; half width; strength], and the
  // slope of the whole towards the edge [R]. A fan of the coloured dials is a dark one, between two pale ones
  const FANS = {
    'north-south': { fans: [[339, 38, 46, 0.62], [29, 11, 60, 0.52], [185, -16, 24, 0.63]], base: 0, out: -0.43 },
    peacock: { fans: [[312, 19, 22, 0.81], [182, 16, 10, 0.67], [16, -43, 31, 0.6]], base: 0.11, out: -0.45 },
    'four-eight': { fans: [[179, 1, 15, 0.84], [38, -61, 35, 0.41], [313, 61, 42, 0.47]], base: 0, out: -0.37 },
  };
  const HASH = `
    float hash1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
    vec3 hash3( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
    float cloud( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash1( i ), hash1( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash1( i + vec2( 0.0, 1.0 ) ), hash1( i + 1.0 ), f.x ), f.y ); }`;
  const EVEN = 'vec3 even( vec2 at ) { return mix( uPale, uDark, 0.5 - 0.5 * at.y / DIAL_R ); }';
  // Near white the stage's tone curve squeezes a pattern to about a quarter, and the grounds are written for that. Where less light falls (the display
  // case, a hand's shadow) nothing squeezes it, and silk and pearl stood out four times too strong: there the pattern is held back by as much.
  const PALE = new Set(['pearl', 'silk', 'crystal']);
  const STEADY = [`{
          float day = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY};
          vec3 plain = even( at );
          tone = plain * ( 1.0 + ( tone / plain - 1.0 ) * mix( 0.25, 1.0, smoothstep( 0.6, 1.0, day ) ) );
        }`];
  const GROUND = {
    sunray: `uniform vec3 uDark; uniform vec3 uPale; uniform vec4 uFans[ 3 ]; uniform vec2 uBase;
      vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
        float q = min( length( at ) / DIAL_R, 1.0 ) - 0.65, here = atan( ray.x, ray.y ), light = uBase.x + uBase.y * q;
        for ( int i = 0; i < 3; i ++ ) {
          float a = uFans[ i ].x + uFans[ i ].y * q;
          // the lamp a fan answers to lies square to it, on the upper left side; seen aslant, the way half between lamp and eye turns, and the fan with it
          vec2 u = vec2( cos( uFans[ i ].x ), - sin( uFans[ i ].x ) );
          u *= dot( u, vec2( - 0.6, 0.8 ) ) < 0.0 ? - 0.6 : 0.6;
          vec2 l = u + eye.xy;
          a -= atan( u.x * l.y - u.y * l.x, dot( u, l ) );
          float off = mod( here - a + 3.14159265, 6.2831853 ) - 3.14159265;
          light += uFans[ i ].w * exp( - 0.5 * off * off / ( uFans[ i ].z * uFans[ i ].z ) );
        }
        return mix( uDark, uPale, clamp( light, 0.0, 1.0 ) );
      }`,
    lacquer: `uniform vec3 uDark; uniform vec3 uPale;
      vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
        float s = clamp( dot( at / DIAL_R - 1.3 * eye.xy, vec2( - 0.24, 0.97 ) ), 0.0, 1.15 );
        return uDark + uPale * s * s * s;
      }`,
    pearl: `uniform vec3 uDark; uniform vec3 uPale; uniform sampler2D uPearl;
      ${PEARL_SHINE}${HASH}${EVEN}
      vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
        vec2 u = at.yx / ( 2.3 * DIAL_R ) + 0.5;
        vec3 p = 0.5 * ( texture2D( uPearl, u, 1.0 ).rgb + texture2D( uPearl, u + 0.004, 2.0 ).rgb );   // read soft: near white its steps would show
        float g = dot( p, vec3( 0.3, 0.55, 0.15 ) ), s = 2.0 * g * pearlShine( p, normalize( eye + lamp ).xy ) - 1.0;
        // [R] all but white: 251 in most places, soft bluish grey clouds down to 234, and a fine curdled bloom over it
        float grey = 0.12 * smoothstep( 0.12, - 0.36, s ), bloom = 0.04 * ( cloud( at * 1.6 + 3.0 ) - 0.5 ) + 0.025 * ( cloud( at * 4.3 + 9.0 ) - 0.5 );
        vec3 tint = mix( vec3( 1.0 ), p / max( g, 0.1 ), 0.12 );
        return even( at ) * tint * ( 0.985 - grey + bloom );
      }`,
    silk: `uniform vec3 uDark; uniform vec3 uPale;
      ${HASH}${EVEN}
      vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
        const vec2 A = vec2( - 0.9135, 0.4067 ), B = vec2( 0.9135, 0.4067 );      // square to the two ways of the lines
        vec2 s = vec2( dot( at, A ), dot( at, B ) );
        // each strip of either way fades in and out along its length
        vec2 strip = s / 0.42, id = floor( strip + 0.5 );
        float a = smoothstep( 0.32, 0.62, cloud( vec2( id.x * 7.3 + 3.0, s.y / 0.62 + 11.0 * hash1( vec2( id.x, 5.0 ) ) ) ) );
        float b = smoothstep( 0.32, 0.62, cloud( vec2( id.y * 5.9 + 40.0, s.x / 0.62 + 11.0 * hash1( vec2( id.y, 9.0 ) ) ) ) );
        vec2 line = cos( s * 72.2 );                                              // 0.087 mm from line to line
        float fine = 1.0 - smoothstep( 0.02, 0.06, length( fwidth( at ) ) * 0.7071 );
        float turn = 0.05 * dot( normalize( eye + lamp ).xy, vec2( 1.0, 0.0 ) );
        return even( at ) * ( 1.0 + fine * ( 0.27 * a * line.x + 0.27 * b * line.y ) + ( 0.08 + turn ) * ( a - 0.5 ) + ( 0.08 - turn ) * ( b - 0.5 ) - 0.02 );
      }`,
    crystal: `uniform vec3 uDark; uniform vec3 uPale;
      ${HASH}${EVEN}
      float grain( vec2 p ) { return cloud( p * 13.0 ) + 0.6 * cloud( p * 27.0 + 7.0 ); }
      vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
        vec2 h = 0.035 * normalize( normalize( eye + lamp ).xy + vec2( 0.001 ) );
        float fine = 1.0 - smoothstep( 0.03, 0.09, length( fwidth( at ) ) * 0.7071 );
        return even( at ) * ( 1.0 + 0.2 * fine * ( grain( at - h ) - grain( at + h ) ) );
      }`,
    aventurine: `uniform vec3 uDark; uniform vec3 uPale;
      ${HASH}${EVEN}
      // one sheet of flakes in the glass: at most one to a cell of p mm. some: how many cells have one; r: a flake's size; lit: how strongly it answers
      vec3 flakes( vec2 at, vec3 eye, vec2 lean, float p, float seed, float some, float r, float lit, float dots ) {
        vec2 cell = floor( at / p ); vec3 h = hash3( cell + seed ), g = hash3( cell + seed + 91.7 );
        if ( h.z > some ) return vec3( 0.0 );
        float big = r * ( 0.55 + 0.9 * g.x * g.x ), wide = max( big, 0.75 * dots );
        vec2 d = at - ( cell + 0.5 + ( h.xy - 0.5 ) * max( 0.0, 1.0 - 2.4 * big / p ) ) * p;
        float corner = big / wide * 0.17 * cos( 3.0 * atan( d.y, d.x ) + 6.28 * g.y );          // three-cornered chips
        float body = ( 1.0 - smoothstep( 0.72, 1.12, length( d ) / wide * ( 1.0 + corner ) ) ) * ( big * big ) / ( wide * wide );
        vec2 slant = ( hash3( cell + seed + 17.3 ).xy - 0.5 ) * 1.5;
        vec2 away = slant - lean; float glint = exp( - dot( away, away ) * 7.0 );
        vec3 tint = g.z < 0.42 ? vec3( 0.95, 0.97, 1.0 ) : g.z < 0.9 ? vec3( 0.06, 0.33, 0.8 ) : vec3( 1.0, 0.5, 0.22 );
        return body * ( vec3( 0.012, 0.004, 0.012 ) + 3.4 * uPale + lit * glint * tint );       // the ones that do not answer show as a lighter blue
      }
      vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
        float dots = length( fwidth( at ) ) * 0.7071; vec2 lean = 0.9 * eye.xy, deep = eye.xy / max( eye.z, 0.35 );
        vec3 glass = even( at ) * ( 0.65 + 0.7 * cloud( at * 1.7 ) );
        return glass + flakes( at + deep * 0.03, eye, lean, 0.27, 0.0, 0.46, 0.046, 1.5, dots ) + flakes( at + deep * 0.14, eye, lean, 0.19, 300.0, 0.52, 0.031, 0.9, dots )
          + 0.55 * flakes( at + deep * 0.3, eye, lean, 0.15, 700.0, 0.7, 0.03, 0.6, dots );
      }`,
  };
  const pearls = {};
  const TONES = own('dial', 'TONES', {});      // where a size's dial of the same name is not quite the same colour
  function groundOf(of, keep) {
    const face = { ...of, ...TONES[of.id] };
    const uniforms = { uInk: { value: sent(new THREE.Color(face.print)) }, uDark: { value: linear(face.dark || face.foot) }, uPale: { value: linear(face.pale || face.top) } };
    if (face.ground === 'sunray') {
      const f = FANS[face.fans];
      uniforms.uFans = { value: f.fans.map(([a, b, w, s]) => new THREE.Vector4(a * DEG, b * DEG, w * DEG, s)) }; uniforms.uBase = { value: new THREE.Vector2(f.base, f.out) };
    }
    if (face.ground === 'pearl') uniforms.uPearl = { value: keep(pearlTexture(face.shell || 28605)) };
    return { name: `constellation ${face.ground}`, uniforms, glsl: `#define DIAL_R ${D.dialR.toFixed(3)}\nuniform vec3 uInk;\n${SENT}\n${GROUND[face.ground]}\n` };
  }

  // ------------------------------------------------------------------------------------------------- shapes
  function plateGeometry() {
    const s = new THREE.Shape(); s.absarc(0, 0, D.dialR, 0, TAU, false);
    if (DATED) { const h = new THREE.Path(); h.absarc(0, D.dateY, D.dateR + 0.03, 0, TAU, true); s.holes.push(h); }
    const g = new THREE.ShapeGeometry(s, 96), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF)); p.setZ(i, D.dialZ); }
    return g;
  }
  /** The wall, its picture once round it: u from 3 o'clock on, anticlockwise; v up. */
  function wallGeometry() {
    const foot = [D.dialR - 0.03, D.dialZ - 0.02], top = [D.rehautTopR, D.rehautTopZ], n = 5;
    const g = lathe([Array.from({ length: n + 1 }, (_, i) => [top[0] + (foot[0] - top[0]) * i / n, top[1] + (foot[1] - top[1]) * i / n])], { segs: 180, phiLen: TAU - 1e-6 });
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { let u = Math.atan2(p.getY(i), p.getX(i)) / TAU; if (u < 0 || (u < 1e-4 && uv.getX(i) > 1)) u += 1; uv.setXY(i, u, (p.getZ(i) - foot[1]) / (top[1] - foot[1])); }
    return g;
  }
  /** What the wall mirrors, painted: the dial's colour at its foot and the ends of the markers [R] 131.10.28.60.02.002, picture 2. */
  function paintWall(face, W) {      // in greys: on a gold watch the wall's metal colours it
    const c = document.createElement('canvas'), H = c.height = 64, x = (c.width = W, c.getContext('2d')), dial = new THREE.Color().setRGB(...face.foot.map((v) => v / 255), THREE.SRGBColorSpace);
    const pale = Math.max(dial.r, dial.g, dial.b), tone = (t, k = 1) => `#${new THREE.Color(1, 1, 1).lerp(dial, t).multiplyScalar(k).getHexString()}`;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, tone(0.15)); g.addColorStop(0.45, tone(0.45)); g.addColorStop(0.9, tone(0.75)); g.addColorStop(1, tone(0.8, 0.5)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const gold = face.metal === 'white' ? '168,166,162' : '150,148,145', r = D.dialR, half = (face.markers === 'diamond' ? GEM.holder * 0.8 : BATON.out) / (TAU * r) * W;
    for (const i of hours()) for (const lap of [0, W]) {
      const at = (((0.25 - i / 12) % 1) + 1) % 1 * W - lap, s = x.createLinearGradient(at - 1.3 * half, 0, at + 1.3 * half, 0), a = pale > 0.4 ? 0.45 : 0.4;
      s.addColorStop(0, `rgba(${gold},0)`); s.addColorStop(0.2, `rgba(${gold},${a})`); s.addColorStop(0.8, `rgba(${gold},${a})`); s.addColorStop(1, `rgba(${gold},0)`);
      x.fillStyle = s; x.fillRect(at - 1.3 * half, H * 0.3, 2.6 * half, H * 0.62);
    }
    return c;
  }

  // ------------------------------------------------------------------------------------------------- the date
  const DISC = DATED ? D.dateFrameR + 0.1 : 0;
  function paintDate(c, day) {
    const x = c.getContext('2d'), k = c.width / (2 * DISC); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#f6f6f5'; x.fillRect(0, 0, c.width, c.width);
    x.setTransform(k, 0, 0, -k, c.width / 2, c.width / 2); x.fillStyle = '#0c0c0e';
    const str = String(day); x.scale(str.length > 1 ? 0.82 : 1, 1);
    letters(x, str, str.length > 1 ? 0.98 : 1.14, { weight: 500, tracking: 0.03 });
  }
  const ring = () => {
    const z = D.dialZ, a = D.dateFrameR, b = D.dateR;
    return lathe([[[a, z - 0.02], [a, z + 0.12]], [[a, z + 0.12], [a - 0.03, z + 0.15]], [[a - 0.03, z + 0.15], [a - 0.14, z + 0.15]], [[a - 0.14, z + 0.15], [b + 0.02, z + 0.02]], [[b + 0.02, z + 0.02], [b, z - 0.02], [b, D.discZ]]], { segs: 72 });
  };

  function buildDial({ M, renderer, report, model, face: faceIn, trim, frozen }) {
    const face = faceIn(model), group = new THREE.Group(), made = [], keep = (o) => (made.push(o), o), began = performance.now();
    group.name = 'dial';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; group.add(o); return o; };
    const texture = (c, colour) => { const t = keep(new THREE.CanvasTexture(c)); t.anisotropy = M.maxAniso || 8; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };

    const px = fit(renderer, 3072), plan = texture(paintPlan(px, face), false), paintMs = performance.now() - began;
    const plate = seenPlate(keep(new THREE.MeshPhysicalMaterial({ color: 0xffffff })), {
      map: plan, ground: groundOf(face, keep), sunray: face.ground === 'sunray', window: PALE.has(face.ground) ? STEADY : [''], dark: linear(face.print).g < 0.2, half: HALF, dialZ: D.dialZ, key: `constellation ${D.dialR}`,
      // the edge of the bezel throws a soft shade on the dial, on the side of the light
      rim: { r: D.rehautTopR - 0.1, high: D.rehautTopZ - D.dialZ, key: 'vec3( -0.12, 0.36, 0.925 )', soft: 0.5, ground: face.ground === 'lacquer' ? 1 : 0.62, ink: 0.8 },
    });
    add(plateGeometry(), plate, 'dial plate');

    // [R] the wall is in shadow: on steel from 0.2 of the light under 12 to 0.48 at 6, on gold about twice as much
    const gilt = model.metal !== 'steel' ? 1.7 : 1, wall = keep(relief(trim(model).facet, { room: `return ${gilt.toFixed(1)} * mix( 0.24, 0.55, smoothstep( - 0.75, 0.75, d.y ) ) * ( 1.0 - 0.12 * d.x );`, share: 0.85, name: `constellation wall ${gilt}` }));
    wall.map = texture(paintWall(face, fit(renderer, 2048)), true); wall.roughness = 0.38;
    add(wallGeometry(), wall, 'rehaut');

    let tick = null;
    if (DATED) {
      const o = add(ring(), face.gold.facet, 'date ring'); o.castShadow = true;
      const c = document.createElement('canvas'); c.width = c.height = 512; const t = texture(c, true);
      const disc = add(new THREE.CircleGeometry(DISC, 48), keep(new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })), 'date disc'); disc.position.set(0, D.dateY, D.discZ + 0.01); o.position.set(0, D.dateY, 0);
      let day = 0;
      tick = (date) => { if (date.getDate() === day) return; day = date.getDate(); paintDate(c, day); t.needsUpdate = true; };
      tick(new Date());
    }
    if (report) report.dial = { ground: face.ground, paintMs: Math.round(paintMs), ms: Math.round(performance.now() - began), px };
    return { group, ...(tick ? { tick } : {}), dispose() { for (const o of made) o.dispose(); } };
  }
  return { buildDial };
};
