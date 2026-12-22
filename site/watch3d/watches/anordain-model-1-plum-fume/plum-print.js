// The print of the 41 mm Model 1 Plum Fumé's dial, drawn on a canvas as how much ink covers each point. Millimetres on the dial.
// Shapes: anOrdain's fumé numerals, drawn over the maker's line drawing of this size (plum-line-drawing-large.webp), whose hands
// hide the middle of the 6 and of the 2 (the 2 is the 2 of the 12). Places and sizes: the maker's photograph of this very version
// (M1-Large-Plum-Fume-black-cord.webp), where the figures stand further in than on the drawing; the two agree to 0.05 mm after that.
import { WORDMARK } from '../anordain-model-1-porcelain/back.js';

// The big numerals in thousandths of a millimetre on the drawing, from the left edge and the line they stand on.
const ONE = 'M1010 0L440 0L440 2400C330 2250 180 2160 0 2110L0 2310C260 2380 430 2560 470 2970L1010 2970Z';
const TWO = 'M20 0L1750 0L1750 580L320 580C420 800 650 1010 920 1190C1330 1440 1760 1700 1760 2240C1760 2720 1400 3010 900 3010C330 3010 0 2640 0 2110C0 2000 8 1900 22 1800L588 2045C570 2130 566 2240 576 2370C600 2660 720 2860 880 2860C1080 2860 1190 2660 1190 2330C1190 1900 1010 1560 720 1260C420 960 60 720 20 0Z';
const FOUR = 'M1020 0L1600 0L1600 730L1980 730L1980 890L1600 890L1600 2970L1030 2970L0 760L0 730L1020 730ZM1020 890L220 890L1020 2510Z';
const SIX = 'M1970 1960L1405 2215C1400 2640 1290 2940 1050 2940C740 2940 570 2400 560 1670C700 1800 880 1860 1090 1860C1660 1860 2010 1480 2010 930C2010 350 1620 0 1030 0C380 0 0 600 0 1500C0 2460 420 3060 1080 3060C1650 3060 1980 2640 1980 2080ZM632 1407C675 1502 827 1597 1008 1597C1330 1597 1482 1331 1482 913C1482 428 1330 153 1093 153C789 153 618 609 632 1407Z';
const EIGHT = 'M1330 1660C1650 1800 1830 2010 1830 2300C1830 2760 1480 3050 970 3050C440 3050 50 2740 50 2280C50 1960 250 1740 550 1560C200 1410 0 1140 0 780C0 300 390 0 950 0C1530 0 1920 310 1920 800C1920 1200 1680 1480 1330 1660Z'
  + 'M1020 1793C1182 1907 1315 2106 1315 2382C1315 2667 1144 2847 916 2847C697 2847 545 2686 545 2410C545 2125 716 1945 1020 1793ZM898 1431C1248 1275 1442 1081 1442 761C1442 402 1267 179 1015 179C743 179 568 412 568 752C568 1023 685 1275 898 1431Z';
const NOUGHT = 'M1075 -40C1669 -40 2150 645 2150 1490C2150 2335 1669 3020 1075 3020C481 3020 0 2335 0 1490C0 645 481 -40 1075 -40ZM1070 125C788 125 560 736 560 1490C560 2244 788 2855 1070 2855C1352 2855 1580 2244 1580 1490C1580 736 1352 125 1070 125Z';
// hour, whether it is turned to be read from below, and its figures: [outline, left, foot] round the point at BIG_R on the hour's line
const BIG_R = 11.81, BIG_K = 0.986, BIG = [
  [12, 0, [ONE, -1.71, -1.45], [TWO, -0.18, -1.45]], [2, 0, [TWO, -0.87, -1.47]], [4, 1, [FOUR, -0.98, -1.46]],
  [6, 1, [SIX, -1, -1.52]], [8, 1, [EIGHT, -0.93, -1.53]], [10, 0, [ONE, -1.78, -1.46], [NOUGHT, -0.4, -1.46]],
];
// The small figures: even strokes, in hundredths of a millimetre round their own middle line, standing on y 0.
const SMALL = {
  0: 'M0 96C-18 96 -28 78 -28 51.5C-28 25 -18 7 0 7C18 7 28 25 28 51.5C28 78 18 96 0 96Z', 1: 'M8 0L8 103M-16 79C-7 80 0 86 3 98',
  2: 'M-22 74C-21 89 -12 96 0 96C14 96 22 87 22 73C22 52 -20 36 -23 7.2L30 7.2', 3: 'M-21 77C-20 90 -12 96 0 96C13 96 20 88 20 76C20 62 12 54.5 -3 54.5C14 54.5 22 45 22 31C22 16 14 7 0 7C-13 7 -21 14 -22 28',
  4: 'M13 0L13 62M13 27L-22 27L4 103', 5: 'M27 95.5L-15 95.5L-17 50C-10 59 -4 62 3 62C17 62 22 50 22 35C22 18 14 7 0 7C-13 7 -20 14 -22 28',
};
const SMALL_R = 15.75, SMALL_LINE = 0.145;   // the radius of the figures' middles
// minute, middle of the tens, middle of the units, right of the minute's line; the lower ones are turned to be read from below
const MINUTES = [[5, -0.62, 0.51], [10, -0.48, 0.565], [15, -0.485, 0.5], [20, -0.565, 0.6], [25, -0.565, 0.52], [35, -0.525, 0.54], [40, -0.485, 0.59], [45, -0.505, 0.49], [50, -0.6, 0.59], [55, -0.55, 0.53]];
const TURNED = [20, 25, 35, 40];

