// Cuts OpenStreetMap shorelines, lakes, wide rivers and borders to small areas
// around the pins of the Headquarters page: site/world/openstreetmap.json and the
// note on its license beside it. The page draws them over the outlines from
// tools/world-map.mjs when it is zoomed in to a town.
//
// Source: © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright
// Usage: node tools/world-shores.mjs [cache folder]
// Every answer of the Overpass server is kept in the cache folder (by default
// ~/.cache/world-shores), so a second run asks only for areas around new offices.
// Empty the folder to take newer data.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flat, pinsOf, readMap } from '../site/js/hq-geo.js';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '../site');
const cache = process.argv[2] ? resolve(process.argv[2]) : join(homedir(), '.cache/world-shores');

// Public servers that are open to any project; overpass-api.de asks websites to stay
// away. One request at a time, and the other server only when one is too busy.
const SERVERS = ['https://maps.mail.ru/osm/tools/overpass/api', 'https://overpass.private.coffee/api'];
const SIZE = 0.25;           // a cell, in degrees
const REACH = 12;            // a cell is in when an office is this near, in km
const TILE = [6, 4];         // the cells asked for together
const LARGE = 3000;          // water asked for everywhere: metres of outline
const SMALL = 800;           // water asked for within POND metres of an office
const POND = 4000;
const LINK = 400;            // rivers are mapped in pieces, so their pieces are asked for down to this
const GIANT = 300000;        // water with more outline than this is asked for once, by its number

const RAD = Math.PI / 180, DEGREE = 6371008.8 * RAD;   // metres in a degree of latitude

// ---------- offices and cells ----------

const pins = pinsOf(JSON.parse(readFileSync(join(site, 'data/brands.json'), 'utf8')));
const offices = [...new Map(pins.map(p => [`${p.lat},${p.lon}`, { lat: p.lat, lon: p.lon, country: p.country }])).values()];

const wanted = new Map();    // "i,j" -> the country of the nearest office, for the report
for (const o of offices) {
  const k = Math.cos(o.lat * RAD) * DEGREE, up = REACH * 1000 / DEGREE, along = REACH * 1000 / k;
  for (let j = Math.floor((o.lat - up) / SIZE); j <= Math.floor((o.lat + up) / SIZE); j++) {
    for (let i = Math.floor((o.lon - along) / SIZE); i <= Math.floor((o.lon + along) / SIZE); i++) {
      const away = Math.hypot(Math.max(i * SIZE - o.lon, 0, o.lon - (i + 1) * SIZE) * k,
        Math.max(j * SIZE - o.lat, 0, o.lat - (j + 1) * SIZE) * DEGREE);
      if (away > REACH * 1000) continue;
      const key = `${i},${j}`, known = wanted.get(key);
      if (!known || away < known.away) wanted.set(key, { away, country: o.country });
    }
  }
}

// ---------- asking Overpass ----------

const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000));
let asked = 0, fetched = 0, server = SERVERS[0];

async function ask(query) {
  // a busy server takes a query that asks for little time and memory sooner
  let seconds = 90, memory = 256;
  for (let pause = 20, tries = 0; ; pause = Math.min(300, pause * 1.5)) {
    await wait(asked ? 3 : 0);
    asked++;
    let trouble;
    try {
      const answer = await fetch(`${server}/interpreter`, {
        method: 'POST', headers: { 'User-Agent': 'map-cut-script/1.0' }, body: new URLSearchParams({ data: `[out:json][timeout:${seconds}][maxsize:${memory * 2 ** 20}];${query}` }),
        signal: AbortSignal.timeout(400000),
      });
      const text = await answer.text();
      fetched += text.length;
      if (answer.status === 400) throw Object.assign(new Error(text.replace(/<[^>]*>/g, '')), { final: true });
      if (answer.ok && text.trimStart().startsWith('{')) {
        const data = JSON.parse(text);
        if (!data.remark) return data;      // a remark means it was cut short
        trouble = data.remark;
        seconds = Math.min(360, seconds * 2);
        memory = Math.min(1024, memory * 2);
      } else trouble = `status ${answer.status}`;
    } catch (error) {
      if (error.final) throw error;
      trouble = error.message;
    }
    if (++tries === 24) throw new Error(`Overpass gave no answer: ${trouble}`);
    console.log(`  ${new URL(server).host}: ${trouble}; waiting ${Math.round(pause)} s`);
    server = SERVERS[(SERVERS.indexOf(server) + 1) % SERVERS.length];
    await wait(pause);
    const status = await fetch(`${server}/status`, { headers: { 'User-Agent': 'map-cut-script/1.0' } }).then(r => r.text()).catch(() => '');
    const slot = /in (\d+) seconds/.exec(status);
    if (slot) await wait(Math.min(600, Number(slot[1])));
  }
}

// The answer holds these groups in this order, each closed by a count.
const GROUPS = ['coast', 'waterWays', 'riverWays', 'riverRelations', 'waterRelations', 'giants', 'pondWays', 'pondRelations', 'nation', 'region'];
const NATION = ['[admin_level=2]', '[admin_level=3]["ISO3166-1"~"^(HK|MO)$"]'];
// The first level below the nation is 4 in OpenStreetMap, but for a few countries.
const REGION = ['[admin_level=4]', '["ISO3166-2"~"^(AD|GR|IE|IS|PH|PT)-"]'];

function questionFor(boxes, near) {
  const all = what => boxes.length ? `(${boxes.map(b => what.replaceAll('BOX', `(${b})`)).join('')})` : '(node(1);)';
  const lines = filters => `${all(filters.map(f => `rel[boundary=administrative]${f}BOX;`).join(''))}->.a;` +
    `${all('way(r.a)BOX[maritime!=yes][natural!=coastline];')};${boxes.length ? 'out ids geom qt;' : ''}out count;`;
  const water = (kind, out, ...filters) => `${all(filters.map(f => `${kind}[natural=water]BOX${f};`).join(''))};${boxes.length ? `out ${out} qt;` : ''}out count;`;
  const around = kind => !near.length ? 'node(1);out count;' :
    `(${near.map(o => `${kind}[natural=water](around:${POND},${o.lat},${o.lon});`).join('')})->.p;` +
    `${kind}.p(if:length()>${SMALL}&&length()<=${LARGE});out ${kind === 'way' ? 'ids' : 'skel'} geom qt;out count;`;
  return `${all('way[natural=coastline]BOX;')};${boxes.length ? 'out ids geom qt;' : ''}out count;` +
    water('way', 'ids geom', `(if:length()>${LARGE})`) +
    water('way', 'ids geom', `[water~"^(river|canal|harbour)$"](if:length()>${LINK}&&length()<=${LARGE})`, `[!water](if:length()>${SMALL}&&length()<=${LARGE})`) +
    water('rel', 'skel geom', `(if:length()>${LINK}&&length()<=${LARGE})`) +
    water('rel', 'skel geom', `(if:length()>${LARGE}&&length()<=${GIANT})`) + water('rel', 'ids', `(if:length()>${GIANT})`) +
    around('way') + around('rel') + lines(NATION) + lines(REGION);
}

