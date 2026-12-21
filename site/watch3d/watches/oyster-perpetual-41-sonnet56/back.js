// Case back: solid Oystersteel, screwed down, plain. Everything under z = D.caseBottom. From the case inward: a
// dark seam, a polished taper, a narrow ledge, the fine flutes the case-back tool grips, a polished cone and a flat
// satin centre. No engraving and no wording: the real back is plain outside.
// The profile is read off the true side picture (gassan_..._material_w3840.jpg).
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, faceted } from '../../kit/geo.js';
import { D } from './dims.js';

// NOT IN DIMS, all from the side picture: y 622 px (mid-case) to 717 px (bottom) is read as caseBottom to backZ,
// and radii at 33.3 px/mm across (which puts the taper's foot on backR and the flutes on backFluteR0..R1).
const FLUTES = 144;          // counted by the pitch of the flutes across the middle of the ring, fair range 140 to 150
const FLUTE_DEPTH = 0.16;    // valley below crest (from the saw tooth at the ring's lower edge)
const CREST = 0.26;          // share of a pitch that is the crest's flat land (estimate)
const LEDGE_Z = -1.25;       // top of the flutes, foot of the taper
const LEDGE_R = 15.35;       // inner end of the taper
const FLUTE_Z = -2.0;        // lower edge of the flutes
const CONE_R = 14.1;         // where the polished cone below the flutes begins
const CONE_Z = -2.04;
const SEAM_Z = -0.42;        // lower edge of the dark seam under the mid-case
const OVERLAP = 0.2;         // how far the back runs up into the mid-case

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** The satin centre: a disc brushed straight across, its grain along 3 to 9. */
function centreDisc(segs) {
  const rows = 6;
  const at = (i, j) => {
    const r = D.backFlatR * i / rows, a = TAU * j / segs;
    return [r * Math.cos(a), r * Math.sin(a)];
  };
  return gridGeo(rows + 1, segs, (i, j, o) => {
    const [x, y] = at(i, j);
    o[0] = x; o[1] = y; o[2] = D.backZ;
  }, (i, j, o) => {
    const [x, y] = at(i, j);
    o[0] = x / BRUSH_TILE; o[1] = y / BRUSH_TILE;
  }, { closedJ: true, flip: true });
}

/**
 * The fluted ring: flat facets (crest land, two flanks) on a steep cone, with a saw-toothed face closing each end.
 * The top face runs in under the ledge and the bottom one meets the polished cone, so no end is left open.
 */
function fluteRing() {
  // [radius, height, how much of the groove is cut here]
  const rows = [
    [CONE_R, CONE_Z, 0],
    [D.backFluteR0 + 0.15, FLUTE_Z, 1],
    [D.backFluteR1, LEDGE_Z, 1],
    [D.backFluteR1 - 0.4, LEDGE_Z + 0.02, 0],
  ];
  const us = [0, CREST, (1 + CREST) / 2];          // crest start, crest end, valley
  const cols = FLUTES * us.length;
  return faceted(gridGeo(rows.length, cols, (i, j, o) => {
    const k = j % us.length, a = TAU * (Math.floor(j / us.length) + us[k]) / FLUTES;
    const [r0, z, cut] = rows[i], r = r0 - (k === 2 ? FLUTE_DEPTH * cut : 0);
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z;
  }, null, {
    closedJ: true, flip: true,
    color: (i, j, o) => { o[0] = o[1] = o[2] = j % us.length === 2 && rows[i][2] ? 0.5 : 1; },
  }));
}

export async function buildBack({ M, report }) {
  const group = new THREE.Group();
  group.name = 'back';
  const top = D.caseBottom;

  // Flat centre and the shallow cone round it: two surfaces, so the edge between them is crisp.
  const centre = centreDisc(160);
  const cone = lathe([[[D.backFlatR, D.backZ], [CONE_R, CONE_Z]]], { segs: 224 });

  const ring = fluteRing();

  // The ledge over the flutes, then the taper (very slightly full) out to the rounded rim at backR.
  const taper = [];
  const a = [LEDGE_R, LEDGE_Z], b = [D.backR - 0.08, SEAM_Z - 0.04];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, sag = 0.05 * 4 * t * (1 - t);
    taper.push([a[0] + (b[0] - a[0]) * t + sag * 0.32, a[1] + (b[1] - a[1]) * t - sag * 0.95]);
  }
  const polished = lathe([
    [[D.backFluteR1 - 0.3, LEDGE_Z], [LEDGE_R, LEDGE_Z]],
    taper,
    [b, [D.backR - 0.02, SEAM_Z - 0.01], [D.backR, SEAM_Z + 0.04]],
  ], { segs: 224 });

  // The seam: a narrow step back under the mid-case, dark, which runs up into the case.
  const seam = lathe([
    [[D.backR, SEAM_Z + 0.04], [D.backR - 0.1, SEAM_Z + 0.06]],
    [[D.backR - 0.1, SEAM_Z + 0.06], [D.backR - 0.1, top + OVERLAP]],
  ], { segs: 160 });

  group.add(
    mesh(centre, M.satin, 'case back centre'),
    mesh(cone, M.polished, 'case back cone'),
    mesh(ring, M.polishedAO, 'case back flutes'),
    mesh(polished, M.polished, 'case back taper'),
    mesh(seam, M.dark, 'case back seam'),
  );

  if (report && !(D.backZ < CONE_Z && CONE_Z < FLUTE_Z && LEDGE_Z < SEAM_Z && SEAM_Z < top)) {
    report.warnings.push('back: the profile does not step up from the centre to the case');
  }
  return { group };
}
