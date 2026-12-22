// The A1000D-7's dial: white mother-of-pearl, the polished steel frame round the window with its walls down to the reflector, the
// applied CASIO and the print. The digits are display.js's.
//
// Mother-of-pearl is many thin torn layers seen through each other. It is worked out once as numbers (pearlMaps): soft clouds,
// layers that brighten slowly and break off at a ragged edge, a fine mottle, and the hairlines of its polish. The material
// then lets each layer lighten, darken and take a breath of pink or green as the direction it is seen from changes.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly, polyArea, merge, rng } from '../../kit/geo.js';
import { D, TIER, tier } from './dims.js';
import { casio } from './logo.js';
import { printed } from './print.js';
import { loft, sheet, part } from './bezel.js';

const SPAN = [12.75, 11.15];     // half the size of the painted plate, mm: it runs in under the rehaut
// NOT IN DIMS: the clouds run from the upper LEFT to the lower RIGHT. Measured on Casio's front picture (dial.png, structure tensor
// over six regions, blur 2 to 12 px): 139 to 142 degrees above the window and 142 to 151 right of it, anticlockwise from 3 o'clock.
// Only the fine hairlines under the window lean the other way, at 45 to 52.
const CLOUD = -39 * Math.PI / 180, HAIR = 52 * Math.PI / 180;
const LOGO = { x: -5.49, y: 7.73, w: 6.3, cap: 1.19, high: 0.18, bevel: 0.055, line: 0.035 };   // [R]; how high it stands is an estimate
const HOLD = { gain: 2.35, knee: 0.6 };   // [E] set so that both of the site's lights bring the pearl out near its sampled colours
const PRINT_Z = D.pearlZ + 0.02;

/** The mother-of-pearl as numbers: { colour, w, h } sRGB, and { surface, sw, sh }: red its relief, green its roughness, blue
 *  which layer lies on top (the shader turns that into the play of colour). Row 0 is the lower edge. */
