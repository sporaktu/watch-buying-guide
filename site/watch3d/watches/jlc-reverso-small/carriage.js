// The Reverso's carriage, in the watch's axes: the plate with its perlaged floor, the two lug blocks with the walls the case slides between, and the
// strap's bars with their quick-release levers. It stays still while the case turns over.
// Sources: [M] maker, [R] read off a named picture, [E] estimate.
//   open 1, open 2  the two press pictures of the Q2608142 with its case half turned over: the 9 o'clock half of the floor and the 3 o'clock half
//   outside         the outside of the previous small model, the Q2608440, set straight on the corners of its strap slots (40 px a mm)
//   end             the lug end of the same watch, 34.6 px a mm        side  the crown side of the Q2608442, 97 px a mm of height
import * as THREE from '../../vendor/three.module.js';
import { BrushedMaterial } from '../../kit/brushed.js';
import { BRUSH_TILE, TAU, gridGeo, lathe, merge, xform, rng } from '../../kit/geo.js';
import { D, lugHalf, lugCrestZ, lugFacetZ, lugUnderZ, lugFrontZ } from './dims.js';
import { lifted } from './finish.js';
import { emblemOutline, drawWordmark } from './logo.js';

const P = {
  // NOT IN DIMS: the plate is narrower than dims.js has it (floorX 9.05, floorEdge 9.55, plateX 10). Three pictures agree: outside: its flat is 8.0 to 8.2
  // either side of the middle, hardly wider than the 15.17 slot; end: the lugs' feet stand 8.1 out; open 1 and 2, fitted again with the edges
  // of the plate and the 68 middles of the perlage: floor to 7.75, bevel to 8.1, side at 8.2.
  floorX: 7.75, edgeX: 8.1, sideX: 8.2,
  // NOT IN DIMS: the floor lies deeper than -0.12. side: the brushed bevel begins no higher than -0.39; open 1 and 2: their bevels are half as wide as
  // a fall from -0.12 would make them (the fit gives -0.64).
  floor: -0.4,
  round: 0.14,           // NOT IN DIMS: open 1: the bright line along the plate's lower edge is 0.12 to 0.15 wide (underRound 0.35)
  footX: 8.1,            // [R] end: the lugs' feet at the tips
  stripY: 12.24, grooveIn: 12.35, grooveOut: 12.45, grooveDeep: 0.1,   // [R] open 2: a plain strip beyond the discs, then a fine groove along the wall's foot
  // the perlage [R]: 68 middles measured in open 1 and 2. 8 across by 8 along, on a square grid with a disc either side of the middle; radius 1.7 to 2.1.
  // The outer disc lies over the inner one, on both halves, and each row over the row below it (towards 6)
  discs: 8, rows: 8, pitchX: 2.2, pitchY: 2.72, discR: 2.0,
  // the end walls, z above the case's underside [R] open 1 and 2, +-0.3
  stepZ: 0.7, faceIn: 0.1, lip: 0.12,
  slotLow: 2.35, slotHigh: 3.42, slotDeep: 0.48, slotEnd: 9.72,        // the studs' groove; it must take a stud 1.0 across, 0.35 long
  seatR: 1.02,           // the shallow seat of the case's ball, at D.ballX: its rim shows above the groove in both pictures
  ballX: 8.85, ballZ: 2.2, ballR: 0.5, ballTop: 0.28,                  // the small sprung ball at the groove's lower lip, and how far its top lies behind the wall
  holeX: 9.35, holeZ: 1.35, holeR: 0.42,
  // the strap slot [R] end: a brushed strip under the front's edge, then a dark one [E] heights
  slotTurn: 2.9, slotKnee: 2.3,
  tipDrop: 0.32,         // [R] front: the tips' outer corners are rounded off this much
  joint: 0.035,          // [R] side
  leverX: 5.15, leverY: 15.05, leverR: 0.5,        // NOT IN DIMS: outside: the levers' middles; side: 1.0 across. At D.leverY (14.6) one would stand in the slot's wall
};

const mm = (v) => v / BRUSH_TILE;
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

