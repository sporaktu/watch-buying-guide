// Module 5611 as its owner sees it: what the display says and what the four buttons do, after Casio's Operation Guide 5611.
// No three.js and no drawing: lcd.js draws what view() says, index.js wires the buttons, node can test it.
//   A ADJUST upper left, B LIGHT upper right, C MODE lower left, D START lower right [M: guide page E-15 and the bezel's words]
// Left out: setting anything (hold A), moving the hands out of the way (B and C together), the beeps.

// The guide's city table (E-61): code, name, hours from UTC in standard time.
export const CITIES = [
  ['PPG', 'PAGO PAGO', -11], ['HNL', 'HONOLULU', -10], ['ANC', 'ANCHORAGE', -9], ['YVR', 'VANCOUVER', -8], ['LAX', 'LOS ANGELES', -8], ['YEA', 'EDMONTON', -7], ['DEN', 'DENVER', -7],
  ['MEX', 'MEXICO CITY', -6], ['CHI', 'CHICAGO', -6], ['NYC', 'NEW YORK', -5], ['YHZ', 'HALIFAX', -4], ['YYT', 'ST.JOHN\'S', -3.5], ['BUE', 'BUENOS AIRES', -3], ['RIO', 'RIO DE JANEIRO', -3],
  ['FEN', 'F.DE NORONHA', -2], ['RAI', 'PRAIA', -1], ['UTC', '', 0], ['LIS', 'LISBON', 0], ['LON', 'LONDON', 0], ['MAD', 'MADRID', 1], ['PAR', 'PARIS', 1], ['ROM', 'ROME', 1], ['BER', 'BERLIN', 1],
  ['STO', 'STOCKHOLM', 1], ['ATH', 'ATHENS', 2], ['CAI', 'CAIRO', 2], ['JRS', 'JERUSALEM', 2], ['MOW', 'MOSCOW', 3], ['JED', 'JEDDAH', 3], ['THR', 'TEHRAN', 3.5], ['DXB', 'DUBAI', 4],
  ['KBL', 'KABUL', 4.5], ['KHI', 'KARACHI', 5], ['DEL', 'DELHI', 5.5], ['KTM', 'KATHMANDU', 5.75], ['DAC', 'DHAKA', 6], ['RGN', 'YANGON', 6.5], ['BKK', 'BANGKOK', 7], ['SIN', 'SINGAPORE', 8],
  ['HKG', 'HONG KONG', 8], ['BJS', 'BEIJING', 8], ['TPE', 'TAIPEI', 8], ['SEL', 'SEOUL', 9], ['TYO', 'TOKYO', 9], ['ADL', 'ADELAIDE', 9.5], ['GUM', 'GUAM', 10], ['SYD', 'SYDNEY', 10],
  ['NOU', 'NOUMEA', 11], ['WLG', 'WELLINGTON', 12],
];
const COMMON = ['TYO', 'NYC', 'LAX', 'CHI', 'DEN', 'LON', 'PAR', 'SYD', 'HKG'];   // of cities that share an offset, the one taken for the reader's home

const MODES = ['time', 'world', 'stopwatch', 'timer', 'alarm'];
const TITLE = { time: 'TIME', world: 'WT', stopwatch: 'STW', timer: 'TMR', alarm: 'ALM' };   // [M] shown as a mode is entered
const TITLE_FOR = 1.0, STEP = 0.07, LIGHT_FOR = 1.5;   // [E] seconds; [E] seconds a column of scrolling text; [M] the shorter light
const two = (n) => String(Math.floor(n)).padStart(2, '0');

