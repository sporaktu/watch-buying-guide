// The strap: alligator in five colours or denim (strap-skin.js), in two pieces, with its lining, thread, holes and two loops. Where it runs is
// strap-path.js. The leather comes round the spring bar and a little way back on the wrist side, where the lining begins; the short piece folds
// round the buckle's bar the same way, slit in the middle for the tongue.
//
// Each piece is a skin over a core line: a station gives the core point, the way out and how far out the skin stands there; across the strap the
// skin runs flat, turns over the edge and comes down the side to the core. The leather and the lining are such skins, back to back.
// Every mesh is named 'strap ...': the wrist view bends what carries that name and slides it through the buckle.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';

import { solveStrap, strapEndY, smooth } from './strap-path.js';
import { LEAD, SHEET, LONG_V, SHORT_V, LOOP_V, LINING, SKINS, skinOf, outside, inside } from './strap-skin.js';
import { CHOPARD } from './marks.js';

const TURN = 2.7, NOSE = 2.05, BACK = 8, SLIT = 0.95;           // [R] the leather shows 2.4 to 3 on the wrist side; [E] nose, how far the fold runs back, half the slit
const PAD = 0.5, EDGE = 0.62, THREAD = 0.2;                     // [R] 278608-3001_05: how much fuller the middle is at the lugs; [E] edge radius, half the thread
const add = (p, a, d, b, n) => [p[0] + a * d[0] + b * n[0], p[1] + a * d[1] + b * n[1]];

/** How far along the piece a height of 1 above the core lies: evenly spaced, closer where the strap turns. */
const stations = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

function makePieces(S) {
  const { o } = S, pad = (s) => 0.12 + PAD * (1 - smooth((s - 6) / 26));
  const pieces = {
    long: { line: S.longLine, end: o.long, half: S.longHalf, mid: LONG_V },
    short: { line: S.shortLine, end: S.uP, half: (s) => S.width(Math.min(s, S.uP)) / 2, mid: SHORT_V },
  };
  /** Stations round the bar: from the wrist side, over the nose, to the top. Each { core, n, H, u, w, pad, s }. */
  const nose = (p) => {
    const q = p.line(0), f = S.faces(0), out = [], R = (up) => (up > 0 ? f.top : f.under);
    let u = 0, was = null;
    for (let i = 0; i <= 14; i++) {
      const t = -Math.PI / 2 + Math.PI * i / 14, c = Math.cos(t), s = Math.sin(t), x = -NOSE * Math.abs(c) ** 0.8, h = R(s) * Math.sign(s) * Math.abs(s) ** 0.8, H = Math.hypot(x, h);
      const at = add(q.P, x, q.T, h, q.N); if (was) u += Math.hypot(at[0] - was[0], at[1] - was[1]); was = at;
      out.push({ core: q.P, n: [(at[0] - q.P[0]) / H, (at[1] - q.P[1]) / H], H, u, w: p.half(0), pad: pad(0) * Math.max(0, s), s: 0 });
    }
    const len = u; for (const k of out) k.u -= len;
    return { list: out, len };
  };
  const flat = (p, s, up) => { const q = p.line(s), f = S.faces(s); return { core: q.P, n: up ? q.N : [-q.N[0], -q.N[1]], H: up ? f.top : f.under, u: s, w: p.half(s), pad: up ? pad(s) : 0.02, s }; };
  return { pieces, nose, flat };
}

/** Half a cross-section from the middle out: [x as a share of the flat part, turn of the edge, 0 to 1 down the side]. */
const HALF = [[0], [0.2], [0.4], [0.58], [0.74], [0.86], [0.94], [1, 0], [1, 0.25], [1, 0.5], [1, 0.75], [1, 1], [1, 1, 0.5], [1, 1, 1]];

