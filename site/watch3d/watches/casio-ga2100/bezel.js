// The GA-2100's octagon: the resin wall that stands on the cover at D.octFoot, its rounded top edge, the satin face with the six
// words cut into it, the round opening down to the glass, the flat mineral glass and the dark ring under its rim.
// It also holds what case.js shares with it: the octagon's foot line (octQuarter) and the mesh builder (makeSoup).
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, insetPoly, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { GRAIN_TILE } from './finish.js';
import { arcLine, line } from './letters.js';

// NOT IN DIMS: the corners' round in plan, 2.1: the drawing marks where each arc begins and ends (front view 9.05, 19.8 and side view
// y = 8.4 and 7.3), a chord of 1.3 to 1.4 over a turn of 38 degrees. D.octR says 1.3.
const CORNER_R = 2.1;
// NOT IN DIMS: the slanting edges bow out too, by 0.18 in their middle (the drawing's line passes 15.0, 14.3).
const BOW = 0.18;
const RIM = 0.2;            // [E] the round of the opening's edge
const BURY = 0.5;           // how far the wall runs on down inside the cover

// NOT IN DIMS: the words, read off the drawing. Each stands on an arc: about the dial's own centre for the four buttons, about a centre
// far below (above) for the two long ones, which follow the bowed edge. r: that arc at the middle of the capitals; at: where its middle
// lies on the face; deg: the clock angle there; fit: the length over all; cap: the capitals' height; inward: tops towards the dial.
const WORDS = [
  { text: 'G-SHOCK', style: 'logo', cap: 1.76, fit: 16.5, r: 50, deg: 0, at: 18.0,
    spans: [[-8.2, -5.82], [-5.66, -4.22], [-3.93, -1.87], [-1.42, 0.58], [1.05, 3.38], [3.58, 5.75], [5.95, 8.38]] },   // each letter's own ends: its G, dash and O are wider than letters.js has them
  { text: 'PROTECTION', style: 'logo', cap: 1.5, fit: 17.3, r: 43, deg: 180, at: 17.98, inward: true },
  { text: 'ADJUST', style: 'button', cap: 1.22, fit: 8.1, r: 18.15, deg: 300, at: 18.15 },
  { text: 'LIGHT', style: 'button', cap: 1.22, fit: 6.3, r: 18.15, deg: 60, at: 18.15 },
  { text: 'START', style: 'button', cap: 1.22, fit: 6.9, r: 18.1, deg: 120, at: 18.1, inward: true },
  { text: 'MODE', style: 'button', cap: 1.22, fit: 6.1, r: 18.1, deg: 240, at: 18.1, inward: true },
];
const LIP = 0.05;           // [E] the eased edge of the cut
const DRAFT = 0.03;         // [E] the cut's walls lean in by this much
// Nothing here works out how little light reaches the bottom of a cut, so the resin is darkened there: `colour` its own colour, `shine` what
// it gives back of the room. Set against Casio's front picture, where the darkest part of G-SHOCK is 0.19 of the face and PROTECTION's 0.27.
// The four small words have thin strokes, which let less light in and blur sooner, so they are darker.
const SHADE = {
  logo: { floor: { colour: 0.47, shine: 0.45 }, wall: { colour: 0.6, shine: 0.7 } },
  button: { floor: { colour: 0.44, shine: 0.42 }, wall: { colour: 0.42, shine: 0.45 } },
};

const GLASS = { bevel: 0.17, drop: 0.14, face: 0.055, under: 0.02, edge: 0.55 };   // [E] the polished edge; how much each part gives back

/**
 * A mesh as loose triangles. geometry() joins the corners that meet, gives every corner the normal of the faces round it that turn less
 * than `crease` degrees from its own, each weighing as much as it is large (so flat faces stay flat beside a round), and lays the
 * resin's grain flat on every face: uv = mm / GRAIN_TILE.
 */
