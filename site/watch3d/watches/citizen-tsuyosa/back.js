// The back: a screwed steel ring, polished, that rises a little to the sapphire; it turns down steeply outside, and six slots for the
// case opener are cut across that turn. Its lettering is read off Citizen's own back picture and, for places and sizes,
// off tbz_4, which is square on (20.9 px a mm). Built facing +Z in a group turned half a turn about Y: x is right as seen from behind,
// heights are h = -z. The movement behind the sapphire is movement.js.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, planarUV } from '../../kit/geo.js';
import { onCircle, mmCanvas } from '../../kit/type.js';
import { D, DEG } from './dims.js';
import { drawName } from './logo.js';

const RIM = D.backGlassR - 0.68, R0 = D.backGlassR, R1 = D.backRingR, R2 = D.backR, H0 = -D.backZ, H1 = -D.backRimZ, FOOT = 0.12;    // FOOT: where the slope meets its wall [R]
const SLOT_R = 16.75, SLOT_H = 0.72;          // [R] a slot's inner end, and its floor's height
const TEXT_R = 15.55, SMALL = 0.96, NUMBER = 1.16, NAME_CAP = 1.32;   // [R] middle of the lettering; capitals; stamped figures; the name
// [R] middles, degrees clockwise from 12 seen from behind. 123456789 is what the maker's picture carries where a sold watch has its serial number.
const WORDS = [['W.R.5BAR', 51, 5.7], ['JAPAN MOV\'T', 99.5, 7.9], ['SAPPHIRE', 266.7, 5.9], ['ST.STEEL', 313.5, 5.5]];
const NUMBERS = [['8210-S126967', 152.8, 11.9], ['123456789', 215.5, 8.7]];
const HALF = 17, SIZE = 2048;     // the lettering's canvas: 60 px a mm, so a phone's cap of 2048 loses nothing

