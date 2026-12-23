// The dial of either version (faces.js has what differs): black, white print, raised luminous bars, on the 556 A the four
// numerals, and the date on a black disc behind a bevelled window.
import * as THREE from '../../vendor/three.module.js';
import { planarUV, bevelPlate, roundPoly, merge, gridGeo } from '../../kit/geo.js';
import { mmCanvas, DEG } from '../../kit/type.js';
import { fillSinn, typeLine, strokeArc } from './logo.js';
import { numeral, raised } from './numerals.js';
import { D } from './dims.js';
import { COL, widest } from './finish.js';

const HALF = 15.4;                                   // half-extent of the painted canvas, mm

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; return o; };

function paint(x, look) {
  const { mark: MARK, script: SCRIPT, text: TEXT } = look;
  x.fillStyle = COL[look.sheen]; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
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
    else { x.save(); x.translate(0, l.y); typeLine(x, l.t, l.ink, l.pen, l.fit, { squeeze: l.squeeze }); x.restore(); }
  }
}

export async function buildDial({ M, F, look, renderer }) {
  const { hour: HOUR, date: DATE } = look, matte = look.sheen === 'matte';
  const group = new THREE.Group();
  group.name = 'dial';
  const aniso = M.maxAniso || 8;
  const { c, x } = mmCanvas(widest(renderer), HALF);
  paint(x, look);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const face = matte ? F.matte : F.dial; face.map = map; face.needsUpdate = true;

  // the plate, with its window
  const disc = new THREE.Shape(); disc.absarc(0, 0, D.dialR + 0.05, 0, Math.PI * 2, false);
  const win = roundPoly([[DATE.x0, DATE.y0], [DATE.x1, DATE.y0], [DATE.x1, DATE.y1], [DATE.x0, DATE.y1]], 0.07, 3);
  disc.holes.push(new THREE.Path(win.map(p => new THREE.Vector2(p[0], p[1])).reverse()));
  const plate = new THREE.ShapeGeometry(disc, 96); plate.translate(0, 0, D.dialZ);
  group.add(mesh(planarUV(plate, HALF), face, 'dial plate'));
  // the window's bevelled edge, black, going down to the disc
  const n = win.length, cx = (DATE.x0 + DATE.x1) / 2, cy = (DATE.y0 + DATE.y1) / 2;
  const edge = gridGeo(3, n, (i, j, o) => {
    const p = win[j], k = [0, 0.13, 0.13][i], sx = 1 - k / ((DATE.x1 - DATE.x0) / 2), sy = 1 - k / ((DATE.y1 - DATE.y0) / 2);
    o[0] = cx + (p[0] - cx) * sx; o[1] = cy + (p[1] - cy) * sy; o[2] = [D.dialZ, D.dialZ - 0.12, DATE.z - 0.01][i];
  }, (i, j, o) => { o[0] = i; o[1] = j / n; }, { closedJ: true, flip: true });
  const bevel = new THREE.MeshPhysicalMaterial({ color: 0x141416, metalness: 0, roughness: matte ? 0.6 : 0.3, side: THREE.DoubleSide });
  group.add(mesh(edge, bevel, 'date window edge'));

  // the date disc behind it: one number painted at a time
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 384;
  const dx = dc.getContext('2d'), wide = 3.2, k = 512 / wide;
  const dmap = new THREE.CanvasTexture(dc); dmap.colorSpace = THREE.SRGBColorSpace; dmap.anisotropy = aniso;
  const card = new THREE.PlaneGeometry(wide, wide * 0.75); card.translate(cx, cy, DATE.z);
  group.add(mesh(card, new THREE.MeshStandardMaterial({ map: dmap, roughness: 0.6, metalness: 0 }), 'date disc'));
  let shown = 0;
  const showDate = (d) => {
    if (d === shown) return;
    shown = d;
    dx.setTransform(1, 0, 0, 1, 0, 0); dx.fillStyle = '#0b0b0d'; dx.fillRect(0, 0, 512, 384);
    dx.setTransform(k, 0, 0, -k, 256, 192); dx.strokeStyle = COL.print;
    typeLine(dx, String(d), DATE.ink, DATE.pen, 0, { gap: 0.14 });
    dmap.needsUpdate = true;
  };

  // hour bars: blocks of white lume standing on the lacquer
  const bars = [];
  for (let h = 0; h < 12; h++) {
    const r0 = HOUR.short[h] || HOUR.r0, w = HOUR.w / 2;
    const g = bevelPlate(roundPoly([[-w, r0], [w, r0], [w, HOUR.r1], [-w, HOUR.r1]], 0.05, 2), D.dialZ - 0.01, D.dialZ + HOUR.high, 0.03);
    g.rotateZ(-h * 30 * DEG); bars.push(g);
  }
  const hours = mesh(merge(bars), F.lume, 'hour bars'); hours.castShadow = true;
  group.add(hours);
  if (look.numerals) {
    const figures = mesh(merge(look.numerals.flatMap(n => numeral(n)).map(l => raised(l, D.dialZ - 0.01, D.dialZ + HOUR.high, 0.03))), F.lume, 'numerals');
    figures.castShadow = true;
    group.add(figures);
  }
  // the pictures on it are this dial's own, and the plate's material is not: it stays for the next dial
  const dispose = () => { if (face.map === map) face.map = null; map.dispose(); dmap.dispose(); };
  return { group, tick(date) { showDate(date.getDate()); }, dispose };
}