export function makeModule({ alarm = true, signal = true, mute = true } = {}) {
  const S = {
    mode: 'time', date: false, light: 0, message: null, city: CITIES.findIndex(c => c[0] === 'NYC'), alarmAt: 0,
    alarms: [{ h: 12, m: 0, on: alarm }, ...Array.from({ length: 4 }, () => ({ h: 12, m: 0, on: false }))], signal, mute,
    sw: { run: false, sum: 0, split: null }, timer: { run: false, left: 600, from: 600 }, held: null, clock: 0,
  };
  const home = (d) => {
    const std = -Math.max(new Date(d.getFullYear(), 0, 1).getTimezoneOffset(), new Date(d.getFullYear(), 6, 1).getTimezoneOffset()) / 60;
    const same = CITIES.filter(c => c[2] === std);
    return same.find(c => COMMON.includes(c[0])) || same[0] || CITIES.find(c => c[0] === 'UTC');
  };
  const say = (text, after = null) => { S.message = { text, t: 0, after }; };
  const cityWords = (c) => (c[1] ? `${c[0]}:${c[1]}` : c[0]);
  const enter = (mode) => {
    S.mode = mode; if (mode === 'stopwatch') S.sw.split = null;
    say(TITLE[mode], mode === 'world' ? cityWords(CITIES[S.city]) : mode === 'alarm' ? alarmName() : null);
  };
  const alarmName = () => (S.alarmAt < 5 ? `AL${S.alarmAt + 1}` : 'SIG');
  const down = {
    adjust(d) {
      if (S.mode === 'time') say(cityWords(home(d)));
      else if (S.mode === 'world') say(cityWords(CITIES[S.city]));
      else if (S.mode === 'stopwatch') { const w = S.sw; if (w.split !== null) w.split = null; else if (w.run) w.split = w.sum; else w.sum = 0; }
      else if (S.mode === 'timer') { S.timer.run = false; S.timer.left = S.timer.from; }
      else if (S.alarmAt < 5) S.alarms[S.alarmAt].on = !S.alarms[S.alarmAt].on; else S.signal = !S.signal;
    },
    light() { S.light = LIGHT_FOR; },
    mode() { S.held = S.clock; enter(MODES[(MODES.indexOf(S.mode) + 1) % MODES.length]); },
    start() {
      if (S.mode === 'time') { S.date = !S.date; S.message = null; }
      else if (S.mode === 'world') { S.city = (S.city + 1) % CITIES.length; say(cityWords(CITIES[S.city])); }
      else if (S.mode === 'stopwatch') S.sw.run = !S.sw.run;
      else if (S.mode === 'timer') { if (S.timer.left <= 0) S.timer.left = S.timer.from; S.timer.run = !S.timer.run; }
      else { S.alarmAt = (S.alarmAt + 1) % 6; say(alarmName()); }
    },
  };
  const up = { mode() { if (S.held !== null && S.clock - S.held >= 2 && S.mode !== 'time') enter('time'); S.held = null; } };   // [M] MODE held two seconds goes home

  /** dt in seconds: runs the light, the messages, the stopwatch and the timer. Never called while the page's time is frozen. */
  function pass(dt) {
    S.clock += dt; S.light = Math.max(0, S.light - dt);
    if (S.sw.run) { S.sw.sum += dt; if (S.sw.sum >= 86400) { S.sw.sum = 0; S.sw.run = false; } }
    if (S.timer.run) { S.timer.left -= dt; if (S.timer.left <= 0) { S.timer.left = 0; S.timer.run = false; } }
    const m = S.message;
    if (m) { m.t += dt; const long = columns(m.text) > ROW_COLUMNS ? (columns(m.text) + ROW_COLUMNS) * STEP : TITLE_FOR; if (m.t > long) S.message = m.after ? { text: m.after, t: 0, after: null } : null; }
  }
  const clock12 = (h, m) => `${h % 12 || 12}:${two(m)}`;

  /** What the display shows: { top, scroll (columns scrolled, or null), bottom, p, spl, dst, hnd, mute, alm, sig, light, key }. */
  function view(d) {
    const v = { top: '', scroll: null, bottom: two(d.getSeconds()), p: false, spl: false, dst: false, hnd: false, mute: S.mute, alm: S.alarms.some(a => a.on), sig: S.signal };
    if (S.mode === 'time') {
      if (S.date) v.top = `${d.getMonth() + 1}.${d.getDate()}`; else { v.top = clock12(d.getHours(), d.getMinutes()); v.p = d.getHours() >= 12; }
    } else if (S.mode === 'world') {
      const t = new Date(d.getTime() + CITIES[S.city][2] * 3600000);
      v.top = clock12(t.getUTCHours(), t.getUTCMinutes()); v.p = t.getUTCHours() >= 12; v.bottom = two(t.getUTCSeconds());
    } else if (S.mode === 'stopwatch') {
      const s = S.sw.split ?? S.sw.sum; v.spl = S.sw.split !== null;
      if (s < 3600) { v.top = `${two(s / 60)}'${two(s % 60)}`; v.bottom = two((s * 100) % 100); } else { v.top = `${Math.floor(s / 3600)}:${two((s / 60) % 60)}`; v.bottom = two(s % 60); }
    } else if (S.mode === 'timer') {
      const s = Math.ceil(S.timer.left - 1e-6); v.top = `${Math.floor(s / 3600)}:${two((s / 60) % 60)}`; v.bottom = two(s % 60);
    } else {
      const a = S.alarms[S.alarmAt]; v.top = a ? clock12(a.h, a.m) : ':00'; v.p = !!a && a.h >= 12; v.bottom = (a ? a.on : S.signal) ? 'ON' : '--';
    }
    const m = S.message;
    if (m) { v.top = m.text; v.p = false; if (columns(m.text) > ROW_COLUMNS) v.scroll = Math.floor(m.t / STEP); }
    v.light = Math.min(1, S.light / 0.25);
    v.key = [v.top, v.scroll, v.bottom, v.p, v.spl, v.mute, v.alm, v.sig].join('|');
    return v;
  }
  return { state: S, down, up, pass, view };
}