export function makeSoup() {
  const P = [], C = [];
  let shade = null;
  const S = {
    count: () => P.length / 9,
    points: () => P,
    shade(v) { shade = v; return S; },
    tri(a, b, c) { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); if (shade) for (const p of [a, b, c]) C.push(typeof shade === 'function' ? shade(p) : shade); return S; },
    /** rows of points, all as long; out: a direction, or a function of a point, on the side that is seen. */
    grid(rows, out, { closed = false } = {}) {
      let turn = 0;
      const T = [];
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0, n = rows[i].length; j < (closed ? n : n - 1); j++) {
        const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][(j + 1) % n], d = rows[i][(j + 1) % n];
        for (const t of Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) <= Math.hypot(b[0] - d[0], b[1] - d[1], b[2] - d[2]) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
          const n3 = normal(...t), o = typeof out === 'function' ? out(t[0]) : out;
          turn += n3[0] * o[0] + n3[1] * o[1] + n3[2] * o[2]; T.push(t);
        }
      }
      for (const [a, b, c] of T) if (turn >= 0) S.tri(a, b, c); else S.tri(a, c, b);
      return S;
    },
    /** A flat (or nearly flat) face: its outline and holes as [u, v], and where such a point lies. */
    face(outline, holes, at, out) {
      const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [outline, ...holes].flat().map(at);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) {
        const n = normal(all[i], all[j], all[k]);
        if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0) S.tri(all[i], all[j], all[k]); else S.tri(all[i], all[k], all[j]);
      }
      return S;
    },
    /** One quarter (x and y not under 0) mirrored into all four. */
    mirrored() {
      const n = P.length, m = C.length;
      for (const [sx, sy] of [[-1, 1], [1, -1], [-1, -1]]) {
        const flip = sx * sy < 0;
        for (let i = 0; i < n; i += 9) for (const k of flip ? [0, 6, 3] : [0, 3, 6]) P.push(P[i + k] * sx, P[i + k + 1] * sy, P[i + k + 2]);
        for (let i = 0; i < m; i += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) C.push(C[i + k]);
      }
      return S;
    },
    geometry({ crease = 50 } = {}) {
      const nT = P.length / 9, id = new Int32Array(nT * 3), at = new Map(), faces = [], fn = [], corner = new Float32Array(nT * 3), cos = Math.cos(crease * DEG);
      for (let c = 0; c < nT * 3; c++) {
        const key = `${Math.round(P[c * 3] * 2e3)},${Math.round(P[c * 3 + 1] * 2e3)},${Math.round(P[c * 3 + 2] * 2e3)}`;
        let k = at.get(key); if (k === undefined) { at.set(key, k = faces.length); faces.push([]); }
        id[c] = k;
      }
      for (let t = 0; t < nT; t++) {
        const p = [0, 1, 2].map(k => P.slice((t * 3 + k) * 3, (t * 3 + k) * 3 + 3)), n = normal(...p), l = Math.hypot(...n);
        if (id[t * 3] === id[t * 3 + 1] || id[t * 3] === id[t * 3 + 2] || id[t * 3 + 1] === id[t * 3 + 2] || l < 1e-9) { fn.push(null); continue; }
        fn.push([n[0] / l, n[1] / l, n[2] / l]);
        for (let k = 0; k < 3; k++) {
          const a = p[k], b = p[(k + 1) % 3], c = p[(k + 2) % 3], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          corner[t * 3 + k] = l * Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v)))));
          faces[id[t * 3 + k]].push(t * 3 + k);
        }
      }
      const pos = [], nor = [], uv = [], col = [], idx = [], seen = new Map();
      for (let t = 0; t < nT; t++) {
        const f = fn[t]; if (!f) continue;
        const flat = Math.abs(f[2]) > 0.72, way = Math.round(Math.atan2(f[1], f[0]) / (22.5 * DEG)), cw = Math.cos(way * 22.5 * DEG), sw = Math.sin(way * 22.5 * DEG);
        for (let k = 0; k < 3; k++) {
          const c = t * 3 + k, n = [0, 0, 0];
          for (const o of faces[id[c]]) { const g = fn[(o / 3) | 0]; if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > cos) for (let i = 0; i < 3; i++) n[i] += g[i] * corner[o]; }
          const l = Math.hypot(...n), x = P[c * 3], y = P[c * 3 + 1], z = P[c * 3 + 2];
          const key = `${id[c]},${flat ? 99 : way},${Math.round(n[0] / l * 200)},${Math.round(n[1] / l * 200)},${Math.round(n[2] / l * 200)},${C.length ? Math.round(C[c] * 200) : 0}`;
          let v = seen.get(key);
          if (v === undefined) {
            seen.set(key, v = pos.length / 3);
            pos.push(x, y, z); nor.push(n[0] / l, n[1] / l, n[2] / l);
            if (flat) uv.push(x / GRAIN_TILE, y / GRAIN_TILE); else uv.push((y * cw - x * sw) / GRAIN_TILE, z / GRAIN_TILE);
            if (C.length) col.push(C[c], C[c], C[c]);
          }
          idx.push(v);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (C.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      return g;
    },
  };
  return S;
}
const normal = (a, b, c) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  return [(uy * vz - uz * vy) / 2, (uz * vx - ux * vz) / 2, (ux * vy - uy * vx) / 2];
};
export function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** The octagon's foot, one quarter, from 12 o'clock round to 3: [{ x, y, nx, ny }], n pointing out. Its edges are arcs, its corners rounded. */
export function octQuarter({ edge = 6, round = 8 } = {}) {
  const [a, b] = D.oct;
  // the three edges as circles [cx, cy, r]
  const top = (() => { const s = D.octMidY - a[1], r = (a[0] ** 2 + s * s) / (2 * s); return [0, D.octMidY - r, r]; })();
  const side = (() => { const s = D.octMidX - b[0], r = (b[1] ** 2 + s * s) / (2 * s); return [D.octMidX - r, 0, r]; })();
  const slant = (() => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), r = (l * l / 4 + BOW * BOW) / (2 * BOW), n = [-dy / l, dx / l];
    return [(a[0] + b[0]) / 2 + n[0] * (BOW - r), (a[1] + b[1]) / 2 + n[1] * (BOW - r), r];
  })();
  // the round of a corner touches both edges from inside: its centre lies r less far from both circles' centres
  const corner = (p, q, near) => {
    const R = p[2] - CORNER_R, Q = q[2] - CORNER_R, dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), t = (d * d + R * R - Q * Q) / (2 * d), h = Math.sqrt(R * R - t * t);
    return [1, -1].map(s => [p[0] + (dx * t - s * dy * h) / d, p[1] + (dy * t + s * dx * h) / d]).sort((u, v) => Math.hypot(u[0] - near[0], u[1] - near[1]) - Math.hypot(v[0] - near[0], v[1] - near[1]))[0];
  };
  const c1 = corner(top, slant, a), c2 = corner(slant, side, b), ang = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]), out = [];
  const run = (c, r, a0, a1, n, skip) => { for (let i = skip ? 1 : 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, nx = Math.cos(t), ny = Math.sin(t); out.push({ x: c[0] + r * nx, y: c[1] + r * ny, nx, ny }); } };
  const t1 = ang(top, c1), s1 = ang(slant, c1), s2 = ang(slant, c2), e1 = ang(side, c2);
  run(top, top[2], Math.PI / 2, t1, edge); run(c1, CORNER_R, t1, s1, round, true); run(slant, slant[2], s1, s2, edge, true); run(c2, CORNER_R, s2, e1, round, true); run(side, side[2], e1, 0, edge, true);
  out[0].x = 0; out[out.length - 1].y = 0;
  return out;
}

