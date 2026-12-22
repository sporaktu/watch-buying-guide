// Dial: turquoise, satin, printed in black, with eleven raised indexes (a white bar of lume between two black ones), the
// framed date at 3 with its luminous dot, and the ring between the dial and the crystal.
//
// The real crystal is a tall dome: its upright wall bends the light, so from in front one sees a pale polished ring at
// r 12.3 to 13 and outside it the dial's edge a second time, squeezed: turquoise with white and black blocks. The crystal
// here does not bend light, so both rings are built: a polished flange, and a painted band under the crystal's foot.
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate, flatRing, lathe, merge, planarUV } from '../../kit/geo.js';
import { digits, mmCanvas, polar } from '../../kit/type.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { doxa, plainArc, smallWord, sub300 } from './glyphs.js';
import { alike, canvasTexture, circle, laid, part } from './shapes.js';

// [R] aquamarine-479111 at 20.66 px/mm: indexes [minute, inner end, half width, half width of the white bar], date, ticks.
const OUT = 11.8;
const INDEXES = [0, 5, 10, 20, 25, 30, 35, 40, 45, 50, 55].map(m => (m % 15 ? [m, 9.95, 0.73, 0.34] : [m, 9.4, 1.275, 0.425]));
const DATE = { x0: 8.5, x1: 11.85, h: 1.68, pen: 0.22, wx0: 9.1, wx1: 11.5, wh: 1.0, dot: 8.4 };
const HALF = 12.6;

function paint() {
  const { c, x } = mmCanvas(4096, HALF);
  x.fillStyle = COL.dial; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = x.strokeStyle = COL.black;
  // minutes, but for those the indexes and the date take
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0 || m === 14 || m === 16) continue;
    x.save(); x.rotate(-m * 6 * DEG); x.fillRect(-0.045, 10.25, 0.09, 1.6); x.restore();
  }
  for (const [deg, r0, r1] of [[0, 5.7, 9.4], [180, 5.7, 9.4], [270, 5.7, 9.4], [90, 5.7, 8.05]]) {
    x.save(); x.rotate(-deg * DEG); x.fillRect(-0.035, r0, 0.07, r1 - r0); x.restore();
  }
  doxa(x, -7.01, 4.61, 5.8);
  smallWord(x, 'automatic', -7.45, 3.44, 6.72);
  sub300(x, 1.15, -3.84, 5.88);
  smallWord(x, 'aquamarine', 0.05, -4.95, 8.13);
  plainArc(x, 'SWISS', 10.0, 195.4, 0.45, 0.062, { inward: true });
  plainArc(x, 'MADE', 10.0, 165.2, 0.45, 0.062, { inward: true });
  x.lineWidth = DATE.pen;
  const p = DATE.pen / 2; x.strokeRect(DATE.x0 + p, -DATE.h + p, DATE.x1 - DATE.x0 - 2 * p, 2 * DATE.h - 2 * p);
  x.beginPath(); x.arc(DATE.dot, 0, 0.42, 0, 7); x.fill();
  return c;
}

