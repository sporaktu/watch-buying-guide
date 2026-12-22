// What the calendar shows: day, month, date and the moon's age. Pure maths, checked in node.
export const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export const LUNATION = 29.530588861;               // mean days from new moon to new moon
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);      // a new moon

/** Days since the last mean new moon, 0 to LUNATION. The true moon runs up to 14 hours either side of the mean one. */
export function moonAge(date) {
  const d = (date.getTime() - NEW_MOON) / 86400000;
  return ((d % LUNATION) + LUNATION) % LUNATION;
}
/**
 * { day, month, date, dateDeg, moonDeg }. dateDeg: the date hand, clockwise from the 31 at the top, one step of 360/31 a day.
 * moonDeg: the moon's place in its window, clockwise from the middle of the window: 0 at full moon, -90 (hidden under the left
 * hump) and +90 (under the right one) at new moon. The real disc has two moons and turns once in two lunations.
 */
export function readCalendar(date) {
  const n = date.getDate();
  return { day: DAYS[date.getDay()], month: MONTHS[date.getMonth()], date: n, dateDeg: (n % 31) * 360 / 31, moonDeg: (moonAge(date) / LUNATION - 0.5) * 180 };
}