// ------------------------------------------------------------------------------------------------ the marks on the outside
// SWISS MADE: the outlines of jlc-master-control-chronometre-date/back.js, bent straight. x 0 to 1000 across, y up from the feet, holes by the even-odd rule.
const SWISS = '6,6,10,5,17,7,27,5,39,4,53,5,62,8,71,16,76,33,73,44,60,58,43,67,31,75,26,79,25,83,27,93,33,95,43,95,55,87,63,75,69,73,72,77,71,91,70,100,66,104,64,105,52,104,41,108,23,107,16,104,8,96,3,88,3,81,4,74,8,65,17,56,50,36,54,31,55,26,53,20,45,15,35,14,20,22,15,26,9,34,3,36,1,34,0,29;126,13,132,9,136,8,143,14,154,44,154,48,150,49,150,56,155,65,156,71,157,72,163,71,163,69,158,66,158,65,166,64,168,65,167,70,169,71,171,71,172,67,169,60,166,59,161,61,159,58,156,53,163,48,169,32,172,28,173,22,180,9,185,5,188,5,194,15,203,42,214,65,217,76,218,80,223,86,225,93,231,97,230,104,226,105,215,104,206,106,199,103,199,98,207,93,207,86,192,49,189,46,187,46,185,49,170,86,169,91,176,100,174,105,135,106,130,104,129,101,130,98,142,92,151,76,143,52,141,48,138,47,135,49,117,90,117,93,123,99,122,104,118,105,97,106,85,105,83,103,82,99,84,96,92,91,98,80,100,72,107,60;243,5,245,4,267,2,282,3,286,6,285,11,275,17,274,28,274,89,277,94,286,98,287,102,284,105,246,106,241,105,237,103,239,98,249,92,251,87,252,22,250,15,242,10;303,3,306,1,314,5,335,1,352,3,361,8,369,17,372,23,372,36,368,46,358,54,330,72,322,79,320,84,324,93,329,94,336,94,343,92,350,87,358,73,362,70,365,70,367,73,368,79,365,96,366,102,364,104,358,106,351,102,334,106,319,107,308,101,302,93,298,81,302,65,314,54,343,38,348,33,350,26,349,20,343,14,330,14,316,21,306,30,304,36,298,37,296,35,296,31,299,9;390,4,393,3,399,5,421,1,436,2,441,5,445,5,455,13,460,28,460,37,457,43,447,53,411,76,408,82,410,89,414,93,420,95,426,93,436,88,448,73,453,72,455,76,456,82,454,100,451,103,437,103,423,106,408,106,397,102,390,94,386,85,386,77,390,64,401,54,431,38,437,30,438,23,434,16,428,14,421,13,406,18,390,35,386,36,384,33,384,27,386,14;522,4,528,1,544,1,556,2,560,4,559,9,551,13,547,17,546,28,546,60,550,57,557,44,560,42,578,7,583,5,587,6,590,9,597,26,598,30,601,33,601,36,597,36,595,39,600,44,605,58,608,60,609,58,606,51,607,49,617,64,619,62,620,56,620,17,618,14,611,9,610,6,611,3,622,1,652,1,654,4,654,7,643,16,642,36,643,48,642,70,643,84,645,90,648,92,653,93,656,95,656,100,649,105,627,105,619,100,607,79,595,48,590,41,587,39,582,43,561,88,552,102,545,105,520,103,518,100,518,98,528,90,532,78,530,69,533,29,532,14,524,10;668,3,674,0,698,1,699,6,693,14,693,19,698,32,704,34,711,33,729,33,734,31,742,16,741,12,736,7,736,4,739,2,750,1,763,0,768,3,769,6,774,6,773,10,765,18,739,74,736,77,725,101,723,104,719,105,716,104,712,100,709,91,684,33,676,17,674,13,668,10;707,49,713,66,717,67,725,53,725,48,713,45,709,46;789,4,792,3,795,6,799,2,804,0,851,2,858,4,870,8,875,14,880,15,893,32,895,45,893,68,889,77,881,87,872,94,859,101,843,104,822,104,817,102,813,104,794,104,783,103,781,100,782,97,792,92,796,84,798,20,797,14,790,8;822,15,820,47,819,54,819,75,818,82,818,89,824,92,836,90,854,84,863,76,867,69,870,59,870,44,865,29,861,23,852,16,836,13,827,13;908,4,911,1,922,0,949,2,975,0,987,2,994,6,1000,22,1000,26,996,29,993,28,981,15,970,12,957,12,945,13,942,15,941,21,940,40,941,44,943,46,949,47,966,46,972,44,978,35,983,35,985,39,984,47,985,65,983,68,980,70,976,69,969,60,948,58,942,60,938,64,939,89,943,91,952,93,967,92,979,88,982,85,986,78,990,77,993,78,994,81,992,85,988,87,991,87,993,91,991,94,988,94,986,100,978,102,960,102,926,104,909,103,905,102,903,99,905,96,914,90,915,88,917,59,918,54,918,34,919,28,918,15,915,12,909,8;934,39,933,46,937,51,939,51,939,48,936,45,936,39';
// Roman letters for "3 bar" and the seal: [advance, outlines], in thousandths of the type size, capitals 660 high.
const GLYPHS = {
  '0': [500, '462,330,408,75,247,-10,156,12,91,77,51,184,38,330,51,474,91,579,157,643,251,665,342,644,408,580,448,475,462,330;372,330,365,465,342,557,304,609,247,626,193,610,156,561,135,470,128,330,135,189,156,96,193,46,247,29,303,47,342,100,365,193,372,330'],
  '1': [500, '306,39,440,26,440,0,88,0,88,26,222,39,222,573,90,526,90,552,281,660,306,660'],
  '3': [500, '461,178,446,99,400,40,327,3,229,-10,139,-5,53,11,48,149,80,149,102,57,125,47,156,39,190,33,221,31,288,40,334,66,362,113,371,183,363,240,337,281,294,307,233,318,163,322,163,362,233,366,281,376,314,400,334,440,341,495,334,552,312,591,275,614,221,621,195,619,167,614,140,606,117,595,100,515,68,515,68,641,113,652,151,658,186,661,221,662,379,622,431,501,422,440,394,393,349,360,288,343,365,325,419,292,450,243,461,178'],
  'b': [500, '374,242,366,321,343,376,303,409,246,420,217,419,189,415,165,409,148,404,148,40,193,34,246,32,304,45,344,85,366,151,374,242;67,660,0,672,0,694,148,694,148,530,147,492,145,433,200,462,268,471,351,457,412,414,449,343,462,242,448,133,407,54,340,6,248,-10,204,-7,156,0,108,10,67,24'],
  'a': [444, '227,469,292,462,338,438,364,400,373,344,373,34,430,22,430,0,304,0,295,46,232,4,153,-10,65,24,35,127,40,169,53,203,76,229,110,249,158,261,223,266,292,268,292,340,288,381,275,410,253,427,221,432,174,426,132,409,115,352,88,352,88,452,162,465,227,469;292,234,228,232,173,224,139,207,122,176,116,130,134,65,186,44,217,46,243,52,268,60,292,71'],
  'r': [333, '324,471,324,347,303,347,275,401,248,399,217,394,186,387,159,377,159,34,238,22,238,0,20,0,20,22,78,34,78,425,20,437,20,459,154,459,158,402,193,426,238,449,282,466,317,471'],
  'H': [722, '29,0,29,26,113,39,113,616,29,629,29,655,291,655,291,629,207,616,207,359,515,359,515,616,431,629,431,655,693,655,693,629,609,616,609,39,693,26,693,0,431,0,431,26,515,39,515,315,207,315,207,39,291,26,291,0'],
  'O': [722, '143,328,156,192,196,100,263,47,361,29,458,47,526,100,566,192,579,328,566,463,526,554,458,606,361,623,263,606,196,554,156,463,143,328;41,328,121,579,361,662,500,641,600,577,661,473,681,328,661,182,599,76,499,12,361,-10,224,12,123,75,62,181,41,328'],
  'U': [722, '566,616,478,629,478,655,701,655,701,629,617,616,617,225,601,122,552,49,473,5,365,-10,251,5,170,49,121,120,105,216,105,616,21,629,21,655,283,655,283,629,199,616,199,223,242,89,372,45,455,56,516,89,553,145,566,221'],
  'R': [667, '207,287,207,39,306,26,306,0,35,0,35,26,113,39,113,616,29,629,29,655,312,655,418,644,493,613,537,559,552,480,543,419,516,367,474,327,417,301,595,39,666,26,666,0,509,0,325,287;455,473,445,537,418,579,368,603,291,611,207,611,207,331,293,331,368,339,418,364,445,407,455,473'],
  'S': [556, '68,176,100,176,117,88,141,66,179,47,223,34,266,30,327,39,373,65,402,106,411,161,407,193,396,219,379,240,357,258,331,273,302,285,271,296,239,307,207,319,176,332,147,348,121,367,99,390,82,419,71,453,67,495,82,565,125,618,195,651,288,662,371,657,460,641,460,505,428,505,411,585,355,612,288,621,230,614,186,594,158,563,149,521,153,492,164,468,181,449,203,432,229,419,258,407,289,396,322,385,354,372,385,359,414,342,440,322,462,297,479,268,490,232,494,189,480,105,436,42,365,3,269,-10,216,-7,163,0,112,10,68,25'],
  'C': [667, '378,-10,236,12,130,77,63,181,41,320,62,468,126,575,233,640,380,662,486,656,599,637,602,494,570,494,555,579,518,598,476,612,430,620,384,623,275,605,201,549,157,455,143,321,158,195,203,103,277,47,379,28,433,31,484,41,528,57,562,77,580,175,612,175,609,21,497,-2,378,-10'],
  'N': [722, '564,616,476,629,476,655,699,655,699,629,615,616,615,0,568,0,164,589,164,39,252,26,252,0,29,0,29,26,113,39,113,616,29,629,29,655,227,655,564,170'],
  'T': [611, '154,0,154,26,258,39,258,613,233,613,129,610,64,603,51,501,18,501,18,655,594,655,594,501,561,501,548,603,525,606,484,609,432,611,376,612,352,612,352,39,456,26,456,0'],
  'L': [611, '308,629,207,616,207,42,336,42,426,44,489,52,519,188,551,188,542,0,29,0,29,26,113,39,113,616,29,629,29,655,308,655'],
};
const CAP = 660;
// The water-resistance fish [R] outside, enlarged to 160 px a mm: its outline, in mm from the outside's middle, x to the right as seen, y up.
const FISH = [[208, 143], [262, 129], [320, 124], [380, 124], [418, 90], [465, 65], [448, 92], [454, 122], [520, 140], [585, 155], [640, 127], [720, 108], [820, 102], [742, 122], [692, 168], [660, 215], [620, 194], [580, 183], [510, 198], [440, 212], [380, 219], [325, 216], [270, 195], [235, 168]].map(([x, y]) => [x / 160 - 3, 0.8 - y / 160]);

