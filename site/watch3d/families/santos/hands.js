// The hands, in their four sorts (faces.js, `hands`): heat-blued steel, polished steel, steel filled with lume, and black filled with lume
// under a steel seconds hand. Hour and minute hand are swords: one outer outline and, inside it, an inner one that stands higher, joined by
// flat facets that fall away to both sides. On the plain hands the inner outline is the narrow ridge down the middle; on the lume hands it
// is the window, which holds the lume a little below its edge. Each hand is a child of the group 'hands' and carries its own hub.
import * as THREE from '../../vendor/three.module.js';
import { faceOf, polish } from './faces.js';

const TAU = Math.PI * 2;
const BLUE = 0x093b80;                              // [R] reads (0, 60, 130) in the light, almost black in the shade
const LUME = { color: '#5dffa0', strength: 0.75 };  // [E] green: no picture of it glowing was found
const LUME_DAY = 0xf4f5f1;                          // [R] white
const BEAT = 8;                                     // [E] steps a second: 28,800 an hour, the usual rate of the 1847 MC, not on the maker's page

/** Gathers triangles with their normals and a gray tone, each turned to face the way its normal points. */
export function mesher() {
  const P = [], N = [], C = [];
  const tri = (a, b, c, na, nb = na, nc = na, tone = 1) => {
    const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...f);
    if (l < 1e-9) return;
    const n = na ? [na, nb, nc] : [f, f, f].map((q) => q.map((v) => v / l));
    const back = na && f[0] * (na[0] + nb[0] + nc[0]) + f[1] * (na[1] + nb[1] + nc[1]) + f[2] * (na[2] + nb[2] + nc[2]) < 0;
    for (const [p, q] of back ? [[a, n[0]], [c, n[2]], [b, n[1]]] : [[a, n[0]], [b, n[1]], [c, n[2]]]) { P.push(...p); N.push(...q); C.push(tone, tone, tone); }
  };
  /** A flat facet, points counterclockwise seen from its outer side. */
  const flat = (p, tone = 1) => { for (let i = 2; i < p.length; i++) tri(p[0], p[i - 1], p[i], null, null, null, tone); };
  /** A turned body: profile [[r, z], ...] from the outside bottom over the top to the middle; every segment is a cone of its own. */
  const turn = (profile, tones = [], segs = 72) => {
    for (let i = 1; i < profile.length; i++) {
      const [r0, z0] = profile[i - 1], [r1, z1] = profile[i], l = Math.hypot(r1 - r0, z1 - z0), nr = (z1 - z0) / l, nz = (r0 - r1) / l, t = tones[i - 1] ?? 1;
      for (let j = 0; j < segs; j++) {
        const a = j / segs * TAU, b = (j + 1) / segs * TAU, at = (r, z, q) => [r * Math.cos(q), r * Math.sin(q), z], n = (q) => [nr * Math.cos(q), nr * Math.sin(q), nz];
        if (r0 > 0) tri(at(r0, z0, a), at(r0, z0, b), at(r1, z1, b), n(a), n(b), n(b), t);
        if (r1 > 0) tri(at(r0, z0, a), at(r1, z1, b), at(r1, z1, a), n(a), n(b), n(a), t);
      }
    }
  };
  return { tri, flat, turn, get count() { return P.length / 9; }, geometry() {
    const g = new THREE.BufferGeometry(), uv = new Float32Array(P.length / 3 * 2);
    for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = P[i * 3]; uv[i * 2 + 1] = P[i * 3 + 1]; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  } };
}

