// The dial: Horage's "Denim Blue", a blue brushed straight down in fine uneven threads like woven cloth, its print in white and red, the date's
// disc at 3 and, in a curved window at 9, the 24-hour disc of the second time zone.
//
// The blue. The threads lie from 12 to 6, so all of them mirror a lamp at once when the watch is tipped sideways, and each a little sooner or
// later than the next: that is the glint of the cloth. The shader picks a blue between a deep and a bright one by how squarely a thread lies to
// each lamp, not by how bright the reflection is, so no angle washes the dial out. The method is the Date's (../horage-supersede/dial.js).
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { wordmark } from '../horage-supersede/logo.js';
import { word, ringWord, ink } from '../horage-supersede/strokes.js';
import { footprints } from '../horage-supersede/markers.js';
import { dateDisc } from '../horage-supersede/dial.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const HALF = 15.2, R = D.dialR, RAD = Math.PI / 180;
const TONES = { deep: 0x001c40, mid: 0x043c7c, high: 0x1470bd };   // [R] the dark, middle and bright threads, between the maker's studio picture and its photographs
const SHEEN = { floor: 0.26, wide: 0.5, thread: 0.42, room: 0.2, dusk: [0.3, 1.6] };   // floor: the blue with no lamp square to the threads; thread: how far they differ; dusk: the lamps' summed strength from no blue to all of it
const DOWN = 0.72;          // [R] the blue's brightness at the edge, for 1 in the middle

/** The window's outline, clockwise from its upper outer corner, grown by `e`. Points are [x, y]. */
function windowLine(e = 0, tooth = true) {
  const p = [], r0 = D.zoneR0 - e, r1 = D.zoneR1 + e, h = (D.zoneHalf + e / D.zoneR1 / RAD) * RAD, at = (r, a) => p.push([-r * Math.cos(a), r * Math.sin(a)]), n = 24, t = D.notchHalf / D.zoneR1;
  for (let i = 0; i <= n; i++) at(r1, h - (h - t) * i / n);
  if (tooth) at(r1 - D.notch, 0);
  for (let i = 0; i <= n; i++) at(r1, -t - (h - t) * i / n);
  for (let i = 0; i <= 2 * n; i++) at(r0, -h + 2 * h * i / (2 * n));
  return p;
}

