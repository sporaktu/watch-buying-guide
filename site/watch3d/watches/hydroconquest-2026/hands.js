// The HydroConquest's hands: a hour hand with a lume diamond, a sword of a minute hand with a long lume strip, and a
// seconds hand with a ringed lume dot and a flat satin tail. The hour hand and the dot glow green, the minute hand blue.
//
// Hour and minute hand are cut to a ridge: two polished halves, one bright and one dark as the light falls. Trick,
// stated: the metal is only 0.18 thick, and its true slope (about 8 degrees) would mirror one wall of the studio on both
// halves and read as flat grey. The halves keep their true shape and height but are shaded as if cut at LEAN degrees, and
// the half turned away from the light above is dimmed to SHADE (dial.js, brightSteel).
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, polyNormals, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { D, DEG } from './dims.js';
import { satinLight } from './finish.js';
import { brightSteel } from './dial.js';

const BEAT = 7;               // L888.5: 25,200 beats an hour, seven steps of the seconds hand a second
const LEAN = 15;              // tried from 8 to 30 against the studio: the fewest poses with both halves alike or both dark
const SHADE = 0.55;
const DROP = 0.11;            // from the ridge to a hand's edge
const EDGE = 0.018;           // the bright line round every edge

// NOT IN DIMS: read off the front picture, each hand turned upright and enlarged to 87 px a mm. [x, y] from the axis.
const HOUR = { half: D.hourHandW / 2, wide: 1.585, wideY: 6.19, neck: 7.53, low: 4.88, shoulder: 8.85, tail: -3.2,
  lume: { top: 7.91, side: 1.12, sideY: 6.17, foot: 4.47 } };
const MINUTE = { half: D.minuteHandW / 2, shoulder: 13.24, tail: -3.12, lume: { half: 0.395, top: 11.75, high: 11.38, low: 4.25, foot: 3.85 } };
const SECONDS = { root: 0.165, end: 0.135, point: 0.35, lume: 0.6, shoulder: -3.9, pin: 0.24, hole: 0.13 };

/** Collects triangles with given normals (and a grey, for lume) into one geometry. */
function mesher(tinted = false) {
  const P = [], N = [], U = [], C = [];
  const tri = (pts, nor, grey) => {
    const [a, b, c] = pts, x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.hypot(x, y, z) < 1e-9) return;
    const m = nor.reduce((s, n) => [s[0] + n[0], s[1] + n[1], s[2] + n[2]], [0, 0, 0]), o = x * m[0] + y * m[1] + z * m[2] >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of o) {
      const n = nor[i], l = Math.hypot(...n) || 1;
      P.push(...pts[i]); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(pts[i][1] / BRUSH_TILE, pts[i][0] / BRUSH_TILE);
      if (tinted) { const g = grey ? grey[i] : 1; C.push(g, g, g); }
    }
  };
  return {
    tri,
    /** a convex face with one normal for all of it */
    face(pts, n) { for (let i = 1; i < pts.length - 1; i++) tri([pts[0], pts[i], pts[i + 1]], [n, n, n]); },
    quad(a, b, c, d, na, nb, nc, nd, g) { tri([a, b, c], [na, nb, nc], g && [g[0], g[1], g[2]]); tri([a, c, d], [na, nc, nd], g && [g[0], g[2], g[3]]); },
    /** any flat outline at height z, facing up or down */
    flat(poly, z, up = 1) {
      for (const f of THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), [])) this.face(f.map(i => [poly[i][0], poly[i][1], z]), [0, 0, up]);
    },
    /** the bright line round an edge, the wall under it and the underside (which is what casts the shadow) */
    skirt(outline, zOf, low, crease = true) {
      const poly = polyArea(outline) < 0 ? [...outline].reverse() : outline, n = poly.length, avg = polyNormals(poly);
      const off = poly.map((p, i) => [p[0] + avg[i][0] * EDGE, p[1] + avg[i][1] * EDGE]);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, p = poly[i], q = poly[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 1e-6) continue;
        const e = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], a = crease ? e : avg[i], b = crease ? e : avg[j], zp = zOf(p), zq = zOf(q);
        const P0 = [...p, zp], Q0 = [...q, zq], P1 = [...off[i], zp - EDGE], Q1 = [...off[j], zq - EDGE];
        const s = (v) => [v[0], v[1], 1], w = (v) => [v[0], v[1], 0];
        this.quad(P0, P1, Q1, Q0, s(a), s(a), s(b), s(b));
        this.quad(P1, [...off[i], low], [...off[j], low], Q1, w(a), w(a), w(b), w(b));
      }
      this.flat(off, low, -1);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      if (tinted) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
}

