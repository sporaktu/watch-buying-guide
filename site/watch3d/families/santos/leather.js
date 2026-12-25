// What the straps of the Santos and the Santos-Dumont are made of: alligator with square scales, plain calfskin, sanded alligator (nubuck), grained
// rubber, their lining, painted edge and thread. strap.js cuts and lays them.
//
// Every surface carries its own coordinates in mm: u the length p along the leather from the bar, v the place x across it, plus ROW on the half
// towards 6. The materials read two pictures by them: a tile of fine grain that repeats, and one plan of both halves with what is pressed into the hide
// there (creases between scales, the furrow of the thread, its holes). Creases beside the lugs lie where the maker's pictures show them; the rest by lot.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';

export const ROW = 100;                  // added to v on the half towards 6
const TILE = 14, N = 512;                // mm to a tile, and its points
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };

/** Smooth noise from -1 to 1 on N by N points, with cu by cv cells that close on themselves. */
function noise(r, cu, cv) {
  const g = Float32Array.from({ length: cu * cv }, () => r() * 2 - 1), out = new Float32Array(N * N), U = new Int32Array(N), V = new Float32Array(N);
  for (let x = 0; x < N; x++) { const u = x / N * cu; U[x] = Math.floor(u); V[x] = soft(u - U[x]); }
  for (let y = 0; y < N; y++) {
    const v = y / N * cv, j = Math.floor(v), b = soft(v - j), r0 = (j % cv) * cu, r1 = ((j + 1) % cv) * cu;
    for (let x = 0; x < N; x++) { const i = U[x], k = (i + 1) % cu, a = V[x]; out[y * N + x] = mix(mix(g[r0 + i], g[r0 + k], a), mix(g[r1 + i], g[r1 + k], a), b); }
  }
  return out;
}

/** The tile of a skin: slopes in r and g, tone in a. ht in mm, tone -1 to 1. */
function tileOf(ht, tone) {
  const d = new Uint8Array(N * N * 4), k = N / TILE / 2, m = N - 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, e = 4 * i;
    d[e] = clamp(127.5 + 127 * (ht[y * N + ((x - 1) & m)] - ht[y * N + ((x + 1) & m)]) * k, 0, 255);
    d[e + 1] = clamp(127.5 + 127 * (ht[((y - 1) & m) * N + x] - ht[((y + 1) & m) * N + x]) * k, 0, 255);
    d[e + 2] = 128; d[e + 3] = clamp(127.5 + 120 * tone[i], 0, 255);
  }
  return { data: d, width: N, height: N };
}

const TILES = {
  /** Alligator: fine wrinkles, mostly across the strap, and the clouding of the dye. */
  gator(r) {
    const a = noise(r, 60, 22), b = noise(r, 120, 60), bend = noise(r, 11, 9), cloud = noise(r, 6, 5), cloud2 = noise(r, 20, 15), h = new Float32Array(N * N), t = new Float32Array(N * N);
    for (let i = 0; i < h.length; i++) { const w = Math.max(0, 1 - Math.abs(a[i] + 0.4 * b[i]) / 0.18) * soft((bend[i] + 0.4) / 0.8); h[i] = -0.005 * w + 0.002 * b[i] + 0.012 * bend[i]; t[i] = 0.5 * cloud[i] + 0.25 * cloud2[i] + 0.12 * b[i] - 0.25 * w; }
    return tileOf(h, t);
  },
  /** Calfskin: dark pores in short rows along the strap on a paler ground. */
  calf(r) {
    const a = noise(r, 92, 128), b = noise(r, 200, 236), c = noise(r, 150, 70), cloud = noise(r, 7, 6), h = new Float32Array(N * N), t = new Float32Array(N * N);
    for (let i = 0; i < h.length; i++) { const pore = soft((a[i] * 0.6 + b[i] * 0.7 - 0.16) / 0.5); h[i] = -0.007 * pore + 0.003 * c[i]; t[i] = 0.22 * cloud[i] + 0.35 * c[i] - 0.8 * pore + 0.2; }
    return tileOf(h, t);
  },
  /** Rubber molded with a pebble grain. */
  rubber(r) {
    const a = noise(r, 96, 96), b = noise(r, 190, 190), h = new Float32Array(N * N), t = new Float32Array(N * N);
    for (let i = 0; i < h.length; i++) { h[i] = 0.011 * soft((a[i] + 0.6 * b[i] + 0.6) / 1.2); t[i] = 0.25 * b[i]; }
    return tileOf(h, t);
  },
  /** The cord: two strands laid round each other. u along it in turns, v once round. */
  cord() {
    const h = new Float32Array(N * N), t = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Math.abs(Math.sin(Math.PI * (2 * x + 2 * y) / N)), i = y * N + x; h[i] = 0.9 * v; t[i] = -0.75 + 1.15 * v ** 0.6 + 0.1 * Math.sin(26 * Math.PI * (x - y) / N); }
    return tileOf(h, t);
  },
};

