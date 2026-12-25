// What the dials of the Santos and of the Santos-Dumont share: the tile of grain their weaves are drawn from, small lettering drawn as strokes,
// and the raised numerals cut from traced outlines (lettering.js). Heights and sizes are the caller's.
import * as THREE from '../../vendor/three.module.js';
import { planarUV } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { trace } from './lettering.js';

export const TILE = 256;
const v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
export const areaOf = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const inside = (p, [x, y]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** One tile of grain, 256 points square, the same for every dial: red an even noise, green and blue the slope of a pebble grain. */
export function grainTile() {
  let seed = 20260110;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = TILE, w = (i) => (i + n) % n, noise = Float32Array.from({ length: n * n }, rnd);
  const blur = (a, r) => { let s = a; for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let t = 0; for (let k = -r; k <= r; k++) t += s[w(y + dy * k) * n + w(x + dx * k)]; o[y * n + x] = t / (2 * r + 1); } s = o; } return s; };
  const fine = blur(noise, 1), broad = blur(noise, 3), d = new Uint8Array(n * n * 4), h = fine.map((v, i) => v - broad[i]);
  let sum = 0; for (const v of h) sum += v * v;
  const k = 1 / Math.sqrt(sum / h.length);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, sx = (h[y * n + w(x + 1)] - h[y * n + w(x - 1)]) * k, sy = (h[w(y + 1) * n + x] - h[w(y - 1) * n + x]) * k;
    d[i * 4] = noise[i] * 255; d[i * 4 + 1] = Math.max(0, Math.min(255, 128 + sx * 60)); d[i * 4 + 2] = Math.max(0, Math.min(255, 128 + sy * 60)); d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
/** GLSL: strokes that run along the rays from the middle, as wide at the rim as in the middle, out of the grain tile uGrain. About -0.5 to 0.5. */
export const STROKES = `float strokes( vec2 at, float far, float wide, float longer ) {
      vec2 dx = dFdx( at ), dy = dFdy( at ), side = vec2( - at.y, at.x ) / ( far * far * 6.2832 ), out_ = at / far;
      float turn = atan( at.y, at.x ) / 6.2832 + 0.5, level = max( log2( far * 6.2832 / ( wide * ${TILE}.0 ) ), 0.0 ), low = floor( level ), sum = 0.0;
      for ( int u = 0; u < 2; u ++ ) {
        float n = exp2( low + float( u ) ), l = 1.0 / ( longer * ${TILE}.0 );
        sum += ( textureGrad( uGrain, vec2( turn * n, far * l + 0.37 * ( low + float( u ) ) ), vec2( dot( side, dx ) * n, dot( out_, dx ) * l ), vec2( dot( side, dy ) * n, dot( out_, dy ) * l ) ).r - 0.5 ) * ( u == 0 ? 1.0 - level + low : level - low );
      }
      return sum;
    }
    // how bright a groove that runs along ray is: it shines when it lies square to the way half between lamp and eye
    float fan( vec2 ray, vec3 way, float steep ) { vec2 lean = way.xy; float a = dot( lean, ray ) / max( length( lean ), 0.12 ), s = pow( max( 1e-4, 1.0 - a * a ), steep ); return 0.55 * s + 0.45 * s * s * s; }`;

// The letters of SWISS MADE as lines down the middle of their strokes: [width of a height of 1, line].
const LETTERS = {
  S: [0.9, 'M.96 .8C.9 .94 .72 1 .5 1C.22 1 .06 .9 .06 .75C.06 .6 .22 .55 .5 .5C.8 .45 .96 .4 .96 .25C.96 .08 .76 0 .5 0C.24 0 .06 .08 .02 .22'],
  W: [1.4, 'M0 1L.25 0L.5 .95L.75 0L1 1'], I: [0, 'M0 0L0 1'], M: [1.15, 'M0 0L.06 1L.5 .1L.94 1L1 0'], A: [1.0, 'M0 0L.5 1L1 0M.18 .34L.82 .34'],
  D: [0.88, 'M0 0L0 1L.4 1C.8 1 1 .8 1 .5C1 .2 .8 0 .4 0Z'], E: [0.76, 'M1 1L0 1L0 0L1 0M0 .52L.85 .52'],
};
/** A line in a box 1 wide and 1 high, stroked in the box w by h with its lower left corner at (ox, oy). */
export function figure(x, s, ox, oy, w, h) {
  x.beginPath();
  for (const [, op, rest] of s.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (rest.match(/[\d.]+/g) || []).map((q, i) => (i % 2 ? oy + q * h : ox + q * w));
    if (op === 'M') x.moveTo(...n); else if (op === 'L') x.lineTo(...n); else if (op === 'C') x.bezierCurveTo(...n); else x.closePath();
  }
  x.stroke();
}
/** SWISS or MADE from a to b along x, cap high about the height y, drawn with a pen of width pen. */
export function smallWord(x, word, [a, b], y, cap, pen) {
  const h = cap - pen, each = [...word].map((q) => LETTERS[q][0] * h), gap = (b - a - pen - each.reduce((s, q) => s + q, 0)) / (word.length - 1);
  let left = a + pen / 2; x.lineWidth = pen;
  [...word].forEach((q, j) => { figure(x, LETTERS[q][1], left, y - h / 2, each[j] || 1, h); left += each[j] + gap; });
}