// The small words are a plain narrow sans, the numbers stamped with a round tool. One stroke width each, so they are drawn as strokes:
// [width, path], a capital 1 tall, +Y up.
const GLYPHS = {
  0: [0.6, 'M0 .3A.3 .3 0 0 1 .6 .3V.7A.3 .3 0 0 1 0 .7Z'], 1: [0.36, 'M.02 .78L.26 1V0'], 2: [0.6, 'M.02 .74A.28 .28 0 1 0 .542 .58L.02 0H.6'], 3: [0.6, 'M.04 .82A.26 .24 0 1 0 .28 .54A.3 .27 0 1 0 .01 .2'],
  4: [0.62, 'M.46 0V1L0 .3H.62'], 5: [0.6, 'M.54 1H.1L.06 .55A.325 .325 0 1 0 .02 .14'], 6: [0.6, 'M.47 1L.05 .46M.3 0A.3 .31 0 1 1 .3 .62A.3 .31 0 1 1 .3 0'], 7: [0.6, 'M0 1H.6L.22 0'],
  8: [0.6, 'M.3 .54A.23 .23 0 1 1 .3 1A.23 .23 0 1 1 .3 .54A.3 .27 0 1 1 .3 0A.3 .27 0 1 1 .3 .54'], 9: [0.6, 'M.13 0L.55 .54M.3 1A.3 .31 0 1 1 .3 .38A.3 .31 0 1 1 .3 1'],
  A: [0.72, 'M0 0L.36 1L.72 0M.12 .33H.6'], B: [0.6, 'M0 0V1H.3A.23 .23 0 0 0 .3 .54H0M.3 .54A.29 .27 0 0 0 .3 0H0'], E: [0.52, 'M.52 0H0V1H.5M0 .53H.46'], H: [0.62, 'M0 0V1M.62 0V1M0 .53H.62'], I: [0, 'M0 0V1'],
  J: [0.44, 'M.44 1V.24A.22 .24 0 0 0 0 .24'], L: [0.48, 'M0 1V0H.48'], M: [0.74, 'M0 0V1L.37 .04L.74 1V0'], N: [0.62, 'M0 0V1L.62 0V1'], O: [0.78, 'M.39 0A.39 .5 0 0 1 .39 1A.39 .5 0 0 1 .39 0Z'], P: [0.6, 'M0 0V1H.32A.27 .27 0 0 0 .32 .46H0'],
  R: [0.62, 'M0 0V1H.34A.27 .27 0 0 0 .34 .46H0M.36 .46L.62 0'], S: [0.6, 'M.565 .84A.27 .25 0 1 1 .31 .5A.3 .25 0 1 0 .02 .17'], T: [0.6, 'M0 1H.6M.3 0V1'], V: [0.66, 'M0 1L.33 0L.66 1'], W: [0.96, 'M0 1L.24 0L.48 1L.72 0L.96 1'],
  '.': [0.04, 'M.02 0V.14'], "'": [0, 'M0 1V.74'], '-': [0.6, 'M.08 .5H.54'], ' ': [0.3, ''],
};
/** A word along the ring, its middle at `deg`, `cap` tall, spread over `wide` mm of arc with even gaps between the letters. */
function word(x, s, deg, cap, wide, stroke, cell) {
  const g = [...s].map(ch => GLYPHS[ch]), total = g.reduce((a, q) => a + (cell || q[0]) * cap, 0), gap = (wide - stroke - total) / (g.length - 1);
  let at = -(wide - stroke) / 2;
  for (const [w, d] of g) {
    const box = (cell || w) * cap;
    onCircle(x, TEXT_R, deg + (at + box / 2) / TEXT_R / DEG, () => { x.save(); x.translate(-w * cap / 2, -cap / 2); x.scale(cap, cap); x.lineWidth = stroke / cap; x.stroke(new Path2D(d)); x.restore(); });
    at += box + gap;
  }
}
function lettering() {
  const { c, x } = mmCanvas(SIZE, HALF);
  x.fillStyle = '#000'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); x.fillStyle = x.strokeStyle = '#fff';
  onCircle(x, TEXT_R, 0, () => drawName(x, NAME_CAP, 0, -NAME_CAP / 2));
  x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  for (const [s, deg, wide] of WORDS) word(x, s, deg, SMALL, wide, 0.125);
  x.lineCap = x.lineJoin = 'round';
  for (const [s, deg, wide] of NUMBERS) word(x, s, deg, NUMBER, wide, 0.14, 0.6);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  return t;
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), inner = new THREE.Group();
  inner.rotation.y = Math.PI; group.add(inner);
  const add = (g, m, name, order = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; inner.add(o); return o; };
  const hAt = (r) => H0 - 0.02 - (H0 - 0.02 - H1) * (r - R0 - 0.35) / (R1 - R0 - 0.35);    // the ring's face

  // The ring is turned in sectors: six slots and what stands between them. Runs are [radius, height].
  const list = [], half = Math.asin(D.backSlotW / 2 / R1), e = 0.08;
  const lip = [[[R0, H0 - 0.5], [R0, H0 - 0.1]], [[R0, H0 - 0.1], [R0 + 0.12, H0 - 0.02], [R0 + 0.35, H0 - 0.02]]];
  const slope = (t) => [R1 + e + (R2 - R1 - e) * t, H1 - e * 0.9 - (H1 - e * 0.9 - FOOT) * t];
  const full = [...lip, [[R0 + 0.35, H0 - 0.02], [15, hAt(15)], [16.4, hAt(16.4)], [R1 - e, hAt(R1 - e)]].reverse().reverse(), [[R1 - e, hAt(R1 - e)], [R1 + 0.01, H1 - 0.02], slope(0)], [slope(0), slope(0.5), slope(1)], [slope(1), [R2, FOOT - 0.1], [R2, -0.1]]];
  const cut = [...lip, [[R0 + 0.35, H0 - 0.02], [15, hAt(15)], [SLOT_R, hAt(SLOT_R)]], [[SLOT_R, hAt(SLOT_R)], [SLOT_R, SLOT_H]], [[SLOT_R, SLOT_H], [slopeR(SLOT_H), SLOT_H]], [[slopeR(SLOT_H), SLOT_H], slope(1)], [slope(1), [R2, FOOT - 0.1], [R2, -0.1]]];
  function slopeR(h) { return R1 + e + (R2 - R1 - e) * (H1 - e * 0.9 - h) / (H1 - e * 0.9 - FOOT); }
  // the lathe wants its section anticlockwise (outer edge first, going in over the top)
  const turnIn = (runs) => runs.map(r => r.slice().reverse()).reverse();
  for (let k = 0; k < 6; k++) {
    const mid = Math.PI / 2 + k * Math.PI / 3;
    list.push(lathe(turnIn(full), { phi0: mid + half, phiLen: Math.PI / 3 - 2 * half, segs: 36, shade: () => 1 }));
    list.push(lathe(turnIn(cut), { phi0: mid - half, phiLen: 2 * half, segs: 8, shade: (r, h) => (h <= SLOT_H + 0.01 && r < R1 + 0.3 ? 0.4 : h < hAt(SLOT_R) - 0.05 && r <= SLOT_R + 0.01 && r > R0 + 1 ? 0.6 : 1) }));
    // the slot's two side walls
    for (const s of [1, -1]) {
      const a = mid + s * half, p = [[SLOT_R, SLOT_H], [slopeR(SLOT_H), SLOT_H], slope(0), [R1 + 0.01, H1 - 0.02], [SLOT_R, hAt(SLOT_R)]], P = [], U = [], C = [], idx = [];
      p.forEach(([r, h], i) => { P.push(r * Math.cos(a), r * Math.sin(a), h); U.push(r / 9, h / 9); C.push(...(i < 2 ? [0.4, 0.4, 0.4] : [0.8, 0.8, 0.8])); if (i > 1) idx.push(...(s > 0 ? [0, i - 1, i] : [0, i, i - 1])); });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals();
      list.push(g);
    }
  }
  add(merge(list), F.polishedAO, 'back ring');

  // The lettering lies a hundredth over the ring's face. Cut metal: rough, so it is dark on the bright ring and pale on the dark.
  const ink = F.engrave.clone(); Object.assign(ink, { alphaMap: lettering(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); ink.color.setHex(0x4c4d51);
  add(planarUV(lathe(turnIn([[[R0 + 0.36, hAt(R0 + 0.36) + 0.01], [15, hAt(15) + 0.01], [SLOT_R - 0.05, hAt(SLOT_R - 0.05) + 0.01]]]), { segs: 160 }), HALF), ink, 'back lettering', 1);

  add(lathe(turnIn([[[R0 - 0.07, H0 - 0.03], [R0 + 0.02, H0 - 0.03]]]), { segs: 120 }), M.gasket, 'back gasket');
  // Light caught in the glass's thick edge: a pale ring 0.65 mm wide between the engraved ring and the rotor (abtw_8, 1260_1) [R].
  const pale = F.steelClone(F.rehaut, { color: new THREE.Color(0xd3dadc), roughness: 0.45 });
  add(lathe(turnIn([[[RIM, H0 - 0.16], [RIM + 0.3, H0 - 0.1]], [[RIM + 0.3, H0 - 0.1], [RIM + 0.36, H0 - 0.13]], [[RIM + 0.36, H0 - 0.13], [R0 - 0.05, H0 - 0.05]]]), { segs: 160 }), pale, 'back gasket rim');
  // The seat behind the glass's rim: the steel wall down to the movement.
  add(lathe(turnIn([[[R0 - 0.02, -1.2], [R0 - 0.02, -D.backGlassUnder]]]).map(r => r.slice().reverse()), { segs: 120 }), F.rehaut, 'back wall');
  const quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  add(lathe(turnIn([[[0, H0], [R0 - 0.24, H0]], [[R0 - 0.24, H0], [R0 - 0.12, H0 - 0.08]]]), { segs: 120 }), quiet(M.crystal, 0.025), 'crystal back', 20);
  add(new THREE.CircleGeometry(R0 - 0.12, 96).translate(0, 0, -D.backGlassUnder), quiet(M.crystalInner, 0.012), 'crystal back inner', 19);
  const low = new THREE.Box3().setFromObject(group).min.z;
  if (Math.abs(low - D.backZ) > 0.011) (report.warnings = report.warnings || []).push(`back: its lowest point lies at ${low.toFixed(3)}, not ${D.backZ}`);
  return { group };
}