/** The dial's edge as the crystal's wall repeats it. */
function paintBand() {
  const { c, x } = mmCanvas(2048, 14.2);
  x.fillStyle = COL.dial; x.fillRect(-15, -15, 30, 30);
  for (let m = 0; m < 60; m++) {
    if (m === 14 || m === 15 || m === 16) continue;
    x.save(); x.rotate(-m * 6 * DEG);
    if (m % 5) { x.fillStyle = 'rgba(12,13,14,.75)'; x.fillRect(-0.05, 13.15, 0.1, 0.55); }
    else { const w = m % 15 ? 0.75 : 1.3, s = m % 15 ? 0.36 : 0.45; x.fillStyle = COL.black; x.fillRect(-w, 13.12, 2 * w, 0.62); x.fillStyle = COL.white; x.fillRect(-s, 13.05, 2 * s, 0.8); }
    x.restore();
  }
  x.lineWidth = 0.05; x.strokeStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(0, 0, 13.08, 0, 7); x.stroke();
  x.lineWidth = 0.1; x.strokeStyle = 'rgba(5,60,66,.6)'; x.beginPath(); x.arc(0, 0, 13.92, 0, 7); x.stroke();
  return c;
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'dial';
  const z = D.dialZ, W = DATE, textures = [];
  const map = canvasTexture(paint(), M); textures.push(map);
  const face = F.dial.clone(); face.map = map;
  const flat = (x, y) => [x, y, z, 0, 0, 1];
  // the window's opening slopes in, in the dial's colour, to the date disc below
  const hole = [[W.wx0, -W.wh], [W.wx1, -W.wh], [W.wx1, W.wh], [W.wx0, W.wh]];
  group.add(part(planarUV(laid(circle(D.dialR + 0.06, 200), [hole], flat, { max: 6 }), HALF), face, 'dial face', { cast: false }));
  const lip = [], uv = [], inner = [[W.wx0 + 0.13, -W.wh + 0.13], [W.wx1 - 0.13, -W.wh + 0.13], [W.wx1 - 0.13, W.wh - 0.13], [W.wx0 + 0.13, W.wh - 0.13]];
  for (let i = 0; i < 4; i++) {
    const a = hole[i], b = hole[(i + 1) % 4], c = inner[(i + 1) % 4], d = inner[i];
    for (const [q, h] of [[a, z], [b, z], [c, z - 0.16], [a, z], [c, z - 0.16], [d, z - 0.16]]) { lip.push(q[0], q[1], h); uv.push(0, 0); }
  }
  const lipGeo = new THREE.BufferGeometry();
  lipGeo.setAttribute('position', new THREE.Float32BufferAttribute(lip, 3)); lipGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lipGeo.computeVertexNormals();
  const plainDial = F.dial.clone(); plainDial.color.set(COL.dial);
  group.add(part(lipGeo, plainDial, 'date window edge', { cast: false }));

  // the date: a white disc seen through the window, painted again when the day changes
  const dc = document.createElement('canvas'); dc.width = 384; dc.height = 320;
  const dx = dc.getContext('2d'), dt = canvasTexture(dc, M); textures.push(dt);
  let shown = 0;
  const cx = (W.wx0 + W.wx1) / 2, dw = 2.4, dh = 2.0;
  const paintDate = (n) => {
    dx.setTransform(1, 0, 0, 1, 0, 0); dx.fillStyle = '#f6f6f2'; dx.fillRect(0, 0, 384, 320);
    dx.setTransform(160, 0, 0, -160, 192, 160); dx.fillStyle = dx.strokeStyle = '#111213';
    dx.save(); dx.translate(0, -0.72); digits(dx, String(n), 1.44, { weight: 0.15, gap: 0.16, squeeze: 0.86 }); dx.restore();
    dt.needsUpdate = true; shown = n; report.date = n;
  };
  const disc = new THREE.PlaneGeometry(dw, dh); disc.translate(cx, 0, z - 0.17);
  const white = F.white.clone(); white.map = dt; white.color.set(0xffffff);
  group.add(part(disc, white, 'date', { cast: false }));

  // indexes: two black bars with the bar of lume standing a little higher between them
  const black = [], lume = [], bar = (deg, xa, xb, r0, r1, z1, bevel, list) => list.push(bevelPlate([[xa, r0], [xb, r0], [xb, r1], [xa, r1]], z - 0.01, z1, bevel).rotateZ(-deg * DEG));
  for (const [m, r0, w, s] of INDEXES) {
    bar(m * 6, -w, -s + 0.005, r0, OUT, z + 0.11, 0.03, black); bar(m * 6, s - 0.005, w, r0, OUT, z + 0.11, 0.03, black);
    bar(m * 6, -s, s, r0 + 0.02, OUT - 0.02, z + 0.16, 0.04, lume);
  }
  const [px, py] = polar(W.dot, 90);
  lume.push(lathe([[[0.33, z - 0.01], [0.33, z + 0.03], [0.2, z + 0.09], [0, z + 0.11]]], { segs: 28 }).translate(px, py, 0));
  group.add(part(merge(alike(black)), F.block, 'index bars'), part(merge(alike(lume)), F.lume, 'index lume'));

  // the polished flange, and the band under the crystal's foot
  const flange = M.polished.clone(); flange.color.set('#ece3e2'); flange.roughness = 0.16;
  group.add(part(lathe([[[13.1, 7.94], [12.6, 7.6], [12.34, z - 0.02]]], { segs: 160 }), flange, 'flange', { cast: false }));
  const bandMap = canvasTexture(paintBand(), M); textures.push(bandMap);
  const band = F.dial.clone(); band.map = bandMap; band.roughness = 0.3;
  group.add(part(planarUV(flatRing(13.06, 14.02, 7.95, { segs: 160 }), 14.2), band, 'edge band', { cast: false }));

  return {
    group,
    tick(now) { const n = now.getDate(); if (n !== shown) paintDate(n); },
    dispose() { for (const t of textures) t.dispose(); for (const m of [face, plainDial, white, flange, band]) m.dispose(); },
  };
}
