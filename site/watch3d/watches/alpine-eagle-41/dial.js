// The dial: a brass blank stamped like an eagle's iris, a plain minute ring standing over it, the printing, the date.
//
// THE STAMPING, measured on a-chopard-01.jpg unwrapped into a strip of angle against radius (the grey and the green
// dial, 3002 and 3014, carry the same stamping line for line, which tells relief from reflection):
//   - Furrows crossing a circle: about 105 at 4 mm, 190 at 6, 250 at 8, 350 at 12: one every 0.2 mm (0.11 to 0.6) at any
//     radius, because new ones start, or split off, wherever two have drawn apart.
//   - A furrow reads 0.07 to 0.12 mm wide; the ground between is pebbled, grains 0.06 to 0.1 mm.
//   - They lean clockwise on their way out: 7 degrees off the radius at 4 mm, 9.5 at 8, 11 at 10, 15 at the rim. Summed,
//     a furrow swings about 14 degrees round the dial from 3 to 13 mm. Close to the centre there are few and they are straight.
// One height field h (mm, 0 = crest) is grown from those figures; the normal map is its slope, and the colour map is only
// its own depth (less light in a furrow's floor) and the dark of the dial right at the applied markers' feet.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { wordmark } from './logo.js';
import { footprints } from './markers.js';
import { TAU, DEG, rng, lathe, merge, planarUV, roundPoly } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';

// The blue. The metal's own colour, not what is seen: set so that the front view shows Chopard's #34486b (COL.dialSeen).
const BLUE = { color: 0x4c6185, metalness: 0.72, roughness: 0.44, relief: 0.78 };
const RING = { color: 0x2a3548, metalness: 0.55, roughness: 0.5, grain: 0.16 };
// The most light the dial's metal may mirror, as an unstamped dial would see it: what it sees from in front. The studio's
// lamps stand where a tipped dial mirrors them (from 58 degrees below 3 times this much light, from lower right 8 times),
// and the blue went pale there, where the maker's stays as deep or turns darker. Over HOLD everything the metal mirrors is
// turned down together, so the furrows keep their contrast. The limit falls to TIP of that toward a grazing look, where the
// maker's goes nearly navy and the crystal adds its own pale veil. EDGE: how white the metal turns at a grazing look.
const HOLD = 1.15, TIP = 0.2, EDGE = 0.25;
function steady(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.specularF90 = ${EDGE.toFixed(2)};`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          const vec3 EYE = vec3( 0.2126, 0.7152, 0.0722 );
          float seen = 0.0, a2 = pow4( material.roughness );
          #ifdef USE_ENVMAP
            seen += dot( getIBLRadiance( geometryViewDir, nonPerturbedNormal, 0.6 ), EYE );
          #endif
          #if NUM_DIR_LIGHTS > 0
            for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
              vec3 l = directionalLights[ i ].direction;
              float nh = saturate( dot( nonPerturbedNormal, normalize( l + geometryViewDir ) ) ), q = nh * nh * ( a2 - 1.0 ) + 1.0;
              seen += step( 0.0, dot( nonPerturbedNormal, l ) ) * dot( directionalLights[ i ].color, EYE ) * a2 / ( PI * q * q ) / ( 4.0 * max( 0.2, dot( nonPerturbedNormal, geometryViewDir ) ) );
            }
          #endif
          float most = ${HOLD.toFixed(3)} * mix( ${TIP.toFixed(2)}, 1.0, saturate( dot( nonPerturbedNormal, geometryViewDir ) ) );
          float held = min( 1.0, most / max( seen, 1e-4 ) );
          reflectedLight.indirectSpecular *= held; reflectedLight.directSpecular *= held;
        }`);
  };
  m.customProgramCacheKey = () => 'alpine eagle dial';
  return m;
}
const FLOOR = 0.78;         // how much of its light the deepest furrow's floor loses

const SIZE = 2048, HALF = 13.5;            // the maps: 76 texels a mm over the whole field
const LEAN = [[0, 0], [2, 4], [4, 7], [8, 9.5], [10, 11], [12, 13.5], [13.5, 15.5]];   // [R] radius, degrees
const PITCH = 0.2;                         // [R] mean distance between furrows, mm
const START = 0.7;                         // [R] the furrows begin right at the hands' post

