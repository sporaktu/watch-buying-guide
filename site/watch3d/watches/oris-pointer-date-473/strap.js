// The brown deer leather strap (07 5 19 22FC, by Cervo Volante) of the leather version: two pieces that wrap round the
// spring bars, the pointed tip with its cream V stitch, two leather loops, the quick-release pins, and what is pressed into
// the inside: CERVO VOLANTE / HIRSCHLEDER on the 12 o'clock piece and the stag beetle on the 6 o'clock one. Where everything
// runs is strapband.js; the folding clasp is strapclasp.js.
//
// The hide. Deer leather with its pores left open: short curved rows of dark pores in a darker smudge, with paler, tan
// creases running across the strap between them. It is painted once, on one canvas for both pieces and the loops, so that
// nothing repeats along the strap; a second, smaller canvas holds the relief.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { STRAP, checkStrap } from './strapband.js';
import { mix, span, surf } from './links.js';

const PX = 31, W = 4096, H = 2048, BPX = PX / 2;    // canvas pixels a mm, colour and relief
const HALF = 10;                                    // each band of the canvas is this wide either side of the middle
const LEAD = 2;                                     // and starts this far before the spring bar
const EDGE = 0.5, EDGE_IN = 0.35;                   // round of the outside and the inside edges
const FOLD = 2.15;                                  // [R] the end folded round the bar is glued down to here on the inside
// The canvas's bands: x, y of their corner in mm, length, and which way x runs (q: down the canvas).
const AREA = {
  longOut: { x: 0, y: 0, len: 114, q: 1 }, longIn: { x: 0, y: 20, len: 114, q: 1 },
  shortOut: { x: 0, y: 40, len: 66, q: 1 }, shortIn: { x: 66, y: 40, len: 66, q: -1 },
  loop0: { x: 0, y: 60.2, len: 52, half: 2.7, q: 1 }, loop1: { x: 54, y: 60.2, len: 52, half: 2.7, q: 1 },
};
const uvOf = (a, s, x, out) => { out[0] = (a.x + (a.half ? s : s + LEAD)) * PX / W; out[1] = 1 - (a.y + (a.half || HALF) + a.q * x) * PX / H; };

// ---------------------------------------------------------------------------------------------------------------------
// The canvas
// ---------------------------------------------------------------------------------------------------------------------