/** The scales of a half: crossways creases { at, tilt, wave.. } and between them the lengthways splits { x, slant, p0, p1 }. */
function scales(first, p1, seed) {
  const r = rng(seed), rows = first.map((f) => ({ ...f, splits: f.splits.map((s) => [...s]) }));
  while (rows[rows.length - 1].at < p1) {
    const l = rows[rows.length - 1], gap = mix(12.5, 9.5, clamp((l.at - 30) / 50)) + 2.4 * (r() - 0.5), mid = (r() - 0.5) * 5, splits = [[mid, (r() - 0.5) * 0.1]];
    if (r() < 0.6) splits.push([(mid < 0 ? 1 : -1) * (6 + 1.6 * r()), (r() - 0.5) * 0.08]);
    rows.push({ at: l.at + gap, splits });
  }
  for (const b of rows) Object.assign(b, { tilt: (r() - 0.5) * 0.05, a: 0.3 + 0.35 * r(), f: 0.28 + 0.16 * r(), h: 6 * r(), a2: 0.1 + 0.1 * r(), f2: 0.9 + 0.5 * r(), h2: 6 * r(), wide: 1.5 + 0.8 * r() });      // [R] the creases are bands 1.4 to 2.3 wide
  const wave = (b, x) => b.at + b.tilt * x + b.a * Math.sin(b.f * x + b.h) + b.a2 * Math.sin(b.f2 * x + b.h2);
  return { rows, wave };
}

/**
 * The plan of both halves: r shade, g and b slopes along and across, a how pale a crease is.
 * box: { p0, len, half, w, h }; creases: { short, long } first scales of each half, or null for a plain skin; deep: how hard they are pressed;
 * furrows, holes: [half, p, x, direction].
 */
