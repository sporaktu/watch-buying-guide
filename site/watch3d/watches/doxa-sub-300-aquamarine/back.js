// The closed steel back: a polished cone in six parts with six key slots, and the flat medal with the sailing boat, the
// wordmark and the ring of wording. No window, so no movement is built. Drawn as one reads it from behind: x to the
// right, y toward 12, z out from the wrist side; the group is turned round to face -Z.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, gridGeo, lathe, merge, planarUV, rng } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { plainArc, plainWidth } from './glyphs.js';
import { lit } from './finish.js';
import { alike, buffer, canvasTexture, circle, laid, part } from './shapes.js';

const TOP = -D.backZ, RIM = 0.75, FLOOR = 1.25, SLOT = 1.15;         // heights out from the case's underside; half a slot's width [R]
const coneZ = (r) => RIM + (TOP - RIM) * (D.coneR0 - r) / (D.coneR0 - D.medalR);
const WORDS = 'DOXA SUB 300 - 00000 - PATENTED BEZEL 3505808 - CERTIFIED CHRONOMETER - 30ATM - SWISS MADE - ';   // [R] read in full

// The boat, drawn by eye over a press picture turned upright; numbers are that picture's pixels, sent to mm by at().
const at = (p) => [(p[0] - 727) / 455 * 6.9, (762 - p[1]) / 472 * 6.9];
const LIGHT = [
  [[462, 384], [480, 384], [527, 1010], [512, 1012]],                                                                  // backstay
  [[508, 352], [582, 348], [612, 440], [648, 560], [662, 625], [680, 632], [676, 660], [682, 720], [690, 792], [664, 832], [664, 858], [592, 902], [560, 830], [528, 716], [512, 640]],   // main sail
  [[584, 362], [598, 362], [762, 684], [748, 690]],                                                                    // forestay
  [[768, 704], [756, 712], [812, 782], [826, 774]],
  [[600, 362], ['Q', [700, 366], [752, 428]], ['Q', [806, 500], [800, 606]], ['Q', [772, 540], [728, 470]], ['Q', [676, 392], [600, 372]]],   // jib
  [[578, 346], ['Q', [690, 318], [800, 334]], ['Q', [930, 372], [990, 480]], ['Q', [1034, 580], [1030, 680]], ['Q', [1018, 716], [952, 748]], ['Q', [890, 780], [838, 802]], [832, 776], ['Q', [838, 720], [822, 668]], ['Q', [802, 664], [772, 690]], ['Q', [838, 610], [820, 500]], ['Q', [780, 352], [578, 346]]],   // the big sail
  [[752, 706], ['Q', [742, 790], [698, 858]], [672, 834], ['Q', [712, 780], [752, 706]]],                              // the small one by the mast
  [[592, 900], [664, 862], [668, 878], [596, 916]],
  [[560, 936], [626, 900], [634, 912], [566, 946]],
  [[640, 976], [676, 930], [690, 922], [832, 828], [916, 792], [884, 850], [866, 900], ['Q', [820, 960], [740, 990]], ['Q', [640, 1030], [546, 1078]], [600, 1012]],                   // hull
  [[858, 942], ['Q', [890, 860], [1002, 800]], [986, 858], ['Q', [910, 890], [858, 942]]],                             // bow waves
  [[882, 952], ['Q', [930, 880], [1000, 846]], [1012, 822], ['Q', [1050, 800], [1096, 788]], [1036, 884], ['Q', [950, 900], [882, 952]]],
  [[514, 1020], [590, 994], [566, 1030]], [[470, 1050], [552, 1038], [530, 1074]],                                     // wake
  [[545, 1108], [606, 1082], ['Q', [680, 1036], [770, 1022]], ['Q', [690, 1060], [634, 1114]]],
];
const DARK = [
  { w: 7, l: [[528, 362], [600, 618]] }, { w: 7, l: [[546, 356], [612, 610]] }, { w: 7, l: [[602, 690], [640, 862]] }, { w: 7, l: [[632, 686], [650, 736]] },
  { w: 9, l: [[694, 918], [826, 826]] }, { w: 8, l: [[640, 862], [660, 850]] },
  { w: 13, q: [[800, 680], [900, 618], [1006, 676]] }, { w: 10, l: [[1000, 680], [1016, 656]] },
];