const flatten = geometry => geometry.flatMap(p => [p.lon, p.lat]);
function tidy(e) {
  if (e.members) return [e.id, e.members.filter(m => m.type === 'way').map(m => [m.ref, m.geometry ? flatten(m.geometry) : []])];
  return e.geometry ? [e.id, flatten(e.geometry)] : [e.id];
}
function keep(name, record) {
  const file = join(cache, name);
  writeFileSync(`${file}.part`, JSON.stringify(record));
  renameSync(`${file}.part`, file);
  return record;
}

/** The box round some cells, and all the cells in it. */
function boxRound(cells) {
  const I = cells.map(c => c[0]), J = cells.map(c => c[1]), covered = [];
  const [w, s, e, t] = [Math.min(...I), Math.min(...J), Math.max(...I) + 1, Math.max(...J) + 1];
  for (let i = w; i < e; i++) for (let j = s; j < t; j++) covered.push(`${i},${j}`);
  // a little over, so that no line is lost at a corner
  return { covered, box: [s * SIZE - 0.002, w * SIZE - 0.002, t * SIZE + 0.002, e * SIZE + 0.002].map(v => +v.toFixed(4)).join() };
}

async function gather() {
  mkdirSync(cache, { recursive: true });
  const answers = [], giants = new Map();
  for (const name of readdirSync(cache).sort()) {
    if (/^area-.*\.json$/.test(name)) answers.push(JSON.parse(readFileSync(join(cache, name), 'utf8')));
    if (/^giant-.*\.json$/.test(name)) { const g = JSON.parse(readFileSync(join(cache, name), 'utf8')); giants.set(g.id, g); }
  }
  const haveCell = new Set(answers.flatMap(a => a.cells)), haveOffice = new Set(answers.flatMap(a => a.offices));
  const tiles = new Map();
  const tile = (i, j) => {
    const key = `${Math.floor(i / TILE[0])},${Math.floor(j / TILE[1])}`;
    if (!tiles.has(key)) tiles.set(key, { cells: [], offices: [] });
    return tiles.get(key);
  };
  for (const key of wanted.keys()) if (!haveCell.has(key)) { const c = key.split(',').map(Number); tile(...c).cells.push(c); }
  for (const o of offices) if (!haveOffice.has(`${o.lat},${o.lon}`)) tile(Math.floor(o.lon / SIZE), Math.floor(o.lat / SIZE)).offices.push(o);
  console.log(`${pins.length} offices at ${offices.length} places, ${wanted.size} cells; ${tiles.size} areas to ask for`);

  // small tiles go into one question, up to about as much as one full tile
  const packs = [];
  let pack = null, load = 0;
  for (const { cells, offices: near } of tiles.values()) {
    const r = cells.length ? boxRound(cells) : { box: null, covered: [] }, weight = r.covered.length + near.length / 4;
    if (!pack || load + weight > TILE[0] * TILE[1]) { pack = { boxes: [], covered: [], near: [] }; load = 0; packs.push(pack); }
    load += weight;
    if (r.box) pack.boxes.push(r.box);
    pack.covered.push(...r.covered);
    pack.near.push(...near);
  }
  if (packs.length) console.log(`in ${packs.length} questions`);
  let n = 0;
  for (const { boxes, covered, near } of packs) {
    const query = questionFor(boxes, near);
    const started = Date.now(), before = fetched;
    const data = await ask(query);
    const record = { date: data.osm3s.timestamp_osm_base, cells: covered, offices: near.map(o => `${o.lat},${o.lon}`) };
    let group = 0;
    for (const name of GROUPS) record[name] = [];
    for (const e of data.elements) if (e.type === 'count') group++; else record[GROUPS[group]].push(tidy(e));
    if (group !== GROUPS.length) throw new Error(`${group} groups in the answer`);
    answers.push(keep(`area-${createHash('sha1').update(query).digest('hex').slice(0, 12)}.json`, record));
    console.log(`  ${++n}/${packs.length}: ${((fetched - before) / 1e6).toFixed(2)} MB in ${((Date.now() - started) / 1000).toFixed(0)} s; ` +
      GROUPS.map(g => `${g} ${record[g].length}`).join(', '));
  }
  for (const [id] of answers.flatMap(a => a.giants)) {
    if (giants.has(id)) continue;
    const before = fetched, data = await ask(`rel(${id});out skel geom;`);
    giants.set(id, keep(`giant-${id}.json`, { id, date: data.osm3s.timestamp_osm_base, relation: tidy(data.elements[0]) }));
    console.log(`  water ${id}: ${((fetched - before) / 1e6).toFixed(2)} MB`);
  }
  if (asked) console.log(`${asked} requests, ${(fetched / 1e6).toFixed(1)} MB`);
  return { answers, giants };
}

const { answers, giants } = await gather();

// ---------- points on a grid ----------

// Everything is worked out on a grid of half a metre, and the lines that are left
// go to a ten times coarser one. A cell is a whole number of steps on both.
const FINE = SIZE / 50000, STEP = SIZE / 5000;
const WIDE = 50000, SPAN = 5000;

const X = [], Y = [], numbers = new Map();
function node(x, y) {
  const key = (x + 4e7) * 4e7 + y + 2e7;
  let id = numbers.get(key);
  if (id === undefined) { id = X.length; numbers.set(key, id); X.push(x); Y.push(y); }
  return id;
}
const EDGE = 2 ** 26;
const edgeKey = (a, b) => a < b ? a * EDGE + b : b * EDGE + a;

// The points where the way from a to b crosses the lines between cells. It is
// always worked out in the same direction, so that all who use it agree.
function crossings(ax, ay, bx, by, span) {
  const turned = ax > bx || (ax === bx && ay > by);
  if (turned) [ax, ay, bx, by] = [bx, by, ax, ay];
  const cuts = [];
  const lines = (from, to, put) => {
    const low = Math.min(from, to), high = Math.max(from, to);
    for (let v = (Math.floor(low / span) + 1) * span; v < high; v += span) put(v, (v - from) / (to - from));
  };
  lines(ax, bx, (v, t) => cuts.push([t, v, Math.round(ay + (by - ay) * t)]));
  lines(ay, by, (v, t) => cuts.push([t, Math.round(ax + (bx - ax) * t), v]));
  cuts.sort((p, q) => p[0] - q[0]);
  if (turned) cuts.reverse();
  return cuts;
}
/** A flat list of degrees as point numbers, with a point on every cell line it crosses. */
function toNodes(list) {
  const out = [];
  let px, py;
  const put = (x, y) => { const id = node(x, y); if (out[out.length - 1] !== id) out.push(id); };
  for (let i = 0; i < list.length; i += 2) {
    const x = Math.round(list[i] / FINE), y = Math.round(list[i + 1] / FINE);
    if (i) for (const c of crossings(px, py, x, y, WIDE)) put(c[1], c[2]);
    put(x, y);
    px = x; py = y;
  }
  return out;
}