const circle = (r, y = 0, n = 48) => Array.from({ length: n }, (_, i) => [r * Math.sin(2 * Math.PI * i / n), y - r * Math.cos(2 * Math.PI * i / n)]);
/** Body of revolution about the pin: rows of [r, z, out, up]. */
function ringOf(m, rows, y = 0, n = 48) {
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = 2 * Math.PI * j / n, b = 2 * Math.PI * (j + 1) / n, at = (k, t) => [rows[k][0] * Math.cos(t), y + rows[k][0] * Math.sin(t), rows[k][1]];
    const nr = (k, t) => [rows[k][2] * Math.cos(t), rows[k][2] * Math.sin(t), rows[k][3]];
    m.quad(at(i, a), at(i, b), at(i + 1, b), at(i + 1, a), nr(i, a), nr(i, b), nr(i + 1, b), nr(i + 1, a));
  }
}
/** Lume filling an outline: a shallow dome, greyer where it meets the steel. */
function lumeIn(outline, zOf, rise = 0.02) {
  const m = mesher(true), n = outline.length, nor = polyNormals(outline), ring = [[-0.015, 0, 0.45, 0.5], [0.05, 0.6, 0.28, 0.84], [0.13, 1, 0.08, 1]];
  const at = (k, i) => { const p = outline[i], d = ring[k][0], q = [p[0] - nor[i][0] * d, p[1] - nor[i][1] * d]; return [...q, zOf(q) + rise * ring[k][1]]; };
  const no = (k, i) => [nor[i][0] * ring[k][2], nor[i][1] * ring[k][2], 1];
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    m.quad(at(k, i), at(k, j), at(k + 1, j), at(k + 1, i), no(k, i), no(k, j), no(k + 1, j), no(k + 1, i), [ring[k][3], ring[k][3], ring[k + 1][3], ring[k + 1][3]]);
  }
  const top = outline.map((_, i) => at(2, i));
  for (const f of THREE.ShapeUtils.triangulateShape(top.map(p => new THREE.Vector2(p[0], p[1])), [])) m.face(f.map(i => top[i]), [0, 0, 1]);
  return m.geometry();
}
/** Both halves of a ridged hand from the faces of its right one: [points [x, y, height 0 to 1], direction it leans]. */
function ridged(m, faces, ridge) {
  const s = Math.sin(LEAN * DEG), c = Math.cos(LEAN * DEG);
  for (const [pts, [dx, dy]] of faces) for (const side of [1, -1]) {
    const l = Math.hypot(dx, dy);
    m.face(pts.map(([x, y, h]) => [x * side, y, ridge - DROP * (1 - h)]), [side * dx / l * s, dy / l * s, c]);
  }
}
const mirrored = (right) => [...right, ...right.slice().reverse().filter(p => p[0] > 1e-6).map(([x, y]) => [-x, y])];
const hub = (r, z, low) => [[r, low, 1, 0], [r, z - 0.03, 1, 0], [r - 0.012, z - 0.009, 0.7, 0.7], [r - 0.035, z, 0.12, 1], [r * 0.5, z, 0.05, 1], [0, z, 0, 1]];

function hourHand() {
  const m = mesher(), H = HOUR, L = H.lume, ridge = D.hourZ - 0.025, low = D.hourZ - D.handThick, v = 0.86;
  ridged(m, [
    [[[0, -D.hourTail, 1], [H.half, H.tail, 0], [H.half, H.low, 0], [0, L.foot, 1]], [1, 0]],
    [[[0, L.foot, 1], [H.half, H.low, 0], [H.wide, H.wideY, 0], [L.side, L.sideY, v]], [H.wideY - H.low, H.half - H.wide]],
    [[[L.side, L.sideY, v], [H.wide, H.wideY, 0], [H.half, H.neck, 0], [0, L.top, 1]], [H.neck - H.wideY, H.wide - H.half]],
    [[[0, L.top, 1], [H.half, H.neck, 0], [H.half, H.shoulder, 0], [0, D.hourLen, 1]], [1, 0]],
  ], ridge);
  const outline = mirrored([[0, -D.hourTail], [H.half, H.tail], [H.half, H.low], [H.wide, H.wideY], [H.half, H.neck], [H.half, H.shoulder], [0, D.hourLen]]);
  m.skirt(outline, (p) => (Math.abs(p[0]) < 1e-6 ? ridge : ridge - DROP), low);
  ringOf(m, hub(D.hourHubR, D.hourZ, low));
  m.flat(circle(D.hourHubR), low - 0.001, -1);
  const lume = lumeIn(roundPoly([[0, L.foot], [L.side, L.sideY], [0, L.top], [-L.side, L.sideY]], 0.06, 3), (p) => ridge - DROP * (1 - v) * Math.abs(p[0]) / L.side - 0.022);
  // the pipe it turns on, down through the dial
  const pipe = mesher();
  ringOf(pipe, [[0.85, D.dialZ - 0.2, 1, 0], [0.85, low + 0.05, 1, 0]]);
  return { steel: m.geometry(), lume, pipe: pipe.geometry() };
}

