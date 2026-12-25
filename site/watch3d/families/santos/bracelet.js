// The Santos bracelet from the lugs to the last pins: an end link between the lugs, then eleven (large) or twelve (medium) links a side, each one
// solid bar with two slotted screws. Where every link stands is band.js's; its shape link.js's. The five links next to the clasp
// are SmartLinks, with a push pin. The half towards 6 is the half towards 12 turned half a turn, as on the watch: so the pins'
// round ends are on the crown's side above and on the other side below [R].
import * as THREE from '../../vendor/three.module.js';
import { reportLoop, DEG } from '../../kit/loop.js';
import { rng } from '../../kit/geo.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import makeBand from './band.js';
import makeLink from './link.js';
import makeEnd from './endlink.js';
import { bag } from './solid.js';

const SMART = 5;        // [R] links a side that come out without a tool

export default function (size) {
  const { D } = size, band = size.part(makeBand), link = size.part(makeLink), end = size.part(makeEnd), { S } = link, c = band.chain, N = c.segments, P = c.pitch;

  /** The band's even taper, on past the last pin: every side face is flat to its end. */
  const w0 = band.widthAt(0), w1 = band.widthAt(P * N), taper = (s) => w0 + (w1 - w0) * s / (P * N);

  /** Every link of a half: { o: its profile, at, heading, k }, the end link first (k = -1). Shared with the clasp, whose cover takes the last round end. */
  function lay() {
    const L = band.line(), out = [end.lay(L)];
    for (let k = 0; k < N; k++) {
      const turn = L.heading[k] - out.at(-1).heading, before = out.at(-1).o;
      out.push({ k, heading: L.heading[k], at: L.pins[k], o: link.profile({ P, from: { reach: before.reach, turn }, screwEnd: S.screwEnd, turnOut: L.turns[k] }) });
    }
    return { L, links: out };
  }

  function check({ L, links }, warn) {
    const most = { cut: 0, open: 0, step: 0 };
    for (let i = 0; i + 1 < links.length; i++) {
      const j = link.joint(links[i], links[i + 1]); for (const q of Object.keys(most)) most[q] = Math.max(most[q], j[q]);
      if (j.cut > 0.02) warn(`links ${i - 1} and ${i} cut into each other by ${j.cut.toFixed(2)} mm`);
      if (j.open > 0.35) warn(`the joint before link ${i} stands ${j.open.toFixed(2)} mm open`);
      if (j.step > 0.25) warn(`a step of ${j.step.toFixed(2)} mm before link ${i}`);
    }
    const polys = links.slice(1).map((q) => placeLink(L, q.k, q.o.poly)), smooth = checkBand(L, { outer: polys, centre: polys, thickness: c.thickness, limits: { ripple: 0.2, step: 0.085 } });
    smooth.failures.forEach(warn);
    return { ...most, ripple: smooth.ripple.worst * c.thickness };
  }

  const buildBracelet = ({ metals, model, M, report }) => {
    const plan = lay(), { L, links } = plan, bad = band.checkLine(L), found = check(plan, (t) => bad.push(t)), rand = rng(1904);
    if (report) {
      const failures = reportLoop(report, 'bracelet', bad);
      report.bracelet = { failures, pin0: L.pins[0], seam: L.seam, pins: L.pins.length, links: 2 * N, length: 2 * L.length, turns: L.turns, maxTurnDeg: Math.max(...L.turns.map(Math.abs)) / DEG, joints: found };
    }
    const B = { satin: bag(), polished: bag(), screw: bag(), slot: bag(), dark: bag() }, all = Object.values(B);
    for (const mirror of [1, -1]) for (const q of links) {
      const s0 = q.k * P, slide = rand();
      for (const b of all) b.at(q.heading, ...q.at, { mirror, slide });
      link.build(B, q.o, { width: q.k < 0 ? () => D.bandW : (y) => taper(s0 + y), screws: true, rand, tongue: q.k >= 0, smart: q.k >= N - SMART });
      if (q.k < 0) end.under(B, q, mirror);
    }
    // the domed heads mirror the whole room: a little duller than the bezel's flat ones, or the display case's many small lamps come out as mottles
    const m = metals && metals.of(model.metal), heads = m?.linkScrew?.clone();
    if (heads) { heads.onBeforeCompile = m.linkScrew.onBeforeCompile; heads.customProgramCacheKey = m.linkScrew.customProgramCacheKey; heads.userData = { ...m.linkScrew.userData }; heads.roughness = 0.24; }
    const g = new THREE.Group(); g.name = 'bracelet';
    for (const [name, b, mat] of [['links', B.satin, m?.satinAO], ['link edges', B.polished, m?.polishedAO], ['link screws', B.screw, heads], ['link slots', B.slot, m && (model.metal === 'two' ? metals.of('yellow') : m).slot], ['link gaps', B.dark, M?.dark]]) {
      const o = new THREE.Mesh(b.geometry(name === 'links' || name === 'link edges'), mat); o.name = name; o.castShadow = o.receiveShadow = name !== 'link gaps'; g.add(o);
    }
    return { group: g, dispose() { heads?.dispose(); } };
  };
  return { BRACELET: band.chain, buildBracelet, lay };
}
