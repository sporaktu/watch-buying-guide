// The Calatrava's mid-case: an upright polished band that runs without a step on into the outer faces of four curved lugs, the bowl under it down
// to the back's joint, the spring bars, the crown's opening, the stamps under the lugs and a dark inside.
//
// One quarter is worked out and set four times. Its side (y from 0 to the lug's tip) is one face from the crown's height to the tip, x = half(y),
// so nothing can break the reflection where band turns into lug. The lug's outline seen from the side, evened out, is swept across from that
// face to the lug's inner one; both edges are broken by a hairline round.
// Sources: dims.js; the maker's straight side, back and front pictures; pp6119g_206446 and SJX's lug-back picture for the edges.
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';
import { lathe, merge, arc, TAU } from '../../kit/geo.js';
import { lugHalf } from './dims.js';
import { STAMPS } from './lettering.js';

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

/** A surface from a grid of [point, normal]. The normals are given, and each triangle is wound to face the way they point. */
export function surf(rows, { closedJ = false, sx = 1, sy = 1 } = {}) {
  const ni = rows.length, nj = rows[0].length, P = [], N = [], idx = [];
  for (const row of rows) for (const [p, n] of row) { P.push(p[0] * sx, p[1] * sy, p[2]); N.push(...unit([n[0] * sx, n[1] * sy, n[2]])); }
  const tri = (a, b, c) => {
    const [A, B, D] = [a, b, c].map((k) => k * 3), u = [0, 1, 2].map((k) => P[B + k] - P[A + k]), v = [0, 1, 2].map((k) => P[D + k] - P[A + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...f) < 1e-9) return;
    if (f[0] * (N[A] + N[B] + N[D]) + f[1] * (N[A + 1] + N[B + 1] + N[D + 1]) + f[2] * (N[A + 2] + N[B + 2] + N[D + 2]) >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < (closedJ ? nj : nj - 1); j++) { const j1 = (j + 1) % nj, a = i * nj + j, b = a + nj, c = (i + 1) * nj + j1, d = i * nj + j1; tri(a, b, c); tri(a, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(idx);
  return g;
}

/** The light of a big soft room by the direction a face mirrors (`way`, unit, in the watch's axes), in shares of the metal's own brightness. */
export const ROOM = 'mix( 0.13, 1.05, smoothstep( -0.3, 1.0, 0.68 * way.y + 0.5 * abs( way.z ) + 0.3 * abs( way.x ) ) )';

/**
 * finish.js's lifted() with a floor of a part's own: the least a face mirrors follows `floor`, a shader line of `way`, times each corner's `glow`,
 * so that a long flank keeps a gradient and a broad lug top can be as bright as the maker's while its side stays deeper. Brighter reflections are
 * left alone. Deep tones go redder, for gold there mirrors gold; tones over the metal's own go paler, as the maker's do. The last lines give back
 * what the page's tone curve takes, and at night the floor goes out, both as in finish.js. box is the floor's share in the display case.
 */
export function roomy(m, { floor = ROOM, box = 0.42, shade = '' } = {}) {
  m.onBeforeCompile = (s) => {
    fade(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 glow; varying vec2 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGlow;').replace('#include <opaque_fragment>', `
      ${shade}
      #ifdef USE_ENVMAP
      { const vec3 eye = vec3( 0.2126, 0.7152, 0.0722 );
        float light = max( dot( outgoingLight, eye ), 1e-5 ), lit = smoothstep( 0.05, 0.1, envMapIntensity ), mine = max( dot( diffuseColor.rgb, eye ), 1e-4 );
        vec3 way = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix );
        float room = step( 0.6, envMapIntensity / left ), share = mix( max( vGlow.x, 0.26 ), vGlow.x, room );       // in the dark display case no face may go black
        float least = max( mine * share * ( ${floor} ) * mix( ${box.toFixed(3)}, 1.0, room ) * lit * left, 1e-4 );
        float up = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ), over = up / mine;
        vec3 tone = pow( diffuseColor.rgb, vec3( 1.0 + 0.85 * clamp( 1.0 - over, 0.0, 1.0 ) - 0.45 * clamp( over - 0.75, 0.0, 1.0 ) ) );
        outgoingLight = mix( tone / max( dot( tone, eye ), 1e-4 ) * up, outgoingLight * ( up / light ), clamp( light / least - 0.5, 0.0, 1.0 ) );
        float low = max( min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) ), 0.0 );
        outgoingLight += lit * ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `6119 roomy 2 ${floor} ${box} ${shade}`;
  return fading(m);
}

/** Gives a shape its corners' share of the room's floor, a number or a function of (x, y, z), and how much of all its light it keeps (KEEP reads it). */
export const KEEP = 'outgoingLight *= mix( max( vGlow.y, 0.4 ), vGlow.y, step( 0.6, envMapIntensity / left ) );';
export function glow(g, share = 1, keep = 1) {
  const p = g.attributes.position, v = new Float32Array(p.count * 2).fill(keep);
  for (let i = 0; i < p.count; i++) v[i * 2] = typeof share === 'number' ? share : share(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('glow', new THREE.BufferAttribute(v, 2)); return g;
}

/** Evens out a line of points: each becomes the mean of its neighbours, `soft(p)` wide in mm. The figures in dims.js were read to 0.01 or 0.02,
 *  which a mirror would show as ripples. */
function even(line, step, soft) {
  const n = line.length - 1;
  return line.map((p, i) => { const s = Math.max(1e-6, soft(p) / step), m = Math.min(Math.ceil(3 * s), i, n - i); let k = 0, a = 0, b = 0; for (let j = -m; j <= m; j++) { const w = Math.exp(-0.5 * (j / s) ** 2); k += w; a += w * line[i + j][0]; b += w * line[i + j][1]; } return [a / k, b / k]; });
}

const EDGE = 0.06;          // [R] pp6119g_206446: the bright line along a lug's edge is a hairline, 0.05 to 0.08
const CROWN = 0.03;         // [E] how far a lug's top is higher in the middle, from how its reflections bend in the same picture
const FULL = 0.24;          // [R] straight side picture: the outer face shades over its last 0.4 mm towards both edges, so it is a hair full there
const TIP_OUT = 0.24, TIP_IN = 0.13;   // [R] front picture: radii of a lug's two corners at its end

/** What both the case and the stamps need of a lug: its half width, and its outline from the side as two evened lines from y = 0 to the tip. */
function shape(D) {
  const STEP = 0.03, far = D.lugTip + 3, raw = [];
  for (let y = -3; y <= far; y += STEP) raw.push([y, lugHalf(Math.min(y, D.lugTip)) - Math.max(0, y - D.lugTip) * 0.27]);
  const plan = even(raw, STEP, ([y]) => 1.1 * smooth((y - 5) / 4));
  const half = (y) => { const i = clamp((y + 3) / STEP, 0, plan.length - 2), k = Math.floor(i), c = clamp((y - D.lugTip + TIP_OUT) / TIP_OUT, 0, 0.98); return mix(plan[k][1], plan[k + 1][1], i - k) - TIP_OUT * (1 - Math.sqrt(1 - c * c)); };
  const wallN = (y) => { const e = 0.02; return unit([1, -(half(y + e) - half(y - e)) / (2 * e)]); };
  // the outline: along the top to the tip, back along the underside
  const pts = [[-3, D.bandTop], [3, D.bandTop], [8, D.bandTop], ...D.lugTop, ...[...D.lugUnder].slice(0, -1).reverse(), [8, 0], [3, 0], [-3, 0]];
  const c = new THREE.CatmullRomCurve3(pts.map(([y, z]) => new THREE.Vector3(y, z, 0)), false, 'centripetal'); c.arcLengthDivisions = 4000; c.updateArcLengths();
  const n = Math.round(c.getLength() / STEP);
  let line = even(c.getSpacedPoints(n).map((p) => [p.x, p.y]), STEP, ([y]) => mix(0.75, 0.16, smooth((y - 18.2) / 3)));
  const reach = Math.max(...line.map((p) => p[0])); line = line.map(([y, z]) => [y + (D.lugTip - reach) * smooth((y - 20.5) / 3), z]);
  const tip = line.reduce((b, p, i) => (p[0] > line[b][0] ? i : b), 0);
  const full = line.map(([y, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)], m = unit([-(b[1] - a[1]), b[0] - a[0]]); return [y, z, m[0], m[1]]; });
  const cut = (list) => { const k = list.findIndex((p) => p[0] >= 0); return [[0, list[k][1], 0, list[k][3]], ...list.slice(k + 1)]; };
  return { half, wallN, top: cut(full.slice(0, tip + 1)), under: cut(full.slice(tip).reverse()) };
}

/** `count` + 1 points along one of the lines, close together towards the tip. */
function thin(list, count) {
  const w = [0]; for (let i = 1; i < list.length; i++) w.push(w[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]) * mix(1, 3.4, smooth((list[i][0] - 17.5) / 4)));
  let k = 0; return span(0, w[w.length - 1], count).map((s) => { while (k < w.length - 2 && w[k + 1] < s) k++; const t = clamp((s - w[k]) / (w[k + 1] - w[k]), 0, 1), v = list[k].map((q, j) => mix(q, list[k + 1][j], t)), m = unit([v[2], v[3]]); return [v[0], v[1], m[0], m[1]]; });
}

/** One quarter: the side, the skin over and under the lug, the lug's inner face. */
function quarter(D, S) {
  const HIDE = 18.9, inner = (y) => { const c = clamp((y - D.lugTip + TIP_IN) / TIP_IN, 0, 0.98); return Math.max(D.lugIn, Math.sqrt(Math.max(0, HIDE * HIDE - y * y))) + TIP_IN * (1 - Math.sqrt(1 - c * c)); };
  const N = 104, T = thin(S.top, N), U = thin(S.under, N), inset = (l) => l.map(([y, z, ny, nz]) => [y - ny * EDGE, z - nz * EDGE]), Ti = inset(T), Ui = inset(U);
  const side = Ti.map((a, i) => span(0, 1, 6).map((t) => { const y = mix(a[0], Ui[i][0], t), z = mix(a[1], Ui[i][1], t), w = S.wallN(y); return [[S.half(y), y, z], [w[0], w[1], FULL * (0.3 * (1 - 2 * t) + 0.7 * (1 - 2 * t) ** 3)]]; }));
  const skin = (L, Li) => L.map(([, , ny, nz], i) => {
    const [y, z] = Li[i], xo = S.half(y), xi = inner(y), w = S.wallN(y), mid = (xo + xi) / 2, flat = (xo - xi) / 2 - EDGE, row = [];
    const put = (x, up, n) => row.push([[x, y + ny * up, z + nz * up], n]);
    for (const a of span(0, Math.PI / 2, 3)) put(xo - EDGE + EDGE * Math.cos(a), EDGE * Math.sin(a), [w[0] * Math.cos(a), w[1] * Math.cos(a) + ny * Math.sin(a), nz * Math.sin(a)]);
    for (const f of span(1, -1, 6).slice(1, -1)) { const c = y > 9 ? CROWN * smooth((y - 9) / 4) : 0, lean = 2 * c * f / flat; put(mid + f * flat, EDGE + c * (1 - f * f), [lean, ny, nz]); }
    for (const a of span(Math.PI / 2, 0, 3)) put(xi + EDGE - EDGE * Math.cos(a), EDGE * Math.sin(a), [-Math.cos(a), ny * Math.sin(a), nz * Math.sin(a)]);
    return row;
  });
  const from = Ti.findIndex((p) => p[0] > 15), face = Ti.slice(from).map((a, k) => span(0, 1, 4).map((t) => { const y = mix(a[0], Ui[from + k][0], t); return [[inner(y), y, mix(a[1], Ui[from + k][1], t)], [-1, 0.004 * (y - 20), 0]]; }));
  return [side, skin(T, Ti), skin(U, Ui), face];
}

// ------------------------------------------------------------------------------------------ the stamps

// [R] back picture, 39.4 px a mm round (999.7, 962.5): the middle of each, seen from behind (x to the right there, so -x here), the way its
// line runs there in degrees, and how far the picture's own size is from lettering.js's, along the line and across it
const PLACE = {
  gold: { at: [-11.91, 18.57], turn: -90.5, k: [1.0, 1.22] },        // 2.34 long, capitals 0.65
  assay: { at: [11.78, 18.45], turn: -91.5, k: [1.05, 1.08] },       // 1.76 x 0.91
  hallmark: { at: [-11.74, -18.47], turn: -3, k: [1.1, 1.13] },      // 0.93 x 1.2
  maker: { at: [12.02, -18.5], turn: -91.5, k: [0.845, 0.9] },       // 2.4 x 1.21
};

/** A stroke as a groove: a ribbon a hair over the metal whose normals fall in to its middle, so its two sides take different light. */
function groove(points, width, place) {
  const closed = Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 1e-3, p = points.filter((q, i) => i === 0 || Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 1e-4), n = p.length;
  const dir = (a, b) => unit([b[0] - a[0], b[1] - a[1]]);
  return surf(p.map((q, i) => {
    const before = i ? dir(p[i - 1], q) : closed ? dir(p[n - 2], q) : dir(q, p[1]), after = i < n - 1 ? dir(q, p[i + 1]) : closed ? dir(q, p[1]) : before;
    const d = unit([before[0] + after[0], before[1] + after[1]]), wide = width / 2 / Math.max(0.55, d[0] * after[0] + d[1] * after[1]), grow = closed ? 0 : i === 0 ? -width * 0.35 : i === n - 1 ? width * 0.35 : 0;
    return [-1, 0, 0, 1].map((s, j) => place(q[0] + d[0] * grow - d[1] * s * wide, q[1] + d[1] * grow + d[0] * s * wide, j < 2 ? [-d[1], d[0]] : [d[1], -d[0]]));
  }));
}

function stamps(D, S) {
  const list = [];
  for (const [name, { at, turn, k }] of Object.entries(PLACE)) {
    const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), sy = Math.sign(at[1]);
    // from the stamp's own axes to the watch's: what lies right in the picture of the back is -x here
    const turned = (u, v) => [-(u * c - v * s), u * s + v * c];
    const place = (u, v, lean) => {
      const [dx, dy] = turned(u * k[0], v * k[1]), x = dx - at[0], y = at[1] + dy, ay = Math.abs(y), i = S.under.findIndex((p) => p[0] >= ay), [a, b] = [S.under[i - 1], S.under[i]], t = (ay - a[0]) / (b[0] - a[0]);
      const m = [mix(a[2], b[2], t), mix(a[3], b[3], t)], xo = S.half(ay), f = clamp((Math.abs(x) - (xo + D.lugIn) / 2) / ((xo - D.lugIn) / 2 - EDGE), -1, 1), up = CROWN * (1 - f * f) + 0.006, l = turned(...lean);
      return [[x, y + sy * m[0] * up, mix(a[1], b[1], t) + m[1] * up], [0.55 * l[0], sy * m[0] + 0.55 * l[1], m[1]]];
    };
    for (const { points, width } of STAMPS[name].strokes) list.push(groove(points, width * (name === 'gold' ? 1.45 : name === 'maker' ? 1.3 : 1.1), place));
  }
  return merge(list);
}