/** Paint `len` by `wide` mm of hide at the origin of both canvases. fine: how small the grain is (the loops' is tighter). */
function hide(c, b, len, wide, seed, fine = 1) {
  const r = rng(seed), n = (d) => Math.round(len * wide * d), ink = (rgb, a) => `rgba(${rgb},${a})`;
  for (let i = 0; i < n(0.35); i++) {
    const x = r() * len, y = r() * wide, R = 1 + 3.5 * r(), dark = r() < 0.5, g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, ink(dark ? '58,36,26' : '176,134,102', 0.09)); g.addColorStop(1, ink(dark ? '58,36,26' : '176,124,84', 0));
    c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  c.lineCap = b.lineCap = 'round'; c.lineJoin = b.lineJoin = 'round';
  // everything lies along one slow flow across the strap, so that neighbouring rows and creases bend together
  const p1 = 6 * r(), p2 = 6 * r(), flow = (x, y) => Math.PI / 2 + 0.5 * Math.sin(0.31 * x + 1.3 * Math.sin(0.22 * y + p1)) + 0.32 * Math.sin(0.53 * y - 0.2 * x + p2) + 0.24 * Math.sin(1.1 * x + 0.7 * y + p1);
  const follow = (x, y, steps, d, loose) => { const P = [[x, y]]; let off = (r() - 0.5) * loose; for (let j = 0; j < steps; j++) { off += (r() - 0.5) * loose * 0.8; const a = flow(x, y) + off; x += Math.cos(a) * d; y += Math.sin(a) * d; P.push([x, y]); } return P; };
  const draw = (k, P, dx) => { k.beginPath(); P.forEach(([px, py], j) => (j ? k.lineTo(px + dx, py) : k.moveTo(px + dx, py))); k.stroke(); };
  // [R] deer hair grows in short rows across the strap, 2 to 3 mm wide and about 1.4 apart, each overlapping the next like
  // scales: a dark smudge, the pores standing in it as small slits along the strap, and a pale fold along its upper edge
  const rowsX = 1.45 / fine, rowsY = 2.5 / fine;
  const pore = (x, y, q, a) => {
    c.fillStyle = ink('27,18,17', 0.45 + 0.45 * r()); c.beginPath(); c.ellipse(x, y, q * 2, q, a, 0, 7); c.fill();
    b.fillStyle = ink('0,0,0', 0.7); b.beginPath(); b.ellipse(x, y, q * 2.2, q * 1.3, a, 0, 7); b.fill();
  };
  for (let u = -1; u * rowsX < len + 2; u++) for (let v = -1; v * rowsY < wide + 2; v++) {
    const x = (u + 0.8 * r()) * rowsX, y = (v + (u % 2 ? 0.5 : 0) + 0.7 * (r() - 0.5)) * rowsY, a = 0.5 * (flow(x, y) - Math.PI / 2) + 0.3 * (r() - 0.5), half = (0.6 + 0.9 * r()) / fine, bow = (0.05 + 0.35 * r()) / fine;
    const on = (t, up) => { const q = t * half, h = up + bow * (1 - t * t); return [x + h * Math.cos(a) - q * Math.sin(a), y + h * Math.sin(a) + q * Math.cos(a)]; };
    // the smudge: a run of soft spots, darkest along the row
    for (let k = 0; k < 16; k++) {
      const [px, py] = on(2.2 * r() - 1.1, 0.7 * (r() - 0.65) / fine), R = (0.12 + 0.42 * r()) / fine, g = c.createRadialGradient(px, py, 0, px, py, R), d = 0.1 + 0.17 * r();
      g.addColorStop(0, ink('46,30,28', d)); g.addColorStop(0.6, ink('46,30,28', d * 0.7)); g.addColorStop(1, ink('46,30,28', 0)); c.fillStyle = g; c.fillRect(px - R, py - R, 2 * R, 2 * R);
      b.fillStyle = ink('80,80,80', 0.12); b.beginPath(); b.arc(px, py, R * 0.8, 0, 7); b.fill();
    }
    for (let k = 9 + Math.floor(12 * r()); k > 0; k--) pore(...on(2 * r() - 1, (r() - 0.5) * 0.42 / fine), (0.02 + 0.026 * r()) / Math.sqrt(fine), a + (r() - 0.5) * 0.5);
    // the fold over it, several strokes that part and meet
    for (let k = 0; k < 8; k++) {
      const t0 = -1.3 + 2 * r(), P = [], up = (0.32 + 0.42 * r()) / fine, al = 0.1 + 0.3 * r() * r() + 0.08 * r(), w = 0.025 + 0.06 * r() * r();
      for (let m = 0; m < 6; m++) { const [px, py] = on(t0 + m * 0.15, up + (r() - 0.5) * 0.24 / fine); P.push([px, py]); }
      c.lineWidth = w; c.strokeStyle = ink('198,128,84', al); draw(c, P, 0); b.lineWidth = w * 1.5; b.strokeStyle = ink('186,186,186', al); draw(b, P, 0);
    }
  }
  // a mottle finer than all that
  for (let i = 0; i < n(26); i++) { const x = r() * len, y = r() * wide, d = r() < 0.55; c.fillStyle = ink(d ? '48,30,26' : '190,132,94', 0.05 + 0.13 * r()); c.beginPath(); c.ellipse(x, y, 0.05 + 0.12 * r(), 0.03 + 0.05 * r(), 6 * r(), 0, 7); c.fill(); b.fillStyle = ink(d ? '70,70,70' : '180,180,180', 0.12); b.beginPath(); b.arc(x, y, 0.05 + 0.06 * r(), 0, 7); b.fill(); }
  // loose pores, some of them large
  for (let i = 0; i < n(1.6 * fine); i++) { const x = r() * len, y = r() * wide; pore(x, y, (0.022 + 0.05 * r() * r()) / Math.sqrt(fine), flow(x, y) - Math.PI / 2 + (r() - 0.5) * 0.7); }
  // the net of finer creases: kinked, pale with a dark side; half run along the strap, longer and finer
  for (let i = 0; i < n(6.5 * fine); i++) {
    const along = r() < 0.55, x0 = r() * len, y0 = r() * wide, al = 0.1 + 0.28 * r() * r() + 0.06 * r(), w = 0.02 + 0.035 * r();
    let P = follow(x0, y0, along ? 4 + Math.floor(r() * 9) : 2 + Math.floor(r() * 5), 0.13 + 0.09 * r(), along ? 1.1 : 1.9);
    if (along) P = P.map(([x, y]) => [x0 + (y - y0), y0 - (x - x0)]);
    const [dx, dy] = along ? [0, 0.04] : [0.045, 0], shift = (Q) => Q.map(([x, y]) => [x + dx, y + dy]);
    c.lineWidth = w; c.strokeStyle = ink('44,28,24', al * 0.8); draw(c, shift(P), 0); c.strokeStyle = ink('206,146,104', al); draw(c, P, 0);
    b.lineWidth = w * 1.8; b.strokeStyle = ink('172,172,172', al); draw(b, P, 0); b.strokeStyle = ink('80,80,80', al * 0.8); draw(b, shift(P), 0);
  }
}