/** A skin over the stations: a grid across the strap, its middle column in the middle. v0: where its middle lies on the sheet. */
function skin(list, v0, { flip = false, lift = 0, uOf = (k) => k.u, sheet = SHEET, lead = LEAD, clampY = 0, edge = EDGE } = {}) {
  const J = HALF.length, cols = 2 * J - 1;
  return gridGeo(list.length, cols, (i, j, out) => {
    const k = list[i], m = Math.abs(j - (J - 1)), side = Math.sign(j - (J - 1)), [f, turn = 0, down = 0] = HALF[m], e = Math.min(edge, k.w * 0.9), flatW = Math.max(0, k.w - e);
    const a = turn * Math.PI / 2, x = flatW * f + e * Math.sin(a), rel = k.w > 0 ? x / k.w : 0, H = k.H + lift;
    let h = H + k.pad * (1 - rel * rel) * (1 - down) - e * (1 - Math.cos(a)); h = Math.max(0, h * (1 - down));
    let y = k.core[0] + k.n[0] * h; const z = k.core[1] + k.n[1] * h;
    if (clampY && k.s < 4) y = clampY * Math.max(clampY * y, strapEndY(x));
    out[0] = side * x; out[1] = y; out[2] = z;
  }, (i, j, out) => {
    const k = list[i], m = Math.abs(j - (J - 1)), side = Math.sign(j - (J - 1)), [f, turn = 0, down = 0] = HALF[m], e = Math.min(edge, k.w * 0.9);
    out[0] = (uOf(k) + lead) / sheet.u; out[1] = (v0 + side * (Math.max(0, k.w - e) * f + e * turn * 1.3 + down * k.H * 0.8)) / sheet.v;
  }, { flip });
}

/** Where the stitches go: both rows of both pieces, [u0, v0, u1, v1] on the sheet and { piece, side, s0, s1 } on the strap. */
function seams(S, pieces) {
  const { o } = S, rows = [];
  for (const [name, p] of Object.entries(pieces)) for (const side of [-1, 1]) {
    const to = name === 'long' ? o.long - 1.1 : S.uP - 3.2, us = [], at = [];
    const x = (s) => side * Math.max(0, p.half(s) - o.stitchIn * (name === 'long' ? 1 : 1));
    for (let s = o.stitchAt; s < to;) { let e = s, l = 0; while (l < o.stitch * 0.8 && e < to) { l += Math.hypot(0.1, x(e + 0.1) - x(e)); e += 0.1; } if (l < 1) break; at.push([s, e]); us.push([s + LEAD, p.mid + x(s), e + LEAD, p.mid + x(e)]); let g = 0; while (g < o.stitch * 0.2 && e < to) { g += Math.hypot(0.1, x(e + 0.1) - x(e)); e += 0.1; } s = e; }
    rows.push({ name, side, x, us, at });
  }
  return rows;
}

/** A thread along pts ([x, y, z] in mm) with its outward normals: two strands laid round each other, or one plain one. */
function thread(pts, nrm, { r, twist = 0, sides = 5 }) {
  const n = pts.length, out = [], v = (i) => new THREE.Vector3(...pts[i]), t = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3();
  for (const strand of twist ? [0, 1] : [0]) out.push(gridGeo(n, sides, (i, j, p) => {
    t.copy(v(Math.min(n - 1, i + 1))).sub(v(Math.max(0, i - 1))).normalize(); up.set(...nrm[i]); b.crossVectors(t, up).normalize(); up.crossVectors(b, t);
    const a = twist * i / (n - 1) + strand * Math.PI, k = twist ? r * 0.52 : 0, q = 2 * Math.PI * j / sides, c = v(i), rr = twist ? r * 0.62 : r;
    c.addScaledVector(b, Math.cos(a) * k + Math.cos(q) * rr).addScaledVector(up, Math.sin(a) * k + Math.sin(q) * rr); p[0] = c.x; p[1] = c.y; p[2] = c.z;
  }, null, { closedJ: true }));
  return out;
}

const texture = (data, w, h, color, aniso) => {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
};