// ---------------------------------------------------------------------------------------------- print
/** Red: white ink. Blue: red ink. Green: how much light reaches the dial (less at the feet of the applied parts and towards the edge). */
function print(size, report) {
  const { c, x } = mmCanvas(size, HALF);
  const fall = x.createRadialGradient(0, 0, 0, 0, 0, HALF); [[0, 1], [0.45, 1], [0.7, 0.9], [0.95, DOWN], [1, DOWN]].forEach(([t, v]) => fall.addColorStop(t, `rgb(0,${Math.round(255 * v)},0)`));
  x.fillStyle = fall; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.lineJoin = 'round';
  const trace = (p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
  for (const p of footprints()) for (const [w, a] of [[0.9, 0.06], [0.6, 0.1], [0.36, 0.16], [0.18, 0.3]]) { trace(p); x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = w; x.stroke(); }
  for (const [w, a] of [[1.0, 0.1], [0.6, 0.16], [0.3, 0.3]]) { x.beginPath(); x.arc(0, 0, R, 0, 7); x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = w; x.stroke(); }

  x.strokeStyle = x.fillStyle = '#ff0';
  // the track: four strokes to the second, 240 round the dial, every fourth reaching further in; none under a marker or the date
  let strokes = 0;
  const line = (deg, r0) => { const s = Math.sin(deg * RAD), k = Math.cos(deg * RAD); x.lineWidth = D.trackW; x.lineCap = 'butt'; x.beginPath(); x.moveTo(r0 * s, r0 * k); x.lineTo(D.trackR1 * s, D.trackR1 * k); x.stroke(); strokes++; };
  for (let i = 0; i < 240; i++) {
    const deg = i * 1.5, off = Math.abs(((deg + 15) % 30) - 15) * RAD * D.trackR1, y = D.trackR1 * Math.cos(deg * RAD);
    if (deg > 75 && deg < 105 ? Math.abs(y) < D.dateY + 0.12 : off < D.markW1 / 2 + 0.1) continue;
    line(deg, i % 4 || i === 112 || i === 128 ? D.trackShort : D.trackLong);          // minutes 28 and 32 make room for BIENNE and BIEL
  }
  for (const p of wordmark(1.3)) { trace(p.map(([a, b]) => [a, b + 7.03])); x.fill(); }
  const text = (s, y0, y1, half, pen) => ink(x, word(s, y1 - y0 - pen, { width: 2 * half - pen }), pen, 0, y0 + pen / 2);     // [R] heights, half widths and pens
  text('CHRONOMETER', -6.72, -6.16, 2.89, 0.092);
  text('OFFICIALLY CERTIFIED', -7.56, -7.0, 4.13, 0.092);
  const pen = 0.075, cap = 0.55 - pen, r = 13.475, half = (s) => word(s, cap).width / 2 / r / RAD;
  for (const [s, m] of [['BIEL', 32], ['BIENNE', 28]]) ink(x, ringWord(s, cap, r, m * 6 - half(s), m * 6 + half(s), { inward: true }), pen);
  x.strokeStyle = x.fillStyle = '#0ff';
  text('K2-DUAL TIME', -5.76, -4.98, 3.33, 0.175);
  trace([[-D.pointer.r0, 0], [-D.pointer.r1, D.pointer.half], [-D.pointer.r1, -D.pointer.half]]); x.fill();
  report.dial = { strokes };
  return c;
}

/** The cloth: red, how much brighter or darker a thread is; green, how far it leans along its length. Long uneven threads down the dial, a breath of the weave across. */
function cloth(size) {
  const r = rng(985), data = new Uint8Array(size * size * 4), px = 2 * HALF / size;
  const sets = [[0.045, 5, 0.42], [0.1, 7, 0.52], [0.24, 11, 0.4], [0.9, 14, 0.16]].map(([wide, long, k]) => {
    const n = Math.ceil(2 * HALF / wide), m = Math.ceil(2 * HALF / long) + 3, v = Float32Array.from({ length: n * m }, () => (r() + r() + r()) / 1.5 - 1), start = Float32Array.from({ length: n }, () => r());
    return { n, m, k, v, start, wide, long };
  });
  const weft = Float32Array.from({ length: Math.ceil(2 * HALF / 0.07) * 60 }, () => r() * 2 - 1), W = weft.length / 60;
  const line = new Float32Array(size), lean = new Float32Array(size);
  for (let j = 0, o = 0; j < size; j++) {
    const y = j * px; line.fill(0); lean.fill(0);
    sets.forEach(({ n, m, k, v, start, wide, long }, q) => {
      for (let i = 0; i < size; i++) {
        const u = i * px / wide - 0.5, a = Math.floor(u), f = u - a, one = (c) => { const e = Math.min(n - 1, Math.max(0, c)), t = y / long + start[e], b = Math.floor(t), g = t - b, s = g * g * (3 - 2 * g); return v[b * n + e] * (1 - s) + v[(b + 1) * n + e] * s; };
        const s = f * f * (3 - 2 * f), t = k * (one(a) * (1 - s) + one(a + 1) * s); line[i] += t; if (q !== 1) lean[i] += (q ? 1 : -1) * t;
      }
    });
    const row = Math.min(W - 1, Math.floor(y / 0.07));
    for (let i = 0; i < size; i++, o += 4) {
      const x = i / size * 58, a = Math.floor(x), f = x - a, across = weft[row * 60 + a] * (1 - f) + weft[row * 60 + a + 1] * f;
      data[o] = 127.5 + 127 * Math.max(-1, Math.min(1, 1.25 * line[i] + 0.12 * across)); data[o + 1] = 127.5 + 127 * Math.max(-1, Math.min(1, 1.5 * lean[i])); data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------- the blue
const LAMP = /getDirectionalLightInfo\([^;]*;\s*#if[\s\S]*?#endif/;
const SUM = 'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;';
const f3 = (v) => v.toFixed(3);

function denim(U) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.4, clearcoat: 0.14, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vTX; varying vec3 vTY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xy; vTX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vTY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vAt; varying vec3 vTX; varying vec3 vTY;
        uniform sampler2D uPrint; uniform sampler2D uCloth; uniform vec3 uInk; uniform vec3 uRed; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uHigh;
        const vec3 LUMA = vec3( 0.2126, 0.7152, 0.0722 ); float wedge = 0.0, lamps = 0.0, power = 0.0;`)
      .replace('#include <map_fragment>', `
        vec2 onDial = vAt / ${(2 * HALF).toFixed(2)} + 0.5;
        vec3 plan = texture2D( uPrint, onDial, -0.6 ).rgb; vec2 thread = texture2D( uCloth, onDial, -0.4 ).rg * 2.0 - 1.0;
        float inked = max( plan.r, plan.b );
        diffuseColor.rgb = mix( diffuseColor.rgb, mix( uInk, uRed, plan.b / max( plan.r + plan.b, 1e-3 ) ), inked );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - inked; roughnessFactor = mix( roughnessFactor, 0.6, inked );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoatF90 = 0.12;      // a full veil at a grazing look would turn the blue lilac`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(LAMP, (all) => `${all}
          { // after the lamp's shadow is taken: how squarely the threads lie to it, each leaning a little its own way
            vec3 h = normalize( directLight.direction + geometryViewDir );
            float off = ( dot( h, normalize( vTY ) ) + 0.1 * thread.g - 0.12 ) / ${f3(SHEEN.wide)}, facing = smoothstep( 0.0, 0.15, dot( directLight.direction, geometryNormal ) );
            wedge += facing * dot( directLight.color, LUMA ) * exp( - off * off );
            lamps += facing * dot( directionalLight.color, LUMA ); power += dot( directionalLight.color, LUMA );
          }
`))
      .replace(SUM, `
        float sheen = ${f3(SHEEN.floor)} + ${f3(1 - SHEEN.floor)} * wedge / max( lamps, 1e-4 );
        float share = clamp( 0.78 * sheen + ${f3(SHEEN.thread)} * thread.r * ( 0.55 + 0.6 * sheen ), 0.0, 1.0 );
        vec3 blue = mix( mix( uDeep, uMid, smoothstep( 0.0, 0.52, share ) ), uHigh, smoothstep( 0.42, 1.15, share ) );
        blue *= smoothstep( ${f3(SHEEN.dusk[0])}, ${f3(SHEEN.dusk[1])}, power ) * plan.g;       // no light, no blue: the night view falls to black
        blue += 0.5 * totalSpecular * ( 1.0 - inked ) * 0.12;
        vec3 outgoingLight = mix( blue, totalDiffuse + totalSpecular, inked );`);
  };
  m.customProgramCacheKey = () => 'horage denim dial';
  return m;
}

// ---------------------------------------------------------------------------------------------- the second time zone
/** The disc: a white ring with 2 to 24 at the even hours and a dot at the odd ones. Drawn so that at rotation 0 midnight stands at 9 o'clock. */
function zoneDisc(aniso) {
  const half = D.zoneR1 + 0.5, { c, x } = mmCanvas(2048, half);
  x.fillStyle = COL.disc; x.fillRect(-half, -half, 2 * half, 2 * half);
  for (let h = 0; h < 24; h++) {
    x.save(); x.rotate(h * 15 * RAD); x.translate(-D.zoneNumR, 0); x.fillStyle = x.strokeStyle = COL.discInk;
    if (h % 2) { x.beginPath(); x.arc(0, 0, D.zoneDotR, 0, 7); x.fill(); } else {
      const s = String(h || 24), cap = D.zoneCap, lines = word(s, cap, s.length > 1 ? { track: 0.3 } : {}), wide = D.zoneWide / word('18', cap, { track: 0.3 }).width;
      ink(x, lines.map((l) => l.map(([a, b]) => [a * wide, b])), D.zonePen, 0, -cap / 2);
    }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const g = new THREE.RingGeometry(D.zoneR0 - 0.5, D.zoneR1 + 0.45, 120, 1), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / half / 2 + 0.5, p.getY(i) / half / 2 + 0.5);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.05, roughness: 0.55, map: t }), mesh = new THREE.Mesh(g, mat);
  mesh.name = 'second time zone disc'; mesh.position.z = D.zoneZ;
  return { mesh, dispose() { g.dispose(); mat.dispose(); t.dispose(); } };
}

/** The window's cut edge, and the shade it throws on the disc: it stays while the disc turns. */
function windowEdge(group) {
  const line = windowLine(), closed = [...line, line[0]], pos = [], n = line.length;
  for (let i = 0; i < n; i++) { const [a, b] = [closed[i], closed[i + 1]]; for (const [q, z] of [[a, D.dialZ], [b, D.zoneZ - 0.05], [b, D.dialZ], [a, D.dialZ], [a, D.zoneZ - 0.05], [b, D.zoneZ - 0.05]]) pos.push(q[0], q[1], z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x0a2747, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide })); wall.name = 'zone window edge'; group.add(wall);
  const soft = [], col = [], push = (q, a) => { soft.push(q[0], q[1], D.zoneZ + 0.012); col.push(0.03, 0.04, 0.07, a); }, inner = windowLine(-0.34, false), outer = windowLine(0.05, false), m = inner.length;
  for (let i = 0; i < m; i++) { const j = (i + 1) % m, up = (q) => 0.34 + 0.22 * Math.max(0, q[1]) / 3.6; for (const [q, a] of [[outer[i], up(outer[i])], [inner[i], 0], [inner[j], 0], [outer[i], up(outer[i])], [inner[j], 0], [outer[j], up(outer[j])]]) push(q, a); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(soft, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const shade = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); shade.name = 'zone window shade'; group.add(shade);
}

export async function buildDial({ M, F, frozen, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso || 8, lin = (h) => ({ value: new THREE.Color(h) });
  const plan = new THREE.CanvasTexture(print(4096, report)); plan.anisotropy = aniso;
  const threads = cloth(2048); threads.anisotropy = Math.min(8, aniso);
  const mat = denim({ uPrint: { value: plan }, uCloth: { value: threads }, uInk: lin(COL.print), uRed: lin(COL.redPrint), uDeep: lin(TONES.deep), uMid: lin(TONES.mid), uHigh: lin(TONES.high) });

  // a round plate with the two windows cut out of it
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, 2 * Math.PI);
  const a = 0.1, x0 = D.dateOpenX0 - a, x1 = D.dateOpenX1 + a, y = D.dateOpenY + a, path = (p) => new THREE.Path(p.map(([u, v]) => new THREE.Vector2(u, v)));
  shape.holes.push(path([[x0, -y], [x0, y], [x1, y], [x1, -y]]), path(windowLine()));
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(shape, 90), mat); plate.name = 'dial'; plate.position.z = D.dialZ; group.add(plate);

  const date = dateDisc(F, aniso), zone = zoneDisc(aniso); group.add(date.mesh, zone.mesh); windowEdge(group);

  // The second time: UTC as on the site's other watches with a second zone, plus the whole hours the reader has put on it at the crown. The disc
  // runs on with the hour hand, clockwise, 15 degrees an hour; set, it jumps forward an hour at a time.
  let jumps = 0, shown = 0;
  const tick = (d, dt = 0) => {
    date.set(d.getDate());
    shown = frozen || jumps - shown < 0.004 ? jumps : shown + (jumps - shown) * Math.min(1, dt * 16);
    zone.mesh.rotation.z = -((d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + shown) % 24) * 15 * RAD;
  };
  tick(new Date());
  return { group, tick, jump() { jumps += 1; }, dispose() { plan.dispose(); threads.dispose(); mat.dispose(); date.dispose(); zone.dispose(); } };
}
