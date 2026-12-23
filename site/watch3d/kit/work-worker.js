// Runs a watch's pure texture-drawing function on a thread of its own (kit/work.js).
// Announces itself once on load so the page knows the worker is awake before transferring any buffers,
// then answers each message twice under its number n: at once (first), and with the result (last).

const mods = new Map();

postMessage({ ready: true });

onmessage = async ({ data: m }) => {
  try {
    postMessage({ n: m.n, first: true });
    let mod = mods.get(m.mod);
    if (!mod) { mod = await import(m.mod); mods.set(m.mod, mod); }
    const out = await mod[m.fn](...m.args);
    if (out && Array.isArray(out.transfer)) postMessage({ n: m.n, last: out.value }, out.transfer);
    else postMessage({ n: m.n, last: out });
  } catch (err) {
    postMessage({ n: m.n, fault: String(err && err.message || err) });
  }
};
