// The case back: the satin plate that is the case's flat underside, turned finish, its engravings, eight screws with
// five-sided sockets in sunk seats, the polished wall of the opening and the back sapphire.
// Seen from behind, the crown is at the left: the pictures' positions are given in the watch's own axes (x mirrored).
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { Faces, circle } from './solid.js';
import { wordmark, plain, place, sheet } from './logo.js';

const HOOD_IN = 19.2;              // [R] the plate ends here at 12 and 6 (case.js steps back to the same line)
const LIP = 0.16;                  // [R] polished chamfer round the opening
const SINK = 0.34;                 // [E] depth of the screws' seats
const SOCKET = 0.62;               // [R] corner radius of the five-sided socket; screws' heads are 0.12 smaller than their seats
const CUT = 0.006;                 // the engravings' floor is drawn this far outside the plate
// [R] engravings: middle, turn as read from behind, cap height, width. The serial number of the fourth corner is hidden in every photograph: left blank.
const ENGRAVED = [
  { text: 'BVLGARI', mark: true, x: 18.89, y: -0.17, turn: 90, cap: 1.15, width: 11.7 },
  { text: 'OCTO', mark: true, x: -18.97, y: 0.15, turn: -90, cap: 1.12, width: 7.86 },
  { text: 'BGO 40 S XT', x: 13.2, y: 13.67, turn: 45, cap: 0.97, width: 6.96 },
  { text: 'Acier', x: 13.4, y: -13.6, turn: -45, cap: 1.1, width: 3.26 },
  { text: 'SWISS', x: -13.2, y: -13.8, turn: 45, cap: 0.97, width: 4.0 },
  { text: '10 ATM', x: -14.34, y: -15.04, turn: 45, cap: 1.0, width: 3.84 },
];

/** The flat underside, cut short of the lugs' inner strips (added apart: a ray from the axis would meet them twice). */
function outline() {
  const L = D.lugX, I = D.lugInX, k = D.tabY / I, xq = D.u0 / (1 + k);
  const q = [[D.flankX, D.flankLowY], [L, D.s1 - L], [L, D.u0 - L], [xq, xq * k], [I, D.tabY], [D.tabX, D.tabY], [D.tabX, HOOD_IN]];
  const m = (sx, sy, back) => (back ? [...q].reverse() : q).map(([x, y]) => [sx * x, sy * y]);
  return { loop: [...m(1, 1), ...m(-1, 1, true), ...m(-1, -1), ...m(1, -1, true)], strip: [[I, D.tabY], [xq, xq * k], [I, D.u0 - I]] };
}

/** One screw, its head flush with the plate: seat wall, head, and a five-sided socket whose floor is a shallow point. */
function screw(P, B, G, x, y, turn) {
  const at = [x, y, 0], R = D.backScrewR, h = R - 0.13, z = 0.03, five = Array.from({ length: 5 }, (_, i) => { const a = turn + i * 2 * Math.PI / 5; return [x + SOCKET * Math.cos(a), y + SOCKET * Math.sin(a)]; });
  P.turned([[R + 0.05, -0.004, 0.3, -0.95], [R, 0.05, -0.7, -0.7]], 40, { at });
  G.turned([[R, 0.05, -1, 0], [R, SINK, -1, 0]], 40, { at }); G.turned([[h - 0.02, SINK, 0, -1], [R, SINK, 0, -1]], 40, { at });
  P.turned([[h, SINK, 1, 0], [h, z + 0.09, 1, 0]], 40, { at }); P.turned([[h, z + 0.09, 0.7, -0.7], [h - 0.09, z, 0.5, -0.86]], 40, { at });
  B.face(circle(h - 0.09, 40, z, x, y), [0, 0, -1], [Math.cos(turn), Math.sin(turn), 0], { holes: [five.map(([u, v]) => [u, v, z])] });
  five.forEach(([u, v], i) => {
    const [p, q] = five[(i + 1) % 5], m = [(u + p) / 2 - x, (v + q) / 2 - y];
    P.face([[u, v, z], [p, q, z], [p, q, z + 0.3], [u, v, z + 0.3]], [-m[0], -m[1], 0], [0, 0, 1]);
    P.face([[u, v, z + 0.3], [p, q, z + 0.3], [x, y, z + 0.45]], [-m[0] * 0.6, -m[1] * 0.6, -1], [p - u, q - v, 0]);
  });
}

export function buildBack({ F, M }) {
  const g = new THREE.Group(), P = new Faces(), B = new Faces(), G = new Faces(), { loop, strip } = outline(), R = D.backOpenR;
  const at = D.backScrews.flatMap(([x, y]) => [[x, y], [-x, y], [-x, -y], [x, -y]]);
  B.plate(0, true, R + LIP, loop, at.map(([x, y]) => ({ x, y, r: D.backScrewR + 0.05 })));
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) B.face(strip.map(([x, y]) => [sx * x, sy * y, 0]), [0, 0, -1], [sx, -sy, 0]);
  at.forEach(([x, y], i) => screw(P, B, G, x, y, 0.5 + i * 0.9));
  // polished chamfer, then the wall down to the movement
  P.turned([[R + LIP, 0, -0.3, -0.95], [R, 0.1, -0.8, -0.6]], 192);
  P.turned([[R, 0.1, -1, 0], [R, 0.66, -1, 0]], 192);
  G.turned([[R, 0.66, 0, -1], [18.62, 0.66, 0, -1]], 96);
  g.add(B.mesh(F.brushed, 'back plate'), P.mesh(F.polished, 'back polished'), G.mesh(F.shadow, 'back shade'));
  // engravings: a grey floor in the satin
  const all = ENGRAVED.flatMap(e => place(e.mark ? wordmark(e.cap, { word: e.text, width: e.width }) : plain(e.text, e.cap, { width: e.width, w: 0.12 }), { ...e, behind: true }));
  const cut = new THREE.Mesh(sheet(all, -CUT, true), F.engrave); cut.name = 'back engraving'; cut.receiveShadow = true; g.add(cut);
  // the sapphire
  const glass = M.crystal.clone(); glass.specularIntensity = 0.05;
  // a lamp mirrored in it stays a pale flash that the movement's gilt letters can be read through. The ceiling is low because the
  // glass is added to the finished picture, after the tone curve: 0.05 here comes out as about a tenth to a sixth of the screen's range
  glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 0.05 / ( 0.05 + max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ) );\n#include <opaque_fragment>'); };
  glass.customProgramCacheKey = () => 'octo-back-glass';
  const T = new Faces(), r = D.backGlassR, z = D.backGlassZ0;
  T.turned([[r, z + 0.12, 0.7, -0.7], [r - 0.12, z, 0.4, -0.9]], 128); T.turned([[r - 0.12, z, 0, -1], [0, z, 0, -1]], 128);
  const c = T.mesh(glass, 'crystal back', { cast: false, receive: false }); c.renderOrder = 20; g.add(c);
  // the glass has corners at its edge only. The wrist view lays the watch by these places in its middle (docs/watch3d-wrist-view.md)
  c.userData.inside = [[0.892, 0.825], [1.86, 0.81], [2.654, 0.825], [3.511, 0.825]].map(([y, z]) => [0, y, z]);
  return { group: g, dispose() { glass.dispose(); } };
}