/** What is pressed into the leather: dark on the floor, with the edge that catches the light. path(k) draws it. */
function press(c, b, path) {
  c.save(); c.translate(0.07, 0.05); c.fillStyle = c.strokeStyle = 'rgba(206,154,104,0.55)'; path(c); c.restore();
  c.fillStyle = c.strokeStyle = 'rgba(38,23,16,0.72)'; path(c);
  b.fillStyle = b.strokeStyle = 'rgba(20,20,20,0.95)'; path(b);
}
// The stag beetle, traced on the maker's picture of the back [R]: points in sixtieths of a mm, x from its own middle line
// (+ away from the crown's side), y along the strap, 11 mm from the spring bar at 0. Strokes: [width, points].
const BEETLE = {
  lines: [
    [16, [-118, 195], [-145, 235], [-180, 268]], [34, [-176, 285], [-178, 335], [-150, 395], [-90, 432]], [13, [-180, 262], [-90, 262]],
    [16, [117, 200], [140, 238], [174, 268]], [34, [172, 285], [173, 335], [148, 395], [80, 432]], [13, [85, 258], [172, 262]],
    [8, [-30, 370], [-25, 400], [5, 432], [45, 388], [35, 367], [-30, 370]],
    [13, [-305, 375], [-250, 440], [-135, 440]], [13, [307, 370], [250, 440], [135, 440]],
    [19, [-320, 450], [-235, 545], [-195, 620], [-155, 662], [-45, 676]], [21, [380, 450], [265, 555], [215, 632], [185, 657], [115, 660]],
    [18, [-315, 980], [-295, 935], [-205, 830], [-160, 762]], [25, [340, 965], [285, 870], [225, 800], [170, 752]],
    [20, [-150, 1185], [-143, 1050], [-153, 905], [-70, 882]], [22, [198, 1185], [185, 1040], [188, 905], [95, 888]],
  ],
  bodies: [
    [[-135, 436], [135, 436], [140, 490], [110, 560], [45, 582], [-25, 577], [-95, 560], [-135, 500]],
    [[-95, 592], [120, 592], [120, 650], [95, 690], [35, 701], [-30, 690], [-85, 640]],
    [[-20, 708], [120, 700], [120, 736], [35, 744], [-30, 736]],
    [[-165, 746], [-65, 735], [-25, 756], [115, 756], [185, 740], [155, 790], [145, 850], [135, 900], [130, 960], [95, 1030], [15, 1056], [-55, 1030], [-105, 940], [-125, 850], [-135, 780]],
  ],
};
function beetle(k) {
  const p = ([x, y]) => [11 + y / 60, HALF - x / 60];      // canvas along the strap; the crown's side is world +x
  k.lineCap = k.lineJoin = 'round';
  for (const [w, ...P] of BEETLE.lines) { k.lineWidth = w / 60; k.beginPath(); P.forEach((q, i) => (i ? k.lineTo(...p(q)) : k.moveTo(...p(q)))); k.stroke(); }
  for (const P of BEETLE.bodies) { k.beginPath(); P.forEach((q, i) => (i ? k.lineTo(...p(q)) : k.moveTo(...p(q)))); k.closePath(); k.fill(); }
}
/** The two lines on the 12 o'clock piece: they read towards the case, the letters' tops away from the crown's side. */
function maker(k) {
  k.save(); k.translate(LEAD, HALF); k.rotate(Math.PI);
  k.textAlign = 'left'; k.textBaseline = 'alphabetic';
  const line = (str, from, to, mid, cap) => {   // s runs against the reading direction; mid: how far the line's middle lies from the strap's
    k.save(); k.font = `500 ${cap / 0.7}px Jost, sans-serif`; const w = k.measureText(str).width; k.translate(-from, mid + cap / 2); k.scale((from - to) / w, 1); k.fillText(str, 0, 0); k.restore();
  };
  line('CERVO VOLANTE', 35.4, 10.4, -1.85, 1.8); line('HIRSCHLEDER', 33.2, 12.8, 1.85, 1.8);
  k.restore();
}