// VITREOUS ENAMEL in even strokes with round ends, 100 high, each letter round its own middle, and where it stands along the arc
const PLAIN = {
  V: 'M-28 100L0 0L28 100', I: 'M0 0L0 100', T: 'M0 0L0 100M-25 100L25 100', R: 'M-21 0L-21 100L0 100C28 100 28 52 0 52L-21 52M3 52L22 0', E: 'M20 100L-18 100L-18 0L20 0M-18 52L17 52',
  O: 'M0 100C-19 100 -28 80 -28 50C-28 20 -19 0 0 0C19 0 28 20 28 50C28 80 19 100 0 100Z', U: 'M-26 100L-26 34C-26 10 -16 0 0 0C16 0 26 10 26 34L26 100', S: 'M21 78C18 94 11 100 0 100C-14 100 -21 91 -21 77C-21 48 23 56 23 26C23 9 14 0 0 0C-13 0 -22 8 -23 25',
  N: 'M-26 0L-26 100L26 0L26 100', A: 'M-27 0L0 100L27 0M-18 32L18 32', M: 'M-37 0L-37 100L0 4L37 100L37 0', L: 'M-18 100L-18 0L21 0',
};
const PLAIN_AT = [['V', -5.035], ['I', -4.42], ['T', -3.91], ['R', -3.13], ['E', -2.41], ['O', -1.66], ['U', -0.81], ['S', -0.02], ['E', 1.07], ['N', 1.86], ['A', 2.69], ['M', 3.64], ['E', 4.59], ['L', 5.3]];
const PLAIN_R = 16.21, PLAIN_K = 0.0080, PLAIN_LINE = 0.135;     // the letters' feet, outward; they stand towards the middle
// the maker's name: its letters are the ones engraved on the back; the ring is drawn heavier here
const NAME_R = 15.25, NAME_K = 0.0033, RING = { x: -0.835, r: 15.67, out: 0.5, line: 0.075 };

const RAD = Math.PI / 180;

/** Paints the whole print, white on black, on a square canvas whose half width is `reach` mm. */
export function paintPlum(canvas, reach) {
  const g = canvas.getContext('2d'), k = canvas.width / (2 * reach);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(k, 0, 0, -k, canvas.width / 2, canvas.height / 2);
  g.fillStyle = g.strokeStyle = '#fff'; g.miterLimit = 3;
  const within = (fn) => { g.save(); fn(); g.restore(); };
  const stand = (deg, r, turned) => { g.rotate(-deg * RAD); g.translate(0, r); if (turned) g.rotate(Math.PI); };   // up is outward, or inward when turned
  const line = (m, from, to, w) => within(() => { stand(m * 6, 0); g.fillRect(-w / 2, from, w, to - from); });

  for (const [h, turned, ...figures] of BIG) for (const [d, x, y] of figures) within(() => { stand(h * 30, BIG_R, turned); g.translate(x, y); g.scale(BIG_K / 1000, BIG_K / 1000); g.fill(new Path2D(d), 'evenodd'); });
  for (let m = 0; m < 60; m++) {
    if (m === 0) { line(m, 14.08, 14.9, 0.15); line(m, 16.56, reach, 0.15); }                           // broken by the name
    else if (m === 30) { line(m, 14.08, 14.95, 0.15); line(m, 16.64, reach, 0.15); }                    // and by the words
    else if (m % 5 === 0) line(m, m % 10 ? 11.84 : 14.08, reach, 0.15);
    else if (m > 2 && m < 58 && (m < 27 || m > 33)) line(m, 15.26, 16.22, 0.14);
  }
  g.lineJoin = 'miter'; g.lineCap = 'butt';
  for (const [m, ...at] of MINUTES) {
    const text = String(m).padStart(2, '0'), turned = TURNED.includes(m);
    at.forEach((x, i) => within(() => { stand(m * 6, SMALL_R, turned); g.translate(x, -0.5); g.scale(0.0097, 0.0097); g.lineWidth = SMALL_LINE / 0.0097; g.stroke(new Path2D(SMALL[text[i]])); }));
  }
  for (const [x, d] of WORDMARK.letters) {
    if (x === 681) continue;                                                                             // the ring
    const box = { 64: 94, 297: 100, 873: 69, 1022: 99, 1266: 94, 1510: 40, 1628: 100 }[x], at = (x + box - WORDMARK.middle) * NAME_K + 0.017;
    within(() => { stand(at / 15.9 / RAD, NAME_R); g.scale(NAME_K, NAME_K); g.translate(-box, 0); g.fill(new Path2D(d), 'evenodd'); });
  }
  within(() => { stand(RING.x / 15.9 / RAD, RING.r); g.lineWidth = RING.line; g.beginPath(); g.arc(0, 0, RING.out - RING.line / 2, 0, 7); g.stroke(); });
  g.lineCap = g.lineJoin = 'round';
  for (const [c, x] of PLAIN_AT) within(() => { stand(180 - x / 16 / RAD, PLAIN_R, true); g.scale(PLAIN_K, PLAIN_K); g.lineWidth = PLAIN_LINE / PLAIN_K; g.stroke(new Path2D(PLAIN[c])); });
}
