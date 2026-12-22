// What the GM-2110D's module 5611 does, as plain logic: no three.js and no canvas, so node can test it. From Casio's operation
// guide 5611 (page numbers E-..). index.js feeds it the presses, lcd.js draws what view() returns, hands.js turns by it.
//
// The four buttons: A ADJUST at 10, B LIGHT at 2, C MODE at 8, D START at 4 (E-10).
//   C        next mode: time, world time, stopwatch, countdown timer, alarm; held 2 s: back to the time (E-10, E-11)
//   B        the light, 1.5 s, in every mode (E-37)
//   time     D changes month.day and hour:minute (E-15); A shows the home city
//   world    D the next of 48 cities and UTC; A shows its code; A held 2 s: summer time there on or off (E-22 to E-25)
//   watch    D start and stop, A split and reset (E-26 to E-29); 1/100 s for the first hour, then seconds, up to 24 h
//   timer    D start and stop, A back to its start (E-30 to E-32)
//   alarm    D the next of AL1 to AL5 and SIG; A turns it on or off (E-33 to E-36)
// Left out: setting the time, the alarms and the timer, the beeps, and moving the hands out of the way (B and C together, which a
// single pointer cannot press).

/** Casio's city table, west to east: code, name as it scrolls, hours from UTC (L-1, L-2; as of January 2019). */
export const CITIES = [
  ['PPG', 'PAGO PAGO', -11], ['HNL', 'HONOLULU', -10], ['ANC', 'ANCHORAGE', -9], ['YVR', 'VANCOUVER', -8], ['LAX', 'LOS ANGELES', -8],
  ['YEA', 'EDMONTON', -7], ['DEN', 'DENVER', -7], ['MEX', 'MEXICO CITY', -6], ['CHI', 'CHICAGO', -6], ['NYC', 'NEW YORK', -5],
  ['YHZ', 'HALIFAX', -4], ['YYT', "ST. JOHN'S", -3.5], ['BUE', 'BUENOS AIRES', -3], ['RIO', 'RIO DE JANEIRO', -3],
  ['FEN', 'FERNANDO DE NORONHA', -2], ['RAI', 'PRAIA', -1], ['UTC', '', 0], ['LIS', 'LISBON', 0], ['LON', 'LONDON', 0],
  ['MAD', 'MADRID', 1], ['PAR', 'PARIS', 1], ['ROM', 'ROME', 1], ['BER', 'BERLIN', 1], ['STO', 'STOCKHOLM', 1], ['ATH', 'ATHENS', 2],
  ['CAI', 'CAIRO', 2], ['JRS', 'JERUSALEM', 2], ['MOW', 'MOSCOW', 3], ['JED', 'JEDDAH', 3], ['THR', 'TEHRAN', 3.5], ['DXB', 'DUBAI', 4],
  ['KBL', 'KABUL', 4.5], ['KHI', 'KARACHI', 5], ['DEL', 'DELHI', 5.5], ['KTM', 'KATHMANDU', 5.75], ['DAC', 'DHAKA', 6],
  ['RGN', 'YANGON', 6.5], ['BKK', 'BANGKOK', 7], ['SIN', 'SINGAPORE', 8], ['HKG', 'HONG KONG', 8], ['BJS', 'BEIJING', 8],
  ['TPE', 'TAIPEI', 8], ['SEL', 'SEOUL', 9], ['TYO', 'TOKYO', 9], ['ADL', 'ADELAIDE', 9.5], ['GUM', 'GUAM', 10], ['SYD', 'SYDNEY', 10],
  ['NOU', 'NOUMEA', 11], ['WLG', 'WELLINGTON', 12],
];
// Which of them a reader's own time zone is, where the offset alone would pick a neighbour.
const HOME = { 'America/Los_Angeles': 'LAX', 'America/Vancouver': 'YVR', 'America/Denver': 'DEN', 'America/Edmonton': 'YEA', 'America/Chicago': 'CHI',
  'America/Mexico_City': 'MEX', 'America/New_York': 'NYC', 'America/Sao_Paulo': 'RIO', 'Europe/Lisbon': 'LIS', 'Europe/London': 'LON',
  'Europe/Madrid': 'MAD', 'Europe/Paris': 'PAR', 'Europe/Rome': 'ROM', 'Europe/Berlin': 'BER', 'Europe/Stockholm': 'STO', 'Africa/Cairo': 'CAI',
  'Asia/Jerusalem': 'JRS', 'Asia/Singapore': 'SIN', 'Asia/Shanghai': 'BJS', 'Asia/Taipei': 'TPE', 'Asia/Hong_Kong': 'HKG', 'Asia/Seoul': 'SEL', 'Asia/Tokyo': 'TYO' };