function paint(S) {
  const make = (w, h, k) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(k, k); return { c, x }; };
  const C = make(W, H, PX), R = make(W / 2, H / 2, BPX), c = C.x, b = R.x;
  c.fillStyle = '#856454'; c.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  Object.entries(AREA).forEach(([name, a], i) => {
    const wide = 2 * (a.half || HALF), long = name.startsWith('long'), loop = !!a.half;
    for (const k of [c, b]) { k.save(); k.beginPath(); k.rect(a.x, a.y, a.len, wide); k.clip(); k.translate(a.x, a.y); }
    hide(c, b, a.len, wide, 4730 + 17 * i, loop ? 1.5 : 1);
    // the edges are burnished: darker over the last millimetre
    const end = long ? S.long.len : S.short.len, rim = (q) => (loop ? [[0, HALF * 0 + a.half + q * STRAP.loopW / 2], [a.len, a.half + q * STRAP.loopW / 2]] : span(-LEAD, end, 220).map(s => [s + LEAD, HALF + q * S.halfAt(Math.max(0, s), long)]));
    for (const q of [1, -1]) for (const [w, al] of [[2.2, 0.13], [1.4, 0.2], [0.8, 0.3], [0.35, 0.5]]) {
      c.strokeStyle = `rgba(44,28,21,${loop ? al * 0.7 : al})`; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); rim(q).forEach((p, j) => (j ? c.lineTo(...p) : c.moveTo(...p))); c.stroke();
    }
    if (name === 'shortIn') press(c, b, maker);
    if (name === 'longIn') press(c, b, (k) => { k.save(); k.translate(LEAD, 0); k.scale(1, 1); beetle(k); k.restore(); });
    if (name.endsWith('In')) {   // where the folded end stops: a fine line, a step down, and the end is a little paler
      c.fillStyle = 'rgba(190,136,88,0.2)'; c.fillRect(0, 0, LEAD + FOLD, wide);
      c.fillStyle = 'rgba(34,20,14,0.75)'; c.fillRect(LEAD + FOLD, 0, 0.1, wide);
      b.fillStyle = 'rgba(200,200,200,0.6)'; b.fillRect(0, 0, LEAD + FOLD, wide); b.fillStyle = 'rgba(10,10,10,0.9)'; b.fillRect(LEAD + FOLD, 0, 0.14, wide);
    }
    c.restore(); b.restore();
  });
  const map = new THREE.CanvasTexture(C.c), bump = new THREE.CanvasTexture(R.c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bump.anisotropy = 12;
  return { map, bump };
}

