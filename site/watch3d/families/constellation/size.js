// A small size of the Omega Constellation, as the part files of this folder take it: its measurements (D, from the dims.js of its
// watch), the surfaces of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files. What differs is in D, or in a table of the size's own named after the part
// file (band, dial, bezel ...), which size.own() looks up. A part file's default export is a function of the size; size.part() calls
// it once for each size, so two sizes can stand side by side. No three.js here: node loads this.
//
// The case, as read off the maker's three-quarter picture [R]: seen from above two straight flanks run in from a round middle to the
// ends at 12 and 6. Its top is a cone round the dial's axis (that is why the brushing runs in circles), and at 12 and 6 a flat facet
// cuts it: where the two meet is the half-moon's curved line. z = 0 is the underside of the mid-case.

/** over: what the maker publishes and checkDims() holds the measures to: { across, thick, lugToLug }. */
export function sizeOf({ D, over, ...tables }) {
  /** Outer edge of the case seen from above at its widest (the foot of the flank), as a positive x at y: a circle, then its tangent. */
  function flankX(y, inset = 0) {
    const a = Math.abs(y), R = D.flankR;
    if (a <= D.flankY) return Math.sqrt(R * R - a * a) - inset;
    const x0 = Math.sqrt(R * R - D.flankY * D.flankY);
    return x0 - (D.flankY / x0) * (a - D.flankY) - inset;
  }
  /** Top of the case at (x, y): the cone, cut by the half-moon facet at each end. */
  function coneZ(x, y) { return D.caseTop - D.coneSlope * (Math.hypot(x, y) - D.coneR); }
  function facetZ(y) { return D.endZ + D.facetSlope * (D.endY - D.endRound - Math.abs(y)); }
  function topZ(x, y) { return Math.min(coneZ(x, y), facetZ(y)); }
  /** Half the width of the half-moon at y: where the cone and the facet meet (0 where the cone is still the lower one on the 12-6 line). */
  function moonX(y) { const r = D.coneR + (D.caseTop - facetZ(y)) / D.coneSlope, q = r * r - y * y; return q > 0 && r > Math.abs(y) ? Math.sqrt(q) : 0; }

  /** Top of the bezel (and of the claws, which stand D.clawUp over it) at radius r: from the lip a hair up to the crest, then down to the shoulder. */
  function bezelZ(r) {
    const { bezelIn: a, bezelCrestR: b, bezelShoulderR: c } = D;
    if (r <= b) { const t = (r - a) / (b - a); return D.bezelLipZ + (D.bezelCrestZ - D.bezelLipZ) * t * (2 - t); }
    const t = (r - b) / (c - b);
    return D.bezelCrestZ - (D.bezelCrestZ - D.bezelShoulderZ) * t * t;
  }

  /** Underside of the crystal at radius r (its top is D.glassThick higher). */
  function glassZ(r) { const t = r / D.glassR; return D.glassEdgeZ + (D.glassTop - D.glassThick - D.glassEdgeZ) * (1 - t * t); }

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs(D.clawX * 2 - over.across) < 0.01, `the claws are ${(D.clawX * 2).toFixed(2)} across, not ${over.across}`);
    need(Math.abs(D.glassTop - D.backZ - over.thick) < 0.02, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
    need(Math.abs(D.endY * 2 - over.lugToLug) < 0.02, `lug to lug is ${(D.endY * 2).toFixed(2)}, not ${over.lugToLug}`);
    need(D.flankR < D.clawX && D.flankR > D.bezelR, 'the case does not lie between the bezel and the claws');
    need(D.dialR < D.rehautTopR && D.rehautTopR <= D.glassR && D.glassR < D.bezelIn && D.bezelIn < D.bezelCrestR && D.bezelCrestR < D.bezelShoulderR && D.bezelShoulderR < D.bezelR, 'dial, rehaut, crystal and bezel radii are out of order');
    need(D.dialZ < D.rehautTopZ && D.rehautTopZ < D.glassEdgeZ + 0.01 && D.glassEdgeZ < D.glassTop - D.glassThick, 'dial, rehaut and crystal heights are out of order');
    need(D.bezelFootZ < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelShoulderZ && D.bezelShoulderZ < D.bezelCrestZ && D.bezelLipZ <= D.bezelCrestZ, 'the bezel heights are out of order');
    need(D.bezelFootZ < topZ(0, D.bezelR) - 0.02 && D.bezelFootZ < coneZ(D.bezelR, 0) - 0.02, 'the bezel does not reach down into the case');
    need(D.bezelEdgeZ > coneZ(D.bezelR, 0) + 0.2, 'no wall of the bezel shows over the case');
    const y0 = D.endY - D.endRound, xc = flankX(y0, D.edgeIn);
    need(Math.abs(coneZ(xc, y0) - D.endZ) < 0.12, `the half-moon's line misses the case's corner by ${(coneZ(xc, y0) - D.endZ).toFixed(2)} in height`);
    let moon = 0; for (let y = D.bezelR; y < y0; y += 0.01) if (moonX(y) > 0) { moon = y; break; }
    need(moon > D.bezelR - 0.05 && moon < D.bezelR + 0.6, `the half-moon starts at y ${moon.toFixed(2)}, not beside the bezel (${D.bezelR})`);
    need(D.footZ > 0.5 && D.footZ < coneZ(xc, y0) - 0.6, 'the flank has no height at the case\'s end');
    need(D.clawY0 > 0 && D.clawY1 > D.clawY0 + 1.5 && D.clawFootZ < D.bezelEdgeZ - 2 && D.clawFootZ > 0, 'the claws are out of order');
    need(D.crownX0 > D.flankR - 0.2 && D.crownX1 > D.crownX0 + 1 && D.crownZ - D.crownR > -0.2 && D.crownZ + D.crownR < D.bezelCrestZ, 'the crown does not sit on the flank');
    need(D.crownR < D.flankY && D.backR < D.flankR - 0.9 && D.backR > D.dialR, 'crown or back are too wide');
    need(D.markerR1 < D.dialR && D.markerR0 < D.markerR1 && D.gemR + D.gemSeat < D.dialR, 'the markers leave the dial');
    need(D.dialZ + D.markerH <= D.hourZ - 0.1, 'the hour hand does not clear the markers');
    const z = [D.hourZ, D.minuteZ, ...(D.secondsZ ? [D.secondsZ] : [])];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm');
    need(D.capZ > z.at(-1) + 0.05 && glassZ(0) - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
    need(glassZ(D.minuteLen) - D.minuteZ >= 0.2, 'the minute hand\'s tip meets the crystal');
    need(D.hourLen < D.markerR0 && D.minuteLen < D.dialR - 0.2 && (!D.secondsLen || D.secondsLen < D.dialR - 0.2), 'a hand is longer than it may be');
    if (D.dateY) need(-D.dateY + D.dateFrameR < D.dialR - 0.8 && D.discZ < D.dialZ - 0.1, 'the date window leaves the dial, or its disc is not sunk');
    return bad;
  }

  /** A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the 28's, which
   *  stands in the part file beside the note of where it was read. A table given in part keeps the rest of the 28's. */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }
  const made = new Map();
  /** The part file made for this size: make is its default export. */
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, flankX, coneZ, facetZ, topZ, moonX, bezelZ, glassZ, checkDims, part };
  return size;
}