export const MODES = ['time', 'world', 'stopwatch', 'timer', 'alarm'];
const TITLE = { time: 'TIME', world: 'WT', stopwatch: 'STW', timer: 'TMR', alarm: 'ALM' };   // E-10, E-11: shown as a mode is entered
export const LIGHT_MS = 1500, HOLD_MS = 2000, TITLE_MS = 900, CODE_MS = 1500;   // [M] E-37, E-11; the last two [E]
const COLUMN_MS = 60, WIDE = 17;     // [E] the speed of a scrolling text; the upper row is 17 dots wide
const DAY = 86400000, HOUR = 3600000;
const two = (n) => String(n).padStart(2, '0');

/** How many dots wide a text is in the upper row's 3 by 5 letters (lcd.js draws the same widths). */
export const DOTS = (ch) => (/[MWNV]/.test(ch) ? 5 : /[.:'I]/.test(ch) ? 1 : ch === ' ' ? 2 : 3);
export const textDots = (s) => [...s].reduce((a, c) => a + DOTS(c) + 1, -1);

const jan = (d) => -new Date(d.getFullYear(), 0, 1).getTimezoneOffset(), jul = (d) => -new Date(d.getFullYear(), 6, 1).getTimezoneOffset();
/** The home city for the reader's own clock, and whether it is on summer time now. */
export function homeCity(date, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const std = Math.min(jan(date), jul(date)), i = CITIES.findIndex(c => c[0] === HOME[zone]);
  const near = i >= 0 ? i : CITIES.reduce((b, c, k) => (Math.abs(c[2] * 60 - std) < Math.abs(CITIES[b][2] * 60 - std) ? k : b), 0);
  return { index: near, dst: -date.getTimezoneOffset() > std };
}

/**
 * now is a clock in milliseconds that only goes forward (performance.now()). frozen: the page pinned the time for a picture, so
 * nothing runs down: the light stays on once pressed, until it is pressed again, and no text scrolls.
 */
export function makeModule({ frozen = false } = {}) {
  let mode = 'time', clock = false, entered = -1e9, light = -1e9, lit = false, say = null, cityIx = CITIES.findIndex(c => c[0] === 'NYC');
  const held = {}, dst = new Set(), alarms = [1, 0, 0, 0, 0, 1];     // on: AL1 and the hourly signal, as in Casio's picture
  let alarm = 0;
  const sw = { from: 0, sum: 0, run: false, split: null }, START = 10 * 60000, tm = { from: 0, left: START, run: false };   // 0:10 00, as in the guide

  const swTime = (now) => { let t = sw.sum + (sw.run ? now - sw.from : 0); if (t >= DAY) { t = 0; sw.run = false; sw.sum = 0; } return t; };
  const tmLeft = (now) => { const t = tm.left - (tm.run ? now - tm.from : 0); if (t <= 0) { tm.run = false; tm.left = START; return 0; } return t; };
  const enter = (m, now) => { mode = m; entered = now; say = m === 'world' ? { text: `${CITIES[cityIx][0]}${CITIES[cityIx][1] ? ':' + CITIES[cityIx][1] : ''}`, at: now + TITLE_MS, scroll: true } : null; if (m !== 'stopwatch') sw.split = null; };
  const tell = (text, now, scroll = false) => { say = { text, at: now, scroll }; };

  const act = {
    A(now, date) {
      if (mode === 'time') { const c = CITIES[homeCity(date).index]; tell(`${c[0]}${c[1] ? ':' + c[1] : ''}`, now, true); }
      else if (mode === 'world') tell(CITIES[cityIx][0], now);
      else if (mode === 'stopwatch') { if (sw.split !== null) sw.split = null; else if (sw.run) sw.split = swTime(now); else sw.sum = 0; }
      else if (mode === 'timer') { if (!tm.run) tm.left = START; }
      else alarms[alarm] = alarms[alarm] ? 0 : 1;
    },
    B(now) { lit = !lit; light = now; },
    C(now) { enter(MODES[(MODES.indexOf(mode) + 1) % MODES.length], now); },
    D(now) {
      if (mode === 'time') clock = !clock;
      else if (mode === 'world') { cityIx = (cityIx + 1) % CITIES.length; tell(CITIES[cityIx][0], now); }
      else if (mode === 'stopwatch') { if (sw.run) { sw.sum = swTime(now); sw.run = false; } else { sw.from = now; sw.run = true; } }
      else if (mode === 'timer') { if (tm.run) { tm.left = tmLeft(now); tm.run = false; } else { tm.from = now; tm.run = true; } }
      else { alarm = (alarm + 1) % 6; tell(alarm < 5 ? `AL${alarm + 1}` : 'SIG', now); }
    },
  };

  /** A button goes in (down true) or comes out. date: the watch's clock, for the home city. */
  const press = (b, down, now, date = new Date()) => {
    if (down) { held[b] = now; act[b](now, date); return; }
    delete held[b];
  };
  const holds = (now) => {
    if (held.C != null && now - held.C >= HOLD_MS && mode !== 'time') { enter('time', now); held.C = Infinity; }
    if (held.A != null && now - held.A >= HOLD_MS && mode === 'world' && CITIES[cityIx][0] !== 'UTC') { const c = CITIES[cityIx][0]; if (dst.has(c)) dst.delete(c); else dst.add(c); held.A = Infinity; say = null; }
  };

  const hm = (h, m) => `${h % 12 || 12}:${two(m)}`;      // 12-hour, with P after noon (E-22), as on the press pictures
  /**
   * What the watch shows at `date`: { mode, top, shift, bottom, p, spl, dst, hnd, mute, alm, sig, light, key }
   *   top     the upper row's text (letters, digits, . : ' - and spaces), its right end at the row's right end; when shift is a number the
   *           text is scrolling instead: its first column stands `shift` dots left of the row's right end
   *   bottom  the lower row's two places: digits, 'ON', '--' or blank;  light  0 to 1;  key  changes whenever the drawing must
   */
  const view = (date, now) => {
    holds(now);
    const home = homeCity(date), v = { mode, shift: null, p: false, spl: false, dst: home.dst, hnd: false, mute: true, alm: alarms.slice(0, 5).some(Boolean), sig: !!alarms[5] };
    if (mode === 'time') {
      const h = date.getHours();
      v.top = clock ? hm(h, date.getMinutes()) : `${date.getMonth() + 1}.${two(date.getDate())}`;
      v.p = clock && h >= 12; v.bottom = two(date.getSeconds());
    } else if (mode === 'world') {
      const [code, , off] = CITIES[cityIx], on = dst.has(code), t = new Date(date.getTime() + (off + (on ? 1 : 0)) * HOUR);
      v.top = hm(t.getUTCHours(), t.getUTCMinutes()); v.p = t.getUTCHours() >= 12; v.bottom = two(t.getUTCSeconds()); v.dst = on;
    } else if (mode === 'stopwatch') {
      const t = sw.split ?? swTime(now), s = Math.floor(t / 1000);
      if (t < HOUR) { v.top = `${two(Math.floor(s / 60))}'${two(s % 60)}`; v.bottom = two(Math.floor(t / 10) % 100); }
      else { v.top = `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}`; v.bottom = two(s % 60); }
      v.spl = sw.split !== null && (!sw.run || Math.floor(now / 500) % 2 === 0);
    } else if (mode === 'timer') {
      const s = Math.ceil(tmLeft(now) / 1000);
      v.top = `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}`; v.bottom = two(s % 60);
    } else {
      v.top = alarm < 5 ? '12:00' : ':00'; v.bottom = alarms[alarm] ? 'ON' : '--'; v.p = false;
    }
    if (!frozen) {
      if (now - entered < TITLE_MS) v.top = TITLE[mode];
      else if (say && now >= say.at) {
        const t = now - say.at;
        if (!say.scroll) { if (t < CODE_MS) v.top = say.text; else say = null; }
        else { const k = Math.floor(t / COLUMN_MS); if (k < textDots(say.text) + WIDE) { v.top = say.text; v.shift = k; } else say = null; }
      }
    }
    if (v.shift !== null || /[A-Z]/.test(v.top)) v.p = false;
    const age = now - light;
    v.light = frozen ? (lit ? 1 : 0) : Math.max(0, Math.min(1, age / 60, (LIGHT_MS - age) / 180));
    v.key = [v.top, v.shift, v.bottom, +v.p, +v.spl, +v.dst, +v.hnd, +v.mute, +v.alm, +v.sig].join('|');
    return v;
  };
  return { press, view };
}

/** Where the hands stand, in degrees clockwise from 12. The minute hand moves every 20 seconds [M] E-14, the hour hand with it. */
export function handAngles(date) {
  const s = Math.floor(date.getSeconds() / 20) * 20, m = date.getMinutes() + s / 60;
  return { hour: ((date.getHours() % 12) + m / 60) * 30, minute: m * 6 };
}