function planOf({ p0, len, half, w: W, h: H }, creases, deep, furrows, holes, plainFrom) {
  const kx = W / len, ky = H / (4 * half), down = new Float32Array(W * H), shade = new Float32Array(W * H), pale = new Float32Array(W * H), r = rng(1978), f1 = noise(r, 46, 13), f2 = noise(r, 100, 34), slow = noise(r, 5, 21);      // f1, f2: strands lying across the strap
  const rowOf = (name) => (name === 'short' ? 0.25 : 0.75) * H, fold = (x, y) => ((y & (N - 1)) * N + (x & (N - 1)));
  const put = (i, d, s, p) => { if (d > down[i]) down[i] = d; if (s > shade[i]) shade[i] = s; if (p > pale[i]) pale[i] = p; };
  if (creases) for (const name of ['short', 'long']) {
    const end = Math.min(p0 + len, name === 'short' ? plainFrom : 1e3), { rows, wave } = scales(creases[name], end, name === 'short' ? 77 : 41), mid = rowOf(name);
    rows.forEach((b, n) => {
      const before = rows[n - 1];
      for (let j = Math.ceil(mid - half * ky); j < mid + half * ky; j++) {
        const x = (j - mid) / ky, at = wave(b, x), wide = 0.5 * b.wide * (0.78 + 0.22 * Math.sin(0.7 * x + 3 * b.h));
        for (let i = Math.max(0, Math.ceil((at - 4.5 - p0) * kx)); i < Math.min(W, (at + 4.5 - p0) * kx); i++) {
          if (p0 + i / kx > end) break;
          const q = fold(i, j), rag = 0.22 * slow[q] + 0.05 * f1[q], d = Math.abs(p0 + i / kx - at) + rag, inside = soft((wide - d) / 0.35), far = Math.max(0, d - wide), folds = Math.max(0, 1 - Math.abs(f1[q] + 0.35 * f2[q]) / 0.3), lip = Math.exp(-(((d - wide) / 0.07) ** 2));
          put(j * W + i, deep * (0.42 * Math.exp(-far / 1.5) * soft((4.5 - d) / 2) + 0.14 * Math.exp(-far / 0.4) + 0.05 * inside * (folds - 0.4)), 0.3 * inside * (1 - folds) + 0.3 * Math.exp(-far / 0.9) * (1 - inside) * soft((4.5 - d) / 2), clamp(inside * (0.22 + 0.78 * folds) + 0.7 * lip * soft(slow[q] + 0.8)));
        }
      }
      if (n) for (const [x0, slant] of b.splits) {
        const a = wave(before, x0), z = Math.min(end, wave(b, x0)), half0 = (a + z) / 2;
        for (let i = Math.max(0, Math.ceil((a - p0) * kx)); i < Math.min(W, (z - p0) * kx); i++) {
          const p = p0 + i / kx, open = 0.9 * Math.max(0, 1 - Math.min(p - a, z - p) / 1.5) ** 2, at = x0 + slant * (p - half0) + 0.16 * Math.sin(0.62 * p + x0);      // a split opens in a fork where it meets a crease
          for (let j = Math.ceil(mid + Math.max(-half, at - 3) * ky); j < mid + Math.min(half, at + 3) * ky; j++) {
            const q = fold(i, j), e = Math.abs((j - mid) / ky - at), d = Math.max(0, e - open), rim = Math.abs(e - open) + 0.03 * f1[q];
            put(j * W + i, deep * (0.15 * Math.exp(-d / 1.1) * soft((3 - d) / 2) + 0.07 * Math.exp(-d / 0.35) + 0.07 * Math.exp(-((d / 0.13) ** 2))), 0.24 * Math.exp(-d / 0.5) * soft((3 - d) / 2), 0.95 * Math.exp(-((rim / 0.085) ** 2)) * (0.85 + 0.25 * slow[q]));
          }
        }
      }
    });
  }
  /** A soft dent of half widths ru along the direction `turn` and rv across it; the deepest wins. */
  const sunk = new Float32Array(W * H), dent = (map, name, p, x, ru, rv, turn, z) => {
    const cx = (p - p0) * kx, cy = rowOf(name) + x * ky, R = Math.max(ru, rv), c = Math.cos(turn), s = Math.sin(turn);
    for (let j = Math.max(0, Math.ceil(cy - R * ky)); j <= Math.min(H - 1, cy + R * ky); j++) for (let i = Math.max(0, Math.ceil(cx - R * kx)); i <= Math.min(W - 1, cx + R * kx); i++) {
      const a = (i - cx) / kx, b = (j - cy) / ky, u = (a * c + b * s) / ru, v = (b * c - a * s) / rv, d = 1 - u * u - v * v;
      if (d > 0) { const k = j * W + i, q = z * d * d; if (q > map[k]) map[k] = q; }
    }
  };
  for (const [name, p, x] of furrows) { dent(sunk, name, p, x, 1.25, 1.25, 0, 0.16); dent(shade, name, p, x, 0.65, 0.65, 0, 0.32); }
  for (const [name, p, x, turn] of holes) { dent(sunk, name, p, x, 0.8, 0.5, turn, 0.34); dent(shade, name, p, x, 0.5, 0.32, turn, 0.85); }
  for (let i = 0; i < down.length; i++) down[i] += sunk[i];
  const d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, e = 4 * k, a = (down[i < W - 1 ? k + 1 : k] - down[i ? k - 1 : k]) / 2 * kx, b = (down[j < H - 1 ? k + W : k] - down[j ? k - W : k]) / 2 * ky;
    d[e] = 255 * (1 - Math.min(0.94, shade[k])); d[e + 1] = clamp(127.5 + 100 * a, 0, 255); d[e + 2] = clamp(127.5 + 100 * b, 0, 255); d[e + 3] = 255 * pale[k];
  }
  return { data: d, width: W, height: H };
}