// ---------------------------------------------------------------------------------------------------------------------
// The two pieces
// ---------------------------------------------------------------------------------------------------------------------

/** gridGeo, wound to face along out(i, j) at its middle. */
function grid(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = Math.floor(ni / 2) * nj + Math.floor(nj / 2), N = g.attributes.normal, o = out(Math.floor(ni / 2), Math.floor(nj / 2));
  return N.getX(k) * o[0] + N.getY(k) * o[1] + N.getZ(k) * o[2] < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}

function piece(S, long) {
  const { o, at, frame, thick, top, lift, halfAt } = S, P = long ? S.long : S.short, r = o.thickBar / 2, hc = r - o.down;
  const st = [];   // stations: s, half width, inside and outside height
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * (1 - i / 8), v = r * Math.cos(a); st.push({ s: -r * Math.sin(a), h0: hc - v, h1: hc + v }); }
  const straight = long ? o.lenLong - o.tipLen : P.len;
  for (const s of span(0, straight, Math.round(straight / 0.8)).slice(1)) st.push({ s });
  if (long) for (let i = 1; i <= 26; i++) st.push({ s: straight + o.tipLen * (1 - (1 - i / 26) ** 1.9) });
  for (const q of st) { q.w = halfAt(Math.max(0, q.s), long); q.h0 ??= -o.down; q.h1 ??= top(q.s); }
  st.forEach((q, i) => {   // the outline's normal, seen from above
    const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)], ds = b.s - a.s, dw = b.w - a.w, l = Math.hypot(ds, dw) || 1;
    q.ns = -dw / l; q.nx = ds / l;
    if (long && i === st.length - 1) { q.ns = 1; q.nx = 0; }
    const room = Math.max(0.02, Math.min((q.h1 - q.h0) * 0.45, long && q.ns < 0.7 ? 9 : 9));
    q.e = Math.min(EDGE, room, long && i === st.length - 1 ? EDGE : Math.max(0.03, q.w * 0.9 / Math.max(0.05, q.nx))); q.f = Math.min(EDGE_IN, room);
  });
  const put = (s, x, h, t) => { const u = P.uOf(s), p = at(u, h + (long ? lift(u) : 0)); t[0] = x; t[1] = p[0]; t[2] = p[1]; };
  const nx = 12, m = 4, cols = m + nx + m;
  // the outside (d = 1) or the inside (-1) with its two rounded edges
  const sheet = (d, area) => {
    const spot = (i, j) => {
      const q = st[i], e = d > 0 ? q.e : q.f, H1 = d > 0 ? q.h1 : q.h0, rim = Math.max(0, q.w - q.nx * e);
      if (j >= m && j <= m + nx) return [q.s - q.ns * e, mix(rim, -rim, (j - m) / nx), H1];
      const k = j < m ? j : cols - j, a = Math.PI / 2 * k / m, off = e * (1 - Math.cos(a)), side = j < m ? 1 : -1;
      return [q.s - q.ns * off, side * Math.max(0, q.w - q.nx * off), H1 - d * e * (1 - Math.sin(a))];
    };
    return grid(st.length, cols + 1, (i, j, t) => { const [s, x, h] = spot(i, j); put(s, x, h, t); }, (i, j, t) => { const [s, x] = spot(i, j); uvOf(area, s, x, t); },
      (i) => { const f = frame(P.uOf(st[i].s)); return [0, d * f.ny, d * f.nz]; });
  };
  const walls = [1, -1].map(side => grid(st.length, 5, (i, j, t) => { const q = st[i], f = j / 4, h = mix(q.h0 + q.f, q.h1 - q.e, f); put(q.s, side * (q.w + (q.h1 - q.h0 > 1 ? 0.05 * Math.sin(Math.PI * f) : 0)), h, t); }, (i, j, t) => { t[0] = st[i].s / 9; t[1] = j / 9; }, () => [side, 0, 0]));
  // the short piece is cut square at the clasp
  if (!long) { const q = st[st.length - 1]; walls.push(grid(2, 5, (i, j, t) => put(q.s, i ? q.w : -q.w, mix(q.h0, q.h1, j / 4), t), (i, j, t) => { t[0] = i; t[1] = j / 9; }, () => { const f = frame(P.uOf(q.s)); return [0, f.ty, f.tz]; })); }
  return { outside: sheet(1, long ? AREA.longOut : AREA.shortOut), inside: sheet(-1, long ? AREA.longIn : AREA.shortIn), walls };
}