export default function (size) {
  const { D } = size;
  // NOT IN DIMS: [R] all of these, read off the upright cut-outs of WSSA0018, W2SA0030, WSSA0062 and WSSA0096 (medium: WSSA0029, WSSA0061).
  // out: [half width at the hub, its distance, half width at the shoulder, its distance, distance of the tip]; win: the same of the window.
  // The lume hands are much wider than the plain ones, and their minute hand is shorter than the blue one; so is the gray dial's steel one.
  const SHAPES = size.own('hands', 'SHAPES', {
    hour: { out: [0.26, 1.0, 0.45, 7.05, D.hourLen] }, minute: { out: [0.25, 0.7, 0.34, 10.8, D.minuteLen] },
    hourSteel: { out: [0.25, 1.0, 0.42, 7.0, D.hourLen] }, minuteSteel: { out: [0.23, 0.7, 0.335, 10.0, 10.55] },
    hourLume: { out: [0.53, 0.95, 0.8, 6.45, 7.68], win: [0.18, 1.4, 0.44, 6.45, 7.1] },
    minuteLume: { out: [0.42, 0.7, 0.69, 9.72, 10.95], win: [0.12, 1.3, 0.38, 9.72, 10.35] },
    // the seconds hand: its length, half widths at the tip and at the hub; its counterweight's at the hub and at its flat end, and where that is.
    // The steel one, on every dial but the white, is shorter and has a longer, narrower counterweight
    secondsSteel: { len: 11.0, tip: 0.09, root: 0.13, tail0: 0.19, tail1: 0.275, tailY: -4.65 },
    seconds: { len: D.secondsLen, tip: 0.09, root: 0.11, tail0: 0.18, tail1: 0.38, tailY: -4.15 },
  });
  const HUB = { hour: 1.12, rim: 0.8, minute: 0.8, minuteRim: 0.62, seconds: 0.55, pin: 0.26 };   // NOT IN DIMS: [R] radii, the same on both sizes
  const LOW = 0.045;                    // [E] how high a hand's outer edge stands, of D.handT at the ridge
  const RIDGE = 0.028, DARK = 0.3;      // [R] half the width of the ridge line; how dark it is on the blue hands

  /** A sword hand: its metal into m, its lume (if it has a window) into l. z: its underside. */
  function sword(m, l, { out, win }, z, ridge) {
    const H = D.handT, ring = ([w0, y0, w1, y1, tip]) => [[w0, y0], [w1, y1], [0, tip], [-w1, y1], [-w0, y0]];
    const o = ring(out), low = z + LOW, top = z + H;
    const i = ring(win || [RIDGE, out[1], RIDGE, out[3] - 0.05, out[4] - 0.3]);
    const at = (p, h) => [p[0], p[1], h];
    for (let k = 0; k < 5; k++) {
      const n = (k + 1) % 5, a = o[k], b = o[n], c = i[n], d = i[k];
      m.flat([at(a, z), at(b, z), at(b, low), at(a, low)], 0.8);
      m.flat([at(a, low), at(b, low), at(c, top), at(d, top)]);
      if (win) {   // the wall of the window, and the thin dark line between it and the lume
        m.flat([at(d, top), at(c, top), at(c, z + 0.03), at(d, z + 0.03)], 0.3);
      }
    }
    m.flat([4, 3, 2, 1, 0].map((k) => at(o[k], z)), 0.6);
    if (!win) { m.flat(i.map((p) => at(p, top)), ridge); return; }
    const [w0, y0, w1, y1, tip] = win, gap = 0.024;                             // [R] the dark line round the lume
    m.flat(i.map((p) => at(p, top - 0.05)), 0.16);
    l.flat(ring([w0 - gap, y0 + gap, w1 - gap, y1 - 0.2 * gap, tip - 1.9 * gap]).map((p) => at(p, top - 0.024)));
  }

  /** The seconds hand: a flat strip with a round tip, widening behind the hub, its top edge broken all round. */
  function needle(m, z, S) {
    const r = S.tip, end = S.len - r, T = D.secondsT, nip = 0.02, pts = [[S.root, 0]];
    for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; pts.push([r * Math.cos(a), end + r * Math.sin(a)]); }
    pts.push([-S.root, 0]);
    const tail = [[-S.tail0, -0.3], [-S.tail0, -1.1], [-S.tail1, S.tailY], [S.tail1, S.tailY], [S.tail0, -1.1], [S.tail0, -0.3]];
    for (const p of [pts, tail]) {
      const n = p.length, q = p.map((b, k) => {
        const a = p[(k + n - 1) % n], c = p[(k + 1) % n], e = (s, t) => { const d = Math.hypot(t[0] - s[0], t[1] - s[1]); return [(t[0] - s[0]) / d, (t[1] - s[1]) / d]; };
        const u = e(a, b), v = e(b, c), f = nip / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]);
        return [b[0] - (u[1] + v[1]) * f, b[1] + (u[0] + v[0]) * f];
      });
      const at = (s, h) => [s[0], s[1], h];
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        m.flat([at(p[k], z), at(p[j], z), at(p[j], z + T - nip), at(p[k], z + T - nip)], 0.8);
        m.flat([at(p[k], z + T - nip), at(p[j], z + T - nip), at(q[j], z + T), at(q[k], z + T)]);
      }
      m.flat(q.map((s) => at(s, z + T))); m.flat([...p].reverse().map((s) => at(s, z)), 0.6);
    }
  }

  function buildHands({ M, metals, model, frozen }) {
    const sort = faceOf(model.dial).hands, lit = sort.endsWith('lume'), steel = metals.steel.polished, own = [];
    // copies of the polished steel, which mirror the case's light room; the tones of the facets are vertex colors
    const like = (color, roughness, ...tones) => { const c = polish(steel.clone(), ...tones); c.vertexColors = true; c.color.set(color); c.roughness = roughness; own.push(c); return c; };
    const bright = like(0xf0f1f1, 0.16, 0.3, 0.95, 0.4);
    const main = sort === 'blue' ? like(BLUE, 0.22, 0.6, 1, 0.3) : sort === 'black lume' ? like(0x55565a, 0.2, 0.5, 1.2, 0.3) : bright;
    const second = sort === 'blue' ? main : bright;
    let lume = null;
    if (lit) { lume = M.lume.clone(); lume.color.set(LUME_DAY); lume.userData = { ...lume.userData, lume: { ...LUME } }; own.push(lume); }

    const set = new THREE.Group(); set.name = 'hands';
    const hand = (name, parts) => {
      const g = new THREE.Group(); g.name = name;
      for (const [m, mat, title] of parts) if (m.count) { const o = new THREE.Mesh(m.geometry(), mat); o.name = title; o.castShadow = o.receiveShadow = true; g.add(o); }
      set.add(g); return g;
    };
    const kind = lit ? 'Lume' : sort === 'steel' ? 'Steel' : '', ridge = sort === 'blue' ? DARK : 0.72;
    const hm = mesher(), hl = mesher(), mm = mesher(), ml = mesher(), sm = mesher(), pin = mesher();
    const { hourZ: a, minuteZ: b, secondsZ: c, handT: H, secondsT: T } = D, e = 0.025;

    sword(hm, hl, SHAPES[`hour${kind}`], a, ridge);
    // the hour hub: a broad raised rim round a sunk floor, and its tube down through the dial
    hm.turn([[0.62, D.dialZ - 0.1], [0.62, a], [HUB.hour, a], [HUB.hour, a + H + 0.012 - e], [HUB.hour - e, a + H + 0.012], [HUB.rim + e, a + H + 0.012], [HUB.rim, a + H + 0.012 - e], [HUB.rim - 0.03, a + 0.05], [0.4, a + 0.05]], [0.5, 0.5, 0.8, 1, 1, 0.7, 0.4, 0.45]);
    sword(mm, ml, SHAPES[`minute${kind}`], b, ridge);
    mm.turn([[0.5, a], [0.5, b], [HUB.minute, b], [HUB.minute, b + H + 0.012 - e], [HUB.minute - e, b + H + 0.012], [HUB.minuteRim + e, b + H + 0.012], [HUB.minuteRim, b + H + 0.012 - e], [HUB.minuteRim - 0.02, b + 0.07], [0.2, b + 0.07]], [0.5, 0.5, 0.8, 1, 1, 0.7, 0.4, 0.45]);
    needle(sm, c, sort === 'blue' ? SHAPES.seconds : SHAPES.secondsSteel);
    sm.turn([[0.36, b], [0.36, c - 0.01], [HUB.seconds, c - 0.01], [HUB.seconds, c + T + 0.012 - 0.02], [HUB.seconds - 0.02, c + T + 0.012], [0.12, c + T + 0.012]], [0.5, 0.5, 0.8, 1, 1]);
    // the steel pin, with the dot sunk in its middle
    pin.turn([[HUB.pin, c], [HUB.pin, D.capZ - 0.03], [HUB.pin - 0.04, D.capZ], [0.13, D.capZ], [0.1, D.capZ - 0.05], [0.07, D.capZ - 0.05], [0.05, D.capZ - 0.02], [0, D.capZ - 0.015]], [0.8, 1, 1, 0.25, 0.2, 0.8, 1], 40);

    const h = hand('hour hand', [[hm, main, 'hour hand'], [hl, lume, 'hour hand lume']]), m = hand('minute hand', [[mm, main, 'minute hand'], [ml, lume, 'minute hand lume']]);
    const s = hand('seconds hand', [[sm, second, 'seconds hand'], [pin, bright, 'hands pin']]);
    return {
      group: set,
      tick(date) {
        const whole = date.getMinutes() * 60 + date.getSeconds(), sec = date.getSeconds() + date.getMilliseconds() / 1000;
        const steps = frozen ? date.getSeconds() : Math.floor(sec * BEAT) / BEAT;
        h.rotation.z = -((date.getHours() % 12) * 3600 + whole) / 43200 * TAU; m.rotation.z = -whole / 3600 * TAU; s.rotation.z = -steps / 60 * TAU;
      },
      dispose() { for (const x of own) x.dispose(); },
    };
  }
  return { buildHands };
}
