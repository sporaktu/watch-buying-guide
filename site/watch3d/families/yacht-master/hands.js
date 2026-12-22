// Hands: the "Mercedes" hour hand and the plain minute hand in gold, the seconds hand with its lume
// disc and its counterweight disc, on stepped hubs under a polished centre cap.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, arc, merge, xform } from '../../kit/geo.js';
import { FACES } from './faces.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { own, D } = size;

  const THICK = 0.12;          // every hand, top face to underside
  const PROUD = 0.02;          // lume above the metal it sits in
  const LUME = 0xd4d6d2;       // the same near white as the dial's markers
  const BEAT = 8;              // calibre 3235, 28,800 beats an hour: eight steps of the seconds hand a second

  // Shapes read from the square-on picture (front-1); the lengths are D.hourLen, D.minuteLen and D.secondsLen.
  const HOUR = own('hands', 'HOUR', {
    stem: 0.46,            // half-width of the stem
    ringY: 5.0,            // centre of the circle
    ringR: 1.3,            // LEAD: its outer radius, 2.6 across. The "2.25 across" given for the ring fits the lume
                           // inside the rim; over the rim the ring is a little wider than an hour plot (2.55) in front-1
    rim: 0.175,            // width of the rim round the lume: the lume is 2.25 across
    bar: 0.1,              // half-width of each bar of the three-spoke star
    tipY: 5.95, tipHalf: 0.7,  // where the pointed tip leaves the circle
  });
  const MINUTE = own('hands', 'MINUTE', { half: 0.675, neck: 0.44, taper: 9.85 });   // 1.35 wide, waisted towards the hub, pointed from `taper`
  // LEAD: the counterweight disc (1.1 across) is CENTRED at D.secondsTail in front-1, where it covers the L of the
  // wordmark 4.75 out; dims.js calls 4.7 the counterweight's END. Built to the picture: the hand ends 5.25 out.
  const SECONDS = own('hands', 'SECONDS', { dotY: D.secondsDotR, dotR: 0.6, ringR: 0.8, weightR: 0.55 });
  const HUB = own('hands', 'HUB', { hour: 1.0, minute: 0.8, cap: 0.52, pin: 0.13 });

  const mesh = (geo, mat, name, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true;
    return m;
  };
  const flat = (g) => (g.index ? g.toNonIndexed() : g);

  /** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
  function mirrored(right) {
    const out = right.map(p => [p[0], p[1]]);
    for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
    return out;
  }

  /** A disc with a chamfered top edge, from z0 to z1, centred on (0, y). Round parts are turned, so they never facet. */
  function boss(r, z0, z1, { chamfer = 0.04, segs = 64, y = 0 } = {}) {
    const g = lathe([
      [[0, z0], [r, z0]],
      [[r, z0], [r, z1 - chamfer]],
      [[r, z1 - chamfer], [r - chamfer, z1]],
      [[r - chamfer, z1], [0, z1]],
    ], { segs });
    return y ? xform(g, { t: [0, y, 0] }) : g;
  }

  /** A lume pad: a low plate with a softened edge, its top PROUD above the metal at z, its foot sunk into the blade. */
  const pad = (outline, z) => bevelPlate(outline, z - 0.07, z + PROUD, 0.02, { drop: 0.012 });
  // Each blade is roofed: a wide facet falls away from the flat middle (where the lume lies) to either edge, so the
  // two sides of a polished hand mirror different parts of the room and one of them is always lit.
  const ROOF = { hour: [0.2, 0.06], minute: [0.26, 0.07] };

  function hourHand(M) {
    const g = new THREE.Group();
    g.name = 'hour hand';
    const z1 = D.hourZ, z0 = z1 - THICK;
    const { stem, ringY, ringR, rim, bar, tipY, tipHalf } = HOUR;
    // Where the tip's edge, from (tipHalf, tipY) to the point, leaves the circle.
    const ax = -tipHalf, ay = D.hourLen - tipY, bx = tipHalf, by = tipY - ringY;
    const qa = ax * ax + ay * ay, qb = 2 * (ax * bx + ay * by), qc = bx * bx + by * by - ringR * ringR;
    const t = (-qb + Math.sqrt(qb * qb - 4 * qa * qc)) / (2 * qa);
    const a1 = Math.atan2(by + ay * t, bx + ax * t);
    const a0 = Math.atan2(-Math.sqrt(ringR * ringR - stem * stem), stem);
    const right = [[stem, -0.45], ...arc(0, ringY, ringR, a0, a1, 56), [0, D.hourLen]];
    g.add(mesh(merge([
      bevelPlate(mirrored(right), z0, z1, ROOF.hour[0], { drop: ROOF.hour[1], under: true }),
      flat(boss(HUB.hour, z0 - 0.02, z1 + 0.05, { chamfer: 0.05 })),
    ]), M.gold, 'hour hand'));

    // Lume: three windows between the bars of the star (one bar points back at the centre), the stem and the tip.
    const lume = [];
    const rl = ringR - rim, swing = Math.asin(bar / rl);
    for (const mid of [90, 210, 330]) {
      const m = mid * DEG, d = bar / Math.sin(60 * DEG);
      lume.push(pad([[d * Math.cos(m), ringY + d * Math.sin(m)], ...arc(0, ringY, rl, m - 60 * DEG + swing, m + 60 * DEG - swing, 24)], z1));
    }
    const s0 = HUB.hour + 0.3, s1 = ringY - ringR - 0.16, sw = stem - 0.2;
    lume.push(pad([[-sw, s0], [sw, s0], [sw, s1], [-sw, s1]], z1));
    // the tip's lume: the tip's own triangle, set in by the rim's width
    const edge = Math.hypot(tipHalf, D.hourLen - tipY), slope = tipHalf / (D.hourLen - tipY);
    const y0 = ringY + ringR + 0.13, apex = D.hourLen - (rim + 0.02) * edge / tipHalf, half = (apex - y0) * slope;
    lume.push(pad([[-half, y0], [half, y0], [0, apex]], z1));
    g.add(mesh(merge(lume), M.white, 'hour hand lume', false));
    return g;
  }

  function minuteHand(M) {
    const g = new THREE.Group();
    g.name = 'minute hand';
    const z1 = D.minuteZ, z0 = z1 - THICK;
    const { half, neck, taper } = MINUTE;
    const blade = bevelPlate(mirrored([[neck, -0.5], [neck, 0.95], [half, 2.3], [half, taper], [0, D.minuteLen]]), z0, z1, ROOF.minute[0], { drop: ROOF.minute[1], under: true });
    g.add(mesh(merge([blade, flat(boss(HUB.minute, z0 - 0.05, z1 + 0.05, { chamfer: 0.05 }))]), M.gold, 'minute hand'));
    const w = 0.3;
    g.add(mesh(pad([[-w, 2.55], [w, 2.55], [w, taper - 0.2], [0, taper + 0.4], [-w, taper - 0.2]], z1), M.white, 'minute hand lume', false));
    return g;
  }

  function secondsHand(M) {
    const g = new THREE.Group();
    g.name = 'seconds hand';
    const z1 = D.secondsZ, z0 = z1 - THICK;
    const { dotY, dotR, ringR, weightR } = SECONDS;
    // One lacquered piece: the needle from the counterweight to the tip, the ring round the lume disc, the counterweight.
    const needle = mirrored([[0.12, -D.secondsTail], [0.125, -0.3], [0.11, 0.4], [0.075, dotY], [0.04, D.secondsLen]]);
    const pieces = [
      bevelPlate(needle, z0, z1, 0.03, { drop: 0.03, under: true }),
      flat(boss(ringR, z0 - 0.02, z1 + 0.02, { chamfer: 0.04, y: dotY })),
      flat(boss(weightR, z0 - 0.02, z1 + 0.025, { chamfer: 0.045, y: -D.secondsTail })),
    ];
    g.add(mesh(merge(pieces), M.lacquer, 'seconds hand'));
    const dot = lathe([
      [[dotR, z1], [dotR, z1 + 0.028]],
      [[dotR, z1 + 0.028], [dotR - 0.03, z1 + 0.038], [dotR - 0.12, z1 + 0.02 + PROUD], [0, z1 + 0.02 + PROUD]],
    ], { segs: 48 });
    g.add(mesh(xform(dot, { t: [0, dotY, 0] }), M.white, 'seconds hand lume', false));
    return g;
  }

  /** The polished cap over the pivot: a low dome the seconds hand runs through, with the pivot's end in its middle. */
  function centreCap(z0) {
    const r = HUB.cap, c1 = D.capZ, p = HUB.pin;
    return lathe([
      [[r, z0], [r, c1 - 0.1]],
      [[r, c1 - 0.1], [r - 0.02, c1 - 0.05], [r - 0.08, c1 - 0.02], [r - 0.16, c1 - 0.012], [p + 0.05, c1 - 0.012]],
      [[p + 0.05, c1 - 0.012], [p, c1 - 0.05]],
      [[p, c1 - 0.05], [p - 0.03, c1], [0, c1]],
    ], { segs: 64 });
  }

  function buildHands({ M, F, frozen = false, report, model }) {
    const group = new THREE.Group();
    group.name = 'hands';

    const gold = F.applied;   // white gold, or the gold of the case
    // The seconds hand: gloss lacquer in the dial's colour for it (light blue on the slate dial, where it reads about #45aee0), or bare metal.
    const colour = FACES[model.dial].seconds;
    const lacquer = colour ? new THREE.MeshPhysicalMaterial({ color: colour, metalness: 0, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06 }) : gold;
    if (colour) lacquer.name = 'seconds hand lacquer';
    // Near white lume, as dial.js makes it for the markers (the kit's is cream).
    const white = M.lume.clone();
    white.name = 'lume';
    white.color.set(LUME);
    const mats = { gold, lacquer, white };
    const hour = hourHand(mats), minute = minuteHand(mats), seconds = secondsHand(mats);
    // The cannon the hands ride on, from the dial up into the hour hand's hub.
    const post = mesh(lathe([[[0.5, D.dialZ - 0.05], [0.5, D.hourZ - THICK]]], { segs: 24 }), M.dark, 'hand post');
    // The cap stands on the minute hand's hub and does not turn; the seconds hand runs through it.
    const capFoot = D.minuteZ + 0.05 + 0.02;
    const cap = mesh(centreCap(capFoot), gold, 'centre cap');
    group.add(hour, minute, seconds, post, cap);

    // The stack from the dial up: each figure must stand clear above the one before it.
    const stack = [
      ['the markers\' tops', D.markerTop],
      ['the hour hand\'s underside', D.hourZ - THICK],
      ['the hour hand\'s lume', D.hourZ + PROUD],
      ['the hour hub\'s top', D.hourZ + 0.05],
      ['the minute hub\'s foot', D.minuteZ - THICK - 0.05],
      ['the minute hand\'s underside', D.minuteZ - THICK],
      ['the minute hand\'s lume', D.minuteZ + PROUD],
      ['the minute hub\'s top', D.minuteZ + 0.05],
      ['the cap\'s foot', capFoot],
      ['the seconds hand\'s underside', D.secondsZ - THICK - 0.02],
      ['the seconds hand\'s lume disc', D.secondsZ + 0.02 + PROUD],
      ['the cap\'s top', D.capZ],
      ['the crystal\'s underside', D.glassUnder],
    ];
    for (let i = 1; i < stack.length; i++) {
      const gap = stack[i][1] - stack[i - 1][1];
      if (!(gap >= 0.015)) report.warnings.push(`hands: ${stack[i][0]} (z ${stack[i][1]}) does not clear ${stack[i - 1][0]} (z ${stack[i - 1][1]})`);
    }
    if (!(D.glassUnder - D.capZ >= 0.2)) report.warnings.push('hands: under 0.2 mm between the cap and the crystal');
    if (!(D.secondsLen < D.dialR && D.minuteLen < D.dialR && D.secondsTail + SECONDS.weightR < D.plotR - D.plotD / 2)) report.warnings.push('hands: a hand reaches past where it should');

    const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
    const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
    const round = (v) => Math.round(v * 1e4) / 1e4;
    const shown = { hour: 0, minute: 0, seconds: 0 };
    report.hands = shown;

    /** Local time on the hour, minute and seconds hands; the seconds hand in eight steps a second. */
    function tick(now) {
      const s = now.getSeconds() + now.getMilliseconds() / 1000;
      const m = now.getMinutes() + s / 60;
      const h = (now.getHours() % 12) + m / 60;
      shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(step(s) * 6);
      turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
    }
    void frozen;

    return { group, tick, hands: { hour, minute, seconds } };
  }

  return { buildHands };
};