const leanAt = (r) => { let i = 1; while (i < LEAN.length - 1 && r > LEAN[i][0]) i++; const [a, x] = LEAN[i - 1], [b, y] = LEAN[i]; return (x + (y - x) * Math.min(1, (r - a) / (b - a))) * DEG; };
const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The furrows as a strip: rows of radius, columns of clock angle. Grown outward row by row, as the lines run. */
function furrows() {
  const NR = 800, NA = 5120, dr = HALF / (NR - 1), h = new Float32Array(NR * NA), R = rng(4141);
  let live = [], count = {}, swing = 0;
  const born = (a, v, big) => {
    const s = R() ** 1.4, w = big ? 0.074 + 0.018 * s : 0.044 + 0.024 * s;          // half width at the crest
    return { a, v, w, d: big ? 0.075 + 0.02 * R() : 0.034 + 0.045 * s, age: 0, end: 2.2 + 10 * R(),
      gap: 0.225 + 0.1 * R() + (R() < 0.1 ? 0.18 : 0), p: R() * TAU, q: 1.2 + 2.2 * R(), out: 0 };
  };
  const n0 = Math.round(TAU * START / PITCH);
  for (let i = 0; i < n0; i++) live.push(born((i + 0.7 * (R() - 0.5)) / n0 * TAU, 0, R() < 0.1));
  for (let j = Math.floor(START / dr); j < NR; j++) {
    const r = j * dr, turn = Math.tan(leanAt(r)) / r * dr, row = j * NA, k = NA / TAU;
    if (r > 3 && r < 13) swing += turn;
    // Move every line: the lean all share, a slow sway neighbours share, and a waver of its own.
    for (const f of live) {
      f.v += (-f.v * 1.6 + (R() - 0.5) * 1.8 * (dr / 0.017) ** -0.5) * dr;
      const sway = 0.028 * Math.sin(5 * f.a + 0.9 * r) + 0.02 * Math.sin(13 * f.a - 1.7 * r) + 0.012 * Math.sin(29 * f.a + 2.6 * r);
      f.a += turn + (f.v + sway) * dr / r; f.age += dr;
      if (f.age > f.end) f.out += dr;
    }
    live = live.filter(f => f.out < 0.9);
    live.sort((a, b) => a.a - b.a);
    // Neighbours: too close, they run together; too far apart, a new one starts between or splits off one of them.
    const next = [];
    for (let i = 0; i < live.length; i++) {
      const f = live[i], g = live[(i + 1) % live.length], gap = (g.a - f.a + (i === live.length - 1 ? TAU : 0)) * r;
      if (!f.gone) next.push(f);
      if (gap < 0.18) { const s = (0.18 - gap) * 0.13; f.v -= s; g.v += s; }
      if (gap < 0.065 && !f.gone && f.age > 0.4 && g.age > 0.4) { if (f.d < g.d) f.end = Math.min(f.end, f.age); else g.end = Math.min(g.end, g.age); }
      if (gap > f.gap * (1 + 0.3 * sat((6.5 - r) / 3))) {
        const split = R() < 0.45, at = split ? 0.07 / gap : 0.35 + 0.3 * R();
        next.push(born(f.a + at * gap / r, split ? 0.1 : 0, R() < 0.06));
        f.gap = 0.225 + 0.1 * R() + (R() < 0.1 ? 0.18 : 0);
      }
    }
    live = next;
    for (const c of [4, 6, 8, 12]) if (Math.abs(r - c) < dr / 2) count[c] = live.length;
    // Press them into the row: a rounded trough, with a low lip of metal pushed up either side.
    const mm = r / k;
    for (const f of live) {
      const deep = f.d * Math.min(1, f.age / 0.7) * (1 - f.out / 0.9) * (0.78 + 0.22 * Math.sin(f.q * r + f.p)) * (r < 1.6 ? 0.6 + 0.4 * sat((r - START) / 0.9) : 1);
      const w = f.w * (0.88 + 0.16 * Math.sin(f.q * 1.7 * r + 2 * f.p)), span = 1.55 * w / mm, c = f.a * k, lip = deep * 0.13;
      for (let i = Math.ceil(c - span); i <= c + span; i++) {
        const t = (i - c) * mm / w, u = 1 - t * t, at = row + ((i % NA) + NA) % NA;
        if (u > 0) { const v = -deep * u * Math.sqrt(u); if (v < h[at]) h[at] = v; } else if (h[at] >= 0) { const s = (Math.abs(t) - 1) / 0.55, v = lip * 4 * s * (1 - s); if (v > h[at]) h[at] = v; }
      }
    }
  }
  return { h, NR, NA, dr, count, swing: swing / DEG };
}

