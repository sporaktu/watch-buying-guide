// The Alpine Eagle's hands: rhodium-plated batons cut from planes, a flat land down the middle with a wide bevel falling
// either side, both ends brought in by a diagonal cut, a sunk channel of lume in the hour and minute hands, and a thin
// seconds hand whose tail is an eagle's feather. Every outline was read on Chopard's front picture with each hand turned
// level (46.4 px/mm); the heights in section are estimates, the picture only shows them as tone.
// Hands are built pointing at 12 (+Y) in their own frame; tick() turns them. Clockwise is negative rotation about Z.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, BRUSH_TILE } from '../../kit/geo.js';
import { D } from './dims.js';

/** Flat faces: polygons of [x, y, z], wound anticlockwise seen from outside. Convex, each its own normal. */
function faces(list) {
  const pos = [], uv = [];
  for (const p of list) for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) { pos.push(...q); uv.push(q[1] / BRUSH_TILE, q[0] / BRUSH_TILE); }   // grain along the hand
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * One faceted blade. half: outline from tail to tip as [y, half width], land: the same for the flat top, a straight line
 * between its two ends ([y, half width] at tail and tip). The bevel is one plane each side, so where the outline comes in
 * to the land's own corner the bevel runs out to nothing, as on the real hands. hole: [y0, y1, half width] of the channel.
 */
function blade(half, land, { top, t, slope, hole = null, ends = true }) {
  const [[ya, wa], [yb, wb]] = land, w = (y) => wa + (wb - wa) * (y - ya) / (yb - ya), z0 = top - t;
  const zAt = ([y, x]) => Math.max(z0 + 0.03, top - slope * Math.max(0, x - w(y)));
  const out = { land: [], bevel: [] };
  for (const s of [1, -1]) {
    const wind = (p) => (s > 0 ? p : p.slice().reverse());
    const rim = half.map(h => [s * h[1], h[0], zAt(h)]);
    out.bevel.push(wind([[s * w(half[0][0]), half[0][0], top], ...rim, [s * w(half[half.length - 1][0]), half[half.length - 1][0], top]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6)));
    for (let i = 1; i < half.length; i++) out.bevel.push(wind([rim[i - 1], [rim[i - 1][0], rim[i - 1][1], z0], [rim[i][0], rim[i][1], z0], rim[i]]));
  }
  if (ends) for (const [i, s] of [[0, 1], [half.length - 1, -1]]) { const [y, x] = half[i]; out.bevel.push(s > 0 ? [[-x, y, z0], [x, y, z0], [x, y, top], [-x, y, top]] : [[x, y, z0], [-x, y, z0], [-x, y, top], [x, y, top]]); }
  const y0 = half[0][0], y1 = half[half.length - 1][0], quad = (a, b, xa0, xa1, xb0, xb1, z = top) => [[xa0, a, z], [xa1, a, z], [xb1, b, z], [xb0, b, z]];
  if (!hole) out.land.push(quad(y0, y1, -w(y0), w(y0), -w(y1), w(y1)));
  else {
    const [h0, h1, hw] = hole, deep = top - 0.07;
    out.land.push(quad(y0, h0, -w(y0), w(y0), -w(h0), w(h0)), quad(h1, y1, -w(h1), w(h1), -w(y1), w(y1)), quad(h0, h1, -w(h0), -hw, -w(h1), -hw), quad(h0, h1, hw, w(h0), hw, w(h1)));
    out.bevel.push([[-hw, h0, deep], [-hw, h0, top], [-hw, h1, top], [-hw, h1, deep]].reverse(), [[hw, h0, deep], [hw, h0, top], [hw, h1, top], [hw, h1, deep]],
      [[-hw, h0, top], [-hw, h0, deep], [hw, h0, deep], [hw, h0, top]].reverse(), [[-hw, h1, top], [-hw, h1, deep], [hw, h1, deep], [hw, h1, top]]);
  }
  return out;
}
/** The lume in a channel: a pad a hair under the land, its long edges lying a little lower than its middle. */
const pad = ([h0, h1, hw], top) => gridGeo(2, 7, (i, j, o) => { const e = j / 3 - 1; o[0] = hw * e; o[1] = i ? h1 : h0; o[2] = top - 0.03 - 0.02 * e ** 4; }, (i, j, o) => { o[0] = i; o[1] = j / 6; }, { flip: true });

