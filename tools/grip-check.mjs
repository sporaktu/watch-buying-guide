// The hand round the cup of latte (site/watch3d/kit/wrist-latte.js), measured in numbers, for both arms. It needs no browser:
//   node tools/grip-check.mjs
// Thumb, forefinger and middle finger must touch the handle, no finger may go into the cup or through the next one, the cup must stand
// level under the camera's stops, every face of it that can be seen must look outward, and the arm under the watch must be the arm of every other scene.
const R = new URL('../site/watch3d/kit/', import.meta.url).href, A = await import(`${R}wrist-arm.js`), W = await import(`${R}wrist-woman.js`), L = await import(`${R}wrist-latte.js`);
const bad = []; let checked = 0;
const check = (yes, what) => { checked++; if (!yes) { bad.push(what); console.log('FAIL', what); } };
for (const [is, form] of [['m', A.MAN], ['f', W.WOMAN]]) {
  const arm = A.makeArm(L.grip(form, is)), plain = A.makeArm(form), mesh = arm.armMesh(), cup = L.cup(is), P = mesh.position, names = form.hand.digits.map((d) => d.name), near = {}, said = [];
  names.forEach((n, k) => { const [from, to] = mesh.ranges[k]; near[n] = 1e9; for (let i = from; i < to; i++) near[n] = Math.min(near[n], cup.near(P[3 * i], P[3 * i + 1], P[3 * i + 2])); said.push(`${n} ${near[n].toFixed(1)}`); });
  for (const n of names) check(near[n] > -1.6, `${is}: ${n} goes ${(-near[n]).toFixed(1)} mm into the cup`);
  for (const n of ['thumb', 'fore', 'middle']) check(near[n] < 1.2, `${is}: ${n} stands ${near[n].toFixed(1)} mm off the cup`);
  let deep = 9; names.forEach((n, k) => names.forEach((o, j) => { if (j <= k) return; const [from, to] = mesh.ranges[k]; let d = 9; for (let i = from + Math.round((to - from) * 0.4); i < to; i++) d = Math.min(d, arm.digits[j].near(P[3 * i], P[3 * i + 1], P[3 * i + 2])); deep = Math.min(deep, d); check(d > -2.5, `${is}: ${n} and ${o} run ${(-d).toFixed(1)} mm into each other`); }));
  const { position: C, normal: N, index: I } = L.cupMesh(is); let wrong = 0;
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((q) => C[3 * I[i + k] + q])), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), q = 3 * I[i], [x, y, h] = L.level(...a.map((v, k) => (v + b[k] + c[k]) / 3)), buried = Math.abs(Math.hypot(x - cup.mid[0], y - cup.mid[1]) - cup.out(h) + cup.w / 2) < cup.w / 2 - 0.2; if (!buried && (u[1] * w[2] - u[2] * w[1]) * N[q] + (u[2] * w[0] - u[0] * w[2]) * N[q + 1] + (u[0] * w[1] - u[1] * w[0]) * N[q + 2] < 0) wrong++; }      // buried: where the handle ends inside the clay
  check(!wrong, `${is}: ${wrong} faces of the cup look inward`);
  let off = 0; for (let x = -60; x <= 24; x += 4) for (let a = 0; a < 6.28; a += 0.1) off = Math.max(off, Math.abs(arm.skinAt(x, 34 * Math.cos(a), 26 * Math.sin(a)) - plain.skinAt(x, 34 * Math.cos(a), 26 * Math.sin(a))));
  check(off < 1e-6, `${is}: the arm under the watch is ${off.toFixed(3)} mm another`);
  console.log(`${is}: from the cup in mm: ${said.join(', ')}; the fingers' closest: ${deep.toFixed(1)}`);
}
for (const [n, s] of Object.entries(L.STOPS)) for (const k of ['tip', 'slant', 'lift']) check(s[k] === L.HOLD[k], `${n}: the cup is spilled (${k})`);
console.log(bad.length ? `${bad.length} of ${checked} failed` : `all ${checked} hold`); process.exit(bad.length ? 1 : 0);