export function pearlMaps(w = 2304, h = Math.round(w * SPAN[1] / SPAN[0])) {
  const r = rng(1009), T = 256, lat = Float32Array.from({ length: T * T }, () => r());
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = (yi & 255) * T, b = ((yi + 1) & 255) * T, c = xi & 255, d = (xi + 1) & 255, p = lat[a + c], q = lat[b + c];
    return p + (lat[a + d] - p) * fx + (q + (lat[b + d] - q) * fx - p - (lat[a + d] - p) * fx) * fy - 0.5;
  };
  const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  // The slow part (clouds, where the layers lie) is worked out on a coarse grid and read back smoothly.
  const Q = 8, gw = Math.ceil(w / Q) + 2, gh = Math.ceil(h / Q) + 2, slow = [0, 1, 2, 3, 4].map(() => new Float32Array(gw * gh));
  const cu = Math.cos(CLOUD), su = Math.sin(CLOUD), ch = Math.cos(HAIR), sh = Math.sin(HAIR), k = 2 * SPAN[0] / w;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = i * Q * k - SPAN[0], y = j * Q * k - SPAN[1], bend = 2.2 * noise(x * 0.11 + 40, y * 0.11 + 9), u = x * cu + y * su, v = y * cu - x * su + bend, n = j * gw + i;
    slow[0][n] = noise(u * 0.13 + 7, v * 0.30 + 3) + 0.55 * noise(u * 0.34 + 90, v * 0.75 + 60);                       // clouds
    slow[1][n] = v * 0.42 + 1.9 * noise(u * 0.17 + 20, v * 0.24 + 70) + 0.7 * noise(u * 0.6 + 11, v * 0.8 + 31);      // the layers' height
    slow[2][n] = step(-0.16, 0.30, noise(u * 0.16 + 130, v * 0.22 + 17));                                             // where they are torn
    slow[3][n] = step(-0.05, 0.25, noise(x * 0.16 + 55, y * 0.16 + 81) + 0.26 * step(-3, -8, y) - 0.12 * step(-2, 6, y));   // where the polish shows
    slow[4][n] = noise(x * 0.10 + 200, y * 0.10 + 33) + 0.5 * noise(u * 0.3 + 160, v * 0.5 + 44);                      // its colour
  }
  const colour = new Uint8Array(w * h * 4), sw = w >> 1, sHigh = h >> 1, surface = new Uint8Array(sw * sHigh * 4), s = [0, 0, 0, 0, 0];
  const fw = D.frame.w / 2, fh = D.frame.h / 2, [pw, ph, py, px] = TIER.pearl, cl = Math.hypot(ph - py, pw - px), nx = (ph - py) / cl, ny = (pw - px) / cl;
  for (let j = 0; j < h; j++) {
    const y = j * k - SPAN[1], gj = (j / Q) | 0, fj = j / Q - gj;
    for (let i = 0; i < w; i++) {
      const x = i * k - SPAN[0], gi = (i / Q) | 0, fi = i / Q - gi, n = gj * gw + gi;
      for (let m = 0; m < 5; m++) { const S = slow[m], a = S[n] + (S[n + 1] - S[n]) * fi, b = S[n + gw] + (S[n + gw + 1] - S[n + gw]) * fi; s[m] = a + (b - a) * fj; }
      const u = x * cu + y * su, v = y * cu - x * su, rag = noise(u * 1.3, v * 2.6), rag2 = noise(u * 3.4 + 50, v * 6.1 + 20), fine = noise(u * 8 + 8, v * 13 + 5), grit = noise(u * 17 + 80, v * 25 + 15);
      // a layer: it brightens across its width, then breaks off at a torn edge
      let t = s[1] + 0.34 * rag + 0.20 * rag2 + 0.08 * fine; const layer = Math.floor(t); t -= layer;
      let f = s[1] * 2.7 + 0.75 * rag + 0.50 * rag2 + 0.22 * fine; f -= Math.floor(f);
      const big = t * t * 0.9 * (1 - step(0.93, 1, t)) - 0.28, small = f * (1 - step(0.88, 1, f)) - 0.42;
      // the ripples: long ridges lying along the clouds, each with a light and a dark side (the slope across them)
      const vv = v + s[1] * 1.1 + 0.42 * rag + 0.12 * rag2, crest = (q) => -Math.abs(noise(u * 0.42 + 15, q * 1.15 + 35)) - 0.55 * Math.abs(noise(u * 1.0 + 115, q * 2.7 + 135));
      const slope = (crest(vv + 0.10) - crest(vv - 0.10)) * (0.45 + 0.75 * s[2]);
      const hair = noise((x * ch + y * sh) * 0.35 + 70, (y * ch - x * sh) * 13 + 20) * s[3];
      const silk = 0.65 + 0.40 * s[2];      // the mottle is strongest where the layers are torn
      const L = 0.55 + 0.90 * s[0] + 1.35 * slope + (0.08 + 0.40 * s[2]) * big + (0.03 + 0.15 * s[2]) * small + silk * (0.24 * rag + 0.34 * rag2 + 0.24 * fine + 0.09 * grit) + 0.32 * hair - 0.14 * step(-5.6, -7.6, y);   // [R] the maker's is a little greyer below the window
      // three sampled tones: the shadow a cool grey-green, the middle, the light nearly white
      const lo = sat(L * 2), hi = sat(L * 2 - 1), p = (j * w + i) * 4, tint = s[4] * 5;
      // the soft shadow where the steel frame and the rehaut stand on it
      const ex = Math.abs(x) - fw + D.frame.r, ey = Math.abs(y - D.frame.y) - fh + D.frame.r;
      const gap = Math.min(Math.hypot(Math.max(ex, 0), Math.max(ey, 0)) + Math.min(Math.max(ex, ey), 0) - D.frame.r, pw - Math.abs(x), ph - Math.abs(y), nx * (pw - Math.abs(x)) + ny * (py - Math.abs(y)));
      const shade = 1 - 0.20 * (1 - step(0, 0.32, gap));
      colour[p] = sat((168 + 40 * lo + 38 * hi + tint) * shade / 255) * 255; colour[p + 1] = sat((177 + 36 * lo + 34 * hi - tint * 0.4) * shade / 255) * 255; colour[p + 2] = sat((176 + 38 * lo + 34 * hi + tint * 0.3) * shade / 255) * 255; colour[p + 3] = 255;
      if (!(i & 1) && !(j & 1) && (i >> 1) < sw && (j >> 1) < sHigh) {
        const q = ((j >> 1) * sw + (i >> 1)) * 4;
        surface[q] = sat(0.5 + 0.9 * slope + 0.4 * big * s[2] + 0.22 * small * s[2] + 0.22 * rag2 + 0.25 * hair) * 255; surface[q + 1] = sat(0.78 - 0.35 * (L - 0.5)) * 255;
        surface[q + 2] = sat(0.5 + 0.55 * s[4] + 0.30 * s[0] + 0.10 * rag) * 255; surface[q + 3] = 255;
      }
    }
  }
  return { colour, w, h, surface, sw, sh: sHigh };
}

