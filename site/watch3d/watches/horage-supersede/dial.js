// The dial: lacquered blue, brushed from the centre outwards, one canvas of white print, and the date's disc behind its window.
//
// The blue. Every ray of the brushing is a bundle of fine grooves, and a groove mirrors a lamp only when it lies square to the way
// half between lamp and eye; that is what makes the two bright wedges that turn as the watch turns. The shader works out for each lamp
// how squarely a ray lies to it, and picks a blue between near navy and the bright azure of the maker's picture by that alone, not by how
// bright the reflection is. So the wedges are always there and always as wide, no angle washes the whole dial out, the hands' shadows
// cut them, and the night view, where the lamps are out, falls to black. The room's own light only shades the dark part a little.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { wordmark } from './logo.js';
import { word, ringWord, ink } from './strokes.js';
import { footprints } from './markers.js';

const HALF = 15.2, R = D.dialR;
const TONES = { deep: 0x04203f, mid: 0x02477c, high: 0x0a8fd6 };   // off the light, beside the wedge, in it: sampled round the maker's dial
const RAMP = { mid: [0.0, 0.5], high: [0.35, 1.2], wide: 0.27, room: 0.55, dusk: [0.3, 1.6], fan: 0.55, grain: 0.3 };   // wide: sine of the wedge's half width; room: how far the room's light shades the dark part; dusk: the lamps' summed strength from no blue to all of it (day 4.1, case 2.9, night 0.2)

