// The turning bezel with Doxa's no-decompression scale (depth outside in the dial's colour, minutes inside in black), and
// the tall domed crystal. The bezel turns as one piece: `ring` is the group that does.
//
// The edge is thirty raised pads, each cut into four scoops, with a deep notch between every two. The figures are
// painted on a clear sheet a hair above the steel, each with a darker rim, so they read as engraved and filled.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, arc, gridGeo, lathe, merge, planarUV } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';
import { D, DEPTHS } from './dims.js';
import { COL, lit } from './finish.js';
import { figures } from './glyphs.js';
import { alike, buffer, canvasTexture, part } from './shapes.js';

const HALF = 19.4;
const FIG = { outR: 17.75, outH: 1.40, outPen: 0.23, inR: 15.12, inH: 1.40, inPen: 0.2, dotR: 17.75, dot: 0.93, blackR: 15.05, black: 0.82 };   // [R]
const deck = (r) => D.bezelZ1 - 0.05 * (r - D.grooveR1);                         // the outer ring: all but flat
const minutes = (r) => D.bezelZ1 - 0.02 - 0.03 * (D.grooveR0 - r);              // the minutes ring

/** How far the edge stands out at an angle: 1 on a pad, less in its scoops, 0 at the floor of a notch. */
const EDGE = (() => {
  const G = 360 / D.groups, half = 4.05, slope = 0.55, w = half / 2;    // degrees [R]
  const pts = [[-half - slope, 0], [-half, 1]];
  for (let c = -1.5; c <= 1.5; c++) {                                  // four scoops with a thin rib between every two
    for (const [t, v] of [[-0.86, 1], [-0.58, 0.68], [-0.25, 0.54], [0.25, 0.54], [0.58, 0.68], [0.86, 1]]) pts.push([(c + t / 2) * w, v]);
  }
  pts.push([half, 1], [half + slope, 0], [G / 2, -0.12]);
  const out = [];
  for (let k = 0; k < D.groups; k++) for (const [a, v] of pts) out.push([(k * G + D.groupPhase + a) * DEG, v]);
  return out;
})();

/** The edge as flat facets: [z, how far this level follows the pads]. */
function edge() {
  const R0 = D.notchR, R1 = D.toothR, n = EDGE.length, P = [], U = [], C = [];
  const rows = [[D.rimZ0, null, 0.3], [D.rimZ0, -0.15, 0.35], [D.rimZ0 + 0.09, 0, 0.6], [D.toothZ0 - 0.04, 0, 0.5], [D.toothZ0, 1, 0.75], [D.toothZ1 - 0.05, 1, 1], [D.toothZ1, 0.86, 1], [D.toothZ1 + 0.02, 0, 0.7], [D.rimZ1 - 0.06, 0, 0.95], [D.rimZ1, -0.16, 1]];
  const at = ([z, w, g], [a, v]) => {
    const r = w === null ? R0 - 0.45 : R0 + (w > 0.5 ? (R1 - R0) * v * w : w * 0.5) + (w <= 0.5 && v <= 0 ? -0.16 + v * 0.3 : 0);
    return [r * Math.cos(a), r * Math.sin(a), z, g * (v > 0.9 ? 1 : v > 0.3 ? 0.5 : 0.8), a];
  };
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) {
    const p = EDGE[i], q = [...EDGE[(i + 1) % n]]; if (i === n - 1) q[0] += TAU;
    const a = at(rows[j], p), b = at(rows[j], q), c = at(rows[j + 1], q), d = at(rows[j + 1], p);
    for (const v of [a, b, c, a, c, d]) { P.push(v[0], v[1], v[2]); U.push(v[4] * 2, v[2] / 9); C.push(v[3], v[3], v[3]); }
  }
  return buffer(P, null, U, C);
}
/** The outer ring's polished face, out to the notches. */
function face() {
  const n = EDGE.length, rows = 6;
  const g = gridGeo(rows, n, (i, j, o) => {
    const [a, v] = EDGE[j], r1 = D.notchR - 0.08 + (v <= 0 ? -0.16 + v * 0.3 : 0), r = D.grooveR1 + (r1 - D.grooveR1) * i / (rows - 1);
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i === rows - 1 ? D.rimZ1 : deck(r);
  }, (i, j, o) => { o[0] = j / n; o[1] = i; }, { closedJ: true });
  const p = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), l = Math.hypot(0.05, 1); N.setXYZ(i, 0.05 * x / r / l, 0.05 * y / r / l, 1 / l); }
  return g;
}