const trace = (c, text, k = 1, x = 0, y = 0) => {
  for (const l of text.split(';')) { const v = l.split(','); for (let i = 0; i < v.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x + v[i] * k, y + v[i + 1] * k); c.closePath(); }
};
/** A line of the roman letters, fitted to a width; on a circle of radius R when one is given (R > 0: feet towards its middle, R < 0: tops). */
function letters(c, text, cap, width, x, y, R = 0) {
  const k = cap / CAP, all = [...text].map((ch) => (ch === ' ' ? [300, ''] : GLYPHS[ch])), sum = all.reduce((a, g) => a + g[0] * k, 0), gap = (width - sum) / (all.length - 1);
  let at = -width / 2;
  for (const [w, outline] of all) {
    const mid = at + (w * k) / 2;
    c.save();
    if (R) { const a = mid / Math.abs(R), s = Math.sign(R); c.translate(x + Math.abs(R) * Math.sin(a), y + R * (Math.cos(a) - 1)); c.rotate(-a * s); } else c.translate(x + mid, y);
    c.beginPath(); if (outline) trace(c, outline, k, (-w * k) / 2, 0); c.fill('evenodd');
    c.restore();
    at += w * k + gap;
  }
}
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); };

/** All the marks, white on black, seen from behind with 12 up; the canvas's unit is a millimetre, y up. Places and sizes [R] outside.
 *  The reference and the serial number between the seal and SWISS MADE belong to the watch in that picture and are left out. */
function drawMarks(c) {
  c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = 'round';
  c.save(); c.translate(0, 8.57); poly(c, emblemOutline(2.65)); c.fill(); c.restore();
  drawWordmark(c, 0.02, 6.32, 13.0);
  c.lineWidth = 0.075; poly(c, FISH); c.stroke();
  letters(c, '3 bar', 0.66, 1.9, 0.05, -1.5);
  const sx = 0.06, sy = -3.47;
  c.lineWidth = 0.085; c.beginPath(); c.ellipse(sx, sy, 2.34, 1.44, 0, 0, TAU); c.stroke();
  letters(c, '1000 HOURS', 0.5, 3.5, sx, sy + 0.76, 2.91);
  letters(c, 'CONTROL', 0.5, 3.15, sx, sy - 1.28, -2.97);
  c.save(); c.translate(sx, sy); poly(c, emblemOutline(1.9)); c.fill(); c.restore();
  c.beginPath(); trace(c, SWISS, 5.26 / 1000, 0.07 - 2.63, -9.18); c.fill('evenodd');
}

// ------------------------------------------------------------------------------------------------ painted surfaces
function texture(data, w, h, { srgb = false, repeat = false, aniso = 8 } = {}) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

/**
 * The floor's perlage: each disc is a field of circular scratches, slightly dished, and the last one ground wins the pixel. The normal map holds the
 * scratches and the dish; the second map tells the metal which way the scratches run, so that the light opens into a bow tie in every disc at any
 * distance. u along x, v along y.
 */
