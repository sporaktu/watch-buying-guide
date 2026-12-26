// What the program that works out the baked shading (tools/bake.mjs) and the page that shows it (kit/baked.js) must do alike: cut a
// part's triangles where they are too large to carry the shade, and write and read the file. No page and no three.js, so it runs anywhere.
//
// A part's shade is one number at each corner, 0 where the light of the room comes in freely and 1 where none does. A dial is a few large
// triangles, with nowhere to put the dark under the bezel; there the program cuts edges in half, in rounds, and the page cuts the same ones
// again. Every triangle on an edge is cut with it, so no crack opens, also once the band is bent round a wrist.

/** Cuts the edges `marks` (each 3 * triangle + side; an edge by its two corners' numbers is named once) in half.
 *  Returns { index, from }: from has the two corners each new corner lies between; the new ones are numbered on from `corners`. */
export function cut(index, corners, marks) {
  const from = new Uint32Array(2 * marks.length), made = new Map(), touched = new Uint8Array(corners), KEY = 0x4000000;
  for (let i = 0; i < marks.length; i++) {
    const t = Math.floor(marks[i] / 3) * 3, s = marks[i] - t, a = index[t + s], b = index[t + (s + 1) % 3], lo = Math.min(a, b), hi = Math.max(a, b);
    from[2 * i] = lo; from[2 * i + 1] = hi; touched[lo] = touched[hi] = 1; made.set(lo * KEY + hi, corners + i);
  }
  const at = (a, b) => { if (!touched[a] || !touched[b]) return -1; const n = made.get(a < b ? a * KEY + b : b * KEY + a); return n === undefined ? -1 : n; };
  const more = [], out = Uint32Array.from(index);      // a new corner may be past what a list of 16 bits can name
  for (let t = 0; t < index.length; t += 3) {
    let a = index[t], b = index[t + 1], c = index[t + 2];
    if (touched[a] + touched[b] + touched[c] < 2) continue;
    let ab = at(a, b), bc = at(b, c), ca = at(c, a); const n = (ab >= 0) + (bc >= 0) + (ca >= 0);
    if (!n) continue;
    if (n === 3) { out[t] = a; out[t + 1] = ab; out[t + 2] = ca; more.push(ab, b, bc, ca, bc, c, ab, bc, ca); continue; }
    // turned until the edge that is cut (of one), or the one that is not (of two), is where it is wanted
    while (n === 1 ? ab < 0 : ca >= 0) { [a, b, c] = [b, c, a]; [ab, bc, ca] = [bc, ca, ab]; }
    if (n === 1) { out[t] = a; out[t + 1] = ab; out[t + 2] = c; more.push(ab, b, c); }
    else { out[t] = ab; out[t + 1] = b; out[t + 2] = bc; more.push(a, ab, bc, a, bc, c); }
  }
  const all = new Uint32Array(out.length + more.length); all.set(out); all.set(more, out.length);
  return { index: all, from };
}

/** An attribute's numbers with those of the new corners after them, each half way between its two. */
export function lengthen(array, size, from) {
  const n = array.length, all = new array.constructor(n + from.length / 2 * size), whole = !(array instanceof Float32Array);
  all.set(array);
  for (let i = 0, k = n; i < from.length; i += 2) for (let c = 0; c < size; c++, k++) { const v = (all[from[i] * size + c] + all[from[i + 1] * size + c]) / 2; all[k] = whole ? Math.round(v) : v; }
  return all;
}

