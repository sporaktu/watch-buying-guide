// The white lacquered dial of the Marine Original: a flat glossy plate with the railroad track, the numerals, the grey emblem and
// STOWA printed on it, and the small seconds sunk into it at 6 behind a softly rounded step.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Every numeral and letter is an outline traced from the maker's straight front
// picture (print-outlines.js); the lines and blocks below are measured on the same picture [R]. No font is used.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, flatRing, planarUV, merge } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { NUMERALS, LOGO, SUB_NUMERALS, MADE } from './print-outlines.js';

const HALF = D.dialR + 0.05, SIZE = 4096;                 // the whole dial: 112 px to a mm
const SUB_HALF = D.subEdge + 0.1, SUB_SIZE = 2048;        // the small seconds has a canvas of its own: 176 px to a mm
const STEP = 0.24;                                        // [R] how wide the rounded step looks from the front

// [R] line widths and lengths, maker-front.png
const LINE = 0.045, MINUTE = 0.092, HOUR = 0.45, LONG = [16.08, 17.47, 0.46];        // 3, 6 and 9 reach over both circles
const WEDGE = { half: 0.78, top: 17.4, tip: 16.05 };                                  // the triangle at 12
const SUB = { line: 0.034, tick: 0.036, block: 0.14, bar: 0.14, barIn: 4.31 };

const GLOSS = '0.14';                                     // the most light the lacquer's mirror adds to the print

const css = (c) => `#${c.toString(16).padStart(6, '0')}`;

/** A traced outline: short pieces that turn gently belong to a curve and are drawn as one; a sharp turn stays a corner. */
function outline(x, p) {
  const n = p.length / 2, at = (i) => { const k = ((i % n) + n) % n; return [p[2 * k], p[2 * k + 1]]; };
  const soft = (i) => {
    const [a, b, c] = [at(i - 1), at(i), at(i + 1)], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) < 0.62;
  };
  const mid = (i) => { const a = at(i), b = at(i + 1); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  x.moveTo(...mid(-1));
  for (let i = 0; i < n; i++) {
    if (soft(i)) x.quadraticCurveTo(...at(i), ...mid(i));
    else { x.lineTo(...at(i)); x.lineTo(...mid(i)); }
  }
  x.closePath();
}
const print = (x, shapes) => { x.beginPath(); for (const s of shapes) outline(x, s.p); x.fill('evenodd'); };