/** A tile of pebbles: noise with only grains of one size in it, -1..1. */
function pebbles(n, a, b, seed) {
  const R = rng(seed), src = new Float32Array(n * n);
  for (let i = 0; i < src.length; i++) src[i] = R() - 0.5;
  const blur = (s, w) => {   // two box passes each way, wrapped
    let p = s;
    for (let pass = 0; pass < 4; pass++) {
      const q = new Float32Array(n * n), sx = pass % 2 ? n : 1, sy = pass % 2 ? 1 : n, m = 2 * w + 1;
      for (let y = 0; y < n; y++) {
        let sum = 0; const o = y * sy;
        for (let x = -w; x <= w; x++) sum += p[o + ((x + n) % n) * sx];
        for (let x = 0; x < n; x++) { q[o + x * sx] = sum / m; sum += p[o + ((x + w + 1) % n) * sx] - p[o + ((x - w + n) % n) * sx]; }
      }
      p = q;
    }
    return p;
  };
  const f = blur(src, a), g = blur(src, b); let sq = 0;
  for (let i = 0; i < f.length; i++) { f[i] -= g[i]; sq += f[i] * f[i]; }
  const k = 0.5 / Math.sqrt(sq / f.length);
  for (let i = 0; i < f.length; i++) f[i] = Math.max(-1, Math.min(1, f[i] * k));
  return f;
}

function texture(data, n, aniso, { srgb = false, repeat = false } = {}) {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
/** Slopes of a height field (mm) on a square grid, as a normal map. */
function normals(h, n, step, wrap) {
  const px = new Uint8Array(n * n * 4), k = 1 / (2 * step), m = n - 1;
  for (let y = 0, i = 0; y < n; y++) {
    const up = (y < m ? y + 1 : wrap ? 0 : y) * n, dn = (y > 0 ? y - 1 : wrap ? m : y) * n;
    for (let x = 0; x < n; x++, i++) {
      const dx = (h[y * n + (x < m ? x + 1 : wrap ? 0 : x)] - h[y * n + (x > 0 ? x - 1 : wrap ? m : x)]) * k, dy = (h[up + x] - h[dn + x]) * k;
      const l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), o = i * 4;
      px[o] = 127.5 - dx * l; px[o + 1] = 127.5 - dy * l; px[o + 2] = 127.5 + l; px[o + 3] = 255;
    }
  }
  return px;
}

/** How dark the dial is at the markers' feet, 0..1, on an n square: soft rings round each outline. */
function contact(n) {
  const { x } = mmCanvas(n, HALF);
  x.fillStyle = '#000'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.lineJoin = 'round';
  for (const p of footprints()) {
    x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath();
    for (const [w, a] of [[0.44, 0.1], [0.32, 0.14], [0.2, 0.22], [0.1, 0.5]]) { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w; x.stroke(); }
  }
  return x.getImageData(0, 0, n, n).data;
}

/** The field's two maps. */
function stamping(aniso) {
  const f = furrows(), n = SIZE, step = 2 * HALF / n, h = new Float32Array(n * n), peb = pebbles(1024, 2, 4, 77), patch = pebbles(256, 5, 14, 5);
  const col = new Uint8Array(n * n * 4), cn = 1024, foot = contact(cn), kA = f.NA / TAU;
  const enc = new Uint8Array(1025); for (let i = 0; i <= 1024; i++) { const v = i / 1024; enc[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); }
  for (let y = 0; y < n; y++) {
    const Y = (y + 0.5) * step - HALF;
    for (let x = 0; x < n; x++) {
      const X = (x + 0.5) * step - HALF, r = Math.sqrt(X * X + Y * Y), i = y * n + x;
      if (r >= HALF - 0.02) { col[i * 4 + 3] = 255; continue; }
      let a = Math.atan2(X, Y); if (a < 0) a += TAU;
      const q = r / f.dr, j = q | 0, fj = q - j, c = a * kA, c0 = c | 0, fc = c - c0, c1 = (c0 + 1) % f.NA, o = j * f.NA, cc = c0 % f.NA;
      const v = (f.h[o + cc] * (1 - fc) + f.h[o + c1] * fc) * (1 - fj) + (f.h[o + f.NA + cc] * (1 - fc) + f.h[o + f.NA + c1] * fc) * fj;
      // Pebbles stand on the ground between furrows, more in some patches than others, and are pressed out in the floors.
      const g = peb[(y & 1023) * 1024 + (x & 1023)] * (0.7 + 0.4 * patch[((y >> 3) & 255) * 256 + ((x >> 3) & 255)]) * (1 - 0.65 * sat(-v / 0.05));
      h[i] = v + 0.0145 * g;
      const dark = (1 - FLOOR * sat((-v - 0.004) / 0.042)) * (1 + 0.1 * g) * (1 - 0.85 * sat((r - D.ringR0 + 0.09) / 0.07)) * (1 - 0.92 * foot[((cn - 1 - (y >> 1)) * cn + (x >> 1)) * 4] / 255);
      // Light that has bounced about in a floor comes out greyer: the picture's darkest pixels are #152135, not navy.
      const lit = sat(dark * 0.9), t = i * 4, tint = Math.sqrt(Math.sqrt(Math.sqrt(lit)));
      col[t] = enc[Math.min(1024, lit / tint * 1024) | 0]; col[t + 1] = enc[(lit * 1024) | 0]; col[t + 2] = enc[(lit * tint * 1024) | 0]; col[t + 3] = 255;
    }
  }
  return { normalMap: texture(normals(h, n, step, false), n, aniso), map: texture(col, n, aniso, { srgb: true }), count: f.count, swing: f.swing };
}