function paintPerlage(halfX, halfY, most, aniso) {
  const H = most, W = Math.round((H * halfX) / halfY / 4) * 4, k = H / (2 * halfY), N = new Uint8Array(W * H * 4), h = H / 2, w = W / 2, G = new Uint8Array(w * h * 4), rand = rng(1931);
  for (let i = 0; i < W * H; i++) { N[4 * i] = N[4 * i + 1] = 128; N[4 * i + 2] = N[4 * i + 3] = 255; }
  for (let i = 0; i < w * h; i++) { G[4 * i] = 255; G[4 * i + 1] = 128; G[4 * i + 2] = 40; G[4 * i + 3] = 255; }
  const list = [], n = P.discs / 2;
  for (let row = -1; row <= P.rows; row++) for (let i = 0; i < P.discs; i++) {
    const col = i - n + 0.5, y = (P.rows / 2 - 0.5 - row) * P.pitchY;
    if (row >= 0 && row < P.rows) list.push({ x: col * P.pitchX + (rand() - 0.5) * 0.08, y: y + (rand() - 0.5) * 0.08, order: -row * 100 + Math.abs(col) * 10 + (col > 0 ? 1 : 0) });
  }
  list.sort((a, b) => a.order - b.order);
  const R = P.discR * k, M = Math.ceil(R) + 2;
  for (const d of list) {
    // the slope across the scratches by radius: broad rings the eye still sees at arm's length, and fine ones
    const ring = new Float32Array(M + 1), warp = new Float32Array(M + 1); let a = 0, b = 0;
    for (let i = 0; i <= M; i++) { if (i % 3 === 0) a = (rand() - 0.5) * 0.26; if (i % 13 === 0) b = (rand() - 0.5) * 0.16; ring[i] = a + b; warp[i] = rand() * TAU; }
    const lean = [(rand() - 0.5) * 0.03, (rand() - 0.5) * 0.03], cx = (d.x + halfX) * k, cy = (d.y + halfY) * k;
    const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.sqrt(dx * dx + dy * dy); if (r > R) continue;
      const ux = dx / Math.max(r, 1e-3), uy = dy / Math.max(r, 1e-3), t = r / R, i = r | 0;
      let s = ring[i] * (0.65 + 0.35 * Math.sin(warp[(i / 5) | 0] + 3 * Math.atan2(uy, ux))) * Math.min(1, r / 4) + 0.05 * t;
      if (R - r < 2) s += 0.14;                                     // the disc's own rim, a hair deeper than the one it lies on
      const nx = s * ux + lean[0], ny = s * uy + lean[1], l = 127 / Math.sqrt(1 + nx * nx + ny * ny), o = 4 * (y * W + x);
      N[o] = 128 + nx * l; N[o + 1] = 128 + ny * l; N[o + 2] = 128 + l;
      if (!(x & 1) && !(y & 1)) { const q = 4 * ((y >> 1) * w + (x >> 1)); G[q] = 128 + 127 * ux; G[q + 1] = 128 + 127 * uy; G[q + 2] = 255 * smooth((r - 2) / 8); }
    }
  }
  return { normal: texture(N, W, H, { aniso }), grain: texture(G, w, h, { aniso }) };
}

/** The outside: brushed along the watch, the marks cut into it. u along y (the grain), v along x, as the kit's brushed steel. */
function paintOutside(halfX, halfY, most, aniso) {
  const W = most, k = W / (2 * halfY), H = Math.round((W * halfX) / halfY / 4) * 4, cv = document.createElement('canvas');
  cv.width = H; cv.height = W;                                       // upright, as seen from behind
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000'; c.fillRect(0, 0, H, W); c.setTransform(k, 0, 0, -k, H / 2, W / 2); drawMarks(c);
  const src = c.getImageData(0, 0, H, W).data, N = new Uint8Array(W * H * 4), C = new Uint8Array(W * H * 4), cut = new Float32Array(W * H), rand = rng(833);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) cut[j * W + i] = src[4 * ((W - 1 - i) * H + (H - 1 - j))] / 255;     // x runs against what is seen from behind
  // the brushing: long strokes, each a slope across the grain and a shade
  const lean = new Float32Array(W * H), shade = new Float32Array(W * H);
  for (let n = 0; n < H * 14; n++) {
    const j = Math.floor(rand() * H), len = (3 + rand() * 14) * k, i0 = Math.floor(rand() * (W + len) - len), s = (rand() - 0.5) * 0.2, v = (rand() - 0.5) * 0.09;
    for (let i = Math.max(0, i0), e = Math.min(W, i0 + len); i < e; i++) { const o = j * W + i; lean[o] = lean[o] * 0.6 + s; shade[o] = shade[o] * 0.6 + v; }
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = j * W + i, ip = Math.min(W - 1, i + 1), im = Math.max(0, i - 1), jp = Math.min(H - 1, j + 1), jm = Math.max(0, j - 1);
    const gx = (cut[j * W + ip] - cut[j * W + im]) * 0.8, gy = (cut[jp * W + i] - cut[jm * W + i]) * 0.8 + lean[o] * (1 - cut[o]), l = 127 / Math.sqrt(1 + gx * gx + gy * gy);
    N[4 * o] = 128 + gx * l; N[4 * o + 1] = 128 + gy * l; N[4 * o + 2] = 128 + l; N[4 * o + 3] = 255;
    const e = Math.min(1, Math.hypot(gx, gy - lean[o])), g = Math.max(0, Math.min(255, 255 * (0.95 + shade[o]) * (1 - 0.3 * cut[o]) * (1 - 0.5 * e)));
    C[4 * o] = C[4 * o + 1] = C[4 * o + 2] = g; C[4 * o + 3] = 255;
  }
  return { normal: texture(N, W, H, { aniso }), color: texture(C, W, H, { srgb: true, aniso }) };
}

/** Sandblasting: a fine even grain, one tile 2.4 mm. */
function paintGrain(aniso) {
  const n = 256, h = new Float32Array(n * n), N = new Uint8Array(n * n * 4), rand = rng(77), at = (i, j) => h[((j + n) % n) * n + ((i + n) % n)];
  for (let q = 0; q < n * n; q++) h[q] = rand();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const s = (a, b) => at(i + a, j + b) + at(i + a + 1, j + b) + at(i + a, j + b + 1), gx = (s(1, 0) - s(-1, 0)) * 0.24, gy = (s(0, 1) - s(0, -1)) * 0.24, l = 127 / Math.sqrt(1 + gx * gx + gy * gy), o = 4 * (j * n + i);
    N[o] = 128 + gx * l; N[o + 1] = 128 + gy * l; N[o + 2] = 128 + l; N[o + 3] = 255;
  }
  return texture(N, n, n, { repeat: true, aniso });
}