/** How a skin is finished: gloss, how much of its creases is pressed in and how far their pale tone shows, and the light it scatters. */
const KINDS = {
  gator: { tile: 'gator', rough: 0.56, coat: 0.12, coatRough: 0.4, shine: 0.6, deep: 1.45, crease: 0.95, tone: 0.75, press: 1.6 },
  gloss: { tile: 'gator', rough: 0.42, coat: 0.85, coatRough: 0.15, deep: 1, crease: 0.85, tone: 0.5, press: 1 },
  nubuck: { tile: 'calf', rough: 0.86, coat: 0, coatRough: 0.5, deep: 0.6, crease: 0.25, tone: 0.35, press: 0.7 },
  calf: { tile: 'calf', rough: 0.62, coat: 0.12, coatRough: 0.4, deep: 0, crease: 0, tone: 0.9, press: 1 },
  rubber: { tile: 'rubber', rough: 0.55, coat: 0, coatRough: 0.5, deep: 0, crease: 0, tone: 0.2, press: 1.5 },
};

/**
 * The materials of a strap. look: { kind, color, edge, stitch, crease, lining, under }; box: the plan's place { p0, len, half }; marks: { furrows, holes };
 * creases: { short, long }; plainFrom: from here on the half at 12 has no scales (it is hidden, or taken for the loops).
 * Returns { hide, lining, edge, thread, sewn, hole, all, dispose }.
 */
