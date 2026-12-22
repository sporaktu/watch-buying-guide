// The dial: gloss black, white print, twelve raised luminous bars with no numerals, and the date at 3 on a black disc.
import * as THREE from '../../vendor/three.module.js';
import { planarUV, bevelPlate, roundPoly, merge, gridGeo } from '../../kit/geo.js';
import { mmCanvas, DEG } from '../../kit/type.js';
import { fillSinn, strokeLine, strokeArc } from './logo.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const HALF = 15.4;                                   // half-extent of the painted canvas, mm
// all [R], Sinn's front picture at 23.12 px/mm; the lines of text follow the photographs of a real dial, whose letters
// are bolder and closer than the maker's picture draws them
const MARK = { r0: 13.58, r1: 15.0, w: 0.38 };       // minute marks: white print, they do not glow
const HOUR = { r0: 10.97, r1: 15.01, w: 0.92, r3: 11.96, high: 0.09 };   // hour bars; the one at 3 is cut short for the date
const DATE = { x0: 8.88, x1: 11.65, y: 1.06, cap: 1.52, z: 3.62 };
const TEXT = [
  { t: 'AUTOMATIK', y: -6.55, cap: 0.68, fit: 6.45, weight: 0.2 },
  // on the foot of the dial, reading upright: "Made in" left of 6, "Germany" right of it (clock angles of their middles)
  { t: 'Made in', r: 12.87, deg: 191.2, cap: 0.5, fit: 2.9, weight: 0.15 },
  { t: 'Germany', r: 12.87, deg: 167.55, cap: 0.5, fit: 3.05, weight: 0.15 },
];
const SCRIPT = { x: -0.42, y: 5.93, w: 6.45 };

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; return o; };

function paint(x) {
  x.fillStyle = COL.dial; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = x.strokeStyle = COL.print;
  x.lineCap = x.lineJoin = 'round';
  for (let k = 0; k < 60; k++) if (k % 5) {
    x.save(); x.rotate(-k * 6 * DEG);
    x.beginPath(); x.roundRect(-MARK.w / 2, MARK.r0, MARK.w, MARK.r1 - MARK.r0, 0.06); x.fill();
    x.restore();
  }
  x.save(); x.translate(SCRIPT.x, SCRIPT.y); fillSinn(x, SCRIPT.w); x.restore();
  for (const l of TEXT) {
    if (l.r) strokeArc(x, l.t, l.r, l.deg, l.cap, l.fit, { weight: l.weight, inward: true });
    else { x.save(); x.translate(0, l.y); strokeLine(x, l.t, l.cap, l.fit, { weight: l.weight }); x.restore(); }
  }
}

export async function buildDial({ M, F }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const aniso = M.maxAniso || 8;
  const { c, x } = mmCanvas(4096, HALF);
  paint(x);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const face = F.dial.clone(); face.map = map;

  // the plate, with its window
  const disc = new THREE.Shape(); disc.absarc(0, 0, D.dialR + 0.05, 0, Math.PI * 2, false);
  const win = roundPoly([[DATE.x0, -DATE.y], [DATE.x1, -DATE.y], [DATE.x1, DATE.y], [DATE.x0, DATE.y]], 0.07, 3);
  disc.holes.push(new THREE.Path(win.map(p => new THREE.Vector2(p[0], p[1])).reverse()));
  const plate = new THREE.ShapeGeometry(disc, 96); plate.translate(0, 0, D.dialZ);
  group.add(mesh(planarUV(plate, HALF), face, 'dial plate'));
  // the window's bevelled edge, gloss black, going down to the disc
  const n = win.length, cx = (DATE.x0 + DATE.x1) / 2;
  const edge = gridGeo(3, n, (i, j, o) => {
    const p = win[j], k = [0, 0.13, 0.13][i], sx = 1 - k / ((DATE.x1 - DATE.x0) / 2), sy = 1 - k / DATE.y;
    o[0] = cx + (p[0] - cx) * sx; o[1] = p[1] * sy; o[2] = [D.dialZ, D.dialZ - 0.12, DATE.z - 0.01][i];
  }, (i, j, o) => { o[0] = i; o[1] = j / n; }, { closedJ: true, flip: true });
  const bevel = new THREE.MeshPhysicalMaterial({ color: 0x141416, metalness: 0, roughness: 0.3, side: THREE.DoubleSide });
  group.add(mesh(edge, bevel, 'date window edge'));

  // the date disc behind it: one number painted at a time
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 384;
  const dx = dc.getContext('2d'), wide = 3.2, k = 512 / wide;
  const dmap = new THREE.CanvasTexture(dc); dmap.colorSpace = THREE.SRGBColorSpace; dmap.anisotropy = aniso;
  const card = new THREE.PlaneGeometry(wide, wide * 0.75); card.translate(cx, 0, DATE.z);
  group.add(mesh(card, new THREE.MeshStandardMaterial({ map: dmap, roughness: 0.6, metalness: 0 }), 'date disc'));
  let shown = 0;
  const showDate = (d) => {
    if (d === shown) return;
    shown = d;
    dx.setTransform(1, 0, 0, 1, 0, 0); dx.fillStyle = '#0b0b0d'; dx.fillRect(0, 0, 512, 384);
    dx.setTransform(k, 0, 0, -k, 256, 192); dx.strokeStyle = COL.print; dx.lineCap = 'round'; dx.lineJoin = 'round';
    strokeLine(dx, String(d), DATE.cap, 0, { weight: 0.165, gap: 0.12 });
    dmap.needsUpdate = true;
  };

  // hour bars: blocks of white lume standing on the lacquer
  const bars = [];
  for (let h = 0; h < 12; h++) {
    const r0 = h === 3 ? HOUR.r3 : HOUR.r0, w = HOUR.w / 2;
    const g = bevelPlate(roundPoly([[-w, r0], [w, r0], [w, HOUR.r1], [-w, HOUR.r1]], 0.05, 2), D.dialZ - 0.01, D.dialZ + HOUR.high, 0.03);
    g.rotateZ(-h * 30 * DEG); bars.push(g);
  }
  const hours = mesh(merge(bars), F.lume, 'hour bars'); hours.castShadow = true;
  group.add(hours);
  return { group, tick(date) { showDate(date.getDate()); } };
}