function paint() {
  const { c, x } = mmCanvas(4096, HALF);
  // Every figure is drawn twice: a darker rim where the engraving's wall falls, then the colour.
  const twice = (colour, rim, pen, draw) => {
    x.strokeStyle = x.fillStyle = rim; draw(pen + 0.07); x.strokeStyle = x.fillStyle = colour; draw(pen);
  };
  const upright = (deg, r, h, str, pen, colour, rim, gap) => {
    x.save(); x.rotate(-deg * DEG); x.translate(0, r - h / 2 + pen / 2);
    twice(colour, rim, pen, (w) => figures(x, str, h - pen, w, gap)); x.restore();
  };
  const bar = (deg, r0, r1, w, colour) => { x.save(); x.rotate(-deg * DEG); x.fillStyle = colour; x.fillRect(-w / 2, r0, w, r1 - r0); x.restore(); };
  for (const [min, metres, deg] of DEPTHS) {
    upright(deg, FIG.outR, FIG.outH, String(metres), FIG.outPen, COL.figure, '#0b6e74', 0.36);
    bar(min * 6, D.grooveR1 - 0.05, D.grooveR1 + 0.34, 0.16, '#101214');
  }
  for (let m = 1; m < 60; m++) {
    if (m % 5) { bar(m * 6, 14.3, 15.83, 0.13, '#101214'); continue; }
    upright(m * 6, FIG.inR, FIG.inH, String(m), FIG.inPen, '#121416', '#3c4044', 0.3);
  }
  return c;
}

