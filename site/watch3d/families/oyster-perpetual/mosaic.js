// The dial of the letters of ROLEX (134300-0010, 126000-0016): 12 by 12 squares centred on the dial, a letter in each, the word running on
// from square to square and from row to row in ten colours. The same picture on every size, scaled with the dial.
// [R] read by script off Rolex's bare dial and drawn again over it: no square inside the dial differs from it. Each square is its letter, the
// letter's colour and the ground's; ... is off the dial. Of the squares at the very edge only a corner is seen, and the rest of them is a guess.
const ROWS = [
  '... ... Rov Okg Lrn Evy Xkg Rnr Oyv Lcp ... ...',
  '... Ror Otv Lpc Egk Xpn Rcp Okg Lnp Eor Xtv ...',
  'Rpk Ory Lkp Eno Xcp Ryc Ono Lpc Eyc Xry Rpk Oto',
  'Opn Lyg Enp Xkt Rny Oor Lkt Eny Xor Ryg Opn Lkt',
  'Lkc Eot Xyc Rrp Opo Lcg Erp Xop Rkc Oto Lyc Erp',
  'Eov Xkp Rov Okg Lrn Evy Xkg Rnr Oyv Lcp Eov Xkg',
  'Xpn Rcp Otr Lnp Eor Xtv Ror Otv Lpc Egk Xpn Ror',
  'Ryc Ono Lpc Eyc Xry Rpk Ory Lkp Eno Xcp Ryc Ory',
  'Oor Lkt Eny Xor Ryg Opn Lyg Enp Xkt Rny Oor Lyg',
  'Lkg Erp Xop Rkc Oto Lyc Eot Xyc Rrp Opo Lkg Eot',
  '... Xkg Rnr Oyv Lcp Eov Xcp Rov Okg Lrn Evy ...',
  '... ... Oyv Lpc Egk Xpn Rkp Otr Lnp Eor ... ...',
];
/**
 * [R] the medians of each colour on the two fronts, which differ by a few of 255, but for the 41's paler blue (its size table). The yellow is
 * #fed01c there: the page's tone curve pales so bright a yellow, and this is the nearest it can show.
 */
const INKS = { k: '#0c0d0e', n: '#0c3573', c: '#109fc8', t: '#139a88', g: '#7e9035', y: '#f0c91c', o: '#f19239', p: '#de5157', r: '#9e230f', v: '#9463a7' };

// The letters in a square 1 by 1, x to the right and y down from its upper left corner [R]. Each is filled in the letter's colour (true) or
// cut out of it again in the ground's (false).
const box = (x0, y0, x1, y1) => (x) => x.rect(x0, y0, x1 - x0, y1 - y0);
const shape = (...p) => (x) => { p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); };
const LETTERS = {
  L: [[true, box(0, 0, 0.2, 1), box(0, 0.8, 1, 1)]],
  E: [[true, box(0, 0, 1, 1)], [false, box(0.2, 0.2, 1, 0.4), box(0.2, 0.6, 1, 0.8)]],
  O: [[true, (x) => x.arc(0.5, 0.5, 0.305, 0, 2 * Math.PI)]],
  X: [[true, box(0, 0, 1, 1)], [false, shape([0.15, 0], [0.85, 0], [0.5, 0.365]), shape([0.15, 1], [0.85, 1], [0.5, 0.635]),
    shape([0, 0.2], [0.09, 0.2], [0.365, 0.5], [0.09, 0.8], [0, 0.8]), shape([1, 0.2], [0.91, 0.2], [0.635, 0.5], [0.91, 0.8], [1, 0.8])]],
  R: [[true, (x) => { x.moveTo(0, 0); x.lineTo(0.7, 0); x.arc(0.7, 0.3, 0.3, -Math.PI / 2, Math.PI / 2); x.lineTo(0, 0.6); x.closePath(); }, box(0, 0.6, 0.2, 1), shape([0.55, 0.59], [0.76, 0.59], [1, 1], [0.79, 1])],
    [false, (x) => { x.moveTo(0, 0.2); x.lineTo(0.72, 0.2); x.arc(0.72, 0.3, 0.1, -Math.PI / 2, Math.PI / 2); x.lineTo(0, 0.4); x.closePath(); }]],
};

/** Paints the whole field on a canvas in mm with +Y up (kit/type.js mmCanvas): squares of `cell` mm. inks: colours of INKS that a size has otherwise. */
export function paintMosaic(x, cell, inks = {}) {
  const colour = { ...INKS, ...inks }, lap = 0.004;     // a square runs on under the next one, so that no seam shows
  ROWS.forEach((row, j) => row.split(' ').forEach((word, i) => {
    const [letter, ink, ground] = word;
    if (letter === '.') return;
    x.save();
    x.translate((i - 6) * cell, (6 - j) * cell); x.scale(cell, -cell);
    x.beginPath(); x.rect(0, 0, 1 + lap, 1 + lap); x.clip();
    x.fillStyle = colour[ground]; x.fillRect(0, 0, 1 + lap, 1 + lap);
    for (const [on, ...parts] of LETTERS[letter]) for (const part of parts) { x.fillStyle = colour[on ? ink : ground]; x.beginPath(); part(x); x.fill(); }
    x.restore();
  }));
}
