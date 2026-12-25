// Module 3565 as far as its owner sees it: what each screen shows and what the four buttons do, from Casio's manual [M]
// (support.casio.com, 3565). No three.js: node runs its checks. display.js draws what screen() says.
//
//   A ADJUST upper left   date or steps; in the stopwatch lap and reset; in the timer reset; in the alarm on and off
//   B LIGHT  upper right  the amber light, 1.5 seconds
//   C MODE   lower left   the next mode; held a second, back to the time; held three seconds from there, call the phone
//   D SEARCH lower right  start and stop; in the alarm the next one
// Left out: recall (its screen without a record is not in the manual), the settings, and the phone finder.
import { DAYS } from './segments.js';

export const STEPS = 8000, TARGET = 10000;         // [E] a plausible day, the same as in Casio's own picture of the screen; the target is the manual's example
export const GRAPH = [3, 1, 2, 3, 1, 4, 2, 3];     // [R] the hours in the manual's figure
export const LIGHT_FOR = 1.5;                      // [M] or 3 seconds, by a setting
const TIMER = 600, SHOWN_CONNECTED = 180;          // [R] the manual's figure shows 10'00"; [M] the phone's connection ends by itself after 3, 5 or 10 minutes
const MODES = ['time', 'stopwatch', 'timer', 'dual', 'alarm'];
const two = (n) => String(n).padStart(2, '0'), blank = (n) => String(n).padStart(2, ' ');
const hours = (h) => blank(h % 12 || 12);

export function makeModule() {
  const S = { mode: 'time', steps: false, light: 0, clock: 0, phone: 'off', phoneAt: 0, alarm: [true, false, false, false, false, true], alarmAt: 0, sw: { run: false, from: 0, sum: 0, lap: 0, split: null, no: 1 }, tm: { run: false, end: 0, left: TIMER } };
  let down = null;        // when MODE went down
  const swNow = () => Math.min(86399, S.sw.sum + (S.sw.run ? S.clock - S.sw.from : 0)), tmNow = () => Math.max(0, S.tm.run ? S.tm.end - S.clock : S.tm.left);
  const hang = () => { S.phone = 'off'; };

  const press = {
    light() { S.light = LIGHT_FOR; },
    adjust() {
      if (S.phone !== 'off') { hang(); return; }
      if (S.mode === 'time') S.steps = !S.steps;
      else if (S.mode === 'stopwatch') { const s = S.sw; if (s.run) { const t = swNow(); s.split = [t - s.lap, t]; s.lap = t; s.no = Math.min(200, s.no + 1); s.until = S.clock + 8; } else { s.sum = s.lap = 0; s.split = null; s.no = 1; } }
      else if (S.mode === 'timer') { if (!S.tm.run) S.tm.left = TIMER; }
      else if (S.mode === 'alarm') S.alarm[S.alarmAt] = !S.alarm[S.alarmAt];
    },
    mode() {
      if (S.phone !== 'off') { hang(); return; }
      down = S.clock;
      S.mode = MODES[(MODES.indexOf(S.mode) + 1) % MODES.length];
    },
    search() {
      if (S.phone !== 'off') { hang(); return; }
      if (S.mode === 'stopwatch') { const s = S.sw; if (s.run) { s.sum = swNow(); s.run = false; s.split = [s.sum - s.lap, s.sum]; } else { s.from = S.clock; s.run = true; s.split = null; } }
      else if (S.mode === 'timer') { const t = S.tm; if (t.run) { t.left = tmNow(); t.run = false; } else if (t.left > 0) { t.end = S.clock + t.left; t.run = true; } }
      else if (S.mode === 'alarm') S.alarmAt = (S.alarmAt + 1) % 6;
    },
    /** MODE let go. */
    up() { down = null; if (S.phone === 'ready') { S.phone = 'calling'; S.phoneAt = S.clock; } },
  };
  /** Time goes by: seconds since the last call. */
  function pass(dt) {
    S.clock += dt; S.light = Math.max(0, S.light - dt);
    if (down !== null) { const held = S.clock - down; if (held >= 1) S.mode = 'time'; if (held >= 3 && S.phone === 'off') { S.phone = 'ready'; S.phoneAt = S.clock; } }
    if (S.phone === 'calling' && S.clock - S.phoneAt > 3) { S.phone = 'on'; S.phoneAt = S.clock; }
    if (S.phone === 'on' && S.clock - S.phoneAt > SHOWN_CONNECTED) hang();
    if (S.tm.run && tmNow() <= 0) { S.tm.run = false; S.tm.left = TIMER; }
  }

  /** What stands on the display now (segments.js, light()). frozen: nothing flashes. */
  function screen(date, frozen = false) {
    const h = date.getHours(), m = date.getMinutes(), s = date.getSeconds(), on = frozen || date.getMilliseconds() < 500;
    const signs = [], show = (...k) => signs.push(...k), done = Math.floor(STEPS / TARGET * 20 + 1e-6);
    if (S.alarm.slice(0, 5).some(Boolean)) show('alarm');
    if (S.alarm[5]) show('signal');
    const summer = Math.max(new Date(date.getFullYear(), 0, 1).getTimezoneOffset(), new Date(date.getFullYear(), 6, 1).getTimezoneOffset()) > date.getTimezoneOffset();
    const phone = S.phone === 'on' || ((S.phone === 'calling' || S.phone === 'ready') && on);
    if (phone) show('bluetooth');
    const small = () => { if (h >= 12) show('upP'); show('upColon'); return hours(h) + two(m) + two(s); };       // the time in the upper row, in the other modes
    if (S.mode === 'time') {
      if (h >= 12) show('p');
      if (summer) show('dst');
      show('colon');
      const base = { big: hours(h) + two(m), sec: two(s), signs };
      if (S.steps && S.phone === 'off') { show('steps'); return { ...base, up: String(STEPS).padStart(6, ' '), graph: GRAPH.map((v, i) => (i === 7 && !on ? 0 : v)), bar: done + (on ? 1 : 0) }; }
      show('year', 'dash1', 'dash0');
      return { ...base, word: S.phone === 'off' ? DAYS[date.getDay()] : phone ? 'CNCT' : '', up: two(date.getFullYear() % 100) + blank(date.getMonth() + 1) + blank(date.getDate()), bar: done };
    }
    if (S.mode === 'stopwatch') {
      const w = S.sw; if (w.split && w.run && S.clock > w.until) w.split = null;
      const [lap, split] = w.split || [swNow() - w.lap, swNow()], parts = (t) => { const c = Math.floor(t * 100 + 1e-6); return t < 3600 ? [two(Math.floor(c / 6000)), two(Math.floor(c / 100) % 60), two(c % 100)] : [blank(Math.floor(t / 3600)), two(Math.floor(t / 60) % 60), two(Math.floor(t) % 60)]; };
      const a = parts(lap), b = parts(split);
      show('lap', 'spl'); show(...(split < 3600 ? ['minute', 'second'] : ['colon'])); show(...(lap < 3600 ? ['upMinute', 'upSecond'] : ['upColon']));
      return { big: b[0] + b[1], sec: b[2], up: a.join(''), word: String(w.no).padStart(3, '0'), signs, bar: 0 };
    }
    if (S.mode === 'timer') { const t = Math.ceil(tmNow() - 1e-6); show('minute', 'second'); return { big: two(Math.floor(t / 60)) + two(t % 60), up: small(), word: 'TMR', signs, bar: 0 }; }
    if (S.mode === 'dual') { const u = date.getUTCHours(); if (u >= 12) show('p'); show('colon'); return { big: hours(u) + two(date.getUTCMinutes()), sec: two(s), up: small(), word: 'DT', signs, bar: 0 }; }   // [E] the second zone here is UTC
    const i = S.alarmAt; show('colon');
    if (i === 5) return { big: '  00', sec: S.alarm[5] ? 'on' : '--', up: small(), word: 'SIG', signs, bar: 0 };
    return { big: '1200', sec: S.alarm[i] ? 'on' : '--', up: small(), word: `AL${i + 1}`, signs, bar: 0 };
  }
  return { state: S, press, pass, screen };
}