const metres = y => Math.cos(y * FINE * RAD) * FINE * DEGREE;   // one step east, at a height on the fine grid
/** Square metres a ring encloses; more than 0 when it runs counter-clockwise. */
function area(ring) {
  let sum = 0, low = Infinity, high = -Infinity;
  const x0 = X[ring[0]], y0 = Y[ring[0]];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j], b = ring[i];
    sum += (X[a] - x0) * (Y[b] - y0) - (X[b] - x0) * (Y[a] - y0);
    low = Math.min(low, Y[b]); high = Math.max(high, Y[b]);
  }
  return sum / 2 * metres((low + high) / 2) * FINE * DEGREE;
}
function lengthOf(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += Math.hypot((X[ring[i]] - X[ring[j]]) * metres(Y[ring[i]]), (Y[ring[i]] - Y[ring[j]]) * FINE * DEGREE);
  }
  return sum;
}
function boxOf(ring) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of ring) {
    if (X[p] < b[0]) b[0] = X[p]; if (Y[p] < b[1]) b[1] = Y[p];
    if (X[p] > b[2]) b[2] = X[p]; if (Y[p] > b[3]) b[3] = Y[p];
  }
  return b;
}
function within(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((Y[a] > y) !== (Y[b] > y) && x < (X[b] - X[a]) * (y - Y[a]) / (Y[b] - Y[a]) + X[a]) inside = !inside;
  }
  return inside;
}

// ---------- how fine a place is drawn ----------

for (const o of offices) { o.x = o.lon / FINE; o.y = o.lat / FINE; }
const close = new Map();     // cell -> the offices that can be the nearest to a place in it
function nearest(x, y) {
  const i = Math.floor(x / WIDE), j = Math.floor(y / WIDE), key = i * 4096 + j;
  let list = close.get(key);
  if (!list) {
    const k = metres((j + 0.5) * WIDE), h = FINE * DEGREE;
    const least = o => Math.hypot(Math.max(i * WIDE - o.x, 0, o.x - (i + 1) * WIDE) * k, Math.max(j * WIDE - o.y, 0, o.y - (j + 1) * WIDE) * h);
    const most = o => Math.hypot(Math.max(o.x - i * WIDE, (i + 1) * WIDE - o.x) * k, Math.max(o.y - j * WIDE, (j + 1) * WIDE - o.y) * h);
    const limit = Math.min(...offices.map(most)) * 1.02;
    list = offices.filter(o => least(o) <= limit);
    close.set(key, list);
  }
  const k = metres(y);
  let best = Infinity;
  for (const o of list) { const d = Math.hypot((o.x - x) * k, (o.y - y) * FINE * DEGREE); if (d < best) best = d; }
  return best;
}
const tolerance = away => 6 + 0.012 * Math.max(0, away - 2000);            // metres
// metres, on average over a piece of water; what is wider than 50 m is never left out
const narrowest = away => Math.min(50, Math.max(15, 0.5 * tolerance(away)));
const smallest = away => 3000 * (tolerance(away) / 6) ** 2;                // square metres
const nearRing = ring => { let d = Infinity; for (const p of ring) d = Math.min(d, nearest(X[p], Y[p])); return d; };
const holdsOffice = ring => { const b = boxOf(ring); return offices.some(o => o.x > b[0] && o.x < b[2] && o.y > b[1] && o.y < b[3] && within(o.x, o.y, ring)); };

// ---------- joining ways ----------

const notes = [];
/** Joins ways end to end. kind: 'coast' keeps their direction, 'rings' closes the
 * outlines of an area, 'lines' stops wherever more than two ways meet. */
function chain(ways, kind) {
  const rings = [], lines = [], ends = new Map(), open = [], led = new Set();
  const at = (p, way) => { if (!ends.has(p)) ends.set(p, []); ends.get(p).push(way); };
  for (const points of ways) {
    if (points.length < 2) continue;
    if (points[0] === points[points.length - 1]) { if (points.length > 3) rings.push(points.slice(0, -1)); continue; }
    const way = { points, used: false };
    open.push(way);
    at(points[0], way);
    if (kind === 'coast') led.add(points[points.length - 1]); else at(points[points.length - 1], way);
  }
  const grow = way => {
    let out = [way.points[0]];
    const seen = new Map([[way.points[0], 0]]);        // where the joints are in the line so far
    while (way) {
      way.used = true;
      const forward = way.points[0] === out[out.length - 1], n = way.points.length;
      for (let i = 1; i < n; i++) out.push(way.points[forward ? i : n - 1 - i]);
      const tip = out[out.length - 1];
      if (seen.has(tip)) {                             // a loop is closed: take it off
        const from = seen.get(tip), loop = out.slice(from, -1);
        if (loop.length > 2) rings.push(loop);
        out = out.slice(0, from + 1);
        for (const [p, i] of seen) if (i > from) seen.delete(p);
      } else seen.set(tip, out.length - 1);
      const list = ends.get(tip) ?? [];
      way = kind === 'lines' && list.length !== 2 ? null : list.find(w => !w.used);
    }
    if (out.length > 1) lines.push(out);
  };
  // first the lines, from their open ends; what is left then is closed
  for (const w of open) {
    if (w.used) continue;
    const last = w.points[w.points.length - 1];
    if (kind === 'coast' ? !led.has(w.points[0]) : ends.get(w.points[0]).length !== 2) grow(w);
    else if (kind !== 'coast' && ends.get(last).length !== 2) { w.points = [...w.points].reverse(); grow(w); }
  }
  for (const w of open) if (!w.used) grow(w);
  return { rings, lines };
}

// ---------- the water ----------

answers.sort((a, b) => a.date < b.date ? -1 : 1);       // of two versions the newer one counts
// in the order of their numbers, so that the file does not depend on the order of the answers
const inOrder = map => new Map([...map].sort((a, b) => a[0] - b[0]));
const collect = names => inOrder(new Map(answers.flatMap(a => names.flatMap(n => a[n] ?? []))));
const coastWays = collect(['coast']), waterWays = collect(['waterWays', 'riverWays', 'pondWays']);
const wholes = collect(['waterRelations', 'riverRelations', 'pondRelations']);
for (const g of giants.values()) wholes.set(...g.relation);
const relations = inOrder(wholes);

const coast = chain([...coastWays.values()].map(toNodes), 'coast');
coast.rings = coast.rings.filter(r => Math.abs(area(r)) >= smallest(nearRing(r)) || holdsOffice(r));

