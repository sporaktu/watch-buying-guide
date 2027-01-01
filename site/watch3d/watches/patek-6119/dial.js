// The dial, two ways. 6119R: brass, silvery and finely grained, black print, a thin gold ring round the seconds. 6119G: charcoal, brushed
// from 12 to 6, its seconds dial turned in fine circles, white print. On both the hour markers are separate pieces of gold cut to a ridge
// ('obus'), with a gold ball on the minute track outside each.
// One canvas holds the print of both, as coverage only: the shader lays the ink's colour over the metal, so that white print on the dark
// dial stays white paint and does not turn into a mirror. Grain, brushing and turning are slopes worked out for each pixel.
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';
import { lathe, merge, rng } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { printLine } from './lettering.js';
import { widest } from './finish.js';

const REACH = 16.6, RAD = Math.PI / 180;
const SNAIL = 0.1011;      // [R] the white gold picture: mm from groove to groove in its seconds dial
const RAISE = 0.13;        // [E] the upright side of a marker under its facets
const BALL = 0.07;         // [E] a ball's middle stands this far over the dial

/** All print, black on white. */
function print(D, size) {
  const { c, x } = mmCanvas(size, REACH);
  x.fillStyle = '#fff'; x.fillRect(-REACH, -REACH, 2 * REACH, 2 * REACH);
  x.fillStyle = x.strokeStyle = '#000';
  const at = (deg, fn) => { x.save(); x.rotate(-deg * RAD); fn(); x.restore(); };
  const bar = (r0, r1, w, round = 0) => { x.beginPath(); x.roundRect(-w / 2, r0, w, r1 - r0, w * round); x.fill(); };
  // the railway track: two rings, the minutes between them, each stroke's ends spreading a little into the rings
  for (const [a, b] of [[D.railIn0, D.railIn1], [D.railOut0, D.railOut1]]) { x.lineWidth = b - a; x.beginPath(); x.arc(0, 0, (a + b) / 2, 0, 2 * Math.PI); x.stroke(); }
  for (let m = 0; m < 60; m++) if (m % 5) at(m * 6, () => {
    const w = D.tickW / 2, a = D.railIn1 - 0.01, b = D.railOut0 + 0.01, f = 0.05;
    x.beginPath(); x.moveTo(-w - f, a); x.quadraticCurveTo(-w, a, -w, a + f); x.lineTo(-w, b - f); x.quadraticCurveTo(-w, b, -w - f, b);
    x.lineTo(w + f, b); x.quadraticCurveTo(w, b, w, b - f); x.lineTo(w, a + f); x.quadraticCurveTo(w, a, w + f, a); x.closePath(); x.fill();
  });
  // the seconds dial: twelve strokes and the cross
  x.save(); x.translate(0, D.subY);
  for (let k = 0; k < 12; k++) at(k * 30, () => bar(D.subTick0, D.subTick1, D.subTickW, 0.35));
  for (let k = 0; k < 4; k++) at(k * 90, () => bar(0.3, D.subCross, D.subCrossW));
  x.restore();
  // words
  x.lineCap = 'butt'; x.lineJoin = 'miter';
  const word = (text, y, cap, wide, weight) => { for (const s of printLine(text, 0, y, cap, wide, weight)) { x.lineWidth = s.width; x.beginPath(); s.points.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); } };
  word('PATEK PHILIPPE', D.nameY, D.nameCap, D.nameW); word('GENEVE', D.townY, D.townCap, D.townW); word('SWISS', -D.swissR, D.swissCap, D.swissW, 0.17);
  return c;
}