// ------------------------------------------------------------------------------------------------ shapes
/** A flat face from outlines in a plane: at([a, b]) gives the point, n the normal, uv([a, b]) the coordinates. */
function flat(outline, holes, at, n, uv = (p) => [mm(p[0]), mm(p[1])]) {
  const v = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), all = [outline, ...holes].flat(), tri = THREE.ShapeUtils.triangulateShape(v(outline), holes.map(v)), A = [], N = [], U = [], idx = [];
  for (const p of all) { A.push(...at(p)); N.push(...n); U.push(...uv(p)); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(...n);
  for (const [i, j, k] of tri) {
    a.fromArray(A, 3 * i); b.fromArray(A, 3 * j).sub(a); c.fromArray(A, 3 * k).sub(a);
    if (b.cross(c).dot(m) > 0) idx.push(i, j, k); else idx.push(i, k, j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
  return g;
}
/** A grid whose faces are turned the way `out` points (a vector, or a function of the point). uv defaults to millimetres along its first direction. */
function sheet(ni, nj, pos, out, uv = null) {
  const q = [0, 0, 0], g0 = gridGeo(ni, nj, pos, uv || ((i, j, o) => { pos(i, j, q); o[0] = mm(q[1]); o[1] = mm(q[0] + q[2]); })), p = g0.attributes.position, n = g0.attributes.normal, x = g0.index;
  let sum = 0; const o = typeof out === 'function' ? out : () => out;
  for (let i = 0; i < p.count; i++) { const v = o(p.getX(i), p.getY(i), p.getZ(i)); sum += n.getX(i) * v[0] + n.getY(i) * v[1] + n.getZ(i) * v[2]; }
  if (sum < 0) { for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; for (let i = 0; i < x.count; i += 3) { const a = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, a); } }
  return g0;
}
/** Strips between points of a polyline in (a, z), each flat, swept along the third direction from s0 to s1. */
const swept = (line, s0, s1, put, out, uv) => merge(line.slice(1).map((b, i) => sheet(2, 2, (u, v, o) => put(u ? b : line[i], v ? s1 : s0, o), out, uv)));
/** Grey levels for a part whose corners the light hardly reaches: at(x, y, z) from 0 to 1. */
const shaded = (g, at) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(at(p.getX(i), p.getY(i), p.getZ(i)), 3 * i, 3 * i + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const half = (g) => { const h = g.clone(); h.rotateZ(Math.PI); return merge([g, h]); };                // the block at 6 is the one at 12 turned round
const mirror = (g) => {                                                                               // the same on the other side of x = 0
  const h = g.clone(); h.scale(-1, 1, 1); const x = h.index;
  for (let i = 0; i < x.count; i += 3) { const a = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, a); }
  return merge([g, h]);
};

/** A block's side, leaning in from the edge of its front to its foot. */
const footX = (y) => P.sideX + (P.footX - P.sideX) * smooth((y - D.plateY) / (17.6 - D.plateY));
const sideX = (y, z) => { const top = lugFacetZ(y); return footX(y) + (lugHalf(y) - footX(y)) * Math.min(1, Math.max(0, (z - D.under) / (top - D.under))); };

function buildPlate(parts) {
  const Y = D.wallY + 0.02, F = P.floor;
  parts.floor.push(sheet(2, 2, (i, j, o) => { o[0] = (i ? 1 : -1) * P.floorX; o[1] = (j ? 1 : -1) * P.stripY; o[2] = F; }, [0, 0, 1], (i, j, o) => { o[0] = i; o[1] = j; }));
  // the fine groove along the walls' feet and the little slope up to the wall
  const end = [[P.stripY, F], [P.grooveIn, F - P.grooveDeep], [P.grooveOut, F], [D.wallY + 0.03, F + 0.12]];
  parts.bright.push(half(swept(end, -P.floorX, P.floorX, (p, x, o) => { o[0] = x; o[1] = p[0]; o[2] = p[1]; }, [0, 0, 1])));
  // the bevel along each side, a little rounded, brushed across [R] open 1, side
  const bevel = Array.from({ length: 9 }, (_, i) => { const t = i / 8, u = 1 - t, c = [P.edgeX - 0.06, F - 0.1]; return [u * u * P.floorX + 2 * u * t * c[0] + t * t * P.edgeX, u * u * F + 2 * u * t * c[1] + t * t * D.floorEdgeZ]; });
  parts.brushed.push(half(sheet(9, 2, (i, j, o) => { o[0] = bevel[i][0]; o[1] = j ? Y : -Y; o[2] = bevel[i][1]; }, [1, 0, 1], (i, j, o) => { o[0] = mm(bevel[i][0] - bevel[i][1]); o[1] = mm(j ? Y : -Y); })));
  // the ledge under it, the polished side and its rounded lower edge
  const Z = D.floorEdgeZ, S = P.sideX, r = P.round, arcs = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI / 2; return [S - r + r * Math.cos(a), D.under + r - r * Math.sin(a)]; });
  const long = (line, y) => sheet(line.length, 2, (i, j, o) => { o[0] = line[i][0]; o[1] = j ? y : -y; o[2] = line[i][1]; }, (x, y_, z) => [1, 0, z > Z - 0.02 ? 1 : -1]);
  parts.bright.push(half(merge([long([[P.edgeX, Z], [S - 0.03, Z]], Y), long([[S - 0.03, Z], [S, Z - 0.03]], Y), sheet(2, 2, (i, j, o) => { o[0] = S; o[1] = j ? D.wallY : -D.wallY; o[2] = i ? D.under + r : Z - 0.03; }, [1, 0, 0]), long(arcs, D.plateY)])));
  // the flat outside, out to the strap slots between the lugs. Its marks read upright from behind: u along y, v along x
  const X = S - r, T = D.slotX - P.joint, y0 = D.plateY, y1 = D.slotY, half2 = [X, y1];
  parts.outside.push(flat([[X, -y0], [X, y0], [T, y0], [T, y1], [-T, y1], [-T, y0], [-X, y0], [-X, -y0], [-T, -y0], [-T, -y1], [T, -y1], [T, -y0]], [], (p) => [p[0], p[1], D.under], [0, 0, -1], (p) => [0.5 + p[1] / (2 * half2[1]), 0.5 + p[0] / (2 * half2[0])]));
}

