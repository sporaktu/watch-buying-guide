// Case back: solid, screwed, plain. Everything below z = 0 inside D.backR, down to D.backZ at the centre.
// From the case inward: a short wall up into the case and a small polished chamfer, a wide flat flange brushed in
// circles, a short polished step down, a sloping wall cut with fine flutes for the maker's key, a smooth satin ring,
// and the raised centre: a slightly domed disc with a straight grain, as pictures clasp-1 and clasp-2 show it.
// No engraving and no wording: the real back carries none.
// Built in the watch's own frame (it faces -Z); with no lettering there is nothing to mirror.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, faceted, merge, planarUV } from '../../kit/geo.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { own, D } = size;

  /** The back's own figures, mm. The radii of the fluted ring and the edge are dims.js's; these are read off clasp-1 and clasp-2. */
  const BACK = own('back', 'BACK', {
    flangeZ: -0.35,      // the flat brushed flange
    flangeR0: 14.3,      // its inner edge, at the top of the step down to the flutes
    chamfer: 0.16,       // polished chamfer at the flange's outer edge, where it meets the case's underside
    tuck: 0.2,           // how far the edge wall runs up into the case
    fluteZ1: -0.9,       // the flutes' outer edge (D.backFluteR1) is at this height
    fluteDepth: 0.17,    // how far a valley is cut into the wall
    rise: 0.06,          // the centre disc's edge stands this far above its lowest point, D.backZ: it is slightly domed
    // LEAD: measured on clasp-2 along the back's long axis, as shares of the edge's 17.4: flutes 12.9 to 14.0 (dims.js
    // is right), and one more edge at 10.0, where the grain changes. Inside it the centre is brushed in STRAIGHT lines;
    // from it out to the flutes is a smooth bright ring with no grain. No edge shows at D.backPlateauR (11.8): here it
    // is where the smooth ring stops being level and starts to rise to the flutes.
    centreR: 10.0,
    centreGrain: 'straight',   // 'circles' gives the centre a grain round the axis instead
    grainDeg: 20,        // the straight grain runs this far off the 3-to-9 axis (it is diagonal on clasp-2)
    step: 0.03,          // the centre disc stands this far proud of the smooth ring
  });

  const mesh = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

  /** Points from a to b bowed outward (to the right of travel) by `sag` at the middle: a polished cone given a curve. */
  function bow(a, b, sag, n) {
    const dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz), nr = dz / l, nz = -dr / l;
    const out = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, s = sag * 4 * u * (1 - u);
      out.push([a[0] + dr * u + nr * s, a[1] + dz * u + nz * s]);
    }
    return out;
  }

  function buildBack({ M, F, renderer, frozen, report }) {
    const group = new THREE.Group();
    group.name = 'case back';
    const B = BACK;
    const zP = D.backZ + B.rise;                 // the centre disc's edge
    const zR = zP + B.step;                      // the smooth ring beside it
    const R0 = D.backFluteR0, R1 = D.backFluteR1, N = D.backFlutes;

    // Runs are listed from the centre outward and then up the edge wall: anticlockwise in (r, z), so they face down
    // and out.

    // The centre disc: a shallow dome, lowest at the axis (D.backZ).
    const domeZ = (r) => D.backZ + B.rise * (r / B.centreR) ** 2;
    let centre;
    if (B.centreGrain === 'straight') {
      const dome = [];
      for (let i = 0; i <= 16; i++) { const r = B.centreR * i / 16; dome.push([r, domeZ(r)]); }
      centre = lathe([dome], { segs: 160 });
      // a straight grain: U runs along it, in mm over the brush tile, whatever the angle round the axis
      const a = B.grainDeg * DEG;
      planarUV(centre.rotateZ(-a), BRUSH_TILE / 2).rotateZ(a);
    } else {
      // brushed in circles: split into rings so the grain keeps its scale towards the middle
      const rings = [0, 0.7, 1.7, 3.6, 6.6, B.centreR];
      centre = merge(rings.slice(1).map((r1, k) => {
        const r0 = rings[k], run = [];
        for (let i = 0; i <= 6; i++) { const r = r0 + (r1 - r0) * i / 6; run.push([r, domeZ(r)]); }
        return lathe([run], { segs: k < 2 ? 48 : 144, rRef: Math.max(0.45, (r0 + r1) / 2) });
      }));
    }

    // The disc's edge (a fine polished step), then the smooth ring: level to D.backPlateauR, then rising a little to
    // the foot of the flutes. Satin, with a hair of bow so it carries a soft gradient.
    const zF0 = zR + 0.12;
    const rim = lathe([[[B.centreR, zP], [B.centreR + 0.03, zP + 0.012], [B.centreR + 0.05, zR]]], { segs: 192 });
    const ring = lathe([[
      ...bow([B.centreR + 0.05, zR], [D.backPlateauR, zR + 0.012], 0.012, 6),
      ...bow([D.backPlateauR + 0.15, zR + 0.03], [R0, zF0], 0.02, 6),
    ]], { segs: 192 });

    // The flutes: V grooves cut into the sloping wall, running out to nothing at its foot and at its top edge.
    // Two columns to a flute, one on each crest and one in each valley, and flat facets between: every flute is the
    // same and its edges are crisp.
    const zF1 = B.fluteZ1;
    const wall = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      // a little steeper in the middle than at its two ends, as a turned wall is
      wall.push([R0 + (R1 - R0) * (u + 0.06 * Math.sin(TAU * u)), zF0 + (zF1 - zF0) * u]);
    }
    const cut = (z) => smooth((z - zF0) / 0.14) * smooth((zF1 - z) / 0.14);
    const wave = (phi) => { const u = (phi * N / TAU) % 1; return 1 - Math.abs(2 * u - 1); };   // 0 on a crest, 1 in a valley
    const flutes = faceted(lathe([wall], {
      segs: N * 2,
      mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
      shade: (r, z, phi) => 1 - 0.62 * cut(z) * wave(phi),
    }));

    // The step from the flutes up to the flange: polished and bowed, with a rounded upper corner.
    const step = lathe([[
      ...bow([R1, zF1], [B.flangeR0 - 0.12, B.flangeZ - 0.12], 0.03, 6),
      [B.flangeR0 - 0.05, B.flangeZ - 0.04], [B.flangeR0, B.flangeZ - 0.005],
    ]], { segs: 256 });

    // The flange: flat, brushed in circles. A hair conical (0.02 over its width) so its streak of light has a slope to it.
    const edge = D.backR, c = B.chamfer;
    const rMid = (B.flangeR0 + edge - c) / 2;
    const flange = merge([
      lathe([[[B.flangeR0, B.flangeZ - 0.005], [rMid, B.flangeZ + 0.005]]], { segs: 256 }),
      lathe([[[rMid, B.flangeZ + 0.005], [edge - c, B.flangeZ + 0.015]]], { segs: 256 }),
    ]);

    // The polished chamfer at the edge, a rounded corner, and the short wall that runs up into the case.
    const bevel = lathe([[
      ...bow([edge - c, B.flangeZ + 0.015], [edge - 0.03, B.flangeZ + c * 0.8], 0.02, 5),
      [edge - 0.008, B.flangeZ + c * 0.8 + 0.05], [edge, B.flangeZ + c * 0.8 + 0.12], [edge, B.tuck],
    ]], { segs: 256 });

    group.add(
      mesh(merge([centre, flange]), F.case.brushed, 'case back centre and flange'),
      mesh(ring, F.case.satin, 'case back smooth ring'),
      mesh(flutes, F.case.polishedAO, 'case back flutes'),
      mesh(merge([rim, step, bevel]), F.case.polished, 'case back step and chamfer'),
    );

    if (report) {
      let tris = 0, zMin = Infinity, rMax = 0, draws = 0;
      group.traverse((o) => {
        if (!o.isMesh) return;
        draws++;
        const p = o.geometry.attributes.position;
        tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
        for (let i = 0; i < p.count; i++) { zMin = Math.min(zMin, p.getZ(i)); rMax = Math.max(rMax, Math.hypot(p.getX(i), p.getY(i))); }
      });
      report.back = {
        flutes: N, triangles: tris, drawCalls: draws, lowest: +zMin.toFixed(3), radius: +rMax.toFixed(3),
        centreR: B.centreR, centreEdgeZ: +zP.toFixed(3), centreGrain: B.centreGrain, flangeZ: B.flangeZ,
      };
      const warn = (t) => report.warnings.push(`back: ${t}`);
      if (Math.abs(zMin - D.backZ) > 1e-6) warn(`its lowest point is ${zMin.toFixed(3)}, not D.backZ ${D.backZ}`);
      if (Math.abs(rMax - D.backR) > 1e-3) warn(`it reaches r ${rMax.toFixed(3)}, not D.backR ${D.backR}`);
      if (!(B.centreR < D.backPlateauR && D.backPlateauR < R0 && R1 < B.flangeR0 && B.flangeR0 < edge - c)) warn('its rings are out of order');
      if (Math.abs(domeZ(0) - D.backZ) > 1e-9) warn('the centre does not reach D.backZ');
    }
    return { group };
  }

  return { BACK, buildBack };
};