const circle = (x, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
/** A mark along the radius at `turn` (0 to 1, clockwise from 12). */
const mark = (x, turn, r0, r1, w) => { x.save(); x.rotate(-turn * TAU); x.fillRect(-w / 2, r0, w, r1 - r0); x.restore(); };

function paintDial(x, COL) {
  x.fillStyle = css(COL.lacquer); x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  // the corner at the foot of the wall gets a little less light
  const rim = x.createRadialGradient(0, 0, D.rehautR - 0.7, 0, 0, D.rehautR);
  rim.addColorStop(0, 'rgba(40,42,46,0)'); rim.addColorStop(0.6, 'rgba(40,42,46,0.03)'); rim.addColorStop(1, 'rgba(40,42,46,0.16)');
  x.fillStyle = rim; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = x.strokeStyle = css(COL.ink);
  circle(x, D.trackIn, LINE); circle(x, D.trackOut, LINE);
  for (let i = 1; i < 60; i++) {
    if (i % 15 === 0) mark(x, i / 60, ...LONG);
    else mark(x, i / 60, D.trackIn - LINE / 2, D.trackOut + LINE / 2, i % 5 ? MINUTE : HOUR);
  }
  x.beginPath(); x.moveTo(-WEDGE.half, WEDGE.top); x.lineTo(WEDGE.half, WEDGE.top); x.lineTo(0, WEDGE.tip); x.closePath(); x.fill();
  print(x, NUMERALS); print(x, MADE);
  x.fillStyle = css(COL.logo); print(x, LOGO);
}

function paintSub(x, COL) {
  x.fillStyle = css(COL.lacquer); x.fillRect(-SUB_HALF, -SUB_HALF, 2 * SUB_HALF, 2 * SUB_HALF);
  const foot = D.subEdge - STEP, rim = x.createRadialGradient(0, 0, foot - 0.12, 0, 0, foot + 0.1);
  rim.addColorStop(0, 'rgba(40,42,46,0)'); rim.addColorStop(0.6, 'rgba(40,42,46,0.1)'); rim.addColorStop(1, 'rgba(40,42,46,0.02)');
  x.fillStyle = rim; x.fillRect(-SUB_HALF, -SUB_HALF, 2 * SUB_HALF, 2 * SUB_HALF);
  x.fillStyle = x.strokeStyle = css(COL.ink);
  circle(x, D.subIn, SUB.line); circle(x, D.subOut, SUB.line);
  for (let i = 0; i < 60; i++) {
    const five = i % 5 === 0, ten = i % 10 === 0;
    if (five && !ten) mark(x, i / 60, SUB.barIn, D.subOut + SUB.line / 2, SUB.bar);          // the long bars at 5, 15, 25...
    else mark(x, i / 60, D.subIn, D.subOut, ten ? SUB.block : SUB.tick);
  }
  x.translate(0, -D.subY); print(x, SUB_NUMERALS);
}

export function buildDial({ F, renderer, report }) {
  const group = new THREE.Group(), own = [];
  const began = performance.now();
  const art = (size, half, paint) => {
    const { c, x } = mmCanvas(size, half);
    paint(x, F.COL);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    own.push(t);
    return t;
  };
  // Gloss lacquer: a white body under a clear, slightly soft mirror. The studio's lamps are warm; the body is cool against them, so that it comes out white (238, 234, 231 without).
  const lacquer = (map) => {
    const m = new THREE.MeshPhysicalMaterial({ map, color: new THREE.Color(0.97, 1.008, 1.065), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.05 });
    // from afar a thin black line is averaged with the white beside it and comes out pale: a sharper reading of the map keeps it black
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= pow( texture2D( map, vMapUv, - 0.7 ).rgb, vec3( 1.25 ) );')
        // seen at a slant the clear coat mirrors a whole lamp and would bury the numerals: what it adds is bent off towards GLOSS
        .replace('#include <opaque_fragment>', `{ vec3 gloss = max( outgoingLight - totalDiffuse, 0.0 );
          outgoingLight = min( outgoingLight, totalDiffuse ) + gloss * ${GLOSS} / ( ${GLOSS} + max( gloss.r, max( gloss.g, gloss.b ) ) ); }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'marine lacquer';
    own.push(m);
    return m;
  };
  const face = lacquer(art(SIZE, HALF, paintDial)), low = lacquer(art(SUB_SIZE, SUB_HALF, paintSub));
  report.dial = { pixelsPerMm: [SIZE / (2 * HALF), SUB_SIZE / (2 * SUB_HALF)].map((v) => +v.toFixed(0)), paintedInMs: Math.round(performance.now() - began) };

  // the plate with its two openings; the step's upper edge has the same corners as the opening, so that no crack shows
  const N = 160, ring = (r, y, n, back) => Array.from({ length: n }, (_, i) => { const a = (back ? -1 : 1) * TAU * i / n; return new THREE.Vector2(r * Math.cos(a), y + r * Math.sin(a)); });
  const sheet = new THREE.Shape(ring(D.dialR, 0, N));
  sheet.holes.push(new THREE.Path(ring(D.subEdge, D.subY, N, true)), new THREE.Path(ring(D.centreHole, 0, 48, true)));
  const plate = new THREE.ShapeGeometry(sheet).translate(0, 0, D.dialTop);
  const rows = Array.from({ length: 11 }, (_, i) => { const s = i / 10; return [D.subEdge - STEP * s, D.dialTop - D.subDeep * (1 - Math.cos(Math.PI * s)) / 2]; });
  const step = lathe([rows], { segs: N }).translate(0, D.subY, 0);
  const bare = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; group.add(o); return o; };
  add(planarUV(merge([bare(plate), bare(step)]), HALF), face, 'dial plate').castShadow = true;
  add(planarUV(flatRing(0.24, D.subEdge - STEP, 0, { segs: N }), SUB_HALF).translate(0, D.subY, D.subFloor), low, 'small seconds');
  // the plate's edge and what shows down the two holes
  add(merge([[D.dialR, 0, 96], [D.centreHole, 0, 48]].map(([r, y, n], i) => lathe([i ? [[r, D.dialTop], [r, D.dialTop - D.dialT]] : [[r, D.dialTop - D.dialT], [r, D.dialTop]]], { segs: n }).translate(0, y, 0))), F.dark, 'dial edge');
  return { group, dispose: () => { for (const o of own) o.dispose(); } };
}