// --- the date window: an opening whose sides run along radii, its outer side under the ring ---
// [R] a-chopard-01.jpg, along and across the 135 degree radius: inner edge 10.2 out, sides at -1.33 and +1.42 at 11.5
// (7 degrees each, so nearly radial, opening outward), a bevel 0.2 wide pressed into the blue on those three sides.
const WIN = { r0: 10.2, slope: Math.tan(6.85 * DEG), off: 0.045, corner: 0.22, bevel: 0.2 };
const winPoint = (a, b) => { const s = Math.sin(D.dateDeg * DEG), c = Math.cos(D.dateDeg * DEG); return [a * s + b * c, a * c - b * s]; };   // out along the radius, across clockwise
/** The opening's three sides, inset by d, as an open line from one end under the ring to the other. */
function winLine(d, reach) {
  const side = (a, s) => WIN.off + s * (a * WIN.slope - d), a0 = WIN.r0 + d, end = (s) => { let a = 13; for (let i = 0; i < 8; i++) a = Math.sqrt(reach * reach - side(a, s) ** 2); return [a, side(a, s), 0]; };
  const c = Math.max(0.05, WIN.corner - d * 0.6);
  return roundPoly([end(1), [a0, side(a0, 1), c], [a0, side(a0, -1), c], end(-1)], 0, 6).map(([a, b]) => winPoint(a, b));
}

const geo = (P, N, C) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
};
/** A band of flat faces between two open lines of equal length, seen from the side `up` points to. */
function strip(a, za, b, zb, shade, P, N, C) {
  for (let i = 0; i + 1 < a.length; i++) {
    const A = [...a[i], za], B = [...a[i + 1], za], E = [...b[i + 1], zb], G = [...b[i], zb];
    const u = E.map((v, k) => v - A[k]), w = G.map((v, k) => v - B[k]);
    let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const mid = winPoint(11.9, 0), into = (mid[0] - A[0]) * m[0] + (mid[1] - A[1]) * m[1], flip = into < 0;   // walls face the middle of the window
    const l = Math.hypot(...m) * (flip ? -1 : 1); m = m.map(v => v / l);
    for (const p of flip ? [A, E, B, A, G, E] : [A, B, E, A, E, G]) { P.push(...p); N.push(...m); C.push(shade, shade, shade); }
  }
}

