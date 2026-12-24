// A telemeter: time lightning to thunder and read how far off it struck.
import { S, f, put, tick, num, still } from './kit.js';
import { stopwatch } from './chrono.js';

const SOUND = 0.343;                                                      // kilometres a second
export default function telemeter(k) {
  const { scene, steps, button, kick, me } = k;
  const sc = scene(118, 'You, with a storm cloud in the distance');
  const flash = S('rect', { x: 0, y: 0, width: 472, height: 118, class: 'l-flash', opacity: 0 }, sc);
  S('line', { x1: 0, y1: 104, x2: 472, y2: 104, class: 'l-t2' }, sc);
  S('circle', { cx: 44, cy: 76, r: 6, class: 'l-inkf' }, sc); S('line', { x1: 44, y1: 82, x2: 44, y2: 104, class: 'l-t2' }, sc); S('text', { x: 44, y: 60, class: 'l-n' }, sc, 'you');
  S('path', { d: 'M366 50a16 16 0 0 1 4 -31a22 22 0 0 1 42 -2a18 18 0 0 1 22 33z', class: 'l-cloud' }, sc);
  const bolt = S('path', { d: 'M404 50l-13 26h10l-9 28l25 -37h-11l8 -17z', class: 'l-bolt', visibility: 'hidden' }, sc);
  const wave = S('circle', { cx: 396, cy: 80, r: 0, class: 'l-wave', visibility: 'hidden' }, sc);
  const boom = S('text', { x: 96, y: 84, class: 'l-n l-redt l-boom', visibility: 'hidden' }, sc, 'BOOM');

  const w = stopwatch(k, 'A chronograph with a telemeter scale around the dial', what => { if (what === 'reset' && (!hit || hit.heard)) clear(); tell(); });
  for (let d = 0.5; d <= 20; d += 0.5) { const a = d / SOUND * 6; tick(w.ring, a, 160, d % 1 ? 165 : 170, 'l-t'); if (!(d % 1)) num(w.ring, a, 186, d); }

  steps(['Press Make lightning.', 'Start the chronograph when you see the flash.', 'Stop it when the thunder reaches you.', 'Read the distance in kilometers where the long hand points.']);
  const row = k.row();
  let hit = null;                                                         // the strike: how far away, and when
  function clear() { hit = null; [bolt, wave, boom].forEach(e => e.setAttribute('visibility', 'hidden')); flash.setAttribute('opacity', 0); }
  button(row, 'Make lightning', () => { clear(); if (!w.c.run) { w.c.acc = 0; w.paint(performance.now()); } hit = { km: Math.round((1.5 + Math.random() * 5) * 10) / 10, t0: performance.now(), heard: false }; bolt.setAttribute('visibility', 'visible'); wave.setAttribute('visibility', 'visible'); tell(); kick(); });
  const out = k.readout();
  function tell() {
    const s = w.c.ms(performance.now()) / 1000;
    let say;
    if (w.c.run) say = hit && hit.heard ? 'There\'s the thunder. Stop it now.' : 'Timing. Stop it when the thunder arrives.';
    else if (!s) say = hit && hit.heard ? 'That was the thunder. Make lightning again and start the chronograph at the flash.' : hit ? 'There\'s the flash. Start the chronograph.' : 'Make lightning, or just start and stop the chronograph anywhere to see what the scale reads.';
    else if (s > 58) say = `Stopped at ${s.toFixed(1)} seconds, which is off the scale. It reads up to about 20 km.`;
    else say = `Stopped at ${s.toFixed(1)} seconds. The long hand points at about ${(s * SOUND).toFixed(1)} on the scale: the strike was about ${(s * SOUND).toFixed(1)} km away.` + (hit && hit.heard ? ` It was really ${hit.km.toFixed(1)} km.` : '');
    put(out, say);
  }
  tell();
  me.frame = now => {
    w.paint(now);
    if (!hit) return;
    const t = (now - hit.t0) / 1000, due = hit.km / SOUND;
    flash.setAttribute('opacity', still ? 0 : f(Math.max(0, .7 - t * 3)));
    if (t > .6) bolt.setAttribute('visibility', 'hidden');
    wave.setAttribute('r', f(Math.min(1, t / due) * 352));              // the sound spreading from the strike to you
    if (!hit.heard && t >= due) { hit.heard = true; wave.setAttribute('visibility', 'hidden'); boom.setAttribute('visibility', 'visible'); tell(); }
    if (hit.heard && t > due + 2.5) boom.setAttribute('visibility', 'hidden');
  };
  kick();
}