function medal() {
  const { c, x } = mmCanvas(2048, D.medalR), h = mmCanvas(2048, D.medalR), r = mmCanvas(1024, D.medalR);
  const all = [x, h.x, r.x], set = (a, b, g) => { [a, b, g].forEach((v, i) => { all[i].fillStyle = all[i].strokeStyle = v; }); };
  const CUT = ['#56585b', '#000', 'rgb(0,150,255)'], FIELD = ['#85878a', '#303030', 'rgb(0,140,255)'], STEEL = ['#e2e3e5', '#fff', 'rgb(0,74,255)'];
  const each = (f) => all.forEach(f);
  set(...STEEL); each(k => k.fillRect(-12, -12, 24, 24));
  set(...FIELD); each(k => { k.beginPath(); k.arc(0, 0, 6.9, 0, 7); k.fill(); });
  const R = rng(7); x.save(); x.beginPath(); x.arc(0, 0, 6.9, 0, 7); x.clip();
  for (let i = 0; i < 9000; i++) { const g = R(); x.fillStyle = g > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.12)'; x.fillRect(-6.9 + 13.8 * R(), -6.9 + 13.8 * R(), 0.05, 0.05); }
  x.restore();
  set(...CUT); each(k => { k.lineWidth = 0.17; k.beginPath(); k.arc(0, 0, 7.8, 0, 7); k.stroke(); k.lineWidth = 0.07; k.beginPath(); k.arc(0, 0, 6.92, 0, 7); k.stroke(); });
  // the boat: a shadow line round each raised shape, then the shape, then what is cut into it
  const path = (k, s) => { k.beginPath(); s.forEach((p, i) => { if (p[0] === 'Q') k.quadraticCurveTo(...at(p[1]), ...at(p[2])); else if (i) k.lineTo(...at(p)); else k.moveTo(...at(p)); }); k.closePath(); };
  set(...CUT); x.lineWidth = 0.12; x.lineJoin = 'round'; for (const s of LIGHT) { path(x, s); x.stroke(); }
  set(...STEEL); for (const s of LIGHT) each(k => { path(k, s); k.fill(); });
  set(...CUT);
  each((k) => {
    k.lineCap = 'butt';
    for (const d of DARK) { k.lineWidth = d.w / 455 * 6.9; k.beginPath(); const p = d.l || d.q; k.moveTo(...at(p[0])); if (d.l) k.lineTo(...at(p[1])); else k.quadraticCurveTo(...at(p[1]), ...at(p[2])); k.stroke(); }
    const [bx, by] = at([603, 650]); k.save(); k.translate(bx, by); k.rotate(0.14); k.beginPath(); k.ellipse(0, 0, 0.78, 0.44, 0, 0, 7); k.fill(); k.restore();
  });
  set(...STEEL); each((k) => { const [bx, by] = at([603, 650]); k.save(); k.translate(bx, by); k.rotate(0.14); k.fillRect(-0.8, -0.06, 1.6, 0.12); k.fillRect(-0.09, -0.5, 0.18, 1.0); k.restore(); });
  each(k => plainArc(k, 'DOXA', 6.05, 153, 1.2, 0.27, { inward: true, gap: 0.52 }));
  set(...CUT);
  const cap = 0.95, base = 8.42, narrow = 0.84, gap = (TAU * base / cap - narrow * [...WORDS].reduce((s, ch) => s + plainWidth(ch, 1, 0), 0)) / WORDS.length;
  each(k => plainArc(k, WORDS, base, -53 + 180, cap, 0.15, { gap, narrow }));
  return [c, h.c, r.c];
}