// --- lettering, as strokes in capital heights: a light humanist sans for CHRONOMETER, checked against work/wm-dial.jpg ---
const ell = (cx, cy, rx, ry, a0, a1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const S_W = 0.145;                        // [R] stroke, 0.085 mm on 0.59
const e = S_W / 2;
// { w, s: lines stroked square across, p: closed shapes }
const LETTER = {
  C: { w: 0.8, s: [ell(0.53, 0.5, 0.455, 0.445, 52, 308)] },
  H: { w: 0.8, s: [[[e, 0], [e, 1]], [[0.8 - e, 0], [0.8 - e, 1]], [[e, 0.52], [0.8 - e, 0.52]]] },
  R: { w: 0.73, s: [[[e, 0], [e, 1]], [[e, 0.93], [0.3, 0.93], ...ell(0.33, 0.695, 0.24, 0.235, 80, -80, 14), [0.3, 0.46], [e, 0.46]]], p: [[[0.29, 0.47], [0.44, 0.47], [0.73, 0], [0.56, 0]]] },
  O: { w: 0.98, s: [ell(0.49, 0.5, 0.418, 0.44, 0, 360, 44)] },
  N: { w: 0.84, s: [[[e, 0], [e, 1]], [[0.84 - e, 0], [0.84 - e, 1]]], p: [[[0, 1], [0.175, 1], [0.84, 0], [0.665, 0]]] },
  M: { w: 1.06, s: [], p: [[[0.03, 0], [0.165, 0], [0.225, 1], [0.08, 1]], [[1.03, 0], [0.98, 1], [0.835, 1], [0.895, 0]], [[0.08, 1], [0.235, 1], [0.6, 0], [0.46, 0]], [[0.98, 1], [0.825, 1], [0.46, 0], [0.6, 0]]] },
  E: { w: 0.55, s: [[[e, 0], [e, 1]], [[e, 1 - e * 0.9], [0.54, 1 - e * 0.9]], [[e, 0.52], [0.51, 0.52]], [[e, e * 0.9], [0.55, e * 0.9]]] },
  T: { w: 0.74, s: [[[0, 1 - e * 0.9], [0.74, 1 - e * 0.9]], [[0.37, 0], [0.37, 1]]] },
  S: { w: 0.62, s: [[...ell(0.33, 0.725, 0.235, 0.21, 42, 215, 16), ...ell(0.29, 0.275, 0.245, 0.21, 48, -140, 20)]] },
  W: { w: 1.3, s: [], p: [[[0, 1], [0.15, 1], [0.42, 0], [0.28, 0]], [[0.28, 0], [0.42, 0], [0.725, 1], [0.58, 1]], [[0.575, 1], [0.72, 1], [1.02, 0], [0.88, 0]], [[0.88, 0], [1.02, 0], [1.3, 1], [1.15, 1]]] },
  I: { w: S_W, s: [[[e, 0], [e, 1]]] },
  A: { w: 0.92, s: [[[0.2, 0.32], [0.72, 0.32]]], p: [[[0, 0], [0.155, 0], [0.53, 1], [0.39, 1]], [[0.92, 0], [0.765, 0], [0.39, 1], [0.53, 1]]] },
  D: { w: 0.86, s: [[[e, 0], [e, 1]], [[e, 0.93], [0.3, 0.93], ...ell(0.33, 0.5, 0.455, 0.43, 88, -88, 24), [0.3, 0.07], [e, 0.07]]] },
};
/** Triangles [x, y] of a line stroked `w` wide with square ends and mitred joints. */
function ribbon(line, w, out) {
  const n = line.length, shut = Math.hypot(line[0][0] - line[n - 1][0], line[0][1] - line[n - 1][1]) < 1e-6, L = [], Rr = [];
  const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < n; i++) {
    const p = line[i], a = i ? line[i - 1] : shut ? line[n - 2] : null, b = i < n - 1 ? line[i + 1] : shut ? line[1] : null;
    const u = a ? dir(a, p) : dir(p, b), v = b ? dir(p, b) : u, mx = -(u[1] + v[1]), my = u[0] + v[0], k = w / Math.max(0.6, 1 + u[0] * v[0] + u[1] * v[1]) / 2;
    L.push([p[0] + mx * k, p[1] + my * k]); Rr.push([p[0] - mx * k, p[1] - my * k]);
  }
  for (let i = 0; i + 1 < n; i++) out.push(Rr[i], Rr[i + 1], L[i + 1], Rr[i], L[i + 1], L[i]);
}
const convex = (p, out) => { for (let i = 2; i < p.length; i++) out.push(p[0], p[i - 1], p[i]); };
/** One letter as triangles, `cap` tall, its middle at x = 0 and half height at y = 0. */
function letter(ch, cap, weight, wide = 1) {
  const g = LETTER[ch], t = [];
  for (const l of g.s) ribbon(l, weight, t);
  for (const p of g.p || []) convex(p, t);
  return t.map(([x, y]) => [(x - g.w / 2) * cap * wide, (y - 0.5) * cap]);
}
/** Triangles facing +Z at height z, whichever way round they were listed. */
function sheet(tris, z) {
  const P = [], N = [];
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]], ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    for (const p of ccw ? [a, b, c] : [a, c, b]) { P.push(p[0], p[1], z); N.push(0, 0, 1); }
  }
  return geo(P, N);
}
const strip2 = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
const boxAt = (r, deg, w, l) => { const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG); return [[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [(r + v / 2) * s + u / 2 * c, (r + v / 2) * c - u / 2 * s]); };