/** One leather loop: a band round both layers, its joint hidden underneath. */
function loopBand(S, L, area) {
  const r = 0.9, t = L.t, X = L.x, P = [];
  const corner = (cx, ch, a0) => { for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; P.push([cx, ch, Math.cos(a), Math.sin(a)]); } };
  corner(X - r, L.h1 - r, 0); corner(-X + r, L.h1 - r, 90); corner(-X + r, L.h0 + r, 180); corner(X - r, L.h0 + r, 270);
  const Q = [...P, P[0]], arc = [0], e = 0.3, hw = L.w / 2;
  for (let i = 1; i < Q.length; i++) arc.push(arc[i - 1] + Math.hypot(Q[i][0] + (r + t) * Q[i][2] - Q[i - 1][0] - (r + t) * Q[i - 1][2], Q[i][1] + (r + t) * Q[i][3] - Q[i - 1][1] - (r + t) * Q[i - 1][3]));
  const spot = (i, d, v, out) => { const [cx, ch, c, s] = Q[i], p = S.at(L.u + v, ch + (r + d) * s); out[0] = cx + (r + d) * c; out[1] = p[0]; out[2] = p[1]; };
  const face = [[-hw, t - e], [-hw + e * 0.3, t - e * 0.3], [-hw + e, t], [-hw / 3, t], [hw / 3, t], [hw - e, t], [hw - e * 0.3, t - e * 0.3], [hw, t - e]];
  const outward = (i) => { const f = S.frame(L.u), [, , c, s] = Q[i]; return [c, s * f.ny, s * f.nz]; };
  const outside = grid(Q.length, face.length, (i, j, o) => spot(i, face[j][1], face[j][0], o), (i, j, o) => uvOf(area, arc[i], face[j][0], o), outward);
  const sides = [-1, 1].map(q => grid(Q.length, 3, (i, j, o) => spot(i, mix(0, t - e, j / 2), q * hw, o), (i, j, o) => { o[0] = arc[i] / 9; o[1] = j / 9; }, () => { const f = S.frame(L.u); return [0, q * f.ty, q * f.tz]; }));
  sides.push(grid(Q.length, 2, (i, j, o) => spot(i, 0, (j ? 1 : -1) * hw, o), (i, j, o) => { o[0] = arc[i] / 9; o[1] = j; }, (i) => outward(i).map(v => -v)));
  return { outside, walls: sides };
}