// ---- Which part is which. The parts of a watch do not always come in the same order (some are fetched side by side), and a browser that
// rounds a sine another way can cut a flat face along its other diagonal, so that the corners come in another order. A shade put on the wrong
// corners would be worse than none, so each part is known by its counts and by sums over its corners that such a change alters and mere
// rounding does not. One that fits nothing is shown without.
/** [corners, length of the index, how many copies, a sum over the corners, a sum over the index] */
export function signOf(position, index, copies) {
  const a = position.array, n = a.length; let s = 0, x = 0;
  for (let i = 0, w = 1; i < n; i += 3) { s += w * (a[i] + 2 * a[i + 1] + 3 * a[i + 2]); w = w === 101 ? 1 : w + 1; }
  if (index) { const v = index.array; for (let i = 0; i < v.length; i++) x = (x * 31 + v[i]) % 1000000007; }
  return [position.count, index ? index.count : 0, copies, Math.round(s * 1000) / 1000, x];
}
/** A sum over where a part is put, for telling apart the same part in several places. m: the 16 numbers of its place in the watch. */
export const placeOf = (m) => { let s = 0; for (let i = 0; i < 16; i++) s += (i + 1) * m[i]; return Math.round(s * 1000) / 1000; };
const near = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && Math.abs(a[3] - b[3]) < 0.05 + 1e-8 * Math.abs(b[3]);
export const alike = (a, b) => near(a, b) && a[4] === b[4];
/** The same corners in the same order, but joined into other triangles: another browser's flat faces. A part of the file that has few cuts can be worn without them, by its corners alone; one that has many cannot. */
export const alikeUncut = (part, sign) => near(part.sign, sign) && part.rounds.reduce((s, r) => s + r.length, 0) < 0.3 * part.corners;

// ---- The file: gzip over [length of the head, 4 bytes][head, JSON][the cuts][the shades].
// head: [{ n: name, s: sign, p: place (none for a part that moves), c: [cuts in each round] }, ...], one for each part in it. A cut is written as the distance from the one before
// it, 7 bits to a byte; a shade in STEPS steps, as the difference from what one would expect there.
export const STEPS = 63;
/** One more whenever cut(), the file or what a number in it means changes: a page does not read files of another format, and the check asks for them to be made again. */
export const FORMAT = 2;
const guess = (v, i) => (i ? v[i - 1] : 0);

/** parts: [{ name, sign, place, rounds: [marks, ...], shade: Uint8Array in steps, from: [the `from` of each round] }] */
export function write(parts) {
  const cuts = [], shades = [];
  for (const p of parts) {
    for (const r of p.rounds) { let last = 0; for (const m of r) { let d = m - last; last = m; while (d > 127) { cuts.push(d & 127 | 128); d = Math.floor(d / 128); } cuts.push(d); } }
    const v = p.shade; let i = 0;
    for (; i < p.sign[0]; i++) shades.push(v[i] - guess(v, i) + 256 & 255);
    for (const f of p.from) for (let k = 0; k < f.length; k += 2, i++) shades.push(v[i] - (v[f[k]] + v[f[k + 1]] >> 1) + 256 & 255);
  }
  const head = new TextEncoder().encode(JSON.stringify(parts.map((p) => ({ n: p.name, s: p.sign, p: p.place, c: p.rounds.map((r) => r.length) }))));
  const all = new Uint8Array(4 + head.length + cuts.length + shades.length);
  new DataView(all.buffer).setUint32(0, head.length, true); all.set(head, 4); all.set(cuts, 4 + head.length); all.set(shades, 4 + head.length + cuts.length);
  return all;
}

/** The parts of a file: [{ name, sign, place, corners, rounds: [marks, ...], bytes, start }]; shadeOf() gives a part's shade once its cuts are made. */
export function read(all) {
  const n = new DataView(all.buffer, all.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n)));
  let at = 4 + n;
  const parts = head.map((h) => ({ name: h.n, sign: h.s, place: h.p, corners: h.s[0], rounds: h.c.map((c) => {
    const r = new Uint32Array(c); let last = 0;
    for (let i = 0; i < c; i++) { let d = 0, k = 1, b; do { b = all[at++]; d += (b & 127) * k; k *= 128; } while (b > 127); r[i] = last += d; }
    return r;
  }) }));
  for (const p of parts) { p.bytes = all; p.start = at; at += p.corners + p.rounds.reduce((s, r) => s + r.length, 0); }
  if (at !== all.length) throw new Error('the baked shading is of another length than it says');
  return parts;
}
/** A part's shade at each corner, 0 to 255, given the `from` of each of its rounds. */
export function shadeOf(p, froms) {
  const d = p.bytes, v = new Uint8Array(p.corners + froms.reduce((s, f) => s + f.length / 2, 0)); let i = 0, at = p.start;
  for (; i < p.corners; i++) v[i] = guess(v, i) + d[at++];
  for (const f of froms) for (let k = 0; k < f.length; k += 2) v[i++] = (v[f[k]] + v[f[k + 1]] >> 1) + d[at++];
  for (i = 0; i < v.length; i++) v[i] = Math.round(v[i] * 255 / STEPS);
  return v;
}
