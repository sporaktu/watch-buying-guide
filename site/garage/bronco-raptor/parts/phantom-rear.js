// Addictive Desert Designs' Phantom rear bumper for the Bronco Raptor, with Rigid's amber pods and the plate that moves the license plate up
// beside the spare, as on ADD's own truck. Corners measured from two of ADD's pictures through solved cameras (within about 15 mm) [P].
import { Bag, TAIL } from '../../bag.js';
import { steel, slab3, sensor, button, weld, add, pod, lay, towTab, flatWord, box, plate, roundBox } from './steel.js';

export function build(M) {
  const B = new Bag(M, 'phantom-rear', TAIL('phantom-rear-middle'));
  // seen from behind, the driver's side is on the left: faces run from there to the middle
  const V = {
    T1: [3392, 312, 964], F1: [3380, 286, 982], B1: [3388, 262, 962], T2: [3706, 308, 714], F2: [3786, 199, 662], B2: [3738, 162, 690], U2: [3722, 287, 706], T3: [3772, 283, 652], K1: [3330, 314, 930], K2: [3640, 311, 690], K3: [3640, 289, 640],
    B3: [3798, 98, 582], LL: [3820, 96, 344], G1: [3836, 191, 439], U1: [3802, 272, 356], H1: [3838, 148, 318], H2: [3838, 128, 185], M1: [3802, 158, 232], L0: [3822, 93, 0], H0: [3838, 128, 0], M0: [3802, 158, 0], S1: [3716, 164, 232], S0: [3716, 164, 0], S2: [3700, 276, 356],
    E1: [3350, 288, 960], E2: [3358, 266, 942],
  };
  // the lamp's window lies across the fold: a notch in each face
  const f = (z) => V.F2.map((v, i) => v + (V.G1[i] - v) * (662 - z) / 223), up = (z, y) => { const p = f(z); return [p[0] - (y - p[1]) * 0.42, y, z]; }, dn = (z, y) => { const p = f(z); return [p[0] - (p[1] - y) * 0.16, y, z]; };
  Object.assign(V, { q1: f(551), q2: f(459), a1: up(551, 206), a2: up(545, 214), a3: up(465, 214), a4: up(459, 206), b1: dn(551, 142), b2: dn(545, 135), b3: dn(465, 135), b4: dn(459, 142) });
  const R = (z0, z1, y0, y1) => [[z0, y0, 4], [z1, y0, 4], [z1, y1, 4], [z0, y1, 4]], win = (P) => P.map(([z, y]) => [z, y, 4]); void R;
  const S = steel(V, {
    wing: { p: ['F1', 'F2', 'T3', 'U2', 'T2', 'T1'] }, foot: ['B1', 'B2', 'F2', 'F1'], knee: ['B2', 'B3', 'F2'], end: ['E1', 'F1', 'T1', 'K1'], end2: ['E2', 'B1', 'F1', 'E1'], lip: ['T1', 'T2', 'K2', 'K1'], step: ['T2', 'U2', 'K3', 'K2'], lip2: ['U2', 'T3', 'K3'],
    face: ['B3', 'LL', 'G1', 'q2', 'b4', 'b3', 'b2', 'b1', 'q1', 'F2'], over: { p: ['F2', 'q1', 'a1', 'a2', 'a3', 'a4', 'q2', 'G1', 'U1', 'T3'], holes: [win([[606, 226], [570, 226], [556, 238], [530, 240], [540, 252], [604, 252]]), win([[500, 234], [404, 232], [420, 254], [524, 253]])] },
    slope: ['G1', 'H1', 'H2', 'M1', 'U1'], low: ['LL', 'L0', 'H0', 'H2', 'H1', 'G1'], mid: ['H2', 'H0', 'M0', 'M1'], tread: ['M1', 'M0', 'S0', 'S1'], side: ['U1', 'M1', 'S1', 'S2'], roof: ['T3', 'U1', 'S2', 'K3'],
  }, { t: 5, r: 4 });
  B.both(S.geo, 'hammer'); const eye = (n, z, y) => { const [a, b] = sensor(); B.both(S.stand(a, n, z, y), 'trim'); B.both(S.stand(b, n, z, y), 'grey'); }; eye('wing', 806, 262); eye('over', 630, 236);
  for (const other of [false, true]) B.add(S.stand(add(74), 'wing', 912, 284, { other, lift: 0.1 }), 'dark');
  for (const [z, y] of [[590, 266], [416, 268], [598, 212], [396, 214]]) B.both(S.stand(button(5.4), 'over', z, y), 'bolt');
  // the sheet behind the two windows, and the dark behind it
  B.both(slab3([[3786, 216, 640], [3812, 216, 392], [3786, 262, 392], [3758, 262, 640]], 3, { holes: [win([[600, 230], [566, 230], [552, 241], [540, 243], [546, 248], [600, 248]]), win([[494, 238], [414, 236], [424, 250], [514, 249]])] }).geo, 'satinblack'); B.both(roundBox(3, 130, 300, 1, 1).translate(3752, 200, 505), 'dark');
  lay(B, pod('rigid', 'orangelens'), (g) => g.scale(0.98, 0.98, 0.98).rotateX(-0.06).rotateY(Math.PI / 2).translate(3826, 176, 505), false); lay(B, pod('rigid', 'orangelens'), (g) => g.scale(0.98, 0.98, 0.98).rotateX(-0.06).rotateY(Math.PI / 2).translate(3826, 176, -505), false);
  B.both(weld([V.G1, V.LL].map(p => [p[0] + 1, p[1], p[2]]), 3), 'hammer'); B.both(weld([[3786, 98, 582], [3730, 98, 610], [3700, 128, 660]], 3), 'hammer');
  // tow tabs and the brackets to the frame
  B.both(towTab(25).rotateY(Math.PI).scale(1, 1, 1).translate(3800, 146, 590), 'satinblack'); B.both(slab3([[3742, 40, 660], [3742, 40, 560], [3742, 100, 560], [3742, 100, 600], [3730, 150, 690], [3738, 130, 690]], 6).geo, 'hammer'); B.both(slab3([[3742, 40, 660], [3600, 40, 660], [3600, 40, 560], [3742, 40, 560]], 6).geo, 'hammer'); B.both(button(9).rotateY(Math.PI / 2).translate(3743, 62, 640), 'bolt');
  // the dark inside, and the beam behind the middle
  B.add(roundBox(90, 80, 1080, 10, 2).translate(3680, 116, 0), 'under'); B.add(roundBox(60, 4, 1160, 1, 1).translate(3668, 158, 0), 'dark');
  // the license plate's new place, with ADD's own plate on it
  { const at = (g) => g.rotateX(-0.06).rotateY(Math.PI / 2).translate(3738, 418, 546), P = box(-152, 152, -76, 76, 10); B.add(at(plate(P, 3, { e: 0.8, corner: 10, n: 2, back: true })), 'satinblack'); B.add(at(add(270, 0.5, 0.15).translate(0, 14, 3)), 'white'); B.add(at(flatWord('OFFROAD', 20, { wide: 1.35, weight: 0.27, gap: 0.42 }).translate(4, -45, 3)), 'white'); for (const x of [-90, 90]) B.add(at(button(6).translate(x, 62, 3)), 'bolt'); B.add(roundBox(70, 20, 120, 4, 1).translate(3700, 372, 546), 'satinblack'); }
  return B.done();
}