// ---------------------------------------------------------------------------------------------- print
/** Red: ink. Green: how much light reaches the dial (less at the feet of the applied parts and under the rehaut). */
function print(size, report) {
  const { c, x } = mmCanvas(size, HALF);
  x.fillStyle = '#0f0'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.lineJoin = 'round';
  const trace = (p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
  for (const p of footprints()) for (const [w, a] of [[0.9, 0.06], [0.6, 0.1], [0.36, 0.16], [0.18, 0.3]]) { trace(p); x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = w; x.stroke(); }
  for (const [w, a] of [[1.0, 0.1], [0.6, 0.16], [0.3, 0.3]]) { x.beginPath(); x.arc(0, 0, R, 0, 7); x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = w; x.stroke(); }

  x.strokeStyle = x.fillStyle = '#ff0';
  // the track: four strokes to the minute, the minute's own reaching further in; none under a marker or the date
  let strokes = 0;
  const line = (deg, r0, w) => { const a = deg * Math.PI / 180, s = Math.sin(a), k = Math.cos(a); x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(r0 * s, r0 * k); x.lineTo(D.trackR1 * s, D.trackR1 * k); x.stroke(); strokes++; };
  for (let i = 0; i < 240; i++) {
    const deg = i * 1.5, off = Math.abs(((deg + 15) % 30) - 15) * Math.PI / 180 * D.trackR1, y = D.trackR1 * Math.cos(deg * Math.PI / 180);
    if (deg > 75 && deg < 105 ? Math.abs(y) < D.dateY + 0.12 : off < D.markW1 / 2 + 0.1) continue;
    const named = i === 112 || i === 128;                                  // minutes 28 and 32 make room for BIENNE and BIEL
    line(deg, i % 4 || named ? D.trackShort : D.trackLong, D.trackW);
  }
  // the block logo and three lines of round-ended lettering; pens and extents from the maker's front picture
  for (const p of wordmark(1.3)) { trace(p.map(([a, b]) => [a - 0.025, b + 7.05])); x.fill(); }
  const text = (s, y0, y1, half, pen) => ink(x, word(s, y1 - y0 - pen, { width: 2 * half - pen }), pen, 0, y0 + pen / 2);
  text('K2-DATE', -5.15, -4.4, 2.27, 0.165);
  text('CHRONOMETER', -6.15, -5.6, 2.95, 0.092);
  text('OFFICIALLY CERTIFIED', -6.95, -6.4, 4.15, 0.092);
  const pen = 0.075, cap = 0.55 - pen, r = 13.475, half = (s) => word(s, cap).width / 2 / r * 180 / Math.PI;
  for (const [s, m] of [['BIEL', 32], ['BIENNE', 28]]) ink(x, ringWord(s, cap, r, m * 6 - half(s), m * 6 + half(s), { inward: true }), pen);
  report.dial = { strokes };
  return c;
}

/** The brushing: red, how far a ray's grooves lean off the radius; green, how bright they are. Fine lines that start and stop. */
function brushing(size) {
  const r = rng(3950), data = new Uint8Array(size * size * 4), noise = (n) => { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = (r() + r() + r()) / 1.5 - 1; return v; };
  const ROWS = 40, sets = [[7200, 0.55], [2600, 0.5], [620, 0.28]].map(([n, k]) => [n, k, noise(n * ROWS)]), lean = noise(1500 * ROWS);
  const pick = (v, n, u, w) => { const i = Math.floor(u * n) % n, a = w * ROWS + (i * 0.618 % 1), j = Math.floor(a), f = a - j; return v[(j % ROWS) * n + i] * (1 - f) + v[((j + 1) % ROWS) * n + i] * f; };
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const X = ((i + 0.5) / size * 2 - 1) * HALF, Y = ((j + 0.5) / size * 2 - 1) * HALF, q = Math.hypot(X, Y), u = (Math.atan2(X, Y) / (2 * Math.PI) + 1) % 1, w = Math.min(0.999, q / HALF);
    let t = 0; for (const [n, k, v] of sets) t += k * Math.min(1, q * 2 * Math.PI / n / 0.012) * pick(v, n, u, w);   // rays finer than a texel fade out near the centre
    data[o] = 127.5 + 120 * Math.max(-1, Math.min(1, 0.7 * pick(lean, 1500, u, w))); data[o + 1] = 127.5 + 120 * Math.max(-1, Math.min(1, t)); data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------- the blue
const ROOM = /vec3 iblRadiance = getIBL(Anisotropy)?Radiance\([^;]*;/g;
const LAMP = /getDirectionalLightInfo\([^;]*;\s*#if[\s\S]*?#endif/;
const SUM = 'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;';

function lacquer(base, U) {
  const m = base.clone();
  Object.assign(m, { metalness: 1, roughness: 0.4, anisotropy: 0.8, clearcoat: 0.22, clearcoatRoughness: 0.14 });
  m.color.set(0xffffff);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vTX; varying vec3 vTY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xy; vTX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vTY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vAt; varying vec3 vTX; varying vec3 vTY;
        uniform sampler2D uPrint; uniform sampler2D uRays; uniform vec3 uInk; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uHigh;
        const vec3 LUMA = vec3( 0.2126, 0.7152, 0.0722 ); float share = 1.0, wedge = 0.0, lamps = 0.0, power = 0.0;`)
      .replace('#include <map_fragment>', `
        vec2 onDial = vAt / ${(2 * HALF).toFixed(2)} + 0.5;
        vec2 plan = texture2D( uPrint, onDial, -0.6 ).rg;
        diffuseColor.rgb = mix( diffuseColor.rgb, uInk, plan.r );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - plan.r; roughnessFactor = mix( roughnessFactor, 0.6, plan.r );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        vec2 rays = texture2D( uRays, onDial ).rg * 2.0 - 1.0, ray = vAt / max( length( vAt ), 1e-3 );
        vec2 over = vec2( - ray.y, ray.x ) + ray * rays.r * 0.1;          // across the grooves
        vec3 fan = vTX * over.x + vTY * over.y;
        fan = normalize( fan - normal * dot( normal, fan ) );
        material.anisotropyT = fan; material.anisotropyB = normalize( cross( normal, fan ) );
        material.clearcoatF90 = 0.15;      // a full veil at a grazing look would turn the blue lilac`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(LAMP, (all) => `${all}
          { // after the lamp's shadow is taken: how squarely this ray's grooves lie to it
            vec3 h = normalize( directLight.direction + geometryViewDir ); float up = dot( h, geometryNormal );
            vec3 lean = h - geometryNormal * up; float far = length( lean ), off = dot( lean, material.anisotropyB ) / max( far, 1e-3 ) / ${RAMP.wide.toFixed(3)};
            float facing = smoothstep( 0.0, 0.15, dot( directLight.direction, geometryNormal ) );
            wedge += facing * dot( directLight.color, LUMA ) * exp( - off * off ) * smoothstep( 0.0, 0.08, far );
            lamps += facing * dot( directionalLight.color, LUMA ); power += dot( directionalLight.color, LUMA );
          }
`))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(ROOM, `
        vec3 iblRadiance = vec3( 0.0 );
        {
          float all = 0.0;
          for ( int i = -6; i <= 6; i ++ ) {
            float t = float( i ) / 6.0, w = 1.0 / ( 1.0 + 4.0 * t * t );
            iblRadiance += w * getIBLRadiance( geometryViewDir, normalize( geometryNormal + material.anisotropyT * t * ${RAMP.fan.toFixed(3)} ), 0.28 );
            all += w;
          }
          iblRadiance /= all;
          vec3 round = getIBLRadiance( geometryViewDir, geometryNormal, 0.4 ) * 0.5; all = 0.5;
          for ( int i = 0; i < 10; i ++ ) {
            float t = float( i ) * 2.51327, k = i < 5 ? 0.35 : 0.8, w = i < 5 ? 1.34 : 0.56;
            round += w * getIBLRadiance( geometryViewDir, normalize( geometryNormal + ( material.anisotropyT * cos( t ) + material.anisotropyB * sin( t ) ) * k * ${RAMP.fan.toFixed(3)} ), 0.4 );
            all += w;
          }
          share = dot( iblRadiance, LUMA ) / max( dot( round / all, LUMA ), 1e-4 );
        }`))
      .replace(SUM, `
        float lit = dot( totalSpecular, LUMA );
        share = clamp( 1.2 * wedge / max( lamps, 1e-4 ) * ( 1.0 + ${RAMP.grain.toFixed(3)} * rays.g ) + ${RAMP.room.toFixed(3)} * ( share - 0.95 ) + 0.06 * rays.g, 0.0, 1.0 );
        vec3 blue = mix( mix( uDeep, uMid, smoothstep( ${RAMP.mid[0].toFixed(3)}, ${RAMP.mid[1].toFixed(3)}, share ) ), uHigh, smoothstep( ${RAMP.high[0].toFixed(3)}, ${RAMP.high[1].toFixed(3)}, share ) );
        blue *= smoothstep( ${RAMP.dusk[0].toFixed(3)}, ${RAMP.dusk[1].toFixed(3)}, power ) * plan.g;       // no light, no blue: the night view falls to black
        vec3 outgoingLight = mix( blue, totalDiffuse + totalSpecular, plan.r );`);
  };
  if (globalThis.HORAGE_RAW) { const f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('vec3 outgoingLight = mix( blue', 'raw = vec4( lit / 5.0, share / 5.0, plan.r, 1.0 );\n vec3 outgoingLight = mix( blue').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor = raw;').replace('void main() {', 'vec4 raw;\nvoid main() {'); }; }
  m.customProgramCacheKey = () => 'horage supersede dial';
  return m;
}

// ---------------------------------------------------------------------------------------------- date
/** The disc as far as the window shows it, painted with the day. Numerals 1.75 tall with a 0.235 pen, wider than the bezel's. */
function dateDisc(F, aniso) {
  const w = D.dateOpenX1 - D.dateOpenX0 + 0.5, h = 2 * D.dateOpenY + 0.5, k = 180, c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const m = F.dateDisc.clone(); m.map = t;
  const g = new THREE.PlaneGeometry(w, h), mesh = new THREE.Mesh(g, m); mesh.name = 'date disc';
  mesh.position.set((D.dateOpenX0 + D.dateOpenX1) / 2, 0, D.discZ);
  let shown = null;
  const set = (day) => {
    if (day === shown) return; shown = day;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = `#${COL.dateDisc.toString(16)}`; x.fillRect(0, 0, c.width, c.height);
    // the frame stands over the disc and shades its edge, most from above
    const shade = (x0, y0, x1, y1, v) => { const g = x.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(20,24,30,${(v * (1 - i / 8) ** 2).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); };
    const q = 0.85 * k; shade(0, 0, 0, q * 1.2, 0.42); shade(0, c.height, 0, c.height - q * 0.8, 0.26); shade(0, 0, q, 0, 0.32); shade(c.width, 0, c.width - q, 0, 0.32);
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2); x.strokeStyle = `#${COL.dateInk.toString(16).padStart(6, '0')}`;
    const pen = 0.235, wide = 1.3, lines = word(String(day), 1.75 - pen, { track: 0.27 }).map(l => l.map(([a, b]) => [a * wide, b]));
    ink(x, lines, pen, 0, -0.07 - (1.75 - pen) / 2); t.needsUpdate = true;
  };
  return { mesh, set, dispose() { g.dispose(); m.dispose(); t.dispose(); } };
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso || 8;
  const plan = new THREE.CanvasTexture(print(4096, report)); plan.anisotropy = aniso;
  const rays = brushing(2048); rays.anisotropy = Math.min(8, aniso);
  const lin = (h) => new THREE.Color(h), mat = lacquer(F.dial, { uPrint: { value: plan }, uRays: { value: rays }, uInk: { value: lin(COL.print) }, uDeep: { value: lin(TONES.deep) }, uMid: { value: lin(TONES.mid) }, uHigh: { value: lin(TONES.high) } });

  // a round plate with the window cut out of it, and the window's own thin walls behind the frame
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, 2 * Math.PI);
  const a = 0.1, hole = new THREE.Path(); hole.moveTo(D.dateOpenX0 - a, -D.dateOpenY - a); hole.lineTo(D.dateOpenX0 - a, D.dateOpenY + a); hole.lineTo(D.dateOpenX1 + a, D.dateOpenY + a); hole.lineTo(D.dateOpenX1 + a, -D.dateOpenY - a); hole.closePath();
  shape.holes.push(hole);
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(shape, 90), mat); plate.name = 'dial'; plate.position.z = D.dialZ; group.add(plate);

  const date = dateDisc(F, aniso); group.add(date.mesh);
  const tick = (d) => date.set(d.getDate());
  tick(new Date());
  return { group, tick, dispose() { plan.dispose(); rays.dispose(); mat.dispose(); date.dispose(); } };
}