/** A closed line without the points that crowd together (letters.js rounds even its sharp corners, in six steps each). */
function thin(loop, d) {
  const out = [];
  let bunch = [loop[0]];
  const close = () => { out.push([bunch.reduce((s, p) => s + p[0], 0) / bunch.length, bunch.reduce((s, p) => s + p[1], 0) / bunch.length]); };
  for (const p of loop.slice(1)) { const q = bunch[0]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < d) bunch.push(p); else { close(); bunch = [p]; } }
  close();
  if (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < d) out.pop();
  return out;
}

/** The words' letters on the face: [{ text, style, loops: [outline, ...holes] }], outlines anticlockwise: the cut lies to the left of every line. */
export function words() {
  return WORDS.flatMap(({ text, style, cap, fit, r, deg, at, inward, spans }) => {
    const a = deg * DEG, dx = Math.sin(a) * (at - r), dy = Math.cos(a) * (at - r);
    // letters stretched to their spans, then turned whole on to the arc, as arcLine does it
    const own = spans && line(text, cap, style, { fit }).map(({ x, w, shape }, i) => {
      const [x0, x1] = spans[i], m = (x0 + x1) / 2, c = Math.cos(m / r), s = Math.sin(m / r);
      return { shape: shape.map(p => p.map(([px, y]) => { const u = (px - x) / w * (x1 - x0) + x0 - m; return [r * s + u * c + y * s, r * c - u * s + y * c]; })) };
    });
    return (own || arcLine(text, cap, style, r, deg, { fit, inward })).filter(l => l.shape).map(l => ({ text, style, loops: l.shape.map(p => thin(p.map(([x, y]) => [x + dx, y + dy]), 0.05)) }));
  });
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), top = D.bezelTop;
  group.name = 'bezel';

  // ---- the wall and its rounded top edge
  const q = octQuarter(), body = makeSoup(), rows = [[0, D.octFoot - BURY], [0, D.octFoot]], N = 7;
  for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2; rows.push([D.octDraft + D.octRound * (1 - Math.cos(t)), top - D.octRoundZ * (1 - Math.sin(t))]); }
  body.grid(rows.map(([d, z]) => q.map(p => [p.x - p.nx * d, p.y - p.ny * d, z])), (p) => [p[0], p[1], 1]);
  body.mirrored();

  // ---- the face, the words cut out of it, and the middles of the closed letters left standing
  const inset = D.octDraft + D.octRound, quarter = q.map(p => [p.x - p.nx * inset, p.y - p.ny * inset]), rest = quarter.slice(1), back = quarter.slice(0, -1).reverse();
  const outline = [...quarter, ...back.map(([x, y]) => [x, -y]), ...rest.map(([x, y]) => [-x, -y]), ...back.slice(0, -1).map(([x, y]) => [-x, y])].reverse();
  const SEGS = 160, ring = (r, z) => Array.from({ length: SEGS }, (_, i) => [r * Math.cos(TAU * i / SEGS), r * Math.sin(TAU * i / SEGS), z]);
  const letters = words(), flat = (z) => ([x, y]) => [x, y, z], up = [0, 0, 1];
  body.face(outline, [ring(D.openR + RIM, 0), ...letters.map(l => insetPoly(l.loops[0], -LIP))], flat(top), up);
  for (const l of letters) for (const h of l.loops.slice(1)) body.face(insetPoly(h, -LIP), [], flat(top), up);
  // the opening's edge and wall, on down behind the glass and its dark ring
  const inner = [];
  for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; inner.push([D.openR + RIM * (1 - Math.sin(t)), top - RIM * (1 - Math.cos(t))]); }
  inner.push([D.openR - 0.05, D.glassTop - 0.7]);
  body.grid(inner.map(([r, z]) => ring(r, z)), (p) => [-p[0], -p[1], 1], { closed: true });

  // the cuts: their eased edge belongs to the face; walls and floor are darker
  const cuts = { logo: { wall: makeSoup(), floor: makeSoup() }, button: { wall: makeSoup(), floor: makeSoup() } }, floor = top - D.engrave;
  for (const { style, loops } of letters) {
    const { wall, floor: bed } = cuts[style];
    for (const l of loops) {
      const line = (d, z) => insetPoly(l, d).map(([x, y]) => [x, y, z]), lines = [line(-LIP, top), line(0, top - LIP), line(DRAFT, floor)];
      // the cut lies to the left of the line, and that is where its walls look
      for (let i = 0; i < l.length; i++) for (let k = 0; k < 2; k++) { const j = (i + 1) % l.length, [a, b, c, d] = [lines[k][i], lines[k + 1][i], lines[k + 1][j], lines[k][j]]; (k ? wall : body).tri(a, c, b).tri(a, d, c); }
    }
    bed.face(insetPoly(loops[0], DRAFT), loops.slice(1).map(h => insetPoly(h, DRAFT)), flat(floor), up);
  }
  group.add(part(body.geometry({ crease: 40 }), F.resin, 'bezel octagon'));
  for (const [style, soups] of Object.entries(cuts)) for (const [what, soup] of Object.entries(soups)) {
    const dim = F.resin.clone(), { colour, shine } = SHADE[style][what];
    dim.color.multiplyScalar(colour); dim.specularIntensity *= shine; dim.name = `ga2100 resin, ${what} of the ${style} words`;
    group.add(part(soup.geometry({ crease: 40 }), dim, `bezel words ${style} ${what}`));
  }

  // ---- the glass: flat, two shells that only add their reflections, and its polished edge, the thin bright ring in every picture
  const R = D.glassR, T = D.glassTop, U = D.glassUnder, g = GLASS, off = { cast: false, receive: false };
  M.crystal.specularIntensity = g.face; M.crystalInner.specularIntensity = g.under;
  const bevel = M.crystal.clone(); bevel.specularIntensity = g.edge;
  const pale = new THREE.MeshPhysicalMaterial({ color: 0x8b9198, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false, name: 'ga2100 edge of the glass' });
  const glass = [
    part(lathe([[[R, U + 0.35], [R, T - g.drop], [R - g.bevel, T]]], { segs: SEGS }), pale, 'crystal edge body', off),
    part(lathe([[[0, U], [1, U], [R - 0.05, U]]], { segs: 96 }), M.crystalInner, 'crystal underside', off),
    part(lathe([[[R - g.bevel, T], [1, T], [0, T]]], { segs: SEGS }), M.crystal, 'crystal', off),
    part(lathe([[[R, T - g.drop], [R - g.bevel, T]]], { segs: SEGS }), bevel, 'crystal edge', off),
  ];
  glass.forEach((m, i) => { m.renderOrder = 18 + i; group.add(m); });
  // the dark ring: the floor of the slit round the glass, the shelf under its rim, and a curtain down past the notched ring's outer edge
  const w = D.openR + 0.1, slit = T - 0.45, shelf = U - 0.03, in0 = D.ringR + 0.03;
  group.add(part(lathe([[[w, slit], [R + 0.01, slit]], [[R + 0.01, slit], [R + 0.01, shelf]], [[R + 0.01, shelf], [in0, shelf]], [[in0, shelf], [in0, D.ringTopZ - 0.45]]], { segs: SEGS }), M.gasket, 'glass gasket', { cast: false }));

  let triangles = 0;
  group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.bezel = { triangles, letters: letters.length };
  if (letters.length !== 37) report.warnings.push(`bezel: ${letters.length} letters cut, not 37`);
  return { group };
}
