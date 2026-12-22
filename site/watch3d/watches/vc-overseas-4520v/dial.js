// The dial: a lacquered blue sunburst, a sunken minutes track brushed round the centre, the matte "velvet" flange that
// carries the seconds, the applied white-gold markers and Maltese cross, all the print, and the date at 3.
//
// The three blues are the point of this dial, so they are not one colour under a highlight. The sunburst and the track
// share one lacquer, whose grooves run outwards on the sunburst and round the centre on the track. Grooves spread what they
// mirror into a fan across themselves: the shader takes that fan from the studio ray by ray, and the brightness it finds
// picks a blue between near-navy and royal blue. So two wedges light up and turn with the watch, the track is bright where
// the sunburst is dark (as on the maker's picture), and no angle can wash the dial out to grey or leave it black.
//
// One canvas, in millimetres, carries every print: red is ink, green the soft shade under each applied part.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, insetPoly, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { crossOutline } from './emblem.js';
import { mmCanvas, texture, text, arcText } from './engrave.js';
import { facets } from './hands.js';

const Z = D.dialZ, LOW = Z - D.trackDrop, HALF = 16.35;    // the print's canvas covers +-HALF
const SINK = 5.70;                                          // applied parts start inside the dial
const DISC = { z: 5.50, r0: 9.3, r1: 14.0, cover: 5.40, cell: [4.8, 2.92], cols: 6, step: 360 / 31 }; // the date ring [E]
const HOLE = [D.winX0 - 0.2, D.winX1 + 0.2, D.winH / 2 + 0.2];   // cut through the dial, hidden under the frame
const at = (r, deg) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];

// ---------------------------------------------------------------------------------------------- print
const SECONDS = {   // [R] radii on the flange: every line ends at `out`
  out: 15.95, short: 15.5, long: 14.65, word: 15.35, thin: 0.062, minute: 0.115, five: 0.21, wide: 0.13,
  numeral: { r: 15.0, cap: 0.70, w: 1.0, t: 0.125, bold: 0.2, track: 0.17 }, bold: [15, 30, 45, 60], turned: [20, 25, 30, 35, 40],
};
const TRACK = { in: 12.45, out: 13.6, w: 0.13 };