export async function buildBack({ M, F }) {
  const group = new THREE.Group(); group.name = 'back'; group.rotation.y = Math.PI;
  const polished = [], satin = [];
  polished.push(lathe([[[D.backR, -0.6], [D.backR, 0.42]], [[D.backR, 0.42], [D.coneR0, RIM]]], { segs: 160 }));
  // the cone, each sixth between two slots with straight sides
  for (let k = 0; k < 6; k++) {
    const nr = 7, na = 24, r = (i) => D.coneR0 + (D.medalR - D.coneR0) * i / (nr - 1);
    const ang = (i, j) => { const w = Math.asin(SLOT / r(i)); return 90 * DEG - (k * 60 * DEG + w + (60 * DEG - 2 * w) * j / na); };
    const g = gridGeo(nr, na + 1, (i, j, o) => { const a = ang(i, j), q = r(i); o[0] = q * Math.cos(a); o[1] = q * Math.sin(a); o[2] = coneZ(q); }, (i, j, o) => { const a = ang(i, j); o[0] = a * 11 / BRUSH_TILE; o[1] = r(i) / BRUSH_TILE; });
    const n = g.attributes.normal, p = g.attributes.position, s = (TOP - RIM) / (D.coneR0 - D.medalR), l = Math.hypot(s, 1);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), q = Math.hypot(x, y); n.setXYZ(i, s * x / q / l, s * y / q / l, 1 / l); }
    // gridGeo's winding follows its own normals; turn it if those pointed inward
    const ix = g.index.array, v = (t) => new THREE.Vector3().fromBufferAttribute(p, t), nn = v(ix[1]).sub(v(ix[0])).cross(v(ix[2]).sub(v(ix[0])));
    if (nn.z < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    polished.push(g);
    // the slot: floor, two sides, and the medal's edge at its inner end
    const rEnd = D.coneR0 - (FLOOR - RIM) / s, yIn = Math.sqrt(D.medalR ** 2 - SLOT ** 2), P = [], N = [], U = [], turn = -k * 60 * DEG, c = Math.cos(turn), d = Math.sin(turn);
    const quad = (list, n0) => { for (const i of [0, 1, 2, 0, 2, 3]) { const q = list[i]; P.push(q[0] * c - q[1] * d, q[0] * d + q[1] * c, q[2]); N.push(n0[0] * c - n0[1] * d, n0[0] * d + n0[1] * c, n0[2]); U.push(q[0] / 9, (q[1] + q[2]) / 9); } };
    const yOut = Math.sqrt(rEnd ** 2 - SLOT ** 2);
    quad([[-SLOT, yIn, FLOOR], [SLOT, yIn, FLOOR], [SLOT, yOut, FLOOR], [-SLOT, yOut, FLOOR]], [0, 0, 1]);
    satin.push(buffer(P.splice(0), N.splice(0), U.splice(0)));
    quad([[SLOT, yIn, FLOOR], [SLOT, yIn, TOP], [SLOT, yOut, FLOOR], [SLOT, yOut, FLOOR]], [-1, 0, 0]);
    quad([[-SLOT, yOut, FLOOR], [-SLOT, yIn, TOP], [-SLOT, yIn, FLOOR], [-SLOT, yIn, FLOOR]], [1, 0, 0]);
    quad([[SLOT, yIn, FLOOR], [-SLOT, yIn, FLOOR], [-SLOT, yIn, TOP], [SLOT, yIn, TOP]], [0, 1, 0]);
    // the cone's outer end of the slot closes at its own height
    quad([[-SLOT, yOut, FLOOR], [SLOT, yOut, FLOOR], [SLOT, Math.sqrt(D.coneR0 ** 2 - SLOT ** 2), RIM], [-SLOT, Math.sqrt(D.coneR0 ** 2 - SLOT ** 2), RIM]], [0, s / l, 1 / l]);
    polished.push(buffer(P, N, U));
  }
  const cone = F.bezel.clone(); cone.side = THREE.DoubleSide; cone.roughness = 0.14;
  group.add(part(merge(alike(polished)), cone, 'back cone'), part(merge(alike(satin)), F.satin, 'back slots'));
  const [c, hc, rc] = medal(), map = canvasTexture(c, M), bump = canvasTexture(hc, M, { srgb: false }), rough = canvasTexture(rc, M, { srgb: false });
  const face = new THREE.MeshPhysicalMaterial({ color: '#d2d4d7', map, bumpMap: bump, bumpScale: 2.2, roughnessMap: rough, roughness: 1, metalness: 1 });
  lit(face, F.room, 1.1);
  group.add(part(planarUV(laid(circle(D.medalR, 160), [], (x, y) => [x, y, TOP, 0, 0, 1], { max: 4 }), D.medalR), face, 'medal'));
  return { group, dispose() { for (const o of [map, bump, rough, face, cone]) o.dispose(); } };
}