/** A tile that repeats without a seam: r and g hold the slope across and up, b a tone; long > 1 draws the grain out along y. */
function tile(n, long, seed, soft) {
  const rnd = rng(seed); let h = Float32Array.from({ length: n * n }, () => rnd() * 2 - 1);
  const run = (src, dx, dy, w) => {          // a running mean of 2w + 1, wrapped round
    const out = new Float32Array(n * n);
    for (let l = 0; l < n; l++) {
      const id = (i) => { const k = ((i % n) + n) % n; return dx ? l * n + k : k * n + l; };
      let sum = 0; for (let i = -w; i <= w; i++) sum += src[id(i)];
      for (let i = 0; i < n; i++) { out[id(i)] = sum / (2 * w + 1); sum += src[id(i + w + 1)] - src[id(i - w)]; }
    }
    return out;
  };
  if (long > 1) { h = run(run(h, 0, 1, long), 0, 1, Math.round(long * 0.6)); } else h = run(run(h, 1, 0, 1), 0, 1, 1);
  if (soft) h = run(h, 1, 0, soft);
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

/** The dial's metal. white: the charcoal one. */
function metalOf(F, D, map, grain, white) {
  const m = new THREE.MeshPhysicalMaterial({ color: F.L.dial, map, metalness: white ? 0.6 : 0.5, roughness: white ? 0.4 : 0.46, anisotropy: white ? 1 : 0 });
  const ink = new THREE.Color(F.L.ink), f = (v) => v.toFixed(4);
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrain = { value: grain }; s.uniforms.uInk = { value: ink }; fade(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vAtX, vAtY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xy; vAtX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vAtY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vAtX, vAtY; uniform sampler2D uGrain; uniform vec3 uInk;')
      .replace('#include <map_fragment>', `
        float inked = 1.0 - texture2D( map, vMapUv, -0.8 ).r;      // read a little finer than the distance asks for: the print keeps its edge
        ${white ? '' : 'inked = 1.0 - pow( 1.0 - inked, 1.7 );      // thin black strokes seen from afar stay black, as in the maker\'s pictures, and do not thin out to grey'}
        vec2 dGrad = vec2( 0.0 ), dAcross = vec2( 1.0, 0.0 ); float dAni = 1.0;
        ${white ? `
        vec2 sub = vAt - vec2( 0.0, ${f(D.subY)} ); float sr = length( sub ), inSub = 1.0 - smoothstep( ${f(D.subR - D.subRing - 0.03)}, ${f(D.subR - D.subRing)}, sr );
        vec3 g = texture2D( uGrain, vAt / vec2( 7.0, 26.0 ) ).rgb * 2.0 - 1.0;
        vec3 g2 = texture2D( uGrain, vAt / vec2( 17.3, 41.0 ) + 0.37 ).rgb * 2.0 - 1.0;
        dGrad = vec2( g.x * 0.085 + g2.x * 0.03, 0.0 ); float tone = 1.0 + 0.2 * g.z + 0.12 * g2.z;
        float turn = sr / ${f(SNAIL)}, clear = 1.0 - smoothstep( 0.3, 0.75, fwidth( turn ) ), wave = sin( 6.28318 * turn );
        vec2 out2 = sub / max( sr, 1e-3 );
        dGrad = mix( dGrad, out2 * 0.16 * clear * cos( 6.28318 * turn ), inSub ); tone = mix( tone, 1.0 + 0.42 * wave * clear, inSub );
        dAcross = mix( dAcross, out2, step( 0.5, inSub ) );`
      : `
        vec3 g = texture2D( uGrain, vAt / 5.3 ).rgb * 2.0 - 1.0, g2 = texture2D( uGrain, vAt.yx / 12.7 + 0.31 ).rgb * 2.0 - 1.0;
        dGrad = g.xy * 0.26 + g2.xy * 0.08; float tone = 1.0 + 0.11 * g.z + 0.05 * g2.z;
        // single grains flash as the watch turns
        vec2 look = normalize( vViewPosition ).xy; vec3 g3 = texture2D( uGrain, vAt / 3.9 + 0.17 ).rgb * 2.0 - 1.0;
        tone += 0.45 * smoothstep( 0.42, 0.75, 0.75 * g3.z + dot( g3.xy, vec2( cos( 9.0 * look.x + 2.0 * look.y ), sin( 7.0 * look.y + 1.0 ) ) ) * 0.6 );`}
        ${white ? '' : '// [R] the maker\'s silver dial grows warmer towards the gold round it: (232,226,217) in the middle, (228,219,210) at 14.8, (228,216,203) at 15.8\n        diffuseColor.rgb *= mix( vec3( 1.0, 1.0, 0.975 ), vec3( 0.965, 0.905, 0.85 ), smoothstep( 13.4, 16.0, length( vAt ) ) );'}
        diffuseColor.rgb = mix( diffuseColor.rgb * tone, uInk, inked ); dGrad *= 1.0 - inked;`)
      // a hand's shadow falls hard and dark from the page's one lamp; the maker's shows only a faint shade beside the hand
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('directionalLightShadow.shadowIntensity', 'directionalLightShadow.shadowIntensity * 0.4'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.5, inked );')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - inked;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal - normalize( vAtX ) * dGrad.x - normalize( vAtY ) * dGrad.y );')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ANISOTROPY
        { vec3 across = normalize( vAtX ) * dAcross.x + normalize( vAtY ) * dAcross.y; across = normalize( across - normal * dot( across, normal ) );
          material.anisotropy = 0.72 * ( 1.0 - inked ); material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
          material.anisotropyT = across; material.anisotropyB = normalize( cross( normal, across ) ); }
        #endif`)
      // where a lamp's whole glow falls on the dial it would wash out to cream: bright light is held back, dim light left alone
      .replace('#include <opaque_fragment>', `
        { float light = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), top = ${white ? '0.16' : '0.77'}; outgoingLight *= ( light > top ? top + ${white ? '( light - top ) * 0.6' : '0.05 * ( 1.0 - exp( ( top - light ) / 0.05 ) )'} : light ) / max( light, 1e-4 );${white ? `
          float low = max( min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) ), 0.0 );      // the page's tone curve would tint a dark grey: give back what it takes
          outgoingLight += smoothstep( 0.05, 0.1, envMapIntensity ) * 0.8 * ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 );
          // the studio's room is bluish and the display case's neutral and dimmer: the charcoal is brought to the same grey in both
          outgoingLight *= mix( vec3( 1.0 ), mix( vec3( 1.75, 1.9, 1.9 ), vec3( 0.97, 0.9, 0.86 ), step( 0.6, envMapIntensity / left ) ), ( 1.0 - inked ) * smoothstep( 0.05, 0.1, envMapIntensity ) );` : ''} }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `6119 dial 2 ${white}`;
  return fading(m);
}

/** Flat facets from corner points: faces are lists of indices, anticlockwise seen from outside. */
function facets(points, faces) {
  const P = []; for (const f of faces) for (let i = 1; i < f.length - 1; i++) P.push(...points[f[0]], ...points[f[i]], ...points[f[i + 1]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/** An hour marker along +Y: point, shoulders, ridge, square outer end. */
function obus(inner, neck, ridge0, ridge1, outer, w, h) {
  const b = RAISE, x = w / 2, pts = [[0, inner, 0], [x, neck, 0], [x, outer, 0], [-x, outer, 0], [-x, neck, 0]];
  const P = [...pts, ...pts.map((p) => [p[0], p[1], b]), [0, ridge0, h], [0, ridge1, h]], A = 10, B = 11;
  return facets(P, [[5, 6, A, 9], [6, 7, B, A], [7, 8, B], [8, 9, A, B], [0, 1, 6, 5], [1, 2, 7, 6], [2, 3, 8, 7], [3, 4, 9, 8], [4, 0, 5, 9]]);
}
function pyramid(y0, y1, w, h) {
  const b = RAISE, x = w / 2, pts = [[-x, y0, 0], [x, y0, 0], [x, y1, 0], [-x, y1, 0]], P = [...pts, ...pts.map((p) => [p[0], p[1], b]), [0, (y0 + y1) / 2, h]];
  return facets(P, [[4, 5, 8], [5, 6, 8], [6, 7, 8], [7, 4, 8], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
}

export async function buildDial({ D, F, renderer, frozen, report }) {
  const group = new THREE.Group(), began = performance.now(), white = F.metal === 'white'; group.name = 'dial';
  const size = widest(renderer), [c] = await kept('patek-6119', 'dial', [size], () => [print(D, size)]);      // 4096: 123 pixels a mm
  const map = new THREE.CanvasTexture(c); map.anisotropy = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
  const grain = white ? tile(512, 26, 6119, 0) : tile(512, 1, 611, 0), z = D.dialTop;
  // the plate, its edge rounded over
  const plate = lathe([[[D.dialR, z - D.dialT], [D.dialR, z - 0.05]], [[D.dialR, z - 0.05], [D.dialR - 0.015, z - 0.015], [D.dialR - 0.05, z], [0, z]]], { segs: 160 });
  const p = plate.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = 0.5 + p.getX(i) / (2 * REACH); uv[2 * i + 1] = 0.5 + p.getY(i) / (2 * REACH); }
  plate.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const face = new THREE.Mesh(plate, metalOf(F, D, map, grain, white)); face.name = 'dial face'; face.receiveShadow = true; group.add(face);

  // the hour markers, all one mesh
  const parts = [], put = (g, deg, dx = 0) => { g.translate(dx, 0, 0); g.rotateZ(-deg * RAD); g.translate(0, 0, z); parts.push(g); };
  for (let h = 0; h < 12; h++) {
    if (h === 6) { put(pyramid(D.mk6In, D.mk6Out, D.mk6W, D.mkH), 180); continue; }
    const near = h === 5 || h === 7, a = near ? [D.mk57In, D.mk57Neck, D.mk57Ridge0] : [D.mkIn, D.mkNeck, D.mkRidge0];
    const one = (w) => obus(...a, D.mkRidge1, D.mkOut, w, D.mkH);
    if (h) put(one(D.mkW), h * 30); else for (const k of [-1, 1]) put(one(D.mk12Gap - 0.08), 0, k * D.mk12Gap / 2);
  }
  const marks = new THREE.Mesh(merge(parts), F.goldSharp); marks.name = 'hour markers'; marks.castShadow = marks.receiveShadow = true; group.add(marks);
  // the balls
  const roll = Array.from({ length: 15 }, (_, i) => { const a = -8 * RAD + i / 14 * 98 * RAD; return [D.dotR * Math.cos(a), z + BALL + D.dotR * Math.sin(a)]; }); roll[14][0] = 0;
  const balls = Array.from({ length: 12 }, (_, h) => { const g = lathe([roll], { segs: 32 }), a = h * 30 * RAD; g.translate(D.dotAt * Math.sin(a), D.dotAt * Math.cos(a), 0); return g; });
  // the ring round the seconds: a fine half-round wire let into the dial
  const mid = D.subR - D.subRing / 2, w = D.subRing / 2, wire = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [mid + w * Math.cos(a), z + 0.002 + 0.055 * Math.sin(a)]; });
  const ring = lathe([wire], { segs: 144 }); ring.translate(0, D.subY, 0);
  for (const [g, m, name] of [[merge(balls), F.goldBall, 'balls'], [ring, F.gold, 'ring round the seconds']]) { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); }
  report.dial = { texture: size, pixelsPerMm: +(size / (2 * REACH)).toFixed(1), paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: () => { map.dispose(); grain.dispose(); } };
}