function bar(x, r0, r1, w, deg, round = 0) {
  x.save(); x.rotate(-deg * DEG); x.beginPath();
  if (round) x.roundRect(-w / 2, r0, w, r1 - r0, round); else x.rect(-w / 2, r0, w, r1 - r0);
  x.fill(); x.restore();
}
function paint(size) {
  const { c, x, k } = mmCanvas(size, HALF);
  x.fillStyle = 'rgb(0,255,0)'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  // the shade each applied part drops on the lacquer: close, soft, a little down and to the right
  const poly = (P) => { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  for (const [blur, green, dx, dy] of [[0.26, 150, 0.07, -0.12], [0.1, 130, 0.03, -0.05]]) {
    x.save(); x.filter = `blur(${blur * k}px)`; x.fillStyle = `rgb(0,${green},0)`; x.translate(dx, dy);
    for (let h = 1; h <= 12; h++) if (h !== 3) { x.save(); x.rotate(-h * 30 * DEG); poly(markerOutline(h)); x.restore(); }
    poly(rect(D.dateX0, D.dateX1, D.dateH / 2)); poly(crossOutline(D.crossSpan).map(p => [p[0], p[1] + D.crossY]));
    x.restore();
  }
  // ink adds red and leaves the shade alone
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgb(255,0,0)';
  const put = (cy, fn) => { x.save(); x.translate(0, cy); fn(); x.restore(); };
  put(D.nameY, () => text(x, 'VACHERON CONSTANTIN', D.nameCap, { fit: D.nameW, t: 0.158, w: 0.62, track: 0.13 }));
  put(D.geneveY, () => text(x, 'GENEVE', D.geneveCap, { fit: D.geneveW, t: 0.15, w: 0.62, track: 0.14 }));
  let ticks = 0;
  for (let m = 1; m <= 60; m++) if (m % 5 && m !== 14 && m !== 16) { bar(x, TRACK.in, TRACK.out, TRACK.w, m * 6, 0.03); ticks++; }
  const S = SECONDS, N = S.numeral;
  for (let f = 0; f < 300; f++) {
    const m = f / 5, d = m * 6;
    if (f % 5) bar(x, S.short, S.out, S.thin, d);
    else if (m % 5 === 0) bar(x, S.short, S.out, S.five, d);
    else if (m === 29 || m === 31) bar(x, S.word, S.out, S.wide, d);
    else bar(x, S.long, S.out, S.minute, d);
  }
  for (let n = 5; n <= 60; n += 5) arcText(x, String(n), N.r, n * 6, N.cap, { w: N.w, track: N.track, t: S.bold.includes(n) ? N.bold : N.t, inward: S.turned.includes(n) });
  arcText(x, 'SWISS', 14.9, 186.5, 0.45, { inward: true, t: 0.12, w: 0.62, span: 6 });
  arcText(x, 'MADE', 14.9, 173.3, 0.45, { inward: true, t: 0.12, w: 0.62, span: 5.4 });
  return { c, ticks };
}

/**
 * The brushing itself, in two channels: how far each groove leans off its line, and how bright it is. Fine lines that start
 * and stop, along the radius (sunburst) inside the track's inner edge and round the centre (track) outside it.
 */
function grooves(size = 2048) {
  const r = rng(29), data = new Uint8Array(size * size * 4), T = 8192, rows = 48;
  const noise = (cells, n) => { const v = new Float32Array(cells * n); for (let i = 0; i < v.length; i++) v[i] = (r() + r() + r()) / 1.5 - 1; return v; };
  const fine = noise(T, rows), mid = noise(1800, rows), broad = noise(420, 4), rings = noise(3000, 40);
  const pick = (v, cells, u, w, n) => { // smooth along the groove, sharp across it
    const i = Math.floor(u * cells) % cells, a = w * n, j = Math.min(n - 1, Math.floor(a)), f = a - j;
    return v[j * cells + i] * (1 - f) + v[Math.min(n - 1, j + 1) * cells + i] * f;
  };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const X = ((i + 0.5) / size * 2 - 1) * HALF, Y = ((j + 0.5) / size * 2 - 1) * HALF, R = Math.hypot(X, Y), o = (j * size + i) * 4;
    const u = (Math.atan2(X, Y) / (2 * Math.PI) + 1) % 1, w = Math.min(0.9999, R / HALF);
    let lean, tone;
    if (R < D.trackIn) {
      const near = Math.min(1, R / 3.2);
      lean = 0.6 * pick(mid, 1800, u, w, rows) + 0.2 * pick(broad, 420, u, w, 4);
      tone = near * (0.62 * pick(fine, T, u, w, rows) + 0.5 * pick(mid, 1800, u, w, rows)) + 0.25 * pick(broad, 420, u, w, 4);
    } else { lean = 0.5 * pick(rings, 3000, w, u, 40); tone = 1.1 * pick(rings, 3000, w, u, 40); }
    data[o] = 127.5 + 120 * Math.max(-1, Math.min(1, lean)); data[o + 1] = 127.5 + 120 * Math.max(-1, Math.min(1, tone)); data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------- lacquer
const HOOK = /vec3 iblRadiance = getIBL(Anisotropy)?Radiance\([^;]*;/g;
const SUM = 'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;';
const lin = (hex) => new THREE.Color(hex);
// [shade, blue, blue in full light]; from/to: brightness at which each takes over; grain: how strongly single lines show
const LACQUER = {
  sun: { tones: [0x001c3e, 0x003f88, 0x0051b2], mid: [0.15, 1.15], high: [1.1, 2.8], grain: 0.42, fan: 0.62, round: 0 },
  track: { tones: [0x002249, 0x003c7c, 0x0064b4], mid: [0.15, 1.1], high: [1.2, 2.8], grain: 0.4, fan: 0.55, round: 1 },
  lip: { tones: [0x00387e, 0x0060c0, 0x3a90ea], mid: [0.1, 0.8], high: [0.8, 2.4], grain: 0.15, fan: 0.4, round: 1 },   // the rounded edges of the sunken track
};
const LIP = 0.14;

/** Any of the dial's materials with the print over it and the date's window cut through it. L: the brushed lacquer, if it is one. */
function printed(base, name, U, L) {
  const m = base.clone();
  m.name = name;
  if (L) Object.assign(m, { metalness: 1, roughness: 0.4, anisotropy: 0.8, clearcoat: 0.25, clearcoatRoughness: 0.12, envMapIntensity: 1 });
  if (L) m.color.set(0xffffff);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    if (L) Object.assign(s.uniforms, { uDeep: { value: lin(L.tones[0]) }, uMid: { value: lin(L.tones[1]) }, uHigh: { value: lin(L.tones[2]) } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vAt; varying vec3 vTX; varying vec3 vTY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xy; vTX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vTY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vAt; varying vec3 vTX; varying vec3 vTY;
        uniform sampler2D uPrint; uniform sampler2D uGrain; uniform vec3 uInk; uniform vec3 uHole; uniform float uHalf;
        ${L ? 'uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uHigh;' : ''}`)
      .replace('#include <map_fragment>', `
        if ( vAt.x > uHole.x && vAt.x < uHole.y && abs( vAt.y ) < uHole.z ) discard;
        vec2 onPlan = vAt / ( 2.0 * uHalf ) + 0.5;
        vec4 plan = texture2D( uPrint, onPlan, -0.7 );
        float ink = plan.r;
        diffuseColor.rgb = mix( diffuseColor.rgb * ${L ? '1.0' : 'plan.g'}, uInk, ink );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - ink; roughnessFactor = mix( roughnessFactor, 0.62, ink );`);
    if (!L) return;
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        vec2 grain = texture2D( uGrain, onPlan ).rg * 2.0 - 1.0;
        vec2 ray = vAt / max( length( vAt ), 1e-3 );
        vec2 over = ${L.round ? 'ray' : 'vec2( - ray.y, ray.x )'};      // across the grooves
        vec2 lean = over + vec2( - over.y, over.x ) * grain.r * 0.09;
        vec3 fanT = normalize( vTX * lean.x + vTY * lean.y );
        fanT = normalize( fanT - normal * dot( normal, fanT ) );
        material.anisotropyT = fanT; material.anisotropyB = normalize( cross( normal, fanT ) );
        material.clearcoatF90 = 0.18;      // a full veil at grazing angles would turn the blue lilac`)
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(HOOK, `
        vec3 iblRadiance = vec3( 0.0 );
        {
          float sum = 0.0;
          for ( int i = -6; i <= 6; i ++ ) {
            float t = float( i ) / 6.0, w = 1.0 / ( 1.0 + 4.0 * t * t );
            iblRadiance += w * getIBLRadiance( geometryViewDir, normalize( geometryNormal + material.anisotropyT * t * ${L.fan.toFixed(3)} ), 0.3 );
            sum += w;
          }
          iblRadiance /= sum;
        }`))
      .replace(SUM, `
        float lit = dot( totalSpecular, vec3( 0.2126, 0.7152, 0.0722 ) );
        lit *= 1.0 + ${L.grain.toFixed(3)} * grain.g;
        vec3 blue = mix( mix( uDeep, uMid, smoothstep( ${L.mid[0].toFixed(3)}, ${L.mid[1].toFixed(3)}, lit ) ), uHigh, smoothstep( ${L.high[0].toFixed(3)}, ${L.high[1].toFixed(3)}, lit ) );
        blue *= smoothstep( 0.0, 0.07, lit ) * plan.g;     // no light, no blue: the night view falls to black
        vec3 outgoingLight = mix( blue, totalDiffuse + totalSpecular, ink );`);
  };
  m.customProgramCacheKey = () => `overseas-dial ${name} ${JSON.stringify(L || 0)}`;
  return m;
}

// ---------------------------------------------------------------------------------------------- applied parts
const rect = (x0, x1, h) => [[x0, -h], [x1, -h], [x1, h], [x0, h]];
const isWedge = (h) => h % 3 === 0;
function markerOutline(h) {
  const a = D.markIn, b = D.markOut, w = isWedge(h) ? [D.wedgeIn / 2, D.wedgeOut / 2] : [D.barW / 2, D.barW / 2];
  return [[-w[0], a], [w[0], a], [w[1], b], [-w[1], b]];
}
/** Flat facets between loops of the same number of points, each [outline, z]; the loops run anticlockwise. */
function loops(L) {
  const out = [];
  for (let k = 1; k < L.length; k++) {
    const [A, za] = L[k - 1], [B, zb] = L[k];
    A.forEach((p, i) => { const j = (i + 1) % A.length; out.push([[...p, za], [...A[j], za], [...B[j], zb], [...B[i], zb]]); });
  }
  return out;
}
/** 12, 6 and 9: four bevels up to a narrow flat rim round a sunken panel of lume. */
function wedge(h) {
  const o = markerOutline(h), top = Z + D.markTop - 0.02, e = Z + 0.30;
  const a = D.markIn + 0.36, b = D.markOut - 0.34, li = D.wedgeLumeIn / 2, lo = D.wedgeLumeOut / 2;
  const panel = [[-li, a], [li, a], [lo, b], [-lo, b]], rim = insetPoly(panel, -0.075);
  return { metal: loops([[o, SINK], [o, e], [rim, top], [panel, top], [panel, top - 0.10]]), lume: [panel.map(p => [...p, top - 0.10])] };
}
/** The other eight: a roof with its ridge along the marker, upright ends, and a channel of lume cut along the ridge. */
function baton() {
  const w = D.barW / 2, c = D.barLumeW / 2, y0 = D.markIn - 0.04, y1 = D.markOut - 0.04, l0 = y0 + 0.24, l1 = y1 - 0.22;
  const e = Z + 0.33, top = Z + D.markTop, zc = top - (top - e) * c / w, floor = zc - 0.07;
  const right = [
    [[0, y0, top], [w, y0, e], [w, l0, e], [0, l0, top]], [[c, l0, zc], [w, l0, e], [w, l1, e], [c, l1, zc]], [[0, l1, top], [w, l1, e], [w, y1, e], [0, y1, top]],
    [[w, y0, SINK], [w, y1, SINK], [w, y1, e], [w, y0, e]],
    [[0, y0, SINK], [w, y0, SINK], [w, y0, e], [0, y0, top]], [[w, y1, SINK], [0, y1, SINK], [0, y1, top], [w, y1, e]],
    [[c, l0, floor], [c, l0, zc], [c, l1, zc], [c, l1, floor]].reverse(),
    [[0, l0, floor], [0, l0, top], [c, l0, zc], [c, l0, floor]].reverse(), [[c, l1, floor], [c, l1, zc], [0, l1, top], [0, l1, floor]].reverse(),
  ];
  const left = right.map(p => p.map(([x, y, z]) => [-x, y, z]).reverse());
  return { metal: [...right, ...left], lume: [[[-c, l0, floor], [c, l0, floor], [c, l1, floor], [-c, l1, floor]]] };
}
/** The Maltese cross: upright sides, and a low roof on every arm that falls from the ridge to both edges. */
function cross() {
  const P = crossOutline(D.crossSpan), e = Z + 0.2, out = loops([[P, SINK], [P, e]]), C = [0, 0, Z + 0.3], z = (p, h) => [p[0], p[1], h];
  for (let i = 0; i < 4; i++) {
    const r0 = z(P[(4 * i + 15) % 16], e), a = z(P[4 * i], e), n = z(P[4 * i + 1], e + 0.075), b = z(P[4 * i + 2], e), r1 = z(P[4 * i + 3], e);
    out.push([C, r0, a], [C, a, n], [C, n, b], [C, b, r1]);
    out.push([z(P[4 * i], e), z(P[4 * i + 1], e), n], [z(P[4 * i + 1], e), z(P[4 * i + 2], e), n]);   // the ridge stands above the notch
  }
  return out.map(p => p.map(q => [q[0], q[1] + D.crossY, q[2]]));
}
/** The window's frame: a flat polished rim, a deep bevel inside it, and upright walls down to the disc. */
function frame() {
  const h = D.dateH / 2, wh = D.winH / 2, top = Z + 0.36;
  const lip = [rect(D.dateX0 + 0.25, D.dateX1 - 0.23, h - 0.27), top];
  return {
    rim: loops([[rect(D.dateX0, D.dateX1, h), SINK], [rect(D.dateX0, D.dateX1, h), top - 0.05], [rect(D.dateX0 + 0.05, D.dateX1 - 0.05, h - 0.05), top], lip]),
    bevel: loops([lip, [rect(D.winX0, D.winX1, wh), Z + 0.05], [rect(D.winX0, D.winX1, wh), DISC.z + 0.02]]),
  };
}
const spin = (polys, deg) => { const c = Math.cos(-deg * DEG), s = Math.sin(-deg * DEG); return polys.map(p => p.map(([x, y, z]) => [x * c - y * s, x * s + y * c, z])); };

// ---------------------------------------------------------------------------------------------- date
/** The ring under the window: thirty-one sectors, each showing its own cell of the figures' sheet. */
function dateRing(F, aniso) {
  const [cw, ch] = DISC.cell, rows = Math.ceil(31 / DISC.cols), W = cw * DISC.cols, H = ch * rows, k = 116;
  const c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const x = c.getContext('2d', { willReadFrequently: true }), mid = (D.winX0 + D.winX1) / 2, r0 = mid - cw / 2;
  const hex = (v) => `#${v.toString(16).padStart(6, '0')}`;
  x.fillStyle = hex(COL.date); x.fillRect(0, 0, c.width, c.height);
  x.setTransform(k, 0, 0, -k, 0, c.height); x.fillStyle = hex(COL.ink);
  const P = [], U = [], I = [], half = DISC.step / 2 * DEG;
  for (let d = 1; d <= 31; d++) {
    const cx = (d - 1) % DISC.cols * cw + cw / 2, cy = Math.floor((d - 1) / DISC.cols) * ch + ch / 2;
    x.save(); x.translate(cx, cy); text(x, String(d), D.dateDigit, { round: true, t: 0.152, w: 0.585, track: 0.135 }); x.restore();
    const turn = (d - 1) * DISC.step * DEG, base = P.length / 3;
    for (let i = 0; i <= 4; i++) for (const r of [r0, r0 + cw]) {
      const a = -half + 2 * half * i / 4, X = r * Math.cos(a), Y = r * Math.sin(a), t = turn + a;
      P.push(r * Math.cos(t), r * Math.sin(t), 0); U.push((cx + X - mid) / W, (cy + Y) / H);
    }
    for (let i = 0; i < 4; i++) { const b = base + 2 * i; I.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const m = F.date.clone();
  m.color.set(0xffffff); m.map = texture(c, true, aniso);
  const mesh = new THREE.Mesh(g, m);
  mesh.position.z = DISC.z;
  return mesh;
}
/** Turn of the ring, degrees: the day's figure in the window, changing over in the last four minutes before midnight. */
export function dateTurn(date) {
  const left = 24 * 60 - (date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60), last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const day = date.getDate(), next = day === last ? 32 : day + 1, p = left < 4 ? 1 - left / 4 : 0;
  return -((day - 1) + (next - day) * p * p * (3 - 2 * p)) * DISC.step;
}

// ----------------------------------------------------------------------------------------------
export async function buildDial({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso || 8;
  const add = (geo, mat, name, cast = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const size = Math.min(4096, renderer ? renderer.capabilities.maxTextureSize : 4096);
  const { c, ticks } = paint(size), print = texture(c, false, aniso), grain = grooves();
  grain.anisotropy = aniso;
  const U = { uPrint: { value: print }, uGrain: { value: grain }, uInk: { value: lin(COL.print) }, uHole: { value: new THREE.Vector3(...HOLE) }, uHalf: { value: HALF } };
  const sun = printed(F.sun, 'sunburst', U, LACQUER.sun), track = printed(F.track, 'minutes track', U, LACQUER.track), lip = printed(F.track, 'track lips', U, LACQUER.lip), velvet = printed(F.velvet, 'flange', { ...U, uInk: { value: lin(COL.printFlange) } });
  const seg = { segs: 288 }, hole = 0.4;
  add(lathe([[[D.trackIn - LIP, Z], [6, Z], [hole, Z]]], seg), sun, 'dial sunburst');
  add(lathe([[[D.trackIn, LOW], [D.trackIn - LIP * 0.45, Z - 0.02], [D.trackIn - LIP, Z]], [[D.trackOut + LIP, Z], [D.trackOut + LIP * 0.45, Z - 0.02], [D.trackOut, LOW]]], seg), lip, 'dial track lips');
  add(lathe([
    [[14.32, Z + 0.07], [D.trackOut + LIP, Z]], [[D.trackOut, LOW], [D.trackIn, LOW]],
  ], seg), track, 'dial minutes track');
  add(lathe([[[16.6, 7.6], [D.flangeR, D.flangeZ]], [[D.flangeR, D.flangeZ], [15.4, 6.84], [D.flangeInR, D.flangeInZ]]], seg), velvet, 'dial flange');
  add(lathe([   // the flange's polished foot
    [[D.flangeInR + 0.02, D.flangeInZ + 0.02], [14.37, D.flangeInZ + 0.02]], [[14.37, D.flangeInZ + 0.02], [14.29, D.flangeInZ - 0.06]], [[14.29, D.flangeInZ - 0.06], [14.29, Z]],
  ], seg), M.polished, 'dial flange foot');
  add(lathe([[[0, DISC.cover], [14.5, DISC.cover]]], { segs: 96 }), F.dark, 'dial underside');

  const metal = [], glow = [];
  for (let h = 1; h <= 12; h++) if (h !== 3) { const p = isWedge(h) ? wedge(h) : baton(); metal.push(...spin(p.metal, h * 30)); glow.push(...spin(p.lume, h * 30)); }
  const F3 = frame();
  metal.push(...cross(), ...F3.rim);
  add(facets(metal), F.whiteGold, 'dial markers, cross and date frame', true);
  add(facets(F3.bevel), M.rehaut, 'dial date bevel');
  add(facets(glow), M.lume, 'dial marker lume');
  const ring = dateRing(F, aniso);
  ring.name = 'date ring'; ring.receiveShadow = true;
  group.add(ring);

  if (report) {
    let triangles = 0;
    group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.dial = { triangles, minuteMarks: ticks, secondsMarks: 300, markers: 11, lacquer: LACQUER };
    if (ticks !== 46) report.warnings.push(`dial: ${ticks} minute marks on the track, not 46`);
    if (!HOOK.test(THREE.ShaderChunk.lights_fragment_maps) || !THREE.ShaderLib.physical.fragmentShader.includes(SUM)) report.warnings.push('dial: the lacquer cannot find its place in the shader');
    HOOK.lastIndex = 0;
  }
  let shown = null;
  void frozen;
  return {
    group,
    tick(date) {
      const t = dateTurn(date);
      if (t !== shown) { shown = t; ring.rotation.z = t * DEG; if (report) report.date = date.getDate(); }
    },
    dispose() { for (const t of [print, grain, ring.material.map]) t.dispose(); for (const m of [sun, track, lip, velvet, ring.material]) m.dispose(); },
  };
}