let ponds = [];              // { ring, hole, parent }
for (const [id, members] of relations) {
  const ways = [...new Map(members.filter(m => m[1].length)).values()].map(toNodes);
  for (const m of members) waterWays.delete(m[0]);
  const { rings, lines } = chain(ways, 'rings');
  // an outline that misses its own start by a few metres is closed; what stays open is
  // mostly the middle line of a canal, and is left out
  for (const l of lines) {
    const a = l[0], b = l[l.length - 1];
    if (l.length > 3 && Math.hypot((X[a] - X[b]) * metres(Y[a]), (Y[a] - Y[b]) * FINE * DEGREE) < 50) rings.push(l);
    else notes.push(`water relation ${id} has an open line, left out`);
  }
  const list = rings.map(ring => ({ ring, box: boxOf(ring), size: Math.abs(area(ring)) })).sort((a, b) => b.size - a.size);
  list.forEach((r, n) => {
    const x = (X[r.ring[0]] + X[r.ring[1]]) / 2, y = (Y[r.ring[0]] + Y[r.ring[1]]) / 2;
    for (let m = n - 1; m >= 0 && !r.parent; m--) {
      const o = list[m];
      if (r.box[0] >= o.box[0] && r.box[1] >= o.box[1] && r.box[2] <= o.box[2] && r.box[3] <= o.box[3] && within(x, y, o.ring)) r.parent = o;
    }
    r.hole = r.parent ? !r.parent.hole : false;
  });
  ponds.push(...list);
}
for (const list of waterWays.values()) {
  const { rings } = chain([toNodes(list)], 'rings');
  for (const ring of rings) ponds.push({ ring, box: boxOf(ring), size: Math.abs(area(ring)), hole: false });
}

// A river can be mapped twice with the same outline, once without its islands: the
// one with the most islands stays.
{
  const islands = new Map(), first = new Map();
  for (const r of ponds) if (r.hole) islands.set(r.parent, (islands.get(r.parent) ?? 0) + 1);
  for (const r of ponds) {
    if (r.hole) continue;
    const key = `${r.size} ${r.box}`, other = first.get(key);
    if (!other) { first.set(key, r); continue; }
    const more = (islands.get(r) ?? 0) > (islands.get(other) ?? 0);
    (more ? other : r).twin = true;
    if (more) first.set(key, r);
  }
}

// Water that touches counts as one when it is asked whether it is large enough to
// be seen, so a river is not lost piece by piece.
{
  const group = new Map(), boss = r => { while (r.boss) r = r.boss; return r; };
  for (const r of ponds) {
    r.away = nearRing(r.ring);
    r.width = 2 * r.size / lengthOf(r.ring);
    if (r.hole) continue;
    r.total = r.size;
    for (const p of r.ring) {
      const other = group.get(p);
      if (!other) { group.set(p, r); continue; }
      const a = boss(other), b = boss(r);
      if (a !== b) { b.boss = a; a.total += b.total; }
    }
  }
  for (const r of ponds) {
    const least = smallest(r.away);
    if (r.twin) r.kept = false;
    else if (r.hole) r.kept = r.parent.kept !== false && (r.size >= least || holdsOffice(r.ring));
    else r.kept = boss(r).total >= least && r.width >= narrowest(r.away) || holdsOffice(r.ring);
    if (r.parent && !r.hole && !r.parent.kept) r.kept = false;      // a pond on an island that is not drawn
  }
  ponds = ponds.filter(r => r.kept);
}
for (const r of ponds) if ((area(r.ring) > 0) === r.hole) r.ring.reverse();

// ---------- cutting to cells ----------

const cells = [...wanted.keys()].map(key => { const [i, j] = key.split(',').map(Number); return { key, i, j }; })
  .sort((a, b) => a.i - b.i || a.j - b.j);
const isCell = new Set(cells.map(c => c.key));

/** Cuts a line that has a point on every cell line into its parts in single cells.
 * use(part, cell key, closed) gets each, without the steps for which skip(n) is
 * true. A step that runs along the line between two cells is left out, or given
 * to one of them when edges is true. */
function pieces(points, closed, span, use, skip, edges) {
  const n = points.length, steps = closed ? n : n - 1;
  const onLine = p => p[0] % span === 0 || p[1] % span === 0;
  const place = s => {
    const a = points[s % n], b = points[(s + 1) % n];
    if (skip?.(s % n)) return null;
    const x = (a[0] + b[0]) / 2 / span, y = (a[1] + b[1]) / 2 / span, key = `${Math.floor(x)},${Math.floor(y)}`;
    const [w, s0] = [a[0] === b[0] && a[0] % span === 0 ? 1 : 0, a[1] === b[1] && a[1] % span === 0 ? 1 : 0];
    if (!w && !s0) return key;
    return !edges ? null : isCell.has(key) ? key : `${Math.floor(x) - w},${Math.floor(y) - s0}`;
  };
  let from = 0;
  if (closed) {
    from = points.findIndex((p, s) => onLine(p) || skip?.(s) || skip?.((s + n - 1) % n));
    if (from < 0) { const key = place(0); if (isCell.has(key)) use(points, key, true); return; }
  }
  let part = null, home = null;
  const end = () => { if (part && isCell.has(home)) use(part, home, false); part = null; };
  for (let s = from; s < from + steps; s++) {
    const key = place(s), a = points[s % n], b = points[(s + 1) % n];
    if (key === null) { end(); continue; }
    if (part && key !== home) end();
    if (!part) { part = [a]; home = key; }
    part.push(b);
    if (onLine(b)) end();
  }
  end();
}

/** The part of a ring in a cell (Sutherland and Hodgman). */
function clip(ring, x0, y0, span) {
  let out = ring;
  for (const [axis, line, sign] of [[0, x0, 1], [0, x0 + span, -1], [1, y0, 1], [1, y0 + span, -1]]) {
    const next = [];
    for (let i = 0, j = out.length - 1; i < out.length; j = i++) {
      const a = out[j], b = out[i], da = (a[axis] - line) * sign, db = (b[axis] - line) * sign;
      if (da < 0 && db > 0 || da > 0 && db < 0) {
        const other = Math.round(a[1 - axis] + (b[1 - axis] - a[1 - axis]) * da / (da - db));
        next.push(axis ? [other, line] : [line, other]);
      }
      if (db >= 0) next.push(b);
    }
    out = next;
    if (!out.length) return out;
  }
  return out;
}

/** The rings of the sea in every cell. lines and rings: coastlines with the land
 * on their left. flood: which cells are sea all along their edge. Rings come out
 * the way the coast runs, clockwise around water. */
