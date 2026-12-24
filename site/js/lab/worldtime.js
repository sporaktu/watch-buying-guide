// World time: a ring of cities, a 24-hour ring that turns under it, and a pusher that changes which city is home.
import { CITIES, mod } from './logic.js';
import { S, H, f, put, tick, at, band, turn, clock } from './kit.js';

export default function worldtime(k) {
  const svg = k.dial('A world time watch: 24 cities around a 24-hour ring', true), push = k.pusher(svg, 300, () => press());
  S('circle', { r: 208, class: 'l-case' }, svg);
  const cities = S('g', {}, svg); band(cities, 128, 206, 'l-ring');
  const names = CITIES.map(([n, o]) => { const a = o * 15, left = mod(a, 360) > 180, g = S('g', { class: 'l-city' }, cities); const [x, y] = at(a, 167); const t = S('text', { x, y, class: 'l-n l-s' }, g, n); g.addEventListener('click', () => { read = CITIES.findIndex(c => c[0] === n); sel.value = read; draw(); }); return { t, a, x, y, left }; });
  const hours = S('g', {}, svg); band(hours, 98, 128, 'l-ring');
  // Night is the dark half, from 6 in the evening to 6 in the morning.
  S('path', { class: 'l-night', d: (() => { const p = (d, r) => at(d, r).join(' '); return `M${p(270, 128)}A128 128 0 0 1 ${p(90, 128)}L${p(90, 98)}A98 98 0 0 0 ${p(270, 98)}Z`; })() }, hours);
  for (let h = 1; h <= 24; h++) { const [x, y] = at(h * 15, 113), night = h < 6 || h > 18; S('text', { x, y, class: 'l-n l-s' + (night ? ' l-onnight' : ''), transform: `rotate(${h * 15} ${x} ${y})` }, hours, h); }
  S('circle', { r: 98, class: 'l-face' }, svg); for (let m = 0; m < 12; m++) tick(svg, m * 30, m % 3 ? 86 : 80, 95, 'l-t2');
  const hr = S('line', { x1: 0, y1: 10, x2: 0, y2: -52, class: 'l-hour' }, svg), mn = S('line', { x1: 0, y1: 12, x2: 0, y2: -80, class: 'l-min' }, svg); S('circle', { r: 6, class: 'l-inkf' }, svg);
  S('path', { d: 'M0 -190L-7 -207L7 -207Z', class: 'l-redf' }, svg);

  k.steps(['Your city sits at 12, by the red mark. The hands show its time.', 'Every other city sits next to its own hour on the 24-hour ring. The dark half is night.', 'When you travel, press the pusher until the new city is at 12. The hour hand jumps along, and the minutes don\'t stop.']);
  const lab = H('label', 'lab-pick', k.side); H('span', '', lab, 'Read a city'); const sel = H('select', '', lab);
  CITIES.map(([n], i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0])).forEach(([n, i]) => { H('option', '', sel, n).value = i; });
  sel.addEventListener('change', () => { read = +sel.value; draw(); });
  const row = k.row(); k.button(row, 'Press the pusher', () => press()); k.button(row, 'Make that city home', () => travel()); k.button(row, 'Let 3 hours pass', () => { if (k.busy()) return; const a = utc; k.glide(1000, x => { utc = a + 180 * x; draw(); }, draw); });
  const out = k.readout();
  // The visitor's own standard time, which is the smaller of its two offsets in the year.
  const d = new Date(), y = d.getFullYear(), std = -Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset()) / 60;
  let utc = d.getUTCHours() * 60 + d.getUTCMinutes(), home = mod(Math.round(std) + 11, 24) - 11, turned = home, read = CITIES.findIndex(c => c[1] === (home === 9 ? 0 : 9));
  sel.value = read;
  const cityOf = o => CITIES.find(c => c[1] === mod(o + 11, 24) - 11)[0];
  function press() { if (k.busy()) return; push.dip(); const a = turned; home = mod(home + 12, 24) - 11; k.glide(320, x => { turned = a + x; draw(); }, () => { turned = home; draw(); }); }
  function travel() { if (k.busy()) return; const n = mod(CITIES[read][1] - home, 24), a = turned; if (!n) return draw(); push.dip(); home = CITIES[read][1]; k.glide(160 * n, x => { turned = a + n * x; draw(); }, () => { turned = home; draw(); }); }
  function draw() {
    const local = utc + turned * 60;
    turn(cities, -turned * 15); turn(hours, -mod(local, 1440) / 4); turn(mn, mod(utc, 60) * 6); turn(hr, mod(local, 720) / 2);
    // Names run outward and stay the right way up as the ring turns.
    names.forEach((n, i) => { const s = mod(n.a - turned * 15, 360); n.t.setAttribute('transform', `rotate(${f(n.a + (s > 180 ? 90 : -90))} ${n.x} ${n.y})`); n.t.classList.toggle('l-redt', i === read); });
    if (k.busy()) return;
    const there = utc + CITIES[read][1] * 60, gap = Math.floor((there + 1440) / 1440) - Math.floor((local + 1440) / 1440), h = Math.floor(mod(there, 1440) / 60);
    put(out, `It's ${clock(local)} in ${cityOf(home)}. ${CITIES[read][0]} is by the ${h || 24} on the ring, so it's ${clock(there)} there${gap ? (gap > 0 ? ' tomorrow' : ' yesterday') : ''}. All of this is standard time. Where the clocks have gone forward for summer, add an hour.`);
  }
  draw();
  return {};
}