function buildBlock(parts) {
  const W = D.wallY, one = { flat: [], sharp: [], bright: [], brushed: [], blast: [], dark: [], satin: [], steel: [] }, X = D.slotX, J = P.joint;
  // --- the front: a strip across, and an arm each side of the slot whose outer corner is rounded off at the tip
  const drop = (u) => (u <= 0.35 ? 0 : P.tipDrop * (1 - Math.sqrt(Math.max(0, 1 - ((u - 0.35) / 0.65) ** 2)))), first = W + 0.05;
  // the front's slope across, evened out over up to 1.8 mm: the joints of dims.js's tables would show as waves in the mirror
  const slope = (a, y) => {
    const span = Math.min(0.9, Math.max(0.12, lugHalf(y) - 0.02 - a)), h = 0.06; let sum = 0, all = 0;
    for (let i = -8; i <= 8; i++) { const w = 1 - Math.abs(i) / 9, x = a + (span * i) / 9; sum += w * (lugFrontZ(x + h, y) - lugFrontZ(x - h, y)) / (2 * h); all += w; }
    return sum / all;
  };
  const normals = (g) => { const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), s = x < 0 ? -1 : 1, a = Math.min(Math.abs(x), lugHalf(y) - 0.02); const y1 = Math.min(y + 0.5, D.lugTip - 0.2), y0 = Math.max(W, y1 - 1); v.set(-s * slope(a, y), -(lugFrontZ(a, y1) - lugFrontZ(a, y0)) / (y1 - y0), 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
  const spread = (t) => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35);                              // more columns on the shoulders
  one.flat.push(normals(sheet(12, 97, (i, j, o) => { const y = first + (D.slotFrontY - first) * (i / 11), x = lugHalf(y) * spread(j / 48 - 1); o[0] = x; o[1] = y; o[2] = lugFrontZ(x, y); }, [0, 0, 1])));
  const tipY = (u) => D.lugTip - drop(u), arm = (u, y) => X + (lugHalf(y) - X) * u;
  one.flat.push(mirror(normals(sheet(30, 97, (i, j, o) => { const u = 1 - (1 - j / 96) ** 1.3, from = D.slotFrontY - 0.06, y = from + (tipY(u) - from) * (i / 29), x = arm(u, y); o[0] = x; o[1] = y; o[2] = lugFrontZ(x, y); }, [0, 0, 1]))));
  // its edge towards the case, taken off by a hair
  one.bright.push(sheet(2, 97, (i, j, o) => { const y = i ? W : first, x = lugHalf(first) * spread(j / 48 - 1); o[0] = x; o[1] = y; o[2] = lugFrontZ(x, first) - (i ? 0.05 : 0); }, [0, -1, 1]));
  // --- the tip's end face and the foot under the arm, in one sweep from the front's end round to the plate
  const foot = [[17.73, -0.1], [17.55, -0.7], [17.49, -0.92], [17.4, -1.1], [17.27, -1.29], [17.1, -1.45], [16.88, -1.55], [16.6, D.under], [D.plateY + J, D.under]];
  const under = (k, u) => { if (!k) { const y = tipY(u), x = arm(u, y); return [x, y, lugFrontZ(x, y)]; } const [y0, z] = foot[k - 1], y = y0 - drop(u) * (k < 3 ? 1 : k > 7 ? 0 : (8 - k) / 6); return [X + (sideX(y, z) - X) * u, y, z]; };
  const NU = 12, NK = foot.length + 1;
  one.bright.push(mirror(sheet(NK, NU + 1, (i, j, o) => { const p = under(i, 1 - (1 - j / NU) ** 1.3); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; }, (x, y, z) => [0, 0.6, z < -1.2 ? -1 : 0.1])));
  // --- the side facet, cut by the plate's L-shaped joint. Outer end: from the front's edge down to the foot's edge
  const zTop = lugFacetZ, y0 = D.plateY, tip = Array.from({ length: NK }, (_, k) => under(k, 1)).reverse(), tail = [], total = [0];
  for (let k = 1; k < tip.length; k++) total.push(total[k - 1] + Math.hypot(tip[k][1] - tip[k - 1][1], tip[k][2] - tip[k - 1][2]));
  tip.forEach((p, k) => tail.push({ t: total[k] / total[total.length - 1], p }));
  const low = tail.flatMap((a, k) => (k === 0 ? Array.from({ length: 6 }, (_, i) => ({ t: a.t + (tail[1].t - a.t) * i / 6, p: a.p.map((v, q) => v + (tail[1].p[q] - v) * i / 6) })) : [a])), yEnd = tipY(1);
  const facet = (p, o) => { o[0] = sideX(p[0], p[1]); o[1] = p[0]; o[2] = p[1]; }, side = [1, 0, -0.5];
  const wallTo = (a, b, za, zb, ni = 5, nj = 5) => sheet(ni, nj, (i, j, o) => { const y = a + (b - a) * i / (ni - 1), z0 = za(y), z1 = zb(y); facet([y, z0 + (z1 - z0) * j / (nj - 1)], o); }, side);
  one.sharp.push(mirror(merge([
    sheet(low.length, 9, (i, j, o) => { const { t, p } = low[i], y1 = y0 + J + (yEnd - y0 - J) * t, z1 = zTop(y1), f = j / 8; facet([p[1] + (y1 - p[1]) * f, p[2] + (z1 - p[2]) * f], o); }, side),
    wallTo(W, y0 + J, () => D.plateZ + J, zTop),                      // the block above the joint
    wallTo(W, y0, () => D.under + 0.01, () => D.plateZ),              // the plate's end below it, and its foot
    flat([[P.sideX - 0.2, W], [sideX(W, D.under + 0.01), W], [sideX(y0, D.under + 0.01), y0], [P.sideX - 0.2, y0]], [], (p) => [p[0], p[1], D.under + 0.01], [0, 0, -1]),
  ])));
  one.dark.push(mirror(wallTo(W + 0.02, y0 + 0.3, () => D.under + 0.03, (y) => zTop(y) - 0.1).translate(-0.05, 0, 0)));      // what the joint shows
  one.dark.push(mirror(flat([[X - 0.2, y0 - 0.2], [P.sideX - 0.05, y0 - 0.2], [P.sideX - 0.05, y0 + 0.2], [X + 0.2, y0 + 0.2], [X + 0.2, D.slotY - 0.02], [X - 0.2, D.slotY - 0.02]], [], (p) => [p[0], p[1], D.under + 0.05], [0, 0, -1])));

  // --- the slot for the strap: its inner wall, brushed upright under the front's edge, then sandblasted, and the arms' inner sides
  const across = (rows, name) => one[name].push(sheet(rows.length, 41, (i, j, o) => { const x = X * (j / 20 - 1), [y, z] = rows[i]; o[0] = x; o[1] = y; o[2] = z == null ? lugFrontZ(x, y) : z; }, [0, 1, 0.1], (i, j, o) => { const [y, z] = rows[i]; o[0] = mm((z == null ? 3.9 : z) + y); o[1] = mm(X * (j / 20 - 1)); }));
  across([[D.slotFrontY, null], [D.slotFrontY, P.slotTurn]], 'brushed');
  across([[D.slotFrontY, P.slotTurn], [D.slotY, P.slotKnee]], 'blast'); across([[D.slotY, P.slotKnee], [D.slotY, D.under]], 'blast');
  const inner = [[D.slotY - 0.01, D.under], ...tail.slice(1).map((_, k) => { const p = under(NK - 2 - k, 0); return [p[1], p[2]]; }), ...Array.from({ length: 12 }, (_, i) => { const y = D.lugTip + (D.slotFrontY - D.lugTip) * (i + 1) / 12; return [y, lugFrontZ(X, y)]; }), [D.slotFrontY - 0.01, P.slotTurn], [D.slotY - 0.01, P.slotKnee]];
  one.satin.push(mirror(flat(inner, [], (p) => [X, p[0], p[1]], [-1, 0, 0])));

  // --- the end wall towards the case. Outline from the foot up one side, over the front and down again; the wall proper lies a little behind it
  const rim = [], Zb = D.under + 0.02;
  for (let i = 0; i <= 10; i++) { const z = Zb + (zTop(W) - Zb) * i / 10; rim.push([sideX(W, z), z]); }
  for (let i = 1; i <= 48; i++) { const x = lugHalf(W) * spread(1 - i / 48); rim.push([x, lugFrontZ(x, first) - 0.05]); }
  const inset = rim.map((p, i) => { const a = rim[Math.max(0, i - 1)], b = rim[Math.min(rim.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [Math.max(0, p[0] - (dz / l) * P.lip), i === 0 ? Zb : p[1] + (dx / l) * P.lip]; });
  const whole = (l) => [...l, ...l.slice(0, -1).reverse().map(([x, z]) => [-x, z])], A = whole(rim), B = whole(inset), face = W + P.faceIn;
  const grain = (p) => [p[0] / 2.4, p[1] / 2.4], G = (a, b) => (i, j, o) => { const [x, z] = b(i, j); o[0] = x / 2.4; o[1] = z / 2.4; void a; };
  one.blast.push(sheet(2, A.length, (i, j, o) => { const p = i ? B[j] : A[j]; o[0] = p[0]; o[1] = i ? face : W; o[2] = p[1]; }, [0, -1, 0], G(0, (i, j) => [A[j][0], A[j][1] + i * P.lip])));
  const halfAt = (z) => { for (let i = 1; i < inset.length; i++) if (inset[i][1] >= z) { const a = inset[i - 1], b = inset[i], t = (z - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } return 0; };
  // the foot: from the step it leans out to the floor, and goes on down behind the plate's edge
  const band = [[Zb, 0.0], [P.floor, 0.0], [P.floor + 0.3, 0.01], [P.stepZ - 0.05, 0.05], [P.stepZ, P.faceIn]];
  for (let k = 1; k < band.length; k++) one.blast.push(sheet(2, 21, (i, j, o) => { const [z, d] = band[k - 1 + i]; o[0] = halfAt(z) * (j / 10 - 1); o[1] = W + d; o[2] = z; }, [0, -1, 0.2], G(0, (i, j) => [halfAt(P.stepZ) * (j / 10 - 1), band[k - 1 + i][0] + band[k - 1 + i][1]])));
  // the wall's face, with the studs' groove, the two seats of the case's ball and the pockets of the small balls cut out of it as one opening
  const face2 = B.filter((p) => p[1] > P.stepZ + 1e-6), h0 = halfAt(P.stepZ), outline = [[h0, P.stepZ], ...face2, [-h0, P.stepZ]];
  const mid = (P.slotLow + P.slotHigh) / 2, rad = (P.slotHigh - P.slotLow) / 2, cap = (x, cx, cz, r, s) => (Math.abs(x - cx) < r ? cz + s * Math.sqrt(r * r - (x - cx) ** 2) : null);
  const reach = P.slotEnd - rad, xs = [];
  for (let i = 0; i <= 40; i++) xs.push(reach + rad * Math.sin((i / 40) * Math.PI / 2));
  for (let x = reach - 0.03; x > D.ballX - P.seatR - 0.1; x -= 0.03) xs.push(x);
  const line = [...new Set([...xs, 0, ...xs.map((x) => -x)])].sort((a, b) => a - b);
  const edgeAt = (x, s) => { const a = Math.abs(x); let z = a <= reach ? mid + s * rad : cap(a, reach, mid, rad, s) ?? mid; for (const [cx, cz, r] of [[D.ballX, D.midZ, P.seatR], [P.ballX, P.ballZ, P.ballR + 0.05]]) { const q = cap(a, cx, cz, r, s); if (q != null && s * q > s * z) z = q; } return z; };
  const opening = [...line.map((x) => [x, edgeAt(x, -1)]), ...line.slice(1, -1).reverse().map((x) => [x, edgeAt(x, 1)])];
  const hole = (s) => Array.from({ length: 28 }, (_, i) => [s * P.holeX + P.holeR * Math.cos(i / 28 * TAU), P.holeZ + P.holeR * Math.sin(i / 28 * TAU)]);
  one.blast.push(flat(outline, [opening, hole(1), hole(-1)], (p) => [p[0], face, p[1]], [0, -1, 0], grain));
  const deep = W + P.slotDeep, tube = (l, y1, name) => { const g = sheet(2, l.length + 1, (i, j, o) => { const p = l[j % l.length]; o[0] = p[0]; o[1] = i ? y1 : face; o[2] = p[1]; }, (x, y, z) => { const near = Math.abs(x) > reach ? Math.sign(x) * reach : x; return [near - x, 0, mid - z]; }, (i, j, o) => { o[0] = j * 0.05; o[1] = i * 0.2; }); one[name].push(shaded(g, (x, y) => (y > face + 0.01 ? 0.3 : 0.95))); };
  tube(opening, deep, 'blast');
  one.blast.push(shaded(flat(opening, [], (p) => [p[0], deep, p[1]], [0, -1, 0], grain), () => 0.36));
  for (const s of [1, -1]) {
    const c = [s * P.holeX, P.holeZ], l = hole(s);
    one.dark.push(sheet(2, l.length + 1, (i, j, o) => { const p = l[j % l.length]; o[0] = p[0]; o[1] = i ? W + 1 : face; o[2] = p[1]; }, (x, y, z) => [c[0] - x, 0, c[1] - z]), flat(l, [], (p) => [p[0], W + 1, p[1]], [0, -1, 0]));
    // the small ball, half sunk in the groove's floor
    const r = P.ballR, ball = lathe([Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; })], { segs: 28 });
    one.steel.push(xform(ball, { rx: Math.PI / 2, t: [c[0] + s * (P.ballX - P.holeX), W + P.ballTop + r, P.ballZ] }));
  }
  for (const g of one.blast) if (!g.attributes.color) shaded(g, () => 1);
  for (const [name, list] of Object.entries(one)) if (list.length) parts[name].push(half(merge(list)));
}

/** The strap's bars and the levers that draw them back, seen from behind beside the lining. */
function buildBars(parts) {
  const bar = lathe([[[D.barR, -D.slotX - 0.1], [D.barR, D.slotX + 0.1]]], { segs: 32 }), r = P.leverR, e = 0.1, top = 0;
  const lever = lathe([[[r - 0.1, D.leverZ], [r - 0.03, D.leverZ + 0.03], [r, D.leverZ + e]], [[r, D.leverZ + e], [r, top]], [[0.001, D.leverZ + 0.03], [r - 0.22, D.leverZ + 0.03]], [[r - 0.22, D.leverZ + 0.03], [r - 0.16, D.leverZ], [r - 0.1, D.leverZ]]], { segs: 32 });
  parts.steel.push(half(merge([xform(bar, { ry: Math.PI / 2, t: [0, D.barY, D.barZ] })])));
  for (const s of [1, -1]) { const g = lever.clone(); g.translate(s * P.leverX, s * P.leverY, 0); parts.steel.push(g); }
}

export async function buildCarriage({ M, F, S, renderer, report }) {
  const group = new THREE.Group(), parts = { floor: [], outside: [], flat: [], sharp: [], bright: [], brushed: [], blast: [], dark: [], satin: [], steel: [] };
  group.name = 'carriage';
  const warn = (ok, text) => { if (!ok) report.warnings.push(`carriage: ${text}`); };
  // the case's ball and studs, and the strap, must have room
  warn(P.slotDeep >= 0.35 - D.gapY + 0.05 && P.slotHigh - P.slotLow >= 2 * D.studR && P.slotLow <= D.midZ - D.studR && P.slotHigh >= D.midZ + D.studR, 'the studs do not fit their groove');
  warn(P.slotEnd >= D.hingeX + D.studR && P.seatR > D.ballR && P.slotDeep > D.ballOut - D.gapY + 0.03, 'the case\'s ball or studs are not free at the ends');
  warn(D.halfL + 0.35 + 0.05 < D.wallY + P.ballTop + P.ballR * (1 - Math.sqrt(Math.max(0, 1 - ((Math.hypot(D.hingeX - P.ballX, D.midZ - P.ballZ) - D.studR) / P.ballR) ** 2))) , 'a stud touches the small ball');
  warn(P.floor < 0 && P.floor > D.floorEdgeZ + 0.2, 'the floor touches the case or has no bevel');
  warn(D.barY + D.barR < 17.4 && P.leverY - P.leverR >= D.slotY + 0.05, 'a bar or lever runs into the block');
  if (S) for (let u = 0; u < 3.2; u += 0.1) { const q = S.loop(u), f = S.faces(u); for (const h of [f.top, 0, -f.under]) { const y = q.P[0] + q.N[0] * h, z = q.P[1] + q.N[1] * h; warn(!(y < (z > P.slotTurn ? D.slotFrontY : D.slotY)), `the strap cuts the slot's wall at ${u.toFixed(1)} from its bar`); } }

  buildPlate(parts); buildBlock(parts);
  if (S) buildBars(parts);

  const most = Math.min(2048, renderer?.capabilities?.maxTextureSize || 2048), aniso = M.maxAniso || 8, shine = M.brushed.userData.sparkle, color = F.flat.color;
  const discs = paintPerlage(P.floorX, P.stripY, most, aniso), marks = paintOutside(P.sideX - P.round, D.slotY, most, aniso);
  const own = (o, studio, box) => lifted(new BrushedMaterial({ color, metalness: 1, normalScale: new THREE.Vector2(1, 1), userData: shine ? { sparkle: shine } : {}, ...o }), studio, box);
  const blast = F.blast.clone(); blast.normalMap = paintGrain(aniso); blast.vertexColors = true; blast.normalScale = new THREE.Vector2(0.8, 0.8); lifted(blast, 0.16, 0.14);
  const look = {
    floor: ['carriage floor, perlage', own({ roughness: 0.26, anisotropy: 0.72, anisotropyMap: discs.grain, normalMap: discs.normal }, 0.12, 0.1)],
    outside: ['carriage outside, engraved', own({ roughness: 0.24, anisotropy: 0.56, anisotropyRotation: Math.PI / 2, normalMap: marks.normal, map: marks.color, normalScale: new THREE.Vector2(0.8, 0.8) }, 0.12, 0.1)],
    flat: ['carriage lugs, fronts', F.flat], sharp: ['carriage lugs, side facets', F.sharp], bright: ['carriage polished edges and tips', F.bright], brushed: ['carriage bevels', F.brushed],
    blast: ['carriage end walls', blast], dark: ['carriage joints and holes', F.dark], satin: ['carriage slots, sides', F.satin], steel: ['carriage bars, levers and small balls', F.steel],
  };
  for (const [key, [name, m]] of Object.entries(look)) if (parts[key].length) { const o = new THREE.Mesh(merge(parts[key]), m); o.name = name; group.add(o); }
  report.carriage = { discs: `${P.discs} by ${P.rows}`, floorX: P.floorX, floor: P.floor };
  return { group };
}