function pearlMaterial(M) {
  const { colour, w, h, surface, sw, sh } = pearlMaps(), tex = (d, a, b, srgb) => {
    const t = new THREE.DataTexture(d, a, b, THREE.RGBAFormat);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso || 1;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const map = tex(colour, w, h, true), relief = tex(surface, sw, sh, false);
  const m = new THREE.MeshPhysicalMaterial({
    map, bumpMap: relief, bumpScale: 0.35, roughnessMap: relief, roughness: 0.55, metalness: 0, specularIntensity: 0.5,
    iridescence: 0.15, iridescenceIOR: 1.55, iridescenceThicknessMap: relief, iridescenceThicknessMinimum: 240, iridescenceThicknessMaximum: 520,
  });
  // The play of colour in the body of the shell: each layer turns through a little pink and green, and lighter and darker,
  // with the direction it is seen from. Small amounts, evenly about 1, so the dial stays white.
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vShellX; varying vec3 vShellY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShellX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vShellY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vShellX; varying vec3 vShellY;')
      .replace('#include <lights_physical_fragment>', `{
        vec3 eye = normalize( vViewPosition );
        float across = dot( eye, normalize( vShellX ) ), up = dot( eye, normalize( vShellY ) ), layer = texture2D( bumpMap, vBumpMapUv ).b;
        float turn = 6.2832 * ( layer * 2.2 + across * 1.3 + up * 0.9 );
        diffuseColor.rgb *= 1.0 + 0.055 * sin( turn * 1.4 ) + vec3( 0.032, -0.010, 0.012 ) * cos( turn );
      }
      #include <lights_physical_fragment>`);
  };
  // The shell scatters light within itself: it takes the lamps' strength, less of their colour, and is not washed out by the
  // brightest of them. Only the light is held back, so the clouds keep their contrast.
  const colours = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    colours(s);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      {
        vec3 fall = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) / max( diffuseColor.rgb, vec3( 1e-3 ) );
        float bright = dot( fall, vec3( 0.2126, 0.7152, 0.0722 ) );
        reflectedLight.directDiffuse = diffuseColor.rgb * mix( vec3( bright ), fall, 0.1 ) * ${HOLD.gain.toFixed(3)} / ( 1.0 + bright / ${HOLD.knee.toFixed(3)} );
        reflectedLight.indirectDiffuse = vec3( 0.0 );
      }`);
  };
  m.customProgramCacheKey = () => 'a1000d-pearl';
  return { m, free() { map.dispose(); relief.dispose(); m.dispose(); } };
}

/** Rounds smaller than the bevel would fold over when the outline is set in: they become corners again. */
function cornered(line, close = 0.02) {
  let p = line.slice(); if (polyArea(p) < 0) p.reverse();
  const n = p.length, near = (i) => Math.hypot(p[(i + 1) % n][0] - p[i % n][0], p[(i + 1) % n][1] - p[i % n][1]) < close;
  let s = 0; while (s < n && near(s + n - 1)) s++;
  const out = [];
  for (let c = 0; c < n;) {
    let e = c; while (e - c < n - 1 && near(s + e)) e++;
    const at = (k) => p[(s + k + n) % n];
    if (e === c) out.push(at(c)); else {
      const a = at(c - 1), b = at(c), d = at(e), f = at(e + 1), ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - f[0], vy = d[1] - f[1], det = ux * vy - uy * vx;
      const t = Math.abs(det) > 1e-9 ? ((d[0] - b[0]) * vy - (d[1] - b[1]) * vx) / det : 0;
      out.push([b[0] + ux * t, b[1] + uy * t]);
    }
    c = e + 1;
  }
  return out;
}

/** The applied letters: { side, top }. The top's normals open a little towards the letter's edge, like a hand-polished face. */
function logo() {
  const { x, y, w, cap, high, bevel, line: rim } = LOGO, z0 = D.pearlZ - 0.05, z1 = D.pearlZ + high, side = { P: [], N: [] }, tops = [], under = [];
  const quad = (a, b, c, d) => { const u = b.map((v, i) => v - a[i]), e = d.map((v, i) => v - a[i]), n = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c, a, c, d]) { side.P.push(...p); side.N.push(...n.map(v => v / l)); } };
  for (const { outline, holes } of casio(cap, { fit: w }).letters) {
    const lines = [outline, ...holes].map((line, i) => { const c = cornered(line); if (i) c.reverse(); return { foot: c, low: insetPoly(c, rim), up: insetPoly(c, rim + bevel) }; });   // holes run clockwise: metal on the left throughout
    for (const { low, up } of lines) low.forEach((p, i) => {
      const j = (i + 1) % low.length, q = low[j], P = (v, z) => [v[0] + x, v[1] + y, z];
      quad(P(p, z0), P(q, z0), P(q, z1 - bevel), P(p, z1 - bevel)); quad(P(p, z1 - bevel), P(q, z1 - bevel), P(up[j], z1), P(up[i], z1));
    });
    const v = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), S = new THREE.Shape(v(lines[0].up)); S.holes = lines.slice(1).map(l => new THREE.Path(v(l.up)));
    // the dark line the letters stand in, [R] about 0.09 with the bevel
    const U = new THREE.Shape(v(lines[0].foot)); U.holes = lines.slice(1).map(l => new THREE.Path(v(l.foot))); under.push(new THREE.ShapeGeometry(U, 1).translate(x, y, 0));
    const g = new THREE.ShapeGeometry(S, 1), pos = g.attributes.position, xs = lines[0].low.map(p => p[0]), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    for (let i = 0; i < pos.count; i++) { const n = new THREE.Vector3((pos.getX(i) - mid) * 0.10, pos.getY(i) * 0.16, 1).normalize(); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); }
    g.translate(x, y, z1); tops.push(g);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(side.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(side.N, 3));
  return { side: g, top: merge(tops), under };
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), z = D.pearlZ;
  // the frame round the window: a shape between its outside (0) and its inside (1)
  const four = ({ w, h, r, y }) => [[w / 2, y - h / 2, r], [w / 2, y + h / 2, r], [-w / 2, y + h / 2, r], [-w / 2, y - h / 2, r]];
  const out = four(D.frame), inn = four(D.window), at = (t) => out.map((p, i) => p.map((v, k) => v + (inn[i][k] - v) * t));

  // ---- mother-of-pearl
  const pearl = pearlMaterial(M), face = sheet(tier('pearl', 0.3), z, { holes: [at(0.5)] });
  const p = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * SPAN[0]), 0.5 + p.getY(i) / (2 * SPAN[1]));
  group.add(part(face, pearl.m, 'mother-of-pearl', { cast: false }));

  // ---- the frame: a low bright shoulder, a rounded crown, a slope inwards, then the wall down to the reflector
  const rim = loft([
    { at: at(0), z: z - 0.06, finish: 'wall' },
    { at: at(0), z: z + 0.07, finish: 'polished', dome: 0.03, lift: 0.10, r: 0.05 },
    { at: at(0.42), z: D.frameTop, finish: 'polished', dome: 0.03, lift: 0.05, r: 0.10 },
    { at: at(0.62), z: D.frameTop - 0.01, finish: 'polished', dome: 0.03, lift: 0.10, r: 0.09 },
    { at: at(0.97), z: D.frameTop - 0.17, finish: 'wall', r: 0.05 },
    { at: at(1), z: D.groundZ - 0.05 },
  ], { steps: 10, roundSteps: 5 });
  const wall = F.polished.clone(); wall.color.set(0x35383c); wall.roughness = 0.2;
  group.add(part(rim.polished, F.polished, 'window frame', { cast: true }), part(rim.edge, F.edge, 'window frame edge', { cast: false }), part(rim.wall, wall, 'window walls', { cast: false }));

  // ---- the reflector, and on it the shadow of the frame, deepest along the top and the left
  group.add(part(sheet(at(0.9), D.groundZ, { steps: 10 }), F.ground, 'reflector', { cast: false }));
  const { w, h, r, y } = D.window, inset = (d) => four({ w: w - 2 * d, h: h - 2 * d, r: Math.max(0.05, r - d * 0.5), y });
  const dark = (a) => ([, , t]) => { const nx = Math.sin(t), ny = -Math.cos(t); return [0.02, 0.022, 0.02, a * (0.30 + 0.70 * Math.min(1, Math.max(0, ny) + 0.75 * Math.max(0, -nx)))]; };
  const fall = [0, 0.14, 0.30, 0.50, 0.78].map((d, i, all) => ({ at: inset(d), z: D.groundZ + 0.04, finish: i < all.length - 1 ? 'shadow' : null, tone: dark(0.72 * (1 - d / 0.78) ** 2) }));
  const soft = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false });
  group.add(part(loft(fall, { steps: 10 }).shadow, soft, 'window shadow', { cast: false, receive: false }));

  // ---- CASIO and the print
  const word = logo(), letter = F.polished.clone(), flank = F.polished.clone(); flank.color.set(0x15171a); flank.roughness = 0.1;
  letter.color.set(0xeceef0); letter.roughness = 0.3;      // a softer polish: a top this small and flat is else one point of the room
  group.add(part(word.top, letter, 'CASIO', { cast: false }), part(word.side, flank, 'CASIO edges', { cast: false }));
  const v = (l) => l.map(q => new THREE.Vector2(q[0], q[1]));
  const print = merge(word.under.concat(printed().map(({ piece }) => { const S = new THREE.Shape(v(piece[0])); S.holes = piece.slice(1).map(l => new THREE.Path(v(l))); return new THREE.ShapeGeometry(S, 1); })));
  print.translate(0, 0, PRINT_Z);
  group.add(part(print, F.print, 'print', { cast: false }));

  const box = word.under.reduce((b, g) => b.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position)), new THREE.Box3()), ask = [LOGO.x - LOGO.w / 2, LOGO.x + LOGO.w / 2, LOGO.y - LOGO.cap / 2, LOGO.y + LOGO.cap / 2], got = [box.min.x, box.max.x, box.min.y, box.max.y];
  if (ask.some((a, i) => Math.abs(a - got[i]) > 0.02)) report.warnings.push(`dial: CASIO stands at ${got.map(n => n.toFixed(2))}, not ${ask.map(n => n.toFixed(2))}`);
  return { group, dispose() { pearl.free(); wall.dispose(); flank.dispose(); letter.dispose(); soft.dispose(); } };
}