export async function buildHands({ F, report }) {
  const group = new THREE.Group(), H = {};
  // The bevels are a shade glossier than the lands: that is what splits each hand into three tones as the watch turns.
  const land = F.rhodiumSatin, bevel = F.rhodium.clone();
  bevel.roughness = 0.3;
  const hand = (name, parts, lume, extra = []) => {
    const g = new THREE.Group();
    g.name = name;
    g.add(new THREE.Mesh(faces(parts.land), land), new THREE.Mesh(faces(parts.bevel), bevel));
    if (lume) g.add(new THREE.Mesh(lume, F.lume));
    for (const [geo, mat] of extra) g.add(new THREE.Mesh(geo, mat));
    group.add(g);
    H[name] = g;
    return g;
  };
  const ringBoss = (r0, r1, z0, z1, c = 0.05) => lathe([[[r1, z0], [r1, z1 - c]], [[r1, z1 - c], [r1 - c, z1]], [[r1 - c, z1], [r0 + c, z1]], [[r0 + c, z1], [r0, z1 - c]], [[r0, z1 - c], [r0, z0]]], { segs: 64 });

  const hourHole = [1.16, 8.44, 0.215], minHole = [1.2, 12.37, 0.185];
  hand('hour', blade([[-D.hourTail, 0.365], [-1.82, 0.74], [8.1, 0.59], [D.hourLen, 0.285]], [[-D.hourTail, 0.365], [D.hourLen, 0.285]], { top: D.hourZ, t: D.hourT, slope: 0.42, hole: hourHole }), pad(hourHole, D.hourZ),
    [[ringBoss(0.3, 0.8, D.hourZ - 0.3, D.hourZ + 0.06), land]]);
  hand('minute', blade([[-D.minuteTail, 0.33], [-1.87, 0.715], [12.03, 0.535], [D.minuteLen, 0.3]], [[-D.minuteTail, 0.33], [D.minuteLen, 0.3]], { top: D.minuteZ, t: D.minuteT, slope: 0.42, hole: minHole }), pad(minHole, D.minuteZ),
    [[ringBoss(0.25, 0.66, D.minuteZ - 0.3, D.minuteZ + 0.07), land]]);

  // Seconds: the needle, 0.24 wide at the hub and 0.13 at the tip, and the feather: neck, a barb on one side, the vane and
  // a square quill end. The vane has the same three planes as the other hands.
  const z = D.secondsZ, t = D.secondsT, tail = -D.secondsTail;
  const needle = blade([[0.4, 0.12], [D.secondsLen, 0.065]], [[0.4, 0.075], [D.secondsLen, 0.035]], { top: z, t, slope: 0.6 });
  const vane = blade([[tail, 0.13], [-4.72, 0.15], [-4.5, 0.36], [-4.12, 0.49], [-1.8, 0.51], [-1.2, 0.22], [-0.4, 0.17]], [[tail, 0.13], [-0.4, 0.13]], { top: z, t, slope: 0.3 });
  const barb = blade([[-1.42, 0.05], [-1.12, 0.07]], [[-1.42, 0.05], [-1.12, 0.07]], { top: z - 0.05, t: t - 0.06, slope: 0.3 });
  for (const list of [barb.land, barb.bevel]) for (const p of list) for (let i = 0; i < p.length; i++) p[i] = [p[i][0] - 0.24, p[i][1], p[i][2]];
  const hub = [
    [lathe([[[0.6, z - 0.2], [0.6, z + 0.0]], [[0.6, z], [0.57, z + 0.03]], [[0.57, z + 0.03], [0.26, z + 0.03]]], { segs: 72 }), land],
    [lathe([[[0.26, z + 0.02], [0.24, D.capZ]], [[0.24, D.capZ], [0.17, D.capZ]], [[0.17, D.capZ], [0.13, D.capZ - 0.05]], [[0.13, D.capZ - 0.05], [0.13, z - 0.06]]], { segs: 48 }), bevel],
    [lathe([[[0.14, z - 0.06], [0, z - 0.04]]], { segs: 24 }), F.shadow],
    [lathe([[[0.055, z - 0.05], [0.05, z + 0.01]], [[0.05, z + 0.01], [0, z + 0.02]]], { segs: 16 }), bevel],
  ];
  hand('seconds', { land: [...needle.land, ...vane.land, ...barb.land], bevel: [...needle.bevel, ...vane.bevel, ...barb.bevel] }, null, hub);
  // The posts the hands sit on, seen between them from the side.
  const post = new THREE.Mesh(lathe([[[0.62, D.dialZ - 0.3], [0.62, D.hourZ]], [[0.45, D.hourZ - 0.02], [0.45, D.minuteZ]], [[0.2, D.minuteZ - 0.02], [0.2, z]]], { segs: 48 }), bevel);
  post.name = 'post';
  H.minute.add(post);

  if (D.minuteZ + 0.07 > z - t) report.warnings.push('hands: the minute hand\'s boss touches the seconds hand');
  // 4 Hz: eight steps a second.
  const tick = (d) => {
    const s = Math.floor((d.getSeconds() + d.getMilliseconds() / 1000) * 8) / 8, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
    H.seconds.rotation.z = -s * Math.PI / 30; H.minute.rotation.z = -m * Math.PI / 30; H.hour.rotation.z = -h * Math.PI / 6;
  };
  return { group, tick };
}