function minuteHand() {
  const m = mesher(), H = MINUTE, L = H.lume, ridge = D.minuteZ - 0.025, low = D.minuteZ - D.handThick, v = 1 - L.half / H.half;
  ridged(m, [
    [[[0, L.foot, 1], [0, -D.minuteTail, 1], [H.half, H.tail, 0], [H.half, L.low, 0], [L.half, L.low, v]], [1, 0]],
    [[[L.half, L.low, v], [H.half, L.low, 0], [H.half, L.high, 0], [L.half, L.high, v]], [1, 0]],
    [[[0, L.top, 1], [L.half, L.high, v], [H.half, L.high, 0], [H.half, H.shoulder, 0], [0, D.minuteLen, 1]], [1, 0]],
  ], ridge);
  const outline = mirrored([[0, -D.minuteTail], [H.half, H.tail], [H.half, H.shoulder], [0, D.minuteLen]]);
  m.skirt(outline, (p) => (Math.abs(p[0]) < 1e-6 ? ridge : ridge - DROP), low);
  ringOf(m, hub(D.minuteHubR, D.minuteZ, low));
  m.flat(circle(D.minuteHubR), low - 0.001, -1);
  const strip = roundPoly([[0, L.foot], [L.half, L.low], [L.half, L.high], [0, L.top], [-L.half, L.high], [-L.half, L.low]], 0.05, 3);
  const lume = lumeIn(strip, (p) => ridge - DROP * Math.abs(p[0]) / H.half - 0.02);
  const pipe = mesher();
  ringOf(pipe, [[0.62, D.hourZ - 0.1, 1, 0], [0.62, low + 0.05, 1, 0]]);
  return { steel: m.geometry(), lume, pipe: pipe.geometry() };
}