/** One of every screen, for checkSegments(). */
export function screens() {
  const out = [], at = (d) => new Date(2026, 10, d, 10, 8, 30);
  for (let d = 1; d <= 7; d++) out.push([DAYS[at(d).getDay()], makeModule().screen(at(d), true)]);
  const m = makeModule(); m.press.adjust(); out.push(['steps', m.screen(at(1), true)]); m.press.adjust();
  for (const k of ['stopwatch', 'timer', 'dual', 'alarm']) { m.press.mode(); m.press.up(); out.push([k, m.screen(at(1), true)]); }
  for (let i = 2; i <= 6; i++) { m.press.search(); out.push([`alarm ${i}`, m.screen(at(1), true)]); }
  const w = makeModule(); w.press.mode(); w.press.up(); for (let n = 1; n < 10; n++) { w.press.search(); w.pass(1); w.press.adjust(); w.press.search(); out.push([`lap ${w.state.sw.no}`, w.screen(at(1), true)]); }
  m.press.mode(); m.pass(1); m.pass(2.5); m.press.up(); m.pass(4); out.push(['connected', m.screen(at(1), true)]);
  return out;
}
/** A list of failures: the buttons must do what the manual says. */
export function checkModule() {
  const bad = [], is = (a, b, t) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${t}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`); }, d = new Date(2026, 10, 26, 22, 8, 30), m = makeModule();
  const f = () => m.screen(d, true);
  is([f().word, f().up, f().big, f().sec, f().signs.includes('p')], ['THU', '261126', '1008', '30', true], 'the date screen');
  m.press.adjust(); is([f().up, f().bar, f().signs.includes('steps')], ['  8000', 17, true], 'the step screen'); m.press.adjust();
  m.press.mode(); m.press.up(); m.press.search(); m.pass(61.5); m.press.adjust(); is([f().word, f().big, f().sec, f().up], ['002', '0101', '50', '010150'], 'a lap');
  m.pass(10); is([f().big, f().sec, f().up], ['0111', '50', '001000'], 'the next lap'); m.press.search(); m.pass(5); is(f().big, '0111', 'the stopwatch stopped'); m.press.adjust(); is(f().big + f().sec, '000000', 'and set back');
  m.press.mode(); m.press.up(); m.press.search(); m.pass(60); is(f().big, '0900', 'the timer'); m.pass(600); is(f().big, '1000', 'the timer at its end');
  m.press.mode(); m.press.up(); m.press.mode(); m.press.up(); is([f().word, f().sec], ['AL1', 'on'], 'the alarm'); m.press.adjust(); is([f().sec, f().signs.includes('alarm')], ['--', false], 'the alarm off');
  m.press.mode(); m.pass(3.1); m.press.up(); m.pass(3.1); is([f().word, f().signs.includes('bluetooth')], ['CNCT', true], 'the phone'); m.press.search(); is([f().word, f().signs.includes('bluetooth')], ['THU', false], 'the phone let go');
  m.press.light(); is(m.state.light, LIGHT_FOR, 'the light'); m.pass(2); is(m.state.light, 0, 'the light out');
  return bad;
}