async function buildStrap({ model, renderer, report }) {
  const S = solveStrap(), { o } = S, group = new THREE.Group(), name = skinOf(model), own = SKINS[name]; group.name = 'strap';
  for (const f of S.failures) report.warnings.push(`strap: ${f}`);
  const { pieces, nose, flat } = makePieces(S), rows = seams(S, pieces), aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  if (document.fonts?.load) await document.fonts.load('400 20px Jost');

  // --- the shapes ---
  const leather = [], lining = [], stitchOut = [], stitchIn = [], holes = [];
  let slot = null, foldLen = 0;
  for (const [key, p] of Object.entries(pieces)) {
    const long = key === 'long', { list: round, len } = nose(p), sign = long ? -1 : 1, lead = LEAD;
    const start = stations(TURN, 0.5, 0.75).map((s) => { const k = flat(p, s, false); k.u = -len - s; k.H += 0.03; return k; });
    const body = long ? [...stations(0.8, o.long - o.tip, 0.95), ...Array.from({ length: 12 }, (_, i) => o.long - o.tip * Math.cos(Math.PI / 2 * (i + 1) / 12))] : stations(0.8, S.uP - 0.4, 0.95);
    const outer = [...start, ...round, ...body.map((s) => flat(p, s, true))];
    if (!long) {        // round the pivot and back under
      const q = S.loop(S.uP), w = p.half(S.uP), H0 = S.faces(S.uP).top; let u = S.uP;
      for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, H = o.foldR + (H0 - o.foldR) * (1 - i / 10) ** 2; if (i) u += Math.PI / 10 * H; outer.push({ core: q.P, n: [q.N[0] * Math.cos(a) + q.T[0] * Math.sin(a), q.N[1] * Math.cos(a) + q.T[1] * Math.sin(a)], H, u, w, pad: 0.1 * (1 - i / 10), s: S.uP }); }
      foldLen = u;
      for (const d of stations(0.8, BACK, 0.9)) { const s = S.uP - d, k = flat(p, s, false); k.H = S.faces(s).under + 0.28 * (1 - smooth((d - BACK + 1.6) / 1.6)) * smooth(d / 2) + (o.foldR - S.faces(s).under) * (1 - smooth(d / 2.5)); k.u = u + d; k.pad = 0; outer.push(k); }
      slot = [S.uP - o.slotBack + LEAD, foldLen + 1.6 + LEAD, SHORT_V, SLIT];
    }
    leather.push(skin(outer, p.mid, { clampY: sign, flip: !long, lead }));
    const under = (long ? [...stations(TURN - 0.5, o.long - o.tip, 0.95), ...Array.from({ length: 12 }, (_, i) => o.long - o.tip * Math.cos(Math.PI / 2 * (i + 1) / 12))] : stations(TURN - 0.5, S.uP - BACK + 0.6, 0.95)).map((s) => flat(p, s, false));
    lining.push(skin(under, p.mid, { flip: long, sheet: LINING, edge: 0.4 }));

    // the thread
    for (const row of rows.filter((r) => r.name === key)) row.at.forEach(([s0, s1]) => {
      for (const up of [true, false]) {
        const n = up ? 11 : 4, pts = [], nrm = [];
        for (let i = 0; i < n; i++) {
          const s = s0 + (s1 - s0) * i / (n - 1), q = p.line(s), f = S.faces(s), x = row.x(s), rel = p.half(s) ? x / p.half(s) : 0, k = flat(p, s, up), rise = Math.sin(Math.PI * i / (n - 1)) ** 0.5;
          const h = (up ? f.top + k.pad * (1 - rel * rel) + (THREAD * 0.62) * rise - 0.26 * (1 - rise) : -(f.under + 0.03 + 0.05 * rise - 0.12 * (1 - rise)));
          const at = add(q.P, 0, q.T, h, q.N); pts.push([x, at[0], at[1]]); nrm.push([0, up ? q.N[0] : -q.N[0], up ? q.N[1] : -q.N[1]]);
        }
        if (up) stitchOut.push(...thread(pts, nrm, { r: THREAD, twist: Math.PI * 2.1, sides: 5 })); else if (long || s1 < S.uP - BACK) stitchIn.push(...thread(pts, nrm, { r: 0.13, sides: 5 }));
      }
    });
    if (long) for (const s of S.holeS) {
      const q = p.line(s), f = S.faces(s), top = f.top + flat(p, s, true).pad;
      holes.push(gridGeo(24, 2, (i, j, out) => { const a = 2 * Math.PI * i / 24, y = add(q.P, Math.cos(a) * (o.holeR + 0.02), q.T, j ? top - 0.04 : -f.under + 0.01, q.N); out[0] = Math.sin(a) * (o.holeR + 0.02); out[1] = y[0]; out[2] = y[1]; }, null, { closedI: true, flip: false }));
    }
  }

  // --- the loops, round both pieces: [R] 4.6 wide, folded leather with three pressed lines ---
  for (const at of o.loops) {
    const sMid = S.sP + at + o.loopW / 2, u = 2 * S.half - sMid, q = S.loop(u), f = S.faces(u), w = S.width(u) / 2 + 0.12, lo = -f.under - 0.06, hi = f.top + o.gap + S.faces(sMid).under + S.faces(sMid).top + 0.2;
    const T = 0.75, R = 0.8, mid = (lo + hi) / 2, N = 72, per = [];
    // the inner outline, a rounded rectangle, by its length; the band stands T outside it, thicker in the middle of its width
    const legs = [[2 * (w - R), 0], [Math.PI / 2 * R, 1], [hi - lo - 2 * R, 0], [Math.PI / 2 * R, 1]], total = 2 * legs.reduce((a, l) => a + l[0], 0);
    for (let i = 0; i < N; i++) {
      let l = total * i / N, half = l >= total / 2 ? -1 : 1; if (half < 0) l -= total / 2;
      let x, h, nx, nh;
      if (l < legs[0][0]) { x = w - R - l; h = lo; nx = 0; nh = -1; x = -x; } else if ((l -= legs[0][0]) < legs[1][0]) { const a = l / R; nx = Math.sin(a); nh = -Math.cos(a); x = w - R + R * nx; h = lo + R + R * nh; } else if ((l -= legs[1][0]) < legs[2][0]) { x = w; h = lo + R + l; nx = 1; nh = 0; } else { l -= legs[2][0]; const a = l / R; nx = Math.cos(a); nh = Math.sin(a); x = w - R + R * nx; h = hi - R + R * nh; }
      if (half < 0) { x = -x; h = 2 * mid - h; nx = -nx; nh = -nh; }
      per.push([x, h, nx, nh, total * i / N]);
    }
    const hw = o.loopW / 2, sec = [[-hw + 0.15, 0], [-hw, 0.2], [-hw, T * 0.55], [-hw + 0.12, T * 0.85], [-hw + 0.5, T * 0.98], [-hw / 2, T * 1.06], [0, T * 1.1], [hw / 2, T * 1.06], [hw - 0.5, T * 0.98], [hw - 0.12, T * 0.85], [hw, T * 0.55], [hw, 0.2], [hw - 0.15, 0]];
    leather.push(gridGeo(N, sec.length, (i, j, out) => {
      const [x, h, nx, nh] = per[i], [a, t] = sec[j], y = S.loop(u - a), c = add(y.P, 0, y.T, h + nh * t, y.N); out[0] = x + nx * t; out[1] = c[0]; out[2] = c[1];
    }, (i, j, out) => { out[0] = (LEAD + total * i / N + at * 7) / SHEET.u; out[1] = (LOOP_V + sec[j % sec.length][0]) / SHEET.v; }, { closedI: true, closedJ: true }));
  }

  // --- the denim's frayed edges: short fibres standing out of both sides ---
  const fluff = [];
  if (own.weave) for (const p of Object.values(pieces)) for (const side of [-1, 1]) for (const tilt of [0.45, 0.05, -0.4]) {
    const list = stations(0.3, p.end - 0.4, 0.95);
    fluff.push(gridGeo(list.length, 2, (i, j, out) => { const s = list[i], q = p.line(s), f = S.faces(s), h = f.top - 0.35 + tilt + j * tilt * 0.6, c = add(q.P, 0, q.T, h - 0.3, q.N); out[0] = side * (p.half(s) - 0.1 + j * 0.5); out[1] = c[0]; out[2] = c[1]; }, (i, j, out) => { out[0] = list[i] / 12 + tilt; out[1] = j; }));
  }

  // --- the sheets ---
  const holeAt = S.holeS.map((s) => [s + LEAD, LONG_V, o.holeR]), stitches = rows.map((r) => ({ us: r.us }));
  const skinMaps = outside(name, { stitches, holes: holeAt, slot });
  // [R] back pictures: the figures' tops point to the lug on both pieces, and the name reads downwards on both, seen with 12 up. The short piece
  // lies on the sheet as in a mirror, so what is pressed into it is turned over
  const big = name === 'denim' || name === 'light-blue' ? 24 : 16.4, L0 = TURN + LEAD, stamp = (mid, len, dir, flip) => [
    { text: '16/14', u: L0 + 3.2, v: mid, turn: dir, size: 1.75, flip }, { text: len, u: L0 + 6.5, v: mid, turn: dir, size: 1.75, flip }, { name: true, u: L0 + 11.6 + big / 2, v: mid, turn: dir + 1, size: big, flip }];
  const script = (x, size) => { const k = size / (1810); x.scale(k, -k); x.beginPath(); for (const run of CHOPARD) { for (let i = 0; i < run.length; i += 2) { if (i) x.lineTo(run[i], run[i + 1]); else x.moveTo(run[0], run[1]); } x.closePath(); } x.fill('evenodd'); };
  const liningMaps = inside(own.lining, { stamps: [...stamp(LONG_V, '105', -1, false), ...stamp(SHORT_V, '070', 1, true)], stitches: rows.map((r) => ({ us: r.us })), holes: holeAt, script });

  const maps = [];
  const tex = (m) => { const a = texture(m.colour, m.w, m.h, true, aniso), b = texture(m.normal, m.w, m.h, false, aniso); maps.push(a, b); return { map: a, normalMap: b }; };
  // the sheen of the leather's body is kept low and a thin sharp coat carries the glints: Chopard's leathers run from nearly black to white
  const GLOSS = { high: { roughness: 0.5, specularIntensity: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.13, normal: 0.9 }, half: { roughness: 0.55, specularIntensity: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3, normal: 0.9 }, matte: { roughness: 0.85, specularIntensity: 0.4, clearcoat: 0, normal: 0.7 }, cloth: { roughness: 0.95, specularIntensity: 0.3, clearcoat: 0, normal: 1 } }[own.gloss];
  const { normal, ...gloss } = GLOSS;
  const m = {
    leather: new THREE.MeshPhysicalMaterial({ ...tex(skinMaps), ...gloss, metalness: 0, alphaTest: 0.5, normalScale: new THREE.Vector2(normal, normal) }),
    lining: new THREE.MeshStandardMaterial({ ...tex(liningMaps), roughness: 0.82, metalness: 0, alphaTest: 0.5 }),
    thread: new THREE.MeshStandardMaterial({ color: own.thread, roughness: 0.75, metalness: 0 }),
    pale: new THREE.MeshStandardMaterial({ color: 0xb9aca2, roughness: 0.8, metalness: 0 }),
    core: new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...own.dark.map((c) => c / 255 * 0.7), THREE.SRGBColorSpace), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
  };
  if (fluff.length) {
    const w = 512, h = 32, a = new Uint8Array(w * h * 4); let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < a.length; i += 4) { a[i] = 40; a[i + 1] = 58; a[i + 2] = 104; }
    for (let k = 0; k < 300; k++) { let x = r() * w; const l = h * (0.2 + 0.8 * r() ** 2), d = (r() - 0.5) * 1.6, pale = r() < 0.16; for (let j = 0; j < l; j++) { x += d + (r() - 0.5) * 0.8; const q = (j * w + ((Math.floor(x) % w) + w) % w) * 4; a[q + 3] = 255; if (pale) { a[q] = 190; a[q + 1] = 200; a[q + 2] = 218; } } }
    const t = texture(a, w, h, true, aniso); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; maps.push(t);
    m.fluff = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  }
  const put = (list, mat, label, casts = false) => { const mesh = new THREE.Mesh(merge(list), mat); mesh.name = `strap ${label}`; mesh.castShadow = casts; mesh.receiveShadow = true; group.add(mesh); };
  put(leather, m.leather, 'leather', true); put(lining, m.lining, 'lining'); put(holes, m.core, 'holes'); put(stitchOut, m.thread, 'stitches'); put(stitchIn, m.pale, 'stitches inside');
  if (fluff.length) put(fluff, m.fluff, 'fibres');
  report.strap = { ...S.summary, skin: name };
  return { group, dispose() { for (const t of maps) t.dispose(); for (const k of Object.values(m)) k.dispose(); } };
}

export default { buildStrap };
