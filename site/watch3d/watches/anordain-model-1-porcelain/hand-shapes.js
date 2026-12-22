// The porcelain's three hands as outlines, in mm, each pointing up (+y) from the centre of the dial. Half widths [M]: the maker's
// line drawing (34.01 px a mm) and its straight front picture agree to 0.03. hands.js makes solid hands of any such set, so another
// Model 1 with other hands gives its own.
//   half    [y, half width] from the tail to the tip; the outline is the same on both sides
//   holes   openings: { circle: [y, r] }, { slot: [y0, y1, half width] } with round ends, or { open: [[y, half width]...] } of any shape
//   hub     the round boss on the hand's own height, its radius
//   round   how far the top edge is rolled over (the loose hands in porcelain-dsc08589.jpg have no sharp edge anywhere)
const eye = (y0, r) => (y) => Math.sqrt(Math.max(0, r * r - (y - y0) ** 2));
const EYE = { y: 7.4, r: 0.9, hole: 0.52 };

function hour() {
  const ring = eye(EYE.y, EYE.r), stem = (y) => (y < 6.6 ? 0.27 + 0.06 * Math.min(1, Math.max(0, (y - 2) / 4)) : 0.27 - 0.1 * Math.min(1, Math.max(0, (y - 8.2) / 1.7)));
  const half = [[0, 0.27], [2, 0.27], [4, 0.32], [6, 0.33], [6.45, 0.34]];
  for (let k = 0; k <= 24; k++) { const y = EYE.y - EYE.r + 2 * EYE.r * (0.5 - 0.5 * Math.cos(Math.PI * k / 24)); half.push([+y.toFixed(3), +Math.max(stem(y), ring(y)).toFixed(3)]); }
  return [...half, [8.6, 0.24], [9, 0.22], [9.5, 0.19], [9.85, 0.17], [9.98, 0.11], [10.05, 0]];
}

export const HANDS = {
  hour: { half: hour(), holes: [{ circle: [EYE.y, EYE.hole] }], hub: 1.45, round: 0.07 },
  minute: { half: [[0, 0.5], [1.8, 0.53], [10.0, 0.53], [10.22, 0.44], [10.36, 0.27], [10.5, 0.16], [13.9, 0.14], [14.22, 0.12], [14.32, 0.07], [14.35, 0]], holes: [{ slot: [2.0, 9.1, 0.17] }], hub: 1.2, round: 0.06 },
  seconds: { half: [[0, 0.16], [15.0, 0.13], [15.32, 0.11], [15.42, 0.06], [15.45, 0]], holes: [], hub: 0.95, round: 0.04 },
  post: 0.42,          // the pinion's end in the middle [R]
};
