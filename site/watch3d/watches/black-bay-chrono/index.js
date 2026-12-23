// The Tudor Black Bay Chrono 41 in the thirteen versions it is sold in (models.js), by default in steel with the Flamingo Blue dial, ref.
// M79360N-0024: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (the bands: from their own files of numbers), so the parts meet.
//
// Case, crystal, back, crown and pushers are built once. Three units are built again when a new version needs another one:
//   face   dial.js, hands.js       by dial and metal
//   ring   bezel.js                by the insert's colour and metal. Crown and pushers belong to it by look, but only change their metal
//                                  (crown.js, wear): they are what the reader presses, and the stage holds on to them
//   band   BANDS below             by band and metal
// A unit's part is given, besides { M, renderer, frozen, report }: gold (the yellow gold twins on steel and gold, else null), look (the
// dial's row of finish.js) and model (the version). It returns { group, tick?, dispose? }.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeChrono } from './chrono.js';
import { dialOf, makeExtras } from './finish.js';
import { makeSteel } from '../../families/tudor/steel.js';
import { axes, models } from './models.js';

export const about = {
  id: 'black-bay-chrono',
  label: '3D model of a chronograph in steel, or in steel and yellow gold, with two sub-dials and a tachymeter bezel, on a bracelet or a strap. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn. Press the upper pusher to start and stop the stopwatch, the lower one to reset it.',
  caption: 'After the Tudor Black Bay Chrono "Flamingo Blue", ref. M79360N-0024.',
  options: { axes, models },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['back', () => import('./back.js'), 'buildBack'],
];
const BANDS = {
  five: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  rivet: [['bracelet', () => import('./rivet-bracelet.js'), 'buildBracelet'], ['clasp', () => import('./rivet-clasp.js'), 'buildClasp']],
  fabric: [['strap', () => import('./fabric.js'), 'buildStrap'], ['buckle', () => import('./fabric.js'), 'buildBuckle']],
  bund: [['strap', () => import('./bund.js'), 'buildStrap'], ['clasp', () => import('./bund.js'), 'buildClasp']],
};
const UNITS = {
  face: { key: (m) => `${m.dial} ${m.metal}`, parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
  ring: { key: (m) => `${dialOf(m).insert} ${m.metal}`, parts: () => [['bezel', () => import('./bezel.js'), 'buildBezel']] },
  band: { key: (m) => `${m.band} ${m.metal}`, parts: (m) => BANDS[m.band] },
};
// The hands and the frames on the dial keep the kit's steel; all other steel is the Tudors' own (families/tudor/steel.js).
const KIT_STEEL = new Set(['dial', 'hands']);
const WITH = { crown: 'case', strap: 'bracelet', buckle: 'clasp' };   // what ?parts= may also call them

const UNSCREW = 0.45;    // seconds a collar takes to unscrew, or to screw back down
const PLUNGE = 0.16;     // seconds a button stays in when a press was queued behind the unscrewing
const REST = 3;          // seconds after the stopwatch is back at zero before the collars screw down again
const BLOCKED = 0.3;     // how far the reset button goes in while the stopwatch runs (it is blocked)

/**
 * frozen: the time is pinned for a screenshot; nothing then moves by dt. The stopwatch stays at zero with both
 * pushers screwed down unless one is pressed, and then collars, buttons and hands jump to where they are going.
 * model: the version to wear, one of models (the first by default).
 */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const base = checkDims().map(f => `dims: ${f}`), head = { warnings: [] }, report = {};
  // Night (kit/stage.js, Lume): Tudor's Swiss Super-LumiNova glows green, in the applied markers and the hour and
  // minute hands; the chronograph hands carry none (NOTES.md, Lume). dial.js and hands.js clone M.lume for these.
  M.lume.userData.lume = { color: '#9dff5a', strength: 0.8 };

  // For looking at a part by itself (the case back without the bracelet in the way): ?parts=case,back builds only those.
  const asked = new URLSearchParams(globalThis.location ? globalThis.location.search : '').get('parts');
  const only = asked ? asked.split(',') : null, wanted = (name) => !only || only.includes(name) || only.includes(WITH[name]);

  // The kit's materials and the gold stay when a unit is taken off; what a part made for itself goes with it.
  const shared = new Set(), keep = (m) => { shared.add(m); for (const t of Object.values(m)) if (t && t.isTexture) shared.add(t); };
  for (const v of Object.values(M)) if (v && v.isMaterial) keep(v); else if (v && v.isTexture) shared.add(v);
  const extras = makeExtras(M, keep), steel = makeSteel(M, renderer, keep);

  const steelGold = () => steel.gold(['polished', 'polishedAO', 'satin', 'brushedAO']);

  const make = async (parts, into, own, more = {}) => {
    const made = {};
    for (const [name, load, fn] of parts) {
      if (!wanted(name)) continue;
      const part = await (await load())[fn]({ M: KIT_STEEL.has(name) ? M : steel.M, renderer, frozen, report: own, ...more, gold: more.gold ? (KIT_STEEL.has(name) ? await extras.gold() : steelGold()) : null });
      if (!part || !part.group) throw new Error(`black-bay-chrono: ${name} built nothing`);
      into.add(part.group);
      made[name] = part;
    }
    return made;
  };
  const release = (unit) => {
    for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
    unit.group.removeFromParent();
    const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
    unit.group.traverse((o) => {
      drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m) || gone.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
        drop(m);
      }
    });
  };
  const makeUnit = async (name, m) => {
    const unit = { name, key: UNITS[name].key(m), group: new THREE.Group(), own: { warnings: [] }, parts: {} };
    unit.group.name = `${name}: ${unit.key}`;
    try {
      unit.parts = await make(UNITS[name].parts(m), unit.group, unit.own, { gold: m.metal === 'gold', look: dialOf(m), model: m });
    } catch (err) { release(unit); throw err; }
    return unit;
  };

  const built = await make(PARTS, group, head);
  const worn = {};
  let wears = null, wish = 0, disposed = false;
  const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];

  // The stopwatch. Both pushers are screwed down until one is used, as the watch is worn:
  // - a press on a screwed-down pusher first unscrews its collar, then the button goes in and does its work;
  // - the upper pusher starts and stops the hands, the lower one sends them back to zero. As on the watch, the lower
  //   one is blocked while the hands run: the button gives a little and nothing happens;
  // - a few seconds after the hands are back at zero and let alone, both collars screw down again.
  // It belongs to the watch and not to the hands: new hands are set to where it stands as they are put on.
  const chrono = makeChrono();
  const showChrono = () => { const hands = worn.face && worn.face.parts.hands; if (hands) { const shown = chrono.read(); hands.setChrono(shown.seconds, shown.minutes); } };
  const given = built.crown ? built.crown.pushers : null;
  const pusher = (part, act) => ({ part, act, held: false, queued: false, plunge: 0, depth: 1, screw: 0, screwTo: 0, press: 0 });
  const pushers = given ? [
    pusher(given.start, () => (chrono.startStop(), 1)),
    pusher(given.reset, () => (chrono.reset() ? 1 : BLOCKED)),
  ] : [];
  let quiet = 0;   // seconds the stopwatch has sat at zero, stopped, with no pusher held

  const settle = (dt) => {
    const atRest = !chrono.running && !chrono.busy && chrono.elapsed === 0 && pushers.every(p => !p.held && !p.queued && p.plunge <= 0);
    quiet = atRest ? quiet + dt : 0;
    for (const p of pushers) {
      if (atRest && quiet >= REST) p.screwTo = 0;
      p.screw = frozen ? p.screwTo : p.screw + Math.sign(p.screwTo - p.screw) * Math.min(Math.abs(p.screwTo - p.screw), dt / UNSCREW);
      if (p.queued && p.screw >= 1) { p.queued = false; p.depth = p.act(); p.plunge = frozen ? 0 : PLUNGE; }
      p.plunge = Math.max(0, p.plunge - dt);
      const to = p.screw >= 1 && (p.held || p.plunge > 0) ? p.depth : 0;
      p.press = frozen ? to : p.press + (to - p.press) * Math.min(1, dt * 22);
      p.part.set(p.press, p.screw);
    }
  };

  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    settle(frozen ? 0 : dt);
    showChrono();
    for (const part of all()) if (part.tick) part.tick(date, dt, camera);
  };

  const press = pushers.map(p => ({
    object: p.part.object,
    down() {
      p.held = true;
      if (p.screw >= 1) p.depth = p.act();
      else { p.screwTo = 1; p.queued = true; }
    },
    up() { p.held = false; },
  }));

  // The stopwatch counts frame by frame, so give it the time it missed while the frame loop was stopped.
  const idle = (seconds) => { chrono.idle(seconds); if (!frozen) settle(seconds); };

  /** A unit's entries in the report go when it does; the rest stay. */
  const account = () => {
    const units = Object.values(worn);
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, ...units.map((u) => u.own));
    report.warnings = [...base, ...head.warnings, ...units.flatMap((u) => u.own.warnings)];
    report.model = wears.ref;
    report.parts = [...Object.keys(built), ...units.flatMap((u) => Object.keys(u.parts))];
    report.chrono = { beatsPerSecond: 8, counterMinutes: 45 };
  };
  const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
  /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = find(ref);
    if (!m) return false;
    const ticket = ++wish;
    const tried = await Promise.allSettled(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
    const next = tried.filter((t) => t.status === 'fulfilled').map((t) => t.value), failed = tried.find((t) => t.status === 'rejected');
    if (failed || ticket !== wish || disposed) { next.forEach(release); if (failed && ticket === wish && !disposed) throw failed.reason; return false; }
    for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
    if (built.crown) built.crown.wear(m.metal === 'gold' ? steelGold() : null);
    wears = m;
    showChrono();
    account();
    return true;
  };
  await setModel(find(model) || models[0]);

  const dispose = () => {
    disposed = true; wish++;
    for (const p of all()) if (p.dispose) p.dispose();
    extras.dispose(); steel.dispose();
  };
  return { group, tick, press, idle, dispose, report, setModel, get model() { return wears.ref; } };
}