function seaOf(lines, rings, span, flood) {
  const parts = new Map(cells.map(c => [c.key, { open: [], closed: [] }]));
  const use = (part, key, closed) => parts.get(key)[closed ? 'closed' : 'open'].push(part);
  for (const l of lines) pieces(l, false, span, use);
  for (const r of rings) pieces(r, true, span, use);
  const out = new Map();
  for (const { key, i, j } of cells) {
    const { open, closed } = parts.get(key), x0 = i * span, y0 = j * span, x1 = x0 + span, y1 = y0 + span;
    // how far along the edge, clockwise from the south-west corner
    const along = ([x, y]) => x === x0 ? (y - y0) / span : y === y1 ? 1 + (x - x0) / span : x === x1 ? 2 + (y1 - y) / span : y === y0 ? 3 + (x1 - x) / span : NaN;
    const corners = [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
    const shores = [];
    for (const points of open) {
      const start = along(points[0]), end = along(points[points.length - 1]);
      if (Number.isNaN(start) || Number.isNaN(end)) {
        if (span === WIDE) notes.push(`cell ${key}: a coastline ends in the middle, at ${points[Number.isNaN(start) ? 0 : points.length - 1].map(v => (v * SIZE / span).toFixed(4)).reverse()}`);
      } else shores.push({ points, start: start % 4, end: end % 4 });
    }
    const found = [...closed];
    for (const first of shores) {
      if (first.used) continue;
      const ring = [];
      for (let s = first; ;) {
        s.used = true;
        ring.push(...s.points);
        let next, least = Infinity;
        for (const o of shores) {
          if (o.used && o !== first) continue;
          const d = (o.start - s.end + 4) % 4;
          if (d < least) { least = d; next = o; }
        }
        for (let c = Math.floor(s.end) + 1; c <= s.end + least; c++) ring.push(corners[c % 4]);
        if (next === first) break;
        s = next;
      }
      found.push(ring);
    }
    if (!shores.length && flood?.get(key)) found.push(corners);
    out.set(key, { rings: found, cut: shores.length > 0, closed });
  }
  return out;
}

/** Answers how often a set of rings goes round a place in one cell. */
function winder(rings, y0, span) {
  const ROWS = 256, rows = Array.from({ length: ROWS }, () => []);
  const row = y => Math.max(0, Math.min(ROWS - 1, Math.floor((y - y0) / span * ROWS)));
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      if (a[1] === b[1]) continue;
      for (let r = row(Math.min(a[1], b[1])); r <= row(Math.max(a[1], b[1])); r++) rows[r].push(a[0], a[1], b[0], b[1]);
    }
  }
  return (x, y) => {
    const list = rows[row(y)];
    let turns = 0;
    for (let i = 0; i < list.length; i += 4) {
      const ay = list[i + 1], by = list[i + 3];
      if ((ay > y) === (by > y)) continue;
      if (x < (list[i + 2] - list[i]) * (y - ay) / (by - ay) + list[i]) turns += by > ay ? 1 : -1;
    }
    return turns;
  };
}

// Which cells are sea and which are land when no coastline crosses their edge: as
// a neighbour has it along the shared edge, or else as Natural Earth has it.
const xy = p => [X[p], Y[p]];
const rawSea = seaOf(coast.lines.map(l => l.map(xy)), coast.rings.map(r => r.map(xy)), WIDE);
const flood = new Map();
{
  for (const c of cells) {
    const s = rawSea.get(c.key);
    c.isSea = winder(s.rings, c.j * WIDE, WIDE);
    if (s.cut || !s.closed.length) continue;
    const size = r => r.reduce((sum, a, i) => { const b = r[(i + 1) % r.length]; return sum + (a[0] - r[0][0]) * (b[1] - r[0][1]) - (b[0] - r[0][0]) * (a[1] - r[0][1]); }, 0);
    const outer = s.closed.map(size).reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a);
    flood.set(c.key, outer > 0);                        // land inside, so sea around it
  }
  const byKey = new Map(cells.map(c => [c.key, c]));
  for (let again = true; again;) {
    again = false;
    for (const c of cells) {
      if (rawSea.get(c.key).cut || flood.has(c.key)) continue;
      for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const o = byKey.get(`${c.i + di},${c.j + dj}`);
        if (!o) continue;
        const known = flood.get(o.key);
        if (known === undefined && !rawSea.get(o.key).cut) continue;
        const x = (c.i + 0.5 + di / 2) * WIDE + di, y = (c.j + 0.5 + dj / 2) * WIDE + dj;    // just inside the neighbour
        flood.set(c.key, known ?? o.isSea(x, y) !== 0);
        again = true;
        break;
      }
    }
  }
  const land = readMap(JSON.parse(readFileSync(join(site, 'world/near.json'), 'utf8'))).land;
  const onLand = (x, y) => land.some(({ rings, box }) => {
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false;
    let inside = false;
    for (const r of rings) {
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
      }
    }
    return inside;
  });
  // Natural Earth is asked at 25 places in each cell of a group that hangs together
  const asked = new Set();
  for (const c of cells) {
    if (asked.has(c)) continue;
    const plain = o => o && !rawSea.get(o.key).cut && !rawSea.get(o.key).closed.length;
    if (!plain(c)) continue;
    const group = [c];
    asked.add(c);
    for (const g of group) for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const o = byKey.get(`${g.i + di},${g.j + dj}`);
      if (plain(o) && !asked.has(o)) { asked.add(o); group.push(o); }
    }
    let dry = 0;
    for (const g of group) for (let k = 0; k < 25; k++) dry += onLand(...flat((g.i + (k % 5 + 0.5) / 5) * SIZE, (g.j + (Math.floor(k / 5) + 0.5) / 5) * SIZE)) ? 1 : 0;
    const share = dry / group.length / 25;
    for (const g of group) {
      if (!flood.has(g.key)) flood.set(g.key, share < 0.5);
      else if (flood.get(g.key) !== share < 0.5) notes.push(`cell ${g.key}: ${flood.get(g.key) ? 'sea' : 'land'} by its neighbour, but Natural Earth has it the other way`);
    }
  }
  for (const c of cells) {
    if (flood.get(c.key)) {
      const [x, y] = [c.i * WIDE, c.j * WIDE];
      c.isSea = winder([...rawSea.get(c.key).rings, [[x, y], [x, y + WIDE], [x + WIDE, y + WIDE], [x + WIDE, y]]], y, WIDE);
    }
  }
}

// Which cells a ring can reach, with the ring cut to each.
function* reach(points, span) {
  let w = Infinity, s = Infinity, e = -Infinity, t = -Infinity;
  for (const [x, y] of points) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > t) t = y; }
  const over = cells.filter(c => (c.i + 1) * span > w && c.i * span < e && (c.j + 1) * span > s && c.j * span < t);
  for (const c of over) {
    const part = clip(points, c.i * span, c.j * span, span);
    if (part.length > 2) yield [c, part];
  }
}
{
  for (const c of cells) c.wet = [];
  for (const r of ponds) for (const [c, part] of reach(r.ring.map(xy), WIDE)) c.wet.push(part);
  for (const c of cells) c.isPond = winder(c.wet, c.j * WIDE, WIDE);
}
const cellOf = new Map(cells.map(c => [c.key, c]));
const cellAt = (x, y, span) => cellOf.get(`${Math.floor(x / span)},${Math.floor(y / span)}`);
const isWet = (c, x, y) => c.isSea(x, y) !== 0 || c.isPond(x, y) > 0;

/** True where a step of an outline has dry land on one side: 1.5 m to each side of
 * its middle. The closing lines across rivers and river mouths have water on both. */