/** A filled dot in a polished collar. */
function dot(r, deg, size, z, fill, F, name) {
  const [px, py] = polar(r, deg), put = (g) => g.translate(px, py, 0);
  return [
    part(put(lathe([[[size + 0.1, z - 0.02], [size + 0.05, z + 0.035], [size - 0.02, z + 0.02]]], { segs: 48 })), F.polished, `${name} collar`, { cast: false }),
    part(put(lathe([[[size, z + 0.015], [size * 0.7, z + 0.045], [0, z + 0.06]]], { segs: 48 })), fill, name, { cast: false }),
  ];
}

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), ring = new THREE.Group(); group.name = 'bezel'; ring.name = 'bezel ring';
  group.add(ring);
  ring.add(part(face(), F.bezel, 'bezel face'), part(edge(), F.teeth, 'bezel edge pads'));
  ring.add(part(merge(alike([
    lathe([[[D.skirtR, D.skirtZ0], [D.skirtR, D.rimZ0 - 0.1]], arc(D.skirtR + 0.1, D.rimZ0 - 0.1, 0.1, Math.PI, Math.PI / 2, 4), [[D.skirtR + 0.1, D.rimZ0], [D.notchR - 0.45, D.rimZ0]]], { segs: 180 }),
    lathe([[[D.skirtR - 0.7, D.skirtZ0], [D.skirtR, D.skirtZ0]]], { segs: 120 }),
  ])), F.polished, 'bezel skirt'));
  ring.add(part(lathe([[[D.grooveR1, D.bezelZ1 - 0.01], [D.grooveR1 - 0.05, 7.95], [D.grooveR0 + 0.05, 7.95], [D.grooveR0, D.bezelZ1 - 0.03]]], { segs: 160 }), F.gap, 'bezel groove', { cast: false }));
  ring.add(part(lathe([[[D.grooveR0, minutes(D.grooveR0)], [D.scaleR0, minutes(D.scaleR0)]]], { segs: 160 }), F.sunray, 'minutes ring', { cast: false }));
  ring.add(part(lathe([[[D.scaleR0, minutes(D.scaleR0)], [D.scaleR0 - 0.08, 7.9], [D.scaleR0 - 0.08, 7.6]]], { segs: 160 }), F.polished, 'minutes ring inner edge', { cast: false }));

  const map = canvasTexture(paint(), M);
  const print = new THREE.MeshPhysicalMaterial({ map, color: 0xffffff, metalness: 0, roughness: 0.42, specularIntensity: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  lit(print, F.room, 0.4, 0.5, 'soft'); print.specularIntensity = 0.3;
  const sheet = lathe([[[D.notchR - 0.1, deck(D.notchR - 0.1) + 0.012], [D.grooveR1 - 0.06, deck(D.grooveR1) + 0.012], [D.grooveR0, minutes(D.grooveR0) + 0.012], [D.scaleR0, minutes(D.scaleR0) + 0.012]]], { segs: 160 });
  const sheetMesh = part(planarUV(sheet, HALF), print, 'bezel figures', { cast: false }); sheetMesh.renderOrder = 1;
  ring.add(sheetMesh);
  ring.add(...dot(FIG.dotR, 0, FIG.dot, deck(FIG.dotR), F.dot, F, 'bezel dot'), ...dot(FIG.blackR, 0, FIG.black, minutes(FIG.blackR), F.black, F, 'zero dot'));

  // The crystal: an upright wall, a round shoulder, a shallow dome [R]. Two additive shells, a faint grey wall and its lamps.
  const R = D.glassR, sr = R - D.shoulderR, wallZ = D.shoulderZ - 0.95, dome = (r) => D.apexZ - (D.apexZ - D.shoulderZ) * (r / D.shoulderR) ** 2;
  const outer = [[R, D.glassZ0], [R, wallZ]], shoulder = [], top = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * Math.PI / 2; shoulder.push([D.shoulderR + sr * Math.cos(a), wallZ + (D.shoulderZ - wallZ) * Math.sin(a) ]); }
  for (let i = 0; i <= 16; i++) { const r = D.shoulderR * (1 - i / 16); top.push([r, dome(r)]); }
  const crystal = lit(M.crystal.clone(), F.glassRoom, 1, 0.12, 'sharp'), inside = lit(M.crystalInner.clone(), F.glassRoom, 1, 0.08, 'sharp'); crystal.specularIntensity = 0.16;
  const shell = part(lathe([[...outer, ...shoulder.slice(1), ...top.slice(1)]], { segs: 160 }), crystal, 'crystal', { cast: false, receive: false });
  const Ri = D.glassInR, inner = [[Ri, 7.95], [Ri, 8.75], ...arc(Ri - 0.7, 8.75, 0.7, 0, Math.PI / 2, 8, true)];
  for (let i = 1; i <= 12; i++) { const r = (Ri - 0.7) * (1 - i / 12); inner.push([r, D.glassInZ + 0.55 * (1 - (r / (Ri - 0.7)) ** 2)]); }
  const under = part(lathe([inner], { segs: 128 }), inside, 'crystal inner', { cast: false, receive: false });
  // light the glass keeps from what is behind it: without it an upright wall cannot be told from air on a pale page
  const tint = new THREE.MeshStandardMaterial({ color: 0x1b2226, roughness: 1, metalness: 0, envMapIntensity: 0, transparent: true, opacity: 0.17, depthWrite: false });
  const edgeOf = part(lathe([[...outer, ...shoulder.slice(1, 8)]], { segs: 160 }), tint, 'crystal edge', { cast: false, receive: false });
  // and in the display case, where the page is black, the lamps along its wall and shoulder: the only sign of a dome from the side
  const glint = lit(M.crystal.clone(), F.glassRoom, 0.1, 1.6, 'sharp'); glint.specularIntensity = 0.7;
  const glintOf = part(lathe([[...outer, ...shoulder.slice(1, 11)]], { segs: 160 }), glint, 'crystal glint', { cast: false, receive: false });
  shell.renderOrder = 6; under.renderOrder = 5; edgeOf.renderOrder = 4; glintOf.renderOrder = 7;
  group.add(edgeOf, under, shell, glintOf);
  return { group, ring, dispose() { map.dispose(); print.dispose(); crystal.dispose(); inside.dispose(); tint.dispose(); glint.dispose(); } };
}
