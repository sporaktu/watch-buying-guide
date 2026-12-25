// The end link of the Santos bracelet, which lies between the lugs: the bar with its two screws, whose far end is round about the first pin, the
// plate under it that carries the bar which lets go of the band (the gray bar itself is back.js's), and the dark behind it.
import makeLink from './link.js';

const DEG = Math.PI / 180;

export default function (size) {
  const { D } = size, link = size.part(makeLink), { S } = link, k = (S.up + S.down) / 2.95, bezelY = D.bezel.at(-1)[1];
  // NOT IN DIMS, all of these
  const HEAD = size.own('bracelet', 'endHeading', -34) * DEG;      // [E] its slope: its face lies just under the lugs' top (size.satinTop)
  const SCREW = size.own('bracelet', 'endScrew', 2.05);            // [R] its screws are nearer to the joint than those of the links
  const FACE = size.own('bracelet', 'endFace', 24);                // [E] radius of its outer face
  // [R] the plate under it: from the body's end (case.js), its slot for the gray bar (back.js) and the hook that runs into the lug (case.js: SLOT)
  const PLATE = { y0: bezelY - 0.16, y: 1.9 * D.lugX + 0.08, barX: 7.9, barR: 0.96, hookX: 1.16 * D.lugX, hookR: 0.8 };

  /** Its profile and place: the lower corner of its chamfer just at the bezel's edge. */
  function lay(L) {
    const [py, pz] = L.pins[0], c = Math.cos(HEAD), s = Math.sin(HEAD); let P = 5, o;
    for (let i = 0; i < 6; i++) {
      o = link.profile({ P, from: null, face: link.faceOf(FACE, P / 2 + 0.3, S.up), screwEnd: SCREW, foot: 1.05 * k, turnOut: L.heading[0] - HEAD });
      const z0 = o.runs.find((r) => r.name === 'hollow').pts[0][1]; P = (py - z0 * s - bezelY - 0.03) / c;
    }
    return { k: -1, o, heading: HEAD, at: [py - P * c, pz - P * s] };
  }

  /** The plate on its underside, level with the lugs, and the dark filler behind; into the bags, which this turns to the watch's own axes. strap: leather fills the gap beside the lugs itself. */
  function under(B, q, mirror, strap = false) {
    const all = Object.values(B), X = D.bandW / 2 - 0.02, nx = S.pocketX, { y0, y: yc, barX, barR, hookX, hookR } = PLATE;
    const top = q.at[1] + q.o.P * Math.sin(q.heading), py = q.at[0] + q.o.P * Math.cos(q.heading), y1 = py - 0.35 * k - (strap ? 0.12 : 0);      // on a strap it ends within the lugs: so it stays with the case where the page bends the strap
    // level with the lugs' underside, sloping as that does at the bar
    const h = Math.atan((size.under(yc + 0.7) - size.under(yc - 0.7)) / 1.4), z0 = size.under(yc) + 0.06 - (yc - y0) * Math.tan(h), l = (y1 - y0) / Math.cos(h), c = (yc - y0) / Math.cos(h);
    for (const b of all) b.at(h, y0, z0, { mirror });
    // each side a plate of its own; the middle is open, for the first link's tongue and the bar's wide middle
    const bow = (x, r, from, way, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = from + way * 180 * i / n; return [x - r + r * Math.cos(t * DEG), c + r * Math.sin(t * DEG)]; });
    const half = [[nx, 0], [X, 0], ...bow(hookX, hookR, -90, 1).flatMap((p, i) => (i ? [p] : [[X, c - hookR], p])), [X, c + hookR], [X, l], [nx, l], [nx, c + barR], ...bow(barX, barR, 90, -1), [nx, c - barR]];
    for (const s of [1, -1]) {
      const deep = 0.85, b = 0.06, n = half.length, out = half.map((p, i) => { const a = half[(i + n - 1) % n], d = half[(i + 1) % n], u = [p[1] - a[1], a[0] - p[0]], v = [d[1] - p[1], p[0] - d[0]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], g = Math.max(1, (m[0] ** 2 + m[1] ** 2) / 2); return [m[0] / g, m[1] / g]; });
      const ease = half.map((p, i) => [p[0] - out[i][0] * b, p[1] === l ? l : p[1] - out[i][1] * b]);
      B.satin.face(ease, (x, y) => [s * x, y, 0], [0, 0, -1]);
      B.satin.face(half, (x, y) => [s * x, y, deep], [0, 0, 1], { grey: 0.2 });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, A = half[i], C = half[j], a = ease[i], d = ease[j], L = Math.hypot(C[0] - A[0], C[1] - A[1]), N = [s * (C[1] - A[1]) / L, -(C[0] - A[0]) / L];
        if (A[1] === l && C[1] === l) continue;      // there it goes on round the knuckle
        B.polished.sheet([[a, d, 0], [A, C, b]].map(([p, r, z]) => [p, r].map((w) => B.polished.v([s * w[0], w[1], z], [N[0], N[1], -1], 0.9))));
        B.satin.sheet([[b, 0.6], [deep, 0.2]].map(([z, g]) => [A, C].map((w) => B.satin.v([s * w[0], w[1], z], [...N, 0], g, [w[0] + w[1], z]))));
      }
    }
    // closed above too: in the open hand one looks in from there
    const wide = X - 0.05; for (const [z, n] of [[0.84, -1], [0.86, 1]]) B.dark.face([[-wide, 0.02], [wide, 0.02], [wide, l], [-wide, l]], (x, y) => [x, y, z], [0, 0, n]);
    // round the edge up to the round end about the pin
    const e = 0.9 * k, rows = Array.from({ length: 9 }, (_, i) => { const t = 90 * DEG * i / 8; return [l + e * Math.sin(t), e * (1 - Math.cos(t)), Math.sin(t), -Math.cos(t)]; }); rows.push([l + e, e + 0.8, 1, 0]);
    for (const s of [1, -1]) {
      B.satin.sheet(rows.map((p, i) => [nx, X].map((x) => B.satin.v([s * x, p[0], p[1]], [0, p[2], p[3]], i > 8 ? 0.3 : 1, [p[0] + p[1], x]))));
      for (const [x, n] of [[X, s], [nx, -s]]) B.satin.face([...rows, [l, e + 0.8]].map((p) => [p[0], p[1]]), (y, z) => [s * x, y, z], [n, 0, 0], { grey: 0.6 });
      B.satin.face([[nx, l], [X, l], [X, l + e], [nx, l + e]], (x, y) => [s * x, y, e + 0.8], [0, 0, 1], { grey: 0.3 });
      B.satin.face([[nx, 0.85], [X, 0.85], [X, e + 0.8], [nx, e + 0.8]], (x, z) => [s * x, l, z], [0, -1, 0], { grey: 0.3 });
    }
    // dark behind the end link, under the bezel's edge, and in the hairlines beside it
    for (const b2 of all) b2.at(0, 0, 0, { mirror });
    const box = (x0, x1, a0, a1, c0, c1) => { for (const [i, u, v] of [[0, 1, 2], [1, 0, 2], [2, 0, 1]]) for (const s of [0, 1]) { const lo = [x0, a0, c0], hi = [x1, a1, c1], n = [0, 0, 0]; n[i] = s ? 1 : -1; B.dark.face([[lo[u], lo[v]], [hi[u], lo[v]], [hi[u], hi[v]], [lo[u], hi[v]]], (p, w) => { const t = []; t[i] = s ? hi[i] : lo[i]; t[u] = p; t[v] = w; return t; }, n); } };
    const LX = D.lugX + 0.04, corner = q.o.runs.find((r2) => r2.name === 'hollow').pts[0], zc = q.at[1] + corner[1] * Math.cos(q.heading);
    box(-LX, LX, bezelY - 0.22, bezelY + 0.12, z0 + 0.4, zc - 0.25);
    if (!strap) for (const s of [1, -1]) {      // sloping with the link's face, short of the lugs' lower edge
      const a = s * (X - 0.2), b2 = s * LX, y2 = py - 0.3, z = (y, d) => top + (py - y) * Math.tan(-HEAD) + d;
      for (const [d, n] of [[0.7, 1], [0.2, -1]]) B.dark.face([[a, bezelY], [b2, bezelY], [b2, y2], [a, y2]], (x, y) => [x, y, z(y, d)], [0, 0, n]);
      for (const [x, n] of [[a, -s], [b2, s]]) B.dark.face([[bezelY, 0.2], [y2, 0.2], [y2, 0.7], [bezelY, 0.7]], (y, d) => [x, y, z(y, d)], [n, 0, 0]);
      B.dark.face([[a, 0.2], [b2, 0.2], [b2, 0.7], [a, 0.7]], (x, d) => [x, y2, z(y2, d)], [0, 1, 0]);
    }
  }
  return { lay, under };
}
