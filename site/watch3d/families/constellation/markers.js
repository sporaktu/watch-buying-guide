// What is applied on the dial: the omega, the star, and the hour markers, which are batons or round diamonds in gold holders. Each is a
// part of its own, so a version changes its markers and the dial under them stays. Read off the maker's close-ups of 131.10.28.60.02.002
// (pictures 2 and 3) and 131.10.28.60.60.001 (pictures 2 and 3) and the fronts of all three sizes [R]; heights are [E].
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, bevelPlate, merge, xform } from '../../kit/geo.js';
import { brilliant, gemMaterial, relief } from '../../kit/gems.js';
import { OMEGA, STAR, scaled } from './letters.js';

export default (size) => {
  const { D, own } = size;
  const BATON = own('markers', 'BATON', { out: 0.34, in: 0.168 });                   // [R] half widths at the outer and the inner end
  const LOGO = own('markers', 'LOGO', { y: 4.46, high: 1.4, wide: 1.68, diamond: { y: 4.82 } });          // [R] the omega's feet, its height and width
  const SIGN = own('markers', 'SIGN', { y: -5.02, r: 0.685 });                        // [R] the star's middle and points
  const GEM = own('markers', 'GEM', { r: 8.58, holder: 0.77, stone: 0.6 });        // [R] middle of a holder, its radius, the stone's

  const soup = (P, N = null) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
    if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();
    return g;
  };
  const plain = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(n)) h.deleteAttribute(n); return h; };

  /** One baton at 12, foot on z 0: a wedge whose flat top starts as a point near the outer end and widens to the whole inner end. */
  function baton() {
    const y1 = D.markerR1, y0 = D.markerR0, long = y1 - y0, H = D.markerH, foot = 0.4 * H, low = 0.62 * H;
    const peak = [0, y1 - 0.125 * long, H], full = y0 + 0.24 * long, wide = (y) => BATON.in + (BATON.out - BATON.in) * (y - y0) / long, P = [];
    const tri = (...t) => { for (const v of t) P.push(...v); }, quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const high = (y) => low + (H - low) * (y - y0) / (peak[1] - y0);
    // the edge between flat top and side: a hair bowed, from the peak to the full width
    const edge = Array.from({ length: 7 }, (_, i) => { const t = i / 6, y = peak[1] + (full - peak[1]) * t; return [wide(full) * (0.86 * t + 0.14 * t * t), y, high(y)]; });
    for (const s of [1, -1]) {
      const f = ([x, y, z]) => [s * x, y, z], t3 = (a, b, c) => (s > 0 ? tri(f(a), f(b), f(c)) : tri(f(c), f(b), f(a))), t4 = (a, b, c, d) => { t3(a, b, c); t3(a, c, d); };
      const B0 = [BATON.in, y0, foot], B1 = [BATON.out, y1, foot], E0 = [BATON.in - 0.015, y0 + 0.015, low];
      t4([BATON.in, y0, 0], [BATON.out, y1, 0], B1, B0);                                                           // the side wall
      t3(B0, [wide(full), full, foot + 0.015], [wide(full) - 0.012, full, high(full)]); t3(B0, [wide(full) - 0.012, full, high(full)], E0);
      // the side facet, from the wall's edge up to the bowed line
      for (let i = 1; i < edge.length; i++) { const y = (q) => [wide(q), q, foot], a = edge[i - 1], b = edge[i], at = (k) => y(y1 + (full - y1) * k / 6); t4(at(i), at(i - 1), a, b); }
      for (let i = 1; i < edge.length; i++) t3([0, edge[i - 1][1], high(edge[i - 1][1])], [0, edge[i][1], high(edge[i][1])], edge[i - 1]), t3([0, edge[i][1], high(edge[i][1])], edge[i], edge[i - 1]);
      t4([0, full, high(full)], [0, y0 + 0.015, low], E0, [wide(full), full, high(full)]);                         // the flat top's inner part
      t3(B1, [0, y1, foot], [0, y1 - 0.02, foot + 0.03]); t3(B1, [0, y1 - 0.02, foot + 0.03], peak);               // the end facet
      t4([BATON.out, y1, 0], [0, y1, 0], [0, y1, foot], B1);                                                       // the end wall
      t4([0, y0, 0], [BATON.in, y0, 0], B0, [0, y0, foot]); t4([0, y0, foot], B0, E0, [0, y0 + 0.015, low]);       // the inner end
    }
    return soup(P);
  }

  function star() {
    const n = STAR.length, P = [], pts = STAR.map(([x, y]) => [x * SIGN.r, y * SIGN.r]), z = 0.05, top = [0, 0, 0.25];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; P.push(...a, 0, ...b, 0, ...b, z, ...a, 0, ...b, z, ...a, z, ...a, z, ...b, z, ...top); }
    return soup(P).translate(0, SIGN.y, 0);
  }

  // The holder is a round collar rubbed over the stone's edge. In the pictures its polished top breaks into bright and black patches with
  // sharp ends; the patches here are cut into it, each leaning its own way [E].
  const PATCH = [34, 22, 50, 16, 41, 27, 36, 20, 47, 30, 37], LEAN = [1, -1, 0.7, -0.8, 1.1, -0.6, 0.9, -1.1, 0.6, -0.9, 0.8];
  function holder(turn) {
    const { holder: R, stone: r } = GEM, P = [], N = [], rows = [[R, 0], [R, 0.16], [R - 0.02, 0.215], [R - 0.055, 0.24], [r + 0.03, 0.27], [r - 0.012, 0.225]];
    const add = (a0, a1, lean) => {
      const steps = Math.max(2, Math.round((a1 - a0) / 6));
      for (let j = 1; j < rows.length; j++) {
        const [r0, z0] = rows[j - 1], [r1, z1] = rows[j], nr = z1 - z0, nz = r0 - r1, l = Math.hypot(nr, nz), flat = Math.atan2(nr, nz);
        const tilt = flat + (j >= 4 ? lean * 0.35 : 0), round = j < 4 ? [j === 1 ? Math.PI / 2 : flat + 0.3, j === 1 ? Math.PI / 2 : flat - 0.3] : [tilt, tilt];
        if (l < 1e-9) continue;
        for (let i = 0; i < steps; i++) {
          const a = (a0 + (a1 - a0) * i / steps) * DEG, b = (a0 + (a1 - a0) * (i + 1) / steps) * DEG;
          const at = (q, z, w) => [q * Math.cos(w), q * Math.sin(w), z], no = (t, w) => [Math.sin(t) * Math.cos(w), Math.sin(t) * Math.sin(w), Math.cos(t)];
          const A = at(r0, z0, a), B = at(r0, z0, b), C = at(r1, z1, b), E = at(r1, z1, a), nA = no(round[0], a), nB = no(round[0], b), nC = no(round[1], b), nE = no(round[1], a);
          P.push(...A, ...B, ...C, ...A, ...C, ...E); N.push(...nA, ...nB, ...nC, ...nA, ...nC, ...nE);
        }
      }
    };
    let at = turn; PATCH.forEach((w, i) => { add(at, at + w, LEAN[i]); at += w; });
    return soup(P, N);
  }

  const put = (g, h, r = 0, z = D.dialZ) => { const a = h * 30 * DEG; return xform(g, { rz: -a, t: [r * Math.sin(a), r * Math.cos(a), z] }); };

  // [R, by eye] what the small gold faces mirror. The batons' flat tops are near white; every face that slopes is dark, the ones that look to
  // the upper left less so. The omega stands flat and is a middle grey, or full gold, a little lighter towards 12.
  const TRIM_ROOM = `float s = dot( d.xy, vec2( - 0.45, 0.8 ) );
return mix( mix( 0.1, 0.62, smoothstep( - 0.35, 0.85, s ) ), 1.05, smoothstep( 0.66, 0.93, d.z ) );`;
  const LOGO_ROOM = `return mix( 0.2, 0.66 + 0.5 * d.y, smoothstep( 0.4, 0.9, d.z ) );`;
  // the star's ten faces: light and dark by turns, whichever way they look
  const STAR_ROOM = `return mix( 0.08, 1.1, smoothstep( - 0.35, 0.45, dot( d.xy, vec2( - 0.75, 0.55 ) ) ) );`;
  // [R] the stones of 131.10.28.60.60.001 close up: mostly white, with grey facets and a few black ones
  const GEM_ROOM = `float a = sin( 11.0 * d.x + 3.0 * d.y + 0.4 ) + sin( 9.0 * d.y - 4.0 * d.x + 1.3 ) + 0.6 * sin( 17.0 * d.x - 13.0 * d.y );
return mix( 0.07, 1.45, smoothstep( - 2.1, 0.0, a ) );`;

  function buildMarkers({ M, face, model }) {
    const group = new THREE.Group(); group.name = 'markers';
    const f = face(model), made = [], hours = Array.from({ length: 12 }, (_, h) => h).filter((h) => !(D.dateY && h === 6));
    const cutTo = (room, name) => { const m = relief(f.gold.facet, { room, share: 0.8, name: `constellation ${name}` }); made.push(m); return m; };
    const add = (g, m, name) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); };
    const logo = f.markers === 'diamond' ? { ...LOGO, ...LOGO.diamond } : LOGO;      // the diamond dials carry it a little higher [R]
    const omega = bevelPlate(scaled(OMEGA, logo.high, 0, logo.y, logo.wide / 1.15).outline, 0, 0.2, 0.028).translate(0, 0, D.dialZ);
    add(plain(omega), cutTo(LOGO_ROOM, 'logo'), 'omega'); add(plain(star().translate(0, 0, D.dialZ)), cutTo(STAR_ROOM, 'star'), 'star');
    const applied = [];
    if (f.markers === 'diamond') {
      applied.push(...hours.map((h) => put(holder(h * 71), h, GEM.r)));
      const white = gemMaterial(M, { room: GEM_ROOM, share: 0.8, name: 'constellation stone', strength: 4 }); made.push(white);
      // no two stones lie quite alike: each is turned its own way and leans up to 3 degrees
      const stones = hours.map((h) => put(xform(xform(brilliant(GEM.stone, 11 + 173 * h), { rz: (h * 47 % 45) * DEG }), { rx: 3 * Math.sin(h * 2.4) * DEG, ry: 3 * Math.cos(h * 4.1) * DEG, t: [0, 0, 0.2] }), h, GEM.r));
      add(merge(stones.map(plain)), white, 'marker stones');
    } else applied.push(...hours.map((h) => put(baton(), h)));
    add(merge(applied.map(plain)), cutTo(TRIM_ROOM, 'trim'), f.markers === 'diamond' ? 'diamond holders' : 'batons');
    return { group, dispose() { for (const m of made) m.dispose(); } };
  }
  return { buildMarkers };
};