/** Collects flat triangles, each facing the way it is told to: up, or out along a wall. half: of the map's square, for the coordinates. */
export function plates(half) {
  const P = [];
  const tri = (a, b, c, to) => { const u = a.map((v, k) => b[k] - v), w = a.map((v, k) => c[k] - v), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-9) return; P.push(...a, ...(n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? [...c, ...b] : [...b, ...c])); };
  const face = (outer, holes, z) => { const all = [outer, ...holes].flat(); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) tri([...all[a], z], [...all[b], z], [...all[c], z], [0, 0, 1]); };
  /** A band between two outlines of as many points. sign 1: it faces away from the inside of the outline, -1: into it. */
  const band = (p, z0, q, z1, sign) => { const s = sign * Math.sign(areaOf(p)); p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j], out = [(b[1] - a[1]) * s, (a[0] - b[0]) * s, 1e-4]; tri([...a, z0], [...b, z0], [...q[j], z1], out); tri([...a, z0], [...q[j], z1], [...q[i], z1], out); }); };
  return { face, band, get count() { return P.length / 9; }, geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return planarUV(g, half); } };
}

/** Raised numerals. glyphs: lists of outlines, even-odd, each { outlines, z } with the height z of its top; low: the height their feet stand at; nip: the broken edge round their tops. */
export function raised(glyphs, { low, nip, half }) {
  const m = plates(half);
  for (const { outlines, z } of glyphs) {
    const list = outlines.filter((p) => Math.abs(areaOf(p)) > 1e-4), depth = list.map((p, i) => list.filter((q, j) => j !== i && inside(q, p[0])).length);
    list.forEach((p, i) => {
      if (depth[i] % 2) return;
      const tops = [p, ...list.filter((q, j) => depth[j] === depth[i] + 1 && inside(p, q[0]))].map((loop, h) => {
        const o = (areaOf(loop) > 0) === (h === 0) ? loop : [...loop].reverse(), n = o.length;      // the metal lies to the left of the way round
        const top = o.map((b, k) => { const a = o[(k + n - 1) % n], c = o[(k + 1) % n], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, u = [(b[0] - a[0]) / la, (b[1] - a[1]) / la], v = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc], f = nip / Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]); return [b[0] - (u[1] + v[1]) * f, b[1] + (u[0] + v[0]) * f]; });
        m.band(o, low, o, z - nip, h ? -1 : 1); m.band(o, z - nip, top, z, h ? -1 : 1);
        return top;
      });
      m.face(tops[0], tops.slice(1), z);
    });
  }
  return m.geometry();
}

/** The dome of raised numerals as a normal map: the slope of their shape blurred across half a bar. wide: of that blur, soft: the height it stands for, mm. */
export function domes(outlines, { half, wide = 0.11, soft = 0.115, n = 1024 }) {
  const { x, k, c } = mmCanvas(n, half);
  x.fillStyle = '#fff'; for (const g of outlines) { x.beginPath(); trace(x, g); x.fill('evenodd'); }
  const src = x.getImageData(0, 0, n, n).data, r = Math.round(wide * k);
  let a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let i = 0; i < a.length; i++) a[i] = src[i * 4 + 3] / 255;
  const pass = (s, d, step, line) => { for (let q = 0; q < n; q++) { let sum = 0; const o = q * line; for (let i = 0; i < r; i++) sum += s[o + i * step]; for (let i = 0; i < n; i++) { if (i + r < n) sum += s[o + (i + r) * step]; if (i - r - 1 >= 0) sum -= s[o + (i - r - 1) * step]; d[o + i * step] = sum / (2 * r + 1); } } };
  for (let t = 0; t < 2; t++) { pass(a, b, 1, n); pass(b, a, n, 1); }
  const d = new Uint8Array(n * n * 4).fill(255), g = soft * k / 2;
  for (let y = 1; y < n - 1; y++) for (let q = 1; q < n - 1; q++) {
    const i = y * n + q, sx = -(a[i + 1] - a[i - 1]) * g, sy = (a[i + n] - a[i - n]) * g, l = Math.hypot(sx, sy, 1), j = ((n - 1 - y) * n + q) * 4;
    d[j] = (sx / l * 0.5 + 0.5) * 255; d[j + 1] = (sy / l * 0.5 + 0.5) * 255; d[j + 2] = (1 / l * 0.5 + 0.5) * 255;
  }
  c.width = c.height = 1;
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