// ---- the display's two alphabets
export const ROW_COLUMNS = 17;       // [R, D] the upper row has 18 columns of small blocks, 5 rows; words end one column short of the right edge
// [M, R] the upper row's letters, from the guide's figures and Casio's pictures: rows from the top.
const DOTS = {
  0: '111 101 101 101 111', 1: '010 110 010 010 010', 2: '111 001 111 100 111', 3: '111 001 111 001 111', 4: '101 101 111 001 001', 5: '111 100 111 001 111', 6: '111 100 111 101 111',
  7: '111 101 001 001 001', 8: '111 101 111 101 111', 9: '111 101 111 001 111', ':': '0 1 0 1 0', '.': '0 0 0 1 1', "'": '1 1 0 0 0', '-': '000 000 111 000 000', ' ': '00 00 00 00 00',
  A: '111 101 111 101 101', B: '110 101 110 101 110', C: '111 100 100 100 111', D: '110 101 101 101 110', E: '111 100 111 100 111', F: '111 100 111 100 100', G: '111 100 101 101 111',
  H: '101 101 111 101 101', I: '1 1 1 1 1', J: '001 001 001 101 111', K: '101 101 110 101 101', L: '100 100 100 100 111', M: '10001 11011 10101 10001 10001', N: '1001 1101 1011 1001 1001',
  O: '111 101 101 101 111', P: '111 101 111 100 100', Q: '111 101 101 111 001', R: '111 101 110 101 101', S: '111 100 111 001 111', T: '111 010 010 010 010', U: '101 101 101 101 111',
  V: '101 101 101 101 010', W: '10101 10101 10101 10101 01010', X: '101 101 010 101 101', Y: '101 101 111 010 010', Z: '111 001 010 100 111',
};
const ROWS = Object.fromEntries(Object.entries(DOTS).map(([k, s]) => [k, s.split(' ')]));
export const dots = (ch) => ROWS[ch] || ROWS['-'];
/** How many columns a text takes, one empty column between letters. */
export const columns = (text) => [...text].reduce((s, ch) => s + dots(ch)[0].length + 1, -1);
// Seven segments: a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle.
export const SEVEN = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abcf', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', O: 'abcdef', N: 'abcef', ' ': '' };