// ------------------------------------------------------------------------------------------ the part

export function buildCase({ F, D, report }) {
  const group = new THREE.Group(), S = shape(D), gold = [], dark = [], R = D.caseR, TOP = D.bandTop; group.name = 'case';
  // a lug's top: near white in the maker's fronts, falling to a deeper tone at its root and a little towards its end
  const onTop = (x, y) => { const a = Math.abs(y); return mix(0.6, 1.95, smooth((a - 12) / 6)) * mix(1, 0.8, smooth((a - 21) / 2)); };
  const q = quarter(D, S);
  for (const sx of [1, -1]) for (const sy of [1, -1]) q.forEach((g, i) => gold.push(glow(surf(g, { sx, sy }), i === 1 ? onTop : 1)));

  // --- the band between the lugs, at 12 and at 6
  const reach = Math.asin((D.lugIn + 0.3) / R), e = EDGE, bandLine = [[[19.2, 0], [R - e, 0]], arc(R - e, e, e, -Math.PI / 2, 0, 3), [[R, e], [R, TOP - e]], arc(R - e, TOP - e, e, 0, Math.PI / 2, 3), [[R - e, TOP], [18.8, TOP]]];
  for (const at of [Math.PI / 2, -Math.PI / 2]) gold.push(lathe(bandLine, { segs: 56, phi0: at - reach, phiLen: 2 * reach }));
  // --- the bowl under it. It starts a hair inside the band and a little higher, so that it closes against the lugs' undersides too
  const b = D.bowl, curve = new THREE.CatmullRomCurve3(b.map(([r, z], i) => new THREE.Vector3(i ? r : R - 0.05, z, 0)), false, 'centripetal').getSpacedPoints(10).map((p) => [p.x, p.y]), end = b[b.length - 1];
  gold.push(lathe([[[D.backJoint + 0.02, end[1] + 0.5], [D.backJoint + 0.02, end[1] + 0.02]], [[D.backJoint + 0.02, end[1] + 0.02], end], [...curve].reverse(), [[R - 0.05, 0], [R - 0.05, 0.25]]], { segs: 240 }));

  // --- spring bars, and the pip of each that lets the strap off without a tool
  // [R] side picture: the pip's head is 1.1 across, its end at z -3.1, 22.05 from the middle; SJX's pictures of the back: 2.2 in from the lug
  // on the 9 o'clock side at 6; [E] the same side at 12, where no picture shows it
  for (const sy of [1, -1]) {
    const bar = lathe([[[D.barR, -10.7], [D.barR, 10.7]]], { segs: 28 }); bar.rotateY(Math.PI / 2); bar.translate(0, sy * D.barY, D.barZ); gold.push(bar);
    const pip = lathe([[[0.36, 0], [0.36, 1.35]], [...arc(0, 1.72, 0.54, -0.8, 1.05, 9), [0.16, 2.235], [0, 2.245]]], { segs: 24 }), tilt = 0.32;   // built along +z, then turned to point down and outwards
    pip.rotateX(Math.PI); pip.rotateX(sy * tilt); pip.translate(-8.3, sy * D.barY, D.barZ); gold.push(pip);
  }

  // --- what is dark: the gap round the crown's tube, and the inside: a well round the movement, a floor over the back, a ceiling under the dial
  const ring = span(0, TAU, 48).slice(0, -1), onBand = (r, a) => { const y = r * Math.cos(a), x = Math.sqrt((R + 0.012) ** 2 - y * y); return [[x, y, D.crownZ + r * Math.sin(a)], [x, y, 0]]; };
  dark.push(surf([1.0, 1.3].map((r) => ring.map((a) => onBand(r, a))), { closedJ: true }));
  const well = D.moveFitR + 0.09, roof = D.dialTop - D.dialT - 0.06, floor = -0.68, out = D.backJoint + 0.1;
  dark.push(lathe([[[well, floor], [out, floor]], [[out, roof], [well, roof]], [[out, TOP + 0.02], [out, roof]]], { segs: 120 }));

  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const metal = roomy(F.gold.clone()); add(merge(gold.map((g) => (g.attributes.glow ? g : glow(g)))), metal, 'case and lugs'); add(merge(dark), F.dark, 'case inside'); add(stamps(D, S), F.engraved, 'stamps under the lugs').castShadow = false;
  add(lathe([[[well, roof], [well, floor]]], { segs: 120 }), F.goldSatin, 'case well').castShadow = false;      // the gold wall one sees past the movement's edge when the back is tipped

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0), box = new THREE.Box3().setFromBufferAttribute(surf(q[1]).attributes.position), low = S.under.reduce((m, p) => Math.min(m, p[1]), 0);
  const need = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  need(triangles <= 40000, `${triangles} triangles, over 40000`);
  need(Math.abs(box.max.y - D.lugTip) < 0.03, `the lugs reach y ${box.max.y.toFixed(2)}`);
  need(Math.abs(box.max.z - TOP) < 0.035, `the band's top is at z ${box.max.z.toFixed(2)}`);
  need(Math.abs(low - Math.min(...D.lugUnder.map((p) => p[1]))) < 0.05, `the lugs reach down to z ${low.toFixed(2)}`);
  for (let y = 9; y <= 23; y += 0.5) need(Math.abs(S.half(y) - lugHalf(y)) < 0.05, `the lug is ${S.half(y).toFixed(2)} wide at ${y}, not ${lugHalf(y).toFixed(2)}`);
  report.case = { triangles };
  return { group, dispose: () => metal.dispose() };
}