function isShore(a, b) {
  const x = (X[a] + X[b]) / 2, y = (Y[a] + Y[b]) / 2, c = cellAt(x, y, WIDE);
  if (!c) return true;
  const k = metres(y) / (FINE * DEGREE), dx = (X[b] - X[a]) * k, dy = Y[b] - Y[a], n = 3 / Math.hypot(dx, dy);
  const side = s => {
    const sx = x - s * dy * n / k, sy = y + s * dx * n, o = cellAt(sx, sy, WIDE);
    return o ? isWet(o, sx, sy) : isWet(c, Math.max(c.i * WIDE + 0.01, Math.min((c.i + 1) * WIDE - 0.01, sx)), Math.max(c.j * WIDE + 0.01, Math.min((c.j + 1) * WIDE - 0.01, sy)));
  };
  return side(1) !== side(-1);
}

// ---------- borders ----------

const nationEdges = new Set();
function borderLines(ways, skip) {
  const runs = [], done = new Set();
  for (const list of ways) {
    const points = toNodes(list);
    let run = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], key = edgeKey(a, b), x = (X[a] + X[b]) / 2, y = (Y[a] + Y[b]) / 2, c = cellAt(x, y, WIDE);
      if (!c || done.has(key) || skip?.has(key) || c.isSea(x, y) !== 0) {
        if (run.length > 1) runs.push(run);
        run = [b];
      } else { done.add(key); run.push(b); }
    }
    if (run.length > 1) runs.push(run);
  }
  if (!skip) for (const key of done) nationEdges.add(key);
  const { rings, lines } = chain(runs, 'lines');
  return [...rings.map(points => ({ points, closed: true })), ...lines.map(points => ({ points, closed: false }))];
}
// A border that was cut in two between two answers would lose a part if only its newer
// version counted; steps that both have are drawn once anyway.
const versions = name => answers.flatMap(a => a[name]).sort((a, b) => a[0] - b[0]).map(way => way[1]);
const nation = borderLines(versions('nation'));
const region = borderLines(versions('region'), nationEdges);

// ---------- one arc for every shared line ----------

const shapes = [
  ...coast.rings.map(points => ({ kind: 'coast', points, closed: true })), ...coast.lines.map(points => ({ kind: 'coast', points, closed: false })),
  ...ponds.map(r => ({ kind: 'pond', points: r.ring, closed: true })),
  ...nation.map(l => ({ kind: 'nation', ...l })), ...region.map(l => ({ kind: 'region', ...l })),
];
const arcs = [];             // { points: point numbers, shore }
{
  const one = new Int32Array(X.length).fill(-1), two = new Int32Array(X.length), junction = new Uint8Array(X.length);
  for (const s of shapes) {
    const p = s.points, n = p.length;
    const outline = s.kind === 'coast' || s.kind === 'pond';
    s.shore = new Uint8Array(n);
    for (let i = 0; i < (s.closed ? n : n - 1); i++) s.shore[i] = outline && isShore(p[i], p[(i + 1) % n]) ? 1 : 0;
    for (let i = 0; i < n; i++) {
      if (!s.closed && (i === 0 || i === n - 1)) { junction[p[i]] = 1; continue; }
      const a = p[(i + n - 1) % n], b = p[(i + 1) % n], low = Math.min(a, b), high = Math.max(a, b);
      if (one[p[i]] < 0) { one[p[i]] = low; two[p[i]] = high; }
      else if (one[p[i]] !== low || two[p[i]] !== high) junction[p[i]] = 1;
      if (s.shore[i] !== s.shore[(i + n - 1) % n]) junction[p[i]] = 1;
    }
  }
  const known = new Map();
  const take = (points, shore) => {
    const n = points.length, key = points[0] * EDGE + points[1];
    let ref = known.get(key);
    if (ref === undefined) {
      ref = arcs.length;
      arcs.push({ points, shore });
      known.set(key, ref);
      known.set(points[n - 1] * EDGE + points[n - 2], ~ref);
    }
    const arc = arcs[ref < 0 ? ~ref : ref];
    if (arc.points.length !== n) throw new Error('two arcs start with the same step');
    arc.shore ||= shore;
    return ref;
  };
  for (const s of shapes) {
    const p = s.points, n = p.length;
    s.refs = [];
    let from = 0;
    if (s.closed) {
      from = p.findIndex(q => junction[q]);
      if (from < 0) { from = 0; for (let i = 1; i < n; i++) if (p[i] < p[from]) from = i; }
    }
    let arc = [p[from]];
    for (let i = from; i < from + (s.closed ? n : n - 1); i++) {
      const b = p[(i + 1) % n];
      arc.push(b);
      if (junction[b] || i === from + (s.closed ? n : n - 1) - 1) { s.refs.push(take(arc, s.shore[i % n])); arc = [b]; }
    }
  }
}

// ---------- simplifying ----------