/** The cream V stitch near the tip: two lengths of twisted cord that meet towards the tip and go down through the leather. */
function stitch(S) {
  const sTip = S.o.lenLong, list = [], u = (s) => 2 * S.half - s;
  const legs = [[[-1.95, sTip - S.o.stitchAt - 1.3], [-0.12, sTip - S.o.stitchAt + 1.55]], [[1.95, sTip - S.o.stitchAt - 1.3], [0.12, sTip - S.o.stitchAt + 1.55]]];
  for (const [[x0, s0], [x1, s1]] of legs) for (let k = 0; k < 3; k++) {
    const n = 40, m = 8, l = Math.hypot(x1 - x0, s1 - s0), pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = 2 * Math.PI * (t * 1.6 + k / 3), dip = Math.max(0, 1 - Math.min(t, 1 - t) / 0.16), s = mix(s0, s1, t), x = mix(x0, x1, t);
      const across = 0.2 * Math.cos(a), h = S.top(s) + S.lift(u(s)) + 0.24 + 0.17 * Math.sin(a) - 0.85 * dip * dip, sx = -(s1 - s0) / l, ss = (x1 - x0) / l;
      const p = S.at(u(s + across * ss), h); pts.push(new THREE.Vector3(x + across * sx, p[0], p[1]));
    }
    list.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.21, m));
  }
  return merge(list);
}

/** The quick-release: a slot in the folded end with the pin's knob standing in it, nearer one lug [R]. */
function release(S, long) {
  const steel = [], dark = [], q = long ? -1 : 1, P = long ? S.long : S.short, s0 = 0.75, f = S.frame(P.uOf(s0)), h = -S.o.down;
  const at = (x, s, d) => { const p = S.at(P.uOf(s), h + d); return [q * x, p[0], p[1]]; };
  // the slot: 3.4 long, its floor dark; x from 3.6 to the knob
  const R = 0.62, out = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; out.push([7.2 + R * Math.cos(a), s0 + R * Math.sin(a)]); } for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + Math.PI * i / 12; out.push([4.2 + R * Math.cos(a), s0 + R * Math.sin(a)]); }
  dark.push(surf(2, out.length + 1, (i, j) => { const p = i ? out[j % out.length] : [5.7, s0]; return [...at(p[0], p[1], -0.03), 0, -f.ny, -f.nz, 0, 0, 1]; }));
  const ball = new THREE.SphereGeometry(0.62, 20, 14).translate(...at(7.1, s0, -0.42)), bar = new THREE.CylinderGeometry(0.2, 0.2, 2.6, 12).rotateZ(Math.PI / 2).translate(...at(5.6, s0, -0.12));
  for (const g of [ball, bar]) { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.9), 3)); steel.push(g); }
  return { steel, dark };
}

export async function buildStrap({ F, report }) {
  const { solved: S, failures, summary } = checkStrap();
  if (report) { report.strap = summary; (report.warnings ||= []).push(...failures.map(f => `strap: ${f}`)); }
  const { map, bump } = paint(S), group = new THREE.Group();
  const leather = F.leather.clone(); leather.color.set(0xffffff); leather.map = map; leather.bumpMap = bump; leather.bumpScale = 1.6;
  const a = piece(S, false), b = piece(S, true), l = S.loops.map((k, i) => loopBand(S, k, AREA[`loop${i}`]));
  const r = [release(S, false), release(S, true)];
  const add = (name, geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = shadow; group.add(m); };
  add('strap-short', merge([a.outside, a.inside]), leather);
  add('strap-long', merge([b.outside, b.inside]), leather);
  add('strap-loops', merge(l.map(k => k.outside)), leather);
  add('strap-edges', merge([...a.walls, ...b.walls, ...l.flatMap(k => k.walls)]), F.leatherEdge);
  add('strap-stitch', stitch(S), F.thread);
  add('strap-release', merge(r.flatMap(k => k.steel)), F.small);
  add('strap-slots', merge(r.flatMap(k => k.dark)), F.dark, false);
  for (const q of [1, -1]) { const g = new THREE.CylinderGeometry(D.barR, D.barR, D.lugGap + 1, 16).rotateZ(Math.PI / 2).translate(0, q * D.barY, D.barZ); add(`strap-bar-${q}`, g, F.dark, false); }
  return { group };
}
