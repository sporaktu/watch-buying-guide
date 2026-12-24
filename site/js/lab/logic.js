// What the working models know about time, with nothing drawn: which hours are unsafe for the date, how long each kind of
// calendar thinks a month is, how far a moon disc has drifted. tools/lab-check.mjs tests these in Node.
export const mod = (a, n) => ((a % n) + n) % n;
export const DAY = 1440;                                                    // minutes

/* ---------- The date ---------- */

// The hours when the watch is already moving its own discs, in minutes since midnight: [from, to], over midnight.
// A plain date is in gear from about 9 pm to 3 am (Oris's manual gives those hours; makers differ by an hour or two). A day disc
// finishes later, at about 4 am on Seiko's 4R36. A ring date like NOMOS's is locked for only 45 minutes either side of midnight.
export const DANGER = { date: [21 * 60, 3 * 60], day: [21 * 60, 4 * 60], ring: [23 * 60 + 15, 45] };
export const inDanger = (minutes, [from, to]) => { const m = mod(minutes, DAY); return m >= from || m < to; };
// A plain date runs 1 to 31 whatever the month.
export const nextDate = (d, by = 1) => mod(d - 1 + by, 31) + 1;

/* ---------- Calendars ---------- */

export const leap = y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
export const monthDays = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];   // m from 0
// How many days a watch gives a month. A complete calendar gives every month 31. An annual calendar knows the 30-day months and
// gives the rest, February too, 31 (Patek Philippe's manual for the 324 S QA LU: on March 1, forward 3 days, or 2 in a leap
// year). A perpetual one knows February, and takes every fourth year for a leap year, which 2100 is not.
export const watchDays = (kind, y, m) => kind === 'perpetual' ? (m === 1 ? (y % 4 ? 28 : 29) : monthDays(y, m))
  : kind === 'annual' && m !== 1 ? monthDays(y, m) : 31;
// The day after {y, m, d}, for the world or for a watch.
const after = (at, days) => at.d < days ? { ...at, d: at.d + 1 } : at.m < 11 ? { y: at.y, m: at.m + 1, d: 1 } : { y: at.y + 1, m: 0, d: 1 };
export const realNext = at => after(at, monthDays(at.y, at.m));
export const watchNext = (kind, at) => after(at, watchDays(kind, at.y, at.m));
export const same = (a, b) => a.d === b.d && a.m === b.m;
// How many days forward a watch has to be moved to agree with the world.
export function behind(kind, shown, real) { let n = 0; for (let at = shown; !same(at, real) && n < 40; n++) at = watchNext(kind, at); return n; }

/* ---------- The moon ---------- */

export const LUNATION = 29.530588853;                                       // days from new moon to new moon, on average
// Two moons on one disc, so half a turn of it is one lunation. 59 teeth moved one a day make that 29.5 days; the finer gearing
// with 135 teeth makes it 29.53125.
export const GEAR = { 59: 29.5, 135: 29.53125 };
export const drift = (gear, days) => days / GEAR[gear] * LUNATION - days;   // days ahead of the sky after so many days
export const daysToDrift = gear => Math.abs(1 / (LUNATION / GEAR[gear] - 1));   // how long until it is a day out
export const moonAge = ms => mod((ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000, LUNATION);   // days since the new moon
export const phaseName = age => {
  const k = mod(age / LUNATION, 1);
  return k < .034 || k > .966 ? 'new moon' : k < .216 ? 'waxing crescent' : k < .284 ? 'first quarter' : k < .466 ? 'waxing gibbous'
    : k < .534 ? 'full moon' : k < .716 ? 'waning gibbous' : k < .784 ? 'last quarter' : 'waning crescent';
};

/* ---------- The alarm ---------- */

// Minutes until a mechanical alarm rings. The hour hand meets the marker twice a day, so it is never more than 12 hours off.
export const untilRing = (now, set) => mod(set - now, DAY / 2) || DAY / 2;

/* ---------- World time ---------- */

// The 24 places on the ring and their standard time, in the order they come to 12 as you go east.
export const CITIES = [['London', 0], ['Paris', 1], ['Cairo', 2], ['Moscow', 3], ['Dubai', 4], ['Karachi', 5], ['Dhaka', 6], ['Bangkok', 7],
  ['Hong Kong', 8], ['Tokyo', 9], ['Sydney', 10], ['Nouméa', 11], ['Auckland', 12], ['Midway', -11], ['Honolulu', -10], ['Anchorage', -9],
  ['Los Angeles', -8], ['Denver', -7], ['Chicago', -6], ['New York', -5], ['Halifax', -4], ['Rio', -3], ['S. Georgia', -2], ['Azores', -1]];

/* ---------- Power reserve ---------- */

export const RESERVE = { hours: 72, perTurn: 2.4 };                         // about 30 turns of the crown to full