// Visvalingam, for all lines at once: the point that makes the smallest triangle
// with its two neighbours goes first, until every triangle left is as large as
// the tolerance there allows. A point stays when an office or a point of any line
// lies in its triangle, so lines never cross and no office changes sides. It also
// stays when a point of the source would end up too far from the line: else narrow
// rivers and inlets are eaten away from their ends.
const STRAY = 2;             // the farthest a point may be from the line, in tolerances
const KEEP = 5;              // the smallest triangle, in squares of the tolerance
function simplifyAll() {
  let total = 0;
  for (const arc of arcs) {
    const grid = [];
    for (const p of arc.points) {
      const x = Math.round(X[p] * FINE / STEP), y = Math.round(Y[p] * FINE / STEP), last = grid[grid.length - 1];
      if (!last || last[0] !== x || last[1] !== y) grid.push([x, y]);
    }
    if (grid.length === 1) grid.push(grid[0]);
    arc.grid = grid;
    total += grid.length;
  }
  const px = new Int32Array(total), py = new Int32Array(total), prev = new Int32Array(total), next = new Int32Array(total);
  const limit = new Float64Array(total), version = new Uint32Array(total), gone = new Uint8Array(total);
  const left = new Int32Array(arcs.length), owner = new Int32Array(total);
  const ratio = STEP / FINE;
  let n = 0;
  arcs.forEach((arc, a) => {
    arc.from = n;
    left[a] = arc.grid.length;
    arc.grid.forEach(([x, y], i) => {
      px[n] = x; py[n] = y; owner[n] = a;
      prev[n] = i ? n - 1 : -1; next[n] = i < arc.grid.length - 1 ? n + 1 : -1;
      limit[n] = KEEP * tolerance(nearest(x * ratio, y * ratio)) ** 2;
      n++;
    });
    const first = arc.grid[0], last = arc.grid[arc.grid.length - 1];
    arc.least = arc.grid.length > 3 && first[0] === last[0] && first[1] === last[1] ? 4 : 2;
  });
  // the points by squares of about 90 m, and the offices too
  const BITS = 22, MASK = 2 ** BITS - 1, square = (x, y) => (Math.imul(x >> 4, 73856093) ^ Math.imul(y >> 4, 19349663)) & MASK;
  const start = new Int32Array(MASK + 2), items = new Int32Array(total);
  for (let i = 0; i < total; i++) start[square(px[i], py[i]) + 1]++;
  for (let i = 0; i <= MASK; i++) start[i + 1] += start[i];
  const fill = start.slice();
  for (let i = 0; i < total; i++) items[fill[square(px[i], py[i])]++] = i;
  const spots = new Map();
  for (const o of offices) {
    const p = [o.lon / STEP, o.lat / STEP], key = `${Math.floor(p[0] / SPAN)},${Math.floor(p[1] / SPAN)}`;
    if (!spots.has(key)) spots.set(key, []);
    spots.get(key).push(p);
  }
  const inside = (x, y, a, p, b) => {
    const s = (i, j) => (px[j] - px[i]) * (y - py[i]) - (py[j] - py[i]) * (x - px[i]);
    const u = s(a, p), v = s(p, b), w = s(b, a);
    return u > 0 && v > 0 && w > 0 || u < 0 && v < 0 && w < 0;
  };
  const blocked = (a, p, b) => {
    const w = Math.min(px[a], px[p], px[b]), e = Math.max(px[a], px[p], px[b]), s = Math.min(py[a], py[p], py[b]), t = Math.max(py[a], py[p], py[b]);
    if (!cellAt(px[a], py[a], SPAN) && !cellAt(px[p], py[p], SPAN) && !cellAt(px[b], py[b], SPAN)) return false;
    for (let i = Math.floor(w / SPAN); i <= Math.floor(e / SPAN); i++) for (let j = Math.floor(s / SPAN); j <= Math.floor(t / SPAN); j++) {
      if (spots.get(`${i},${j}`)?.some(o => inside(o[0], o[1], a, p, b))) return true;
    }
    for (let i = w >> 4; i <= e >> 4; i++) for (let j = s >> 4; j <= t >> 4; j++) {
      const q = square(i << 4, j << 4);
      for (let k = start[q]; k < start[q + 1]; k++) {
        const m = items[k];
        if (!gone[m] && inside(px[m], py[m], a, p, b)) return true;
      }
    }
    return false;
  };
  // the points between a and b are the ones that went before, and p
  const strays = (a, b) => {
    if (!cellAt(px[a], py[a], SPAN) && !cellAt(px[b], py[b], SPAN)) return false;
    const k = Math.cos(py[a] * STEP * RAD), dx = (px[b] - px[a]) * k, dy = py[b] - py[a], long = dx * dx + dy * dy, most = (STRAY / (STEP * DEGREE)) ** 2 / KEEP;
    for (let i = a + 1; i < b; i++) {
      const x = (px[i] - px[a]) * k, y = py[i] - py[a], s = long ? Math.max(0, Math.min(1, (x * dx + y * dy) / long)) : 0;
      if ((x - s * dx) ** 2 + (y - s * dy) ** 2 > most * limit[i]) return true;
    }
    return false;
  };
  const heap = [];
  const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const push = item => {
    let i = heap.push(item) - 1;
    while (i && less(item, heap[(i - 1) >> 1])) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; }
    heap[i] = item;
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (let c = 1; c < heap.length; c = 2 * i + 1) {
        if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++;
        if (!less(heap[c], last)) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return top;
  };
  const unit = (STEP * DEGREE) ** 2;
  const rate = i => {
    version[i]++;
    const a = prev[i], b = next[i];
    if (a < 0 || b < 0) return;
    const size = Math.abs((px[i] - px[a]) * (py[b] - py[a]) - (px[b] - px[a]) * (py[i] - py[a])) / 2 * Math.cos(py[i] * STEP * RAD) * unit;
    if (size < limit[i]) push([size / limit[i], i, version[i]]);
  };
  for (let i = 0; i < total; i++) rate(i);
  while (heap.length) {
    const [, i, v] = pop();
    if (gone[i] || v !== version[i]) continue;
    const a = prev[i], b = next[i], arc = owner[i];
    if (left[arc] <= arcs[arc].least || blocked(a, i, b) || strays(a, b)) continue;
    gone[i] = 1;
    left[arc]--;
    next[a] = b;
    prev[b] = a;
    rate(a);
    rate(b);
  }
  arcs.forEach((arc, a) => {
    const out = [];
    for (let i = arc.from; i >= 0; i = next[i]) {
      if (out.length) {
        const [x, y] = out[out.length - 1];
        for (const c of crossings(x, y, px[i], py[i], SPAN)) {
          const last = out[out.length - 1];
          if ((last[0] !== c[1] || last[1] !== c[2]) && (px[i] !== c[1] || py[i] !== c[2])) out.push([c[1], c[2]]);
        }
      }
      out.push([px[i], py[i]]);
    }
    arc.done = out;
    arc.kept = left[a];
    delete arc.grid;
  });
  return total;
}
const before = simplifyAll();
console.log(`${before} points on the grid, ${arcs.reduce((n, a) => n + a.kept, 0)} after simplifying`);

/** The points of a shape after simplifying, and for each step whether it is shore. */
function drawn(shape) {
  const points = [], shore = [];
  for (const ref of shape.refs) {
    const arc = arcs[ref < 0 ? ~ref : ref], p = ref < 0 ? [...arc.done].reverse() : arc.done;
    for (let i = 0; i < p.length - 1; i++) {
      if (p[i][0] === p[i + 1][0] && p[i][1] === p[i + 1][1]) continue;
      points.push(p[i]);
      shore.push(arc.shore);
    }
  }
  if (!shape.closed) { const ref = shape.refs[shape.refs.length - 1], p = arcs[ref < 0 ? ~ref : ref].done; points.push(ref < 0 ? p[0] : p[p.length - 1]); }
  return { points, shore };
}

// ---------- the file ----------

const twice = points => { let sum = 0; for (let i = 0, j = points.length - 1; i < points.length; j = i++) sum += points[j][0] * points[i][1] - points[i][0] * points[j][1]; return sum; };
/** A ring without the points that make no corner, or null when nothing is left. */
function trim(ring) {
  const out = [];
  const flatAt = (a, p, b) => (p[0] - a[0]) * (b[1] - a[1]) === (b[0] - a[0]) * (p[1] - a[1]);
  for (const p of ring) {
    while (out.length && (String(out[out.length - 1]) === String(p) || out.length > 1 && flatAt(out[out.length - 2], out[out.length - 1], p))) out.pop();
    out.push(p);
  }
  while (out.length > 2 && (String(out[0]) === String(out[out.length - 1]) || flatAt(out[out.length - 2], out[out.length - 1], out[0]))) out.pop();
  while (out.length > 2 && flatAt(out[out.length - 1], out[0], out[1])) out.shift();
  return out.length > 2 && twice(out) !== 0 ? out : null;
}
// the same as in tools/world-map.mjs, from the south-west corner of the cell
function encode(points, c) {
  let out = '', px = c.i * SPAN, py = c.j * SPAN;
  const put = value => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
  };
  for (const [x, y] of points) {
    put(x - px);
    put(y - py);
    px = x;
    py = y;
  }
  return out;
}

