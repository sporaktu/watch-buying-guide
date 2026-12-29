// The Raptor Graphic (Ford's option 50D): checks and stripes that run from the rear quarter down the rear door, with the truck's name. Read
// off a photograph taken square to the passenger's side; the colours are those of a second one. Painted under the clear coat (materials.js), so
// it follows the panels and stops at their gaps.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { MARKS } from '../marks.js';

/** The piece of the truck's side the picture covers, in mm: x0, y0, width, height. The driver's side is its lower half, the passenger's the upper. */
export const AREA = [1760, 96, 1900, 860];
// the photograph's pixels to mm: straight along the truck, by five known heights up it
const UP = [[40, 952], [60, 930], [110, 880], [190, 790], [330, 668], [748, 257], [860, 125]];
const X = (p) => 2655 - (p - 955) * 0.972, Y = (p) => { let i = 0; while (i < UP.length - 2 && p > UP[i + 1][0]) i++; const [a, b] = [UP[i], UP[i + 1]]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); };
const BLACK = '#0d0e10', DARK = '#33363c', GREY = '#63676e', LIGHT = '#aeb3b9';
const SHAPES = [
  [GREY, [[155, 150], [245, 150], [380, 262], [300, 262]]], [GREY, [[140, 207], [200, 207], [240, 237], [185, 237]]],
  [BLACK, [[115, 44], [200, 44], [530, 268], [400, 268]]], [LIGHT, [[200, 44], [420, 44], [790, 280], [530, 268]]], [GREY, [[420, 44], [512, 44], [800, 232], [905, 238], [940, 262], [946, 345], [870, 320], [790, 280]]],
  [GREY, [[592, 44], [838, 44], [1025, 187], [895, 187]]],
  [DARK, [[946, 225], [1030, 225], [1062, 262], [1062, 326], [946, 326]]], [DARK, [[946, 326], [1175, 326], [1255, 383], [1180, 383], [1362, 509], [1150, 520], [1040, 400], [946, 345]]],
  [DARK, [[1305, 416], [1375, 416], [1460, 474], [1390, 474]]], [DARK, [[1150, 509], [1178, 509], [1320, 594], [1215, 594]]],
  [LIGHT, [[1178, 509], [1365, 509], [1510, 598], [1320, 594]]], [LIGHT, [[1407, 522], [1445, 522], [1492, 557], [1452, 557]]], [LIGHT, [[1498, 560], [1552, 560], [1592, 585], [1630, 585], [1645, 600], [1552, 600]]],
  [BLACK, [[1200, 594], [1510, 598], [1594, 660], [1560, 680], [1655, 740], [1580, 740], [1480, 680], [1440, 680], [1525, 740], [1290, 740], [1240, 660]]], [BLACK, [[1552, 600], [1645, 600], [1728, 660], [1640, 662]]],
  [BLACK, [[1290, 755], [1400, 755], [1490, 820], [1300, 820]]], [DARK, [[1400, 755], [1675, 755], [1777, 820], [1490, 820]]],
];
/** px: the picture's width. */
export function graphic(px = 2048) {
  const c = document.createElement('canvas'), [x0, y0, w, h] = AREA, k = px / w; c.width = px; c.height = Math.round(2 * h * k);
  const g = c.getContext('2d'), half = c.height / 2; g.lineJoin = 'miter'; g.lineCap = 'butt';
  for (const side of [0, 1]) {                       // 0: passenger's, the canvas' upper half
    const at = ([p, q]) => [(X(p) - x0) * k, half * (side + 1) - (Y(q) - y0) * k];
    for (const [tone, P] of SHAPES) { g.fillStyle = tone; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p))); g.closePath(); g.fill(); }
    // the name, which reads from its own side: on the passenger's side forward is to the right, so the picture is drawn mirrored there
    const W = MARKS.RAPTOR, size = 43, [mx, m0] = at([582, 226]), my = m0 - 13 * k, s = side ? 1 : -1;
    const put = () => { g.beginPath(); for (const { o, h } of W.parts) for (const P of [o, ...h]) { P.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](mx + s * (a - W.w / 2) * size * k, my - (b - 0.5) * size * k)); g.closePath(); } };
    for (const [tone, wide] of [[BLACK, 11], [LIGHT, 7.5]]) { g.strokeStyle = tone; g.lineWidth = wide * k; put(); g.stroke(); } g.fillStyle = BLACK; put(); g.fill('evenodd');
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