/** Everything printed in silver-white, one mesh. */
function printing() {
  const list = [], z = D.dialZ + 0.02, zr = D.ringZ + 0.02;
  // CHOPARD: its middle 6.31 over the centre [R], a film with thickness enough to catch the light at its edge.
  const word = wordmark(0.86, { track: 0.26 }).map(({ outer, holes }) => { const s = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], p[1] + 6.31))); s.holes = holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1] + 6.31)))); return s; });
  list.push(strip2(new THREE.ExtrudeGeometry(word, { depth: 0.03, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, z - 0.01)));
  // CHRONOMETER: letter middles read on work/wm-dial.jpg, capitals 0.59 tall, 5.06 over the centre.
  const at = [-3.075, -2.468, -1.819, -1.219, -0.522, 0.174, 0.926, 1.588, 2.064, 2.593, 3.12], t = [];
  [...'CHRONOMETER'].forEach((ch, i) => { for (const [x, y] of letter(ch, 0.59, S_W)) t.push([x + at[i], y + 5.06]); });
  list.push(sheet(t, z));
  // The ring: a stroke a minute, 0.155 by 0.52 about radius 13.92 [R], but none at 29 and 31, where the words stand.
  const m = [];
  for (let i = 0; i < 60; i++) if (i % 5 && i !== 29 && i !== 31) convex(boxAt(13.92, i * 6, 0.155, 0.52), m);
  // SWISS | MADE, 0.46 tall and a little broader than CHRONOMETER's, middles on radius 13.95, tops to the centre; from 10.8 to 2.2 and 2.7 to 10.95 degrees off 6 [R].
  for (const [str, d0, d1] of [['SWISS', 10.8, 2.2], ['MADE', -2.7, -10.95]]) {
    const cap = 0.46, broad = 1.18, room = (d0 - d1) * DEG * 13.95, w = [...str].map(c => LETTER[c].w * cap * (c === 'I' ? 1 : broad)), gap = (room - w.reduce((a, b) => a + b, 0)) / (str.length - 1);
    let x = 0;
    [...str].forEach((ch, i) => {
      const deg = 180 + d0 - (x + w[i] / 2) / 13.95 / DEG, c = polar(13.95, deg), s = Math.sin((deg - 180) * DEG), k = Math.cos((deg - 180) * DEG);
      for (const [u, v] of letter(ch, cap, 0.165, ch === 'I' ? 1 : broad)) m.push([c[0] + u * k + v * s, c[1] - u * s + v * k]);
      x += w[i] + gap;
    });
  }
  list.push(sheet(m, zr));
  return merge(list);
}

/** The twelve lume squares, 0.78 with rounded corners, standing a little proud. */
function squares() {
  const list = [];
  for (let i = 0; i < 12; i++) {
    const p = roundPoly(boxAt(D.hourSquareR, i * 30, 0.785, 0.785).map(q => [...q, 0.1]), 0.1, 5);
    list.push(strip2(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(q[0], q[1]))), { depth: 0.03, bevelEnabled: false }).translate(0, 0, D.ringZ - 0.008)));
  }
  return merge(list);
}