export function makeLeather({ M, renderer, look, box, marks, creases, plainFrom }) {
  const K = KINDS[look.kind], own = [], color = (c) => new THREE.Color(c), r = rng(1904), base = color(look.color);
  const wide = Math.min(4096, renderer?.capabilities?.maxTextureSize || 4096), place = { ...box, w: wide, h: wide / 4 };
  const tex = (p, wrap) => { const t = new THREE.DataTexture(p.data, p.width, p.height); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso || 8; t.needsUpdate = true; own.push(t); return t; };
  /** m with grain from the two pictures. body: GLSL that sets press (slopes along u and v), keep (shade) and rough, and may change diffuseColor. light: what it scatters in the studio and in the display case. */
  const skin = (name, m, uniforms, body, light = [0.12, 0.2]) => {
    const all = { uBox: { value: new THREE.Vector4(place.p0, place.len, place.half, 0) }, ...uniforms };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, all);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm = uv;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vMm; ${Object.entries(all).map(([k, v]) => `uniform ${v.value.isTexture ? 'sampler2D' : v.value.isVector4 ? 'vec4' : 'vec3'} ${k};`).join(' ')}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 press = vec2( 0.0 ); float keep = 1.0, rough = 0.0;\n{ ${body} }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + rough, 0.05, 1.0 );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 p1 = dFdx( vViewPosition ), p2 = dFdy( vViewPosition ); vec2 d1 = dFdx( vMm ), d2 = dFdy( vMm );
            vec3 q1 = cross( p2, normal ), q2 = cross( normal, p1 ), along = q1 * d1.x + q2 * d2.x, across = q1 * d1.y + q2 * d2.y; float turn = dot( p1, q1 ) < 0.0 ? -1.0 : 1.0;
            normal = normalize( normal + normalize( along * turn + 1e-9 ) * press.x + normalize( across * turn + 1e-9 ) * press.y ); }`)
        .replace('#include <opaque_fragment>', `outgoingLight *= mix( 1.0, keep, 0.8 );
          #ifdef USE_ENVMAP
          outgoingLight += diffuseColor.rgb * keep * mix( ${light[1].toFixed(3)}, ${light[0].toFixed(3)}, step( 0.6, envMapIntensity ) ) * smoothstep( 0.05, 0.1, envMapIntensity );
          #endif
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `santos strap ${name} ${light}`;
    own.push(m); return m;
  };
  const physical = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, ...o });
  const tile = tex(TILES[K.tile](r), true), plan = tex(planOf(place, K.deep ? creases : null, K.deep, marks.furrows, marks.holes, plainFrom), false), cord = tex(TILES.cord(), true), calf = K.tile === 'calf' ? tile : tex(TILES.calf(r), true);
  const hsl = base.getHSL({}, THREE.SRGBColorSpace), crease = look.crease ? color(look.crease) : new THREE.Color().setHSL(hsl.h, hsl.s * 0.85, hsl.l + 0.13 + 0.1 * hsl.l, THREE.SRGBColorSpace),      // [R] the same dye, paler
     deepTone = base.clone().multiplyScalar(0.62);
  const PLAN = `float low = step( ${(ROW / 2).toFixed(1)}, vMm.y ); vec2 at = vec2( ( vMm.x - uBox.x ) / uBox.y, 0.25 + 0.5 * low + ( vMm.y - low * ${ROW.toFixed(1)} ) / ( 4.0 * uBox.z ) );`;
  const hide = skin(`hide ${look.kind}`, physical(base, { roughness: K.rough, specularIntensity: K.shine ?? (K.rough > 0.8 ? 0.35 : 0.8), clearcoat: K.coat, clearcoatRoughness: K.coatRough }), { uTile: { value: tile }, uPlan: { value: plan }, uCrease: { value: crease }, uDeep: { value: deepTone } }, `
    ${PLAN} vec4 fine = texture2D( uTile, vMm / ${TILE.toFixed(1)} ), big = texture2D( uPlan, at );
    press = ( fine.rg - 0.5 ) * ${(2 * K.press).toFixed(2)} + ( big.gb - 0.498 ) * 2.55; keep = big.r;
    float tone = ( fine.a - 0.5 ) * ${(2 * K.tone).toFixed(2)};
    diffuseColor.rgb = mix( diffuseColor.rgb, uDeep, clamp( - tone, 0.0, 1.0 ) ) * ( 1.0 + 0.22 * max( tone, 0.0 ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, uCrease, big.a * ${K.crease.toFixed(2)} ) * big.r; rough = 0.25 * big.a + 0.25 * ( 1.0 - big.r );`);
  const lining = look.kind === 'rubber' ? hide : skin('lining', physical(look.lining ? color(look.lining) : base.clone().multiplyScalar(0.72), { roughness: 0.72, specularIntensity: 0.45 }), { uTile: { value: calf } }, `
    vec4 fine = texture2D( uTile, vMm.yx / ${TILE.toFixed(1)} ); press = ( fine.gr - 0.5 ) * 1.4; diffuseColor.rgb *= 1.0 + 0.42 * ( fine.a - 0.5 );`, [0.14, 0.18]);
  const edge = look.kind === 'rubber' ? hide : skin('edge', physical(color(look.edge), { roughness: 0.5, specularIntensity: 0.7, clearcoat: 0.25, clearcoatRoughness: 0.35 }), {}, '', [0.24, 0.3]);
  const cordOf = (name, c) => skin(name, physical(color(c), { roughness: 0.7, specularIntensity: 0.4 }), { uTile: { value: cord } }, 'vec4 fine = texture2D( uTile, vMm ); press = ( fine.rg - 0.5 ) * 0.9; diffuseColor.rgb *= 0.42 + 0.85 * fine.a;', [0.26, 0.32]);
  const thread = cordOf('thread', look.stitch), sewn = look.under ? cordOf('sewn', look.under) : thread;      // the lining may be sewn in another color
  const hole = skin('hole', physical(color(look.edge).multiplyScalar(0.5), { roughness: 0.95, specularIntensity: 0.2, side: THREE.DoubleSide }), {}, '', [0.1, 0.12]);
  return { hide, lining, edge, thread, sewn, hole, all: own, dispose() { for (const x of own) x.dispose(); } };
}