for (const c of cells) Object.assign(c, { sea: [], water: [], shore: [], border: [], region: [], steps: new Set() });
/** Adds the parts of a line to the cells, each step once for each list. */
function stroke(points, closed, list, skip) {
  const n = points.length;
  const key = s => { const a = String(points[s]), b = String(points[(s + 1) % n]); return `${list} ${a < b ? `${a} ${b}` : `${b} ${a}`}`; };
  const seen = new Set();
  for (let s = 0; s < (closed ? n : n - 1); s++) {
    const a = points[s], b = points[(s + 1) % n], c = cellAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, SPAN);
    if (!c) continue;
    if (c.steps.has(key(s))) seen.add(s); else if (!skip?.(s)) c.steps.add(key(s));
  }
  pieces(points, closed, SPAN, (part, home, whole) => {
    const line = [];
    const all = whole ? [...part, part[0]] : part;
    all.forEach((p, i) => {
      const a = line[line.length - 1], b = all[i + 1];
      if (a && b && (p[0] - a[0]) * (b[1] - a[1]) === (b[0] - a[0]) * (p[1] - a[1]) && (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]) > 0) return;
      line.push(p);
    });
    cellOf.get(home)[list].push(line);
  }, s => seen.has(s) || skip?.(s), true);
}
{
  const lines = [], rings = [], outlines = [];
  for (const s of shapes) {
    const { points, shore } = drawn(s);
    if (points.length < (s.closed ? 3 : 2)) continue;
    if (s.kind === 'nation' || s.kind === 'region') { stroke(points, s.closed, s.kind === 'nation' ? 'border' : 'region'); continue; }
    if (s.closed && twice(points) === 0) continue;
    if (s.kind === 'coast') (s.closed ? rings : lines).push([...points]);
    else for (const [c, part] of reach(points, SPAN)) { const ring = trim(part); if (ring) c.water.push(ring); }
    // the sea is written the other way round, so its shore is too
    if (s.kind === 'coast') { points.reverse(); shore.reverse(); if (s.closed) shore.push(shore.shift()); }
    outlines.push([points, s.closed, shore]);
  }
  for (const [points, closed, shore] of outlines) stroke(points, closed, 'shore', s => !shore[s]);
  const sea = seaOf(lines, rings, SPAN, flood);
  for (const c of cells) c.sea = sea.get(c.key).rings.map(r => trim([...r].reverse())).filter(Boolean);
}

const LISTS = ['sea', 'water', 'shore', 'border', 'region'];
const rowsOut = cells.map(c => {
  const row = { at: [c.i, c.j] };
  for (const name of LISTS) if (c[name].length) row[name] = c[name].map(l => encode(l, c));
  return JSON.stringify(row);
});
const json = `{"license":"© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright","size":${SIZE},"step":${STEP},"cells":[\n${rowsOut.join(',\n')}\n]}\n`;
writeFileSync(join(site, 'world/openstreetmap.json'), json);

const dates = [...answers, ...giants.values()].map(a => a.date.slice(0, 10)).sort();
const dated = dates[0] === dates[dates.length - 1] ? dates[0] : `${dates[0]} to ${dates[dates.length - 1]}`;
writeFileSync(join(site, 'world/openstreetmap-LICENSE.txt'), `This note covers one file only: openstreetmap.json, in this folder.

openstreetmap.json is a cut-out of OpenStreetMap data.
© OpenStreetMap contributors
https://www.openstreetmap.org/copyright

It is made available under the Open Database License (ODbL) 1.0:
https://opendatacommons.org/licenses/odbl/1-0/
Anyone may use, share and change the file under that same license.

What was taken: shorelines, lakes and wide rivers, and national and regional
borders in small areas around the watch brands' offices, simplified.
Date of the data: ${dated}.
`);

// ---------- the report ----------

// Every office must be on the same side of the water and of the national borders as
// in the data itself. For a border that is asked with straight lines to the corners
// of the cell: each must cross it as often, odd or even, as in the data.
const crossed = (list, x0, y0, x1, y1) => {
  let odd = 0;
  const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0;
  for (const l of list) {
    for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1], l[i]];
      if (side(x0, y0, x1, y1, ...a) !== side(x0, y0, x1, y1, ...b) && side(...a, ...b, x0, y0) !== side(...a, ...b, x1, y1)) odd ^= 1;
    }
  }
  return odd;
};
const source = new Map(cells.map(c => [c.key, []]));
for (const l of nation) pieces(l.points.map(xy), l.closed, WIDE, (part, key, whole) => source.get(key).push(whole ? [...part, part[0]] : part), null, true);
let sides = 0;
for (const c of cells) {
  c.endSea = winder(c.sea, c.j * SPAN, SPAN);
  c.endPond = winder(c.water, c.j * SPAN, SPAN);
}
for (const o of offices) {
  const c = cellAt(o.x, o.y, WIDE), names = pins.filter(p => p.lat === o.lat && p.lon === o.lon).map(p => p.name).join(', ');
  const was = [c.isSea(o.x, o.y) !== 0, c.isPond(o.x, o.y) > 0], x = o.lon / STEP, y = o.lat / STEP;
  const is = [c.endSea(x, y) !== 0, c.endPond(x, y) > 0];
  if (was[0] || was[1]) console.log(`  in the water in OpenStreetMap: ${names} (${o.lat}, ${o.lon})`);
  if (was.join() !== is.join()) console.log(`  CHANGED SIDE: ${names} (${o.lat}, ${o.lon})`);
  if (!source.get(c.key).length) continue;
  sides++;
  for (const [u, v] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
    const a = crossed(source.get(c.key), o.x, o.y, (c.i + u) * WIDE, (c.j + v) * WIDE), b = crossed(c.border, x, y, (c.i + u) * SPAN, (c.j + v) * SPAN);
    if (a !== b) console.log(`  ACROSS A BORDER: ${names} (${o.lat}, ${o.lon}), seen from a corner of cell ${c.key}`);
  }
}
console.log(`  ${offices.length} places compared with the water in the data, ${sides} with a national border`);
const bytes = new Map();
cells.forEach((c, n) => { const land = wanted.get(c.key).country; bytes.set(land, (bytes.get(land) ?? 0) + rowsOut[n].length); });
console.log(`openstreetmap.json: ${Buffer.byteLength(json)} bytes, ${gzipSync(json, { level: 9 }).length} zipped, ${cells.length} cells, data of ${dated}`);
console.log(`  ${LISTS.map(l => `${l} ${cells.reduce((n, c) => n + c[l].reduce((m, r) => m + r.length, 0), 0)} points`).join(', ')}`);
console.log(`  ${[...bytes].sort((a, b) => b[1] - a[1]).map(([land, n]) => `${land} ${Math.round(n / 1000)}`).join(', ')} (kB)`);
for (const note of notes) console.log(`  ${note}`);