// --- the date's figures: strokes in a box 1 wide and 1 tall, tops up; [R] 8 (dial-b), 2 4 (d-deployant-03), 1 0
// (d-deployant-grey-01); the other six are drawn in the same manner [E]. Each entry is a list of canvas path calls.
const FIG = {
  0: { slim: 0.36, wide: 0.6, d: [['oval', 0, 0, 1, 1]] },
  1: { slim: 0, wide: 0, d: [['M', 0, 0], ['L', 0, 1]] },
  2: { slim: 0.38, wide: 0.52, d: [['M', 0, 0.8], ['C', 0.1, 1.06, 0.88, 1.09, 0.95, 0.76], ['C', 1.0, 0.47, 0.1, 0.36, 0.13, 0], ['L', 1, 0]] },
  3: { slim: 0.36, wide: 0.52, d: [['M', 0.03, 0.86], ['C', 0.2, 1.08, 0.92, 1.05, 0.92, 0.76], ['C', 0.92, 0.6, 0.72, 0.54, 0.42, 0.54], ['C', 0.78, 0.54, 1, 0.45, 1, 0.27], ['C', 1, -0.08, 0.2, -0.1, 0, 0.16]] },
  4: { slim: 0.34, wide: 0.5, d: [['M', 0.2, 1], ['L', 0, 0.27], ['L', 1, 0.27], ['M', 0.72, 0.56], ['L', 0.72, 0]] },
  5: { slim: 0.36, wide: 0.52, d: [['M', 0.92, 1], ['L', 0.12, 1], ['L', 0.06, 0.55], ['C', 0.3, 0.7, 1, 0.68, 1, 0.32], ['C', 1, -0.08, 0.22, -0.1, 0, 0.14]] },
  6: { slim: 0.36, wide: 0.56, d: [['M', 0.78, 1], ['C', 0.4, 0.86, 0, 0.6, 0, 0.3], ['C', 0, -0.1, 1, -0.1, 1, 0.3], ['C', 1, 0.68, 0.12, 0.68, 0.02, 0.36]] },
  7: { slim: 0.36, wide: 0.52, d: [['M', 0, 1], ['L', 1, 1], ['C', 0.66, 0.66, 0.4, 0.36, 0.34, 0]] },
  8: { slim: 0.36, wide: 0.68, d: [['oval', 0.05, 0.565, 0.95, 1], ['oval', 0, 0, 1, 0.565]] },
  9: { slim: 0.36, wide: 0.56, d: [['M', 0.22, 0], ['C', 0.6, 0.14, 1, 0.4, 1, 0.7], ['C', 1, 1.1, 0, 1.1, 0, 0.7], ['C', 0, 0.32, 0.88, 0.32, 0.98, 0.64]] },
};
const DATE = { px: 512, half: 1.75, r: D.dateR };
function drawDate(x, day) {
  const s = String(day), one = s.length === 1, w = one ? 0.24 : 0.205, H = one ? 2.225 : 2.1, gap = one ? 0 : 0.46;   // centre lines
  x.fillStyle = '#273141'; x.fillRect(-2, -2, 4, 4);
  const R = rng(9); for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)'; x.fillRect(-1.8 + 3.6 * R(), -1.8 + 3.6 * R(), 0.03, 0.03); }
  // The disc lies 0.4 under the frame: less light reaches it along the walls.
  const wall = winLine(WIN.bevel, D.ringR0).map(([X, Y]) => { const s = Math.sin(D.dateDeg * DEG), c = Math.cos(D.dateDeg * DEG); return [X * c - Y * s, DATE.r - (X * s + Y * c)]; });
  x.strokeStyle = 'rgba(4,8,16,0.3)'; x.lineJoin = 'round';
  for (const l of [0.62, 0.44, 0.28, 0.14]) { x.lineWidth = l; x.beginPath(); wall.forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.stroke(); }
  x.strokeStyle = '#bfbfbc'; x.lineWidth = w; x.lineCap = 'butt';
  const wid = [...s].map(c => FIG[c][one ? 'wide' : 'slim'] * H); let at = -(wid.reduce((a, b) => a + b, 0) + gap * (s.length - 1)) / 2;
  [...s].forEach((c, i) => {
    const X = (u) => at + u * wid[i], Y = (v) => (v - 0.5) * H;
    x.beginPath();
    for (const [op, ...a] of FIG[c].d) {
      if (op === 'M') x.moveTo(X(a[0]), Y(a[1]));
      else if (op === 'L') x.lineTo(X(a[0]), Y(a[1]));
      else if (op === 'C') x.bezierCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5]));
      else if (one) { const cx = (X(a[0]) + X(a[2])) / 2, cy = (Y(a[1]) + Y(a[3])) / 2, rx = (X(a[2]) - X(a[0])) / 2; x.moveTo(cx + rx, cy); x.ellipse(cx, cy, rx, (Y(a[3]) - Y(a[1])) / 2, 0, 0, TAU); }
      else {   // slim ovals have straight sides, as the 0 of 10
        const l = X(a[0]), r = X(a[2]), b = Y(a[1]), t = Y(a[3]), k = Math.min((r - l) / 2, (t - b) / 2), m = (l + r) / 2;
        x.moveTo(m, b); x.arcTo(r, b, r, (b + t) / 2, k); x.arcTo(r, t, m, t, k); x.arcTo(l, t, l, (b + t) / 2, k); x.arcTo(l, b, m, b, k); x.closePath();
      }
    }
    x.stroke();
    at += wid[i] + gap;
  });
}