function secondsHand() {
  const z = D.secondsZ, low = z - D.secondsThick, S = SECONDS, bright = mesher(), flat = mesher();
  // the stem, cut to a ridge like the others, from inside the hub to its point
  const w = (y) => S.root + (S.end - S.root) * (y - D.secondsHubR) / (D.secondsLen - D.secondsHubR), y1 = D.secondsLen - S.point, s = Math.sin(12 * DEG), c = Math.cos(12 * DEG);
  const run = [0.35, D.secondsDotY - D.secondsDotR + 0.05, D.secondsDotY + D.secondsDotR - 0.05, y1];
  for (const [a, b] of [[run[0], run[1]], [run[2], run[3]]]) for (const k of [1, -1])
    bright.face([[0, a, z - 0.005], [k * w(a), a, z - 0.045], [k * w(b), b, z - 0.045], [0, b, z - 0.005]], [k * s, 0, c]);
  for (const k of [1, -1]) bright.face([[0, y1, z - 0.005], [k * w(y1), y1, z - 0.045], [0, D.secondsLen, z - 0.03]], [k * s, 0, c]);
  bright.skirt([[-w(run[0]), run[0]], [w(run[0]), run[0]], [w(y1), y1], [0, D.secondsLen], [-w(y1), y1]], () => z - 0.045, low);
  // the ring round the dot: both edges rounded, then the lume a little under its top
  const R = D.secondsDotR, r = S.lume;
  ringOf(bright, [[R, low, 1, 0], [R, z - 0.04, 1, 0.1], [R - 0.014, z - 0.012, 0.7, 0.7], [R - 0.05, z, 0.25, 1], [r + 0.04, z, -0.15, 1], [r + 0.012, z - 0.012, -0.7, 0.7], [r, z - 0.05, -1, 0.1]], D.secondsDotY);
  bright.flat(circle(R, D.secondsDotY), low, -1);
  const lume = lumeIn(circle(r + 0.01, D.secondsDotY), () => z - 0.04, 0.025);
  // hub and tail in one flat satin piece
  const t = D.secondsTailW / 2, h = D.secondsHubR, from = Math.acos(t / h), outline = [];
  for (let i = 0; i <= 28; i++) { const a = -from + (Math.PI + 2 * from) * i / 28; outline.push([h * Math.cos(a), h * Math.sin(a)]); }
  outline.push([-t, S.shoulder], [0, -D.secondsTail], [t, S.shoulder]);
  flat.flat(outline, z, 1);
  bright.skirt(outline, () => z, low);
  // the pin: a small bright ring round a dark hole
  ringOf(bright, [[S.pin, z - 0.02, 1, 0], [S.pin, D.capZ - 0.02, 1, 0.1], [S.pin - 0.02, D.capZ, 0.5, 0.9], [S.hole + 0.02, D.capZ, -0.4, 0.9], [S.hole, D.capZ - 0.02, -1, 0.3], [S.hole, z + 0.005, -1, 0]], 0, 32);
  const dark = mesher();
  dark.flat(circle(S.hole + 0.03, 0, 24), z + 0.022, 1);
  ringOf(dark, [[0.4, D.minuteZ - 0.1, 1, 0], [0.4, low + 0.03, 1, 0]]);
  return { steel: bright.geometry(), satin: flat.geometry(), lume, dark: dark.geometry() };
}

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  const tinted = (lume) => { const m = lume.clone(); m.vertexColors = true; return m; };   // a clone keeps its glow
  const green = tinted(F.lume), blue = tinted(F.lumeBlue);
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [what, geometry, material] of parts) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `${name} ${what}`; mesh.castShadow = what === 'steel'; mesh.receiveShadow = true;
      g.add(mesh);
    }
    group.add(g);
    return g;
  };
  // The seconds hand's tail is an even satin; a slightly soft mirror keeps the steps of the room's map out of the facets.
  const facets = brightSteel(M, F, SHADE), bright = brightSteel(M, F), satin = satinLight(M.satin.clone());
  facets.roughness = 0.11; facets.envMapIntensity *= 1.35; bright.envMapIntensity *= 1.2;
  satin.map = null; satin.normalScale.set(0.05, 0.05); satin.color.multiplyScalar(1.08); satin.envMapIntensity *= 1.7;
  const h = hourHand(), m = minuteHand(), s = secondsHand();
  const hour = hand('hour hand', [['steel', h.steel, facets], ['lume', h.lume, green], ['pipe', h.pipe, M.rehaut]]);
  const minute = hand('minute hand', [['steel', m.steel, facets], ['lume', m.lume, blue], ['pipe', m.pipe, M.rehaut]]);
  const seconds = hand('seconds hand', [['steel', s.steel, bright], ['satin', s.satin, satin], ['lume', s.lume, green], ['pin', s.dark, M.ink]]);

  // the hands must pass each other, the markers and the glass
  const span = (o) => { const b = new THREE.Box3(); o.children.forEach(c => { if (!/pipe|pin/.test(c.name)) b.expandByObject(c); }); return b; };
  const a = span(hour), b = span(minute), c = span(seconds), need = (ok, text) => { if (!ok) report.warnings.push(`hands: ${text}`); };
  const air = [a.min.z - D.dialZ - D.markerRise, b.min.z - a.max.z, c.min.z - b.max.z, D.glassUnder - c.max.z];
  need(air[0] >= 0.09 && air[1] >= 0.08 && air[2] >= 0.08 && air[3] >= 0.2, `air between the hands is ${air.map(v => v.toFixed(3)).join(', ')}`);
  need(Math.abs(a.max.y - D.hourLen) < 0.04 && Math.abs(b.max.y - D.minuteLen) < 0.04 && Math.abs(c.max.y - D.secondsLen) < 0.04, 'a hand has the wrong length');
  let triangles = 0, meshes = 0;
  group.traverse(o => { if (o.isMesh) { meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.hands = { triangles, meshes, air: air.map(v => +v.toFixed(3)) };

  const tick = (now) => {
    const sec = now.getSeconds() + now.getMilliseconds() / 1000, min = now.getMinutes() + sec / 60, hr = (now.getHours() % 12) + min / 60;
    hour.rotation.z = -hr * 30 * DEG;
    minute.rotation.z = -min * 6 * DEG;
    seconds.rotation.z = -Math.floor(sec * BEAT + 1e-6) / BEAT * 6 * DEG;
  };
  return { group, tick };
}
