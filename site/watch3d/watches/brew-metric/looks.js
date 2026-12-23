// The versions of the steel Metric that share every shape: the Retro Dial and the Steel Dial. The maker's front pictures of the two
// lie on each other tick for tick, so a version is a set of colours and finishes for the dial and the hands and nothing else.
import { COL, lifted } from './finish.js';

/** What the options panel offers, the default first. */
export const AXES = [{ id: 'dial', name: 'Dial', choices: [
  { id: 'retro', name: 'Retro Dial', swatch: '#1d1e1e', phrase: 'the black Retro Dial' },
  { id: 'steel', name: 'Steel Dial', swatch: '#c7c8ca', phrase: 'the brushed Steel Dial' },
] }];
export const MODELS = [{ ref: 'METRIC-BLK', dial: 'retro' }, { ref: 'METRIC-SS', dial: 'steel' }];

// ring and arc: the seconds ring and its stretch from 25 to 35 s; tick, five, tickArc: its marks, those every five seconds, those
// on the arc; segment: the three stretches on the counter; date: the date's figures.
const PRINT = {
  retro: { ink: COL.ink, ring: COL.teal, arc: COL.yellow, tick: COL.ink, five: COL.yellow, tickArc: COL.ink, segment: COL.orange, date: COL.white },
  steel: { ink: COL.ink, ring: 0xd6d8db, arc: 0x9c9da1, tick: 0x1c86d8, five: 0x1c86d8, tickArc: 0x1c86d8, segment: 0x2a2a2c, date: 0x242426 },   // silver-01: ring (225 to 171), arc (163,163,166), marks (79,168,242), segments (55,55,55)
};

/** Blued steel: a mirror whose light is held between two limits, so that it neither goes black nor whitens under a lamp. */
function blued(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), least = 0.05 * smoothstep( 0.001, 0.008, light ), most = 0.34;
        float held = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 );
        outgoingLight *= held * most / pow( pow( held, 4.0 ) + pow( most, 4.0 ), 0.25 ) / light; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'brew-metric blued';
  return m;
}

/**
 * The finishes for one version: F with the dial side's own put in place, and `print` with the colours the dial paints. Give
 * back dispose() when the version is taken off. On the Steel Dial the dots are black paint, not lume.
 */
export function wear(F, M, model) {
  const W = Object.create(F), own = [], mine = (m) => { own.push(m); return m; };
  W.print = PRINT[model.dial];
  W.grained = false;                  // true: the dial plate is brushed from 12 to 6 and needs coordinates along the grain
  W.frame = F.black;                  // the date window's frame
  W.dots = F.lume;
  if (model.dial === 'steel') {
    W.grained = true;
    W.dial = mine(lifted(M.brushed.clone(), 0.3, 0.34)); W.dial.color.set(0xd2d3d6); W.dial.metalness = 0.62;   // (199,199,199): part of its light is even, so it stays pale as it turns
    W.frame = F.polished;
    W.dots = mine(F.black.clone()); W.dots.color.set(0x202022);                            // (90,90,92) where the light catches it
    W.yellow = mine(F.black.clone()); W.yellow.color.set(0x242426);                        // the hands' outer halves: (61,61,63)
    W.orange = mine(blued(F.polished.clone())); W.orange.color.set(0x3f8ad8); W.orange.roughness = 0.26; W.orange.envMapIntensity *= 0.8;   // (92,174,247), (87,151,217), (53,69,94)
    W.black = W.orange;                                                                    // the counters' hands are blue as well
  }
  W.dispose = () => { for (const m of own) m.dispose(); };
  return W;
}