export async function buildDial({ M, F, report }) {
  const t0 = performance.now(), group = new THREE.Group(), own = [], warn = (s) => report.warnings.push(`dial: ${s}`);
  const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; group.add(o); return o; };

  // The field: flat, with the window cut out of its edge (which lies under the ring) and a hole for the hands' post.
  const st = stamping(M.maxAniso), blue = steady(F.dial.clone());
  blue.color.setHex(BLUE.color); blue.metalness = BLUE.metalness; blue.roughness = BLUE.roughness;
  blue.map = st.map; blue.normalMap = st.normalMap; blue.normalScale.setScalar(BLUE.relief);
  own.push(blue, st.map, st.normalMap);
  const R1 = D.ringR0 + 0.05, line = winLine(0, R1), rim = [], cw = (p) => Math.atan2(p[0], p[1]);
  const a0 = cw(line[0]), a1 = cw(line[line.length - 1]);   // from the clockwise end of the window right round to the other
  for (let i = 1; i < 240; i++) { const a = a0 + (a1 + TAU - a0) * i / 240; rim.push([R1 * Math.sin(a), R1 * Math.cos(a)]); }
  const shape = new THREE.Shape([...line.slice().reverse(), ...rim].map(p => new THREE.Vector2(p[0], p[1])));
  shape.holes.push(new THREE.Path().absarc(0, 0, 0.55, 0, TAU));
  add('dial, stamped field', planarUV(new THREE.ShapeGeometry(shape, 24).translate(0, 0, D.dialZ), HALF), blue);

  // The ring, its small lip and step; the window's bevelled frame and walls; the post's collar. One plain blue.
  const ringMat = steady(F.dial.clone()), grain = texture(normals(pebbles(512, 1, 3, 31).map(v => v * 0.006), 512, 0.012, true), 512, M.maxAniso, { repeat: true });
  ringMat.color.setHex(RING.color); ringMat.metalness = RING.metalness; ringMat.roughness = RING.roughness; ringMat.vertexColors = true;
  ringMat.normalMap = grain; ringMat.normalScale.setScalar(RING.grain); own.push(ringMat, grain);
  const r0 = D.ringR0, body = strip2(lathe([[[D.dialR + 0.04, D.ringZ], [r0 + 0.035, D.ringZ]], [[r0 + 0.035, D.ringZ], [r0, D.ringZ - 0.035]], [[r0, D.ringZ - 0.035], [r0, D.dateZ - 0.02]]], { segs: 300 }));
  const ones = (g, s = 1) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(s), 3)); return g; };
  const nz = body.attributes.normal; ones(body); for (let i = 0; i < nz.count; i++) { const s = nz.getZ(i) < 0.3 ? 0.18 : nz.getZ(i) < 0.95 ? 0.22 : 1; body.attributes.color.setXYZ(i, s, s, s); }
  const P = [], N = [], C = [], zb = D.dialZ - 0.17, A = winLine(0, R1), B = winLine(WIN.bevel, R1);
  strip(A, D.dialZ, B, zb, 1.5, P, N, C); strip(B, zb, B, D.dateZ - 0.02, 0.35, P, N, C);
  const post = ones(strip2(lathe([[[0.56, D.dialZ - 0.3], [0.56, D.dialZ + 0.05]], [[0.56, D.dialZ + 0.05], [0.0, D.dialZ + 0.05]]], { segs: 40 })), 0.5);
  const plain = planarUV(merge([body, geo(P, N, C), post]), 3), pp = plain.attributes.position;
  // Upright walls: UVs that run along them, and normals leaned to the viewer. Left square they are seen edge-on, where any
  // surface mirrors the studio, and the pit's walls, which only face each other, shone white.
  const pn = plain.attributes.normal, v3 = new THREE.Vector3();
  for (let i = 0; i < pp.count; i++) if (Math.abs(pn.getZ(i)) < 0.3) {
    plain.attributes.uv.setXY(i, 2.2 * Math.atan2(pp.getX(i), pp.getY(i)), pp.getZ(i) / 6);
    v3.fromBufferAttribute(pn, i).multiplyScalar(0.5).add({ x: 0, y: 0, z: 0.9 }).normalize(); pn.setXYZ(i, v3.x, v3.y, v3.z);
  }
  add('dial, minute ring and window frame', plain, ringMat);

  add('dial, printing', printing(), F.print);
  add('dial, lume squares', squares(), F.lumeRing);

  // The date: a patch of the disc under the window, its figures redrawn when the day changes.
  const { c, x } = mmCanvas(DATE.px, DATE.half), tex = new THREE.CanvasTexture(c), disc = F.dateDisc.clone();
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = M.maxAniso; disc.map = tex; own.push(tex, disc);
  const patch = add('dial, date disc', new THREE.PlaneGeometry(2 * DATE.half, 2 * DATE.half), disc), [px, py] = polar(DATE.r, D.dateDeg);
  patch.position.set(px, py, D.dateZ); patch.rotation.z = (180 - D.dateDeg) * DEG;   // tops to the centre
  let day = 0;
  const show = (d) => { day = d; drawDate(x, d); tex.needsUpdate = true; };
  show(new Date().getDate());

  report.dial = { ms: Math.round(performance.now() - t0), furrows: st.count, swing: +st.swing.toFixed(1), date: day };
  if (report.dial.ms > 2000) warn(`painting took ${report.dial.ms} ms`);
  for (const [r, n] of [[4, 105], [8, 250], [12, 350]]) if (Math.abs(st.count[r] / n - 1) > 0.25) warn(`${st.count[r]} furrows cross ${r} mm, not about ${n}`);
  if (Math.abs(st.swing - 14) > 2) warn(`the furrows swing ${st.swing.toFixed(1)} degrees, not 14`);
  return {
    group,
    tick(now) { const d = now.getDate(); if (d !== day) { show(d); report.dial.date = d; } },
    dispose() { for (const o of own) o.dispose(); },
  };
}
