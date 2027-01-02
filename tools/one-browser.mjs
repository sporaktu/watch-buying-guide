// One check's browser on the graphics card at a time, and none left behind. Used by watch3d-browser.mjs; not run by itself.
//
//   const free = await takeCard(words);        // waits until no other check has a browser open; free() lets the next one in
//   const browser = guarded(child, profile);   // child: a browser started with detached: true, so that it leads a group of its own
//   browser.end();                             // ends the whole group, waits until it is gone and removes the profile
//
// A browser is ended and its profile removed however its check ends: when it returns or throws, on SIGTERM, SIGINT and SIGHUP (the time limit
// of `timeout` sends the first), on process.exit, and when it is killed outright (SIGKILL), which a process cannot see coming: a shell of its
// own waits for that and does it then.
//
// Settings from the environment:
//   WATCH3D_WAIT  seconds to wait for another check's browser to close (default 600; 0 refuses at once).
//   WATCH3D_CARD  another name than watch3d-check for the turn and the profiles, for tools/one-browser-check.mjs.
//
// The turn is an abstract socket, which Linux takes back from a process that dies in whatever way. Elsewhere there is no turn to wait for.
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';

export const CARD = process.env.WATCH3D_CARD || 'watch3d-check';
const LINUX = process.platform === 'linux', SOCKET = `\0${CARD}-${process.getuid?.() ?? ''}`;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), halt = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const read = (file) => { try { return readFileSync(file, 'utf8'); } catch { return ''; } };      // a process may end while it is looked at
const pids = () => { try { return readdirSync('/proc').filter((n) => /^\d+$/.test(n)); } catch { return []; } };
/** [state, parent, group] of a process; its name, which comes before them, may hold spaces and brackets. */
const stat = (pid) => read(`/proc/${pid}/stat`).replace(/^.*\) /s, '').split(' ').slice(0, 3);

/** Browsers of other checks, among them those of an older copy of these tools, which takes no turn: [{ pid, left }], left: whether its check is gone. */
function others() {
  return pids().flatMap((pid) => {
    const line = read(`/proc/${pid}/cmdline`).split('\0');
    if (!line.some((a) => a.startsWith('--user-data-dir=') && path.basename(a).startsWith(`${CARD}-`)) || line.some((a) => a.startsWith('--type='))) return [];
    const [state, parent] = stat(pid);
    return !state || state === 'Z' ? [] : [{ pid, left: !/node/.test(read(`/proc/${parent}/comm`) + read(`/proc/${parent}/cmdline`)) }];
  });
}

/** The turn, or null when another process has it. */
const turn = (words) => new Promise((resolve, reject) => {
  const server = net.createServer((c) => { c.on('error', () => {}); c.end(words); });
  server.on('error', (e) => (e.code === 'EADDRINUSE' ? resolve(null) : reject(e)));
  server.listen(SOCKET, () => { server.unref(); resolve(server); });
});
/** What the one that has the turn says of itself. */
const holder = () => new Promise((resolve) => {
  let text = ''; const c = net.connect(SOCKET), done = () => { c.destroy(); resolve(text); };
  c.setTimeout(1000, done); c.on('data', (d) => { text += d; }); c.on('end', done); c.on('error', done);
});

let mine = null, open = 0;      // a tool may open a second page while its first is open: both are of one check
/** Waits for the card. words: what this check is, told to those that wait for it. Returns the function that gives the card back. */
export async function takeCard(words) {
  if (!LINUX) return () => {};
  const raw = process.env.WATCH3D_WAIT, limit = raw === undefined || raw === '' ? 600 : Number(raw), start = Date.now(); let told = 0, lone = 0;
  if (!(limit >= 0)) throw new Error(`WATCH3D_WAIT must be a number of seconds, not "${raw}"`);
  while (!mine) {
    const server = await turn(`${words} (process ${process.pid})`), strays = server ? others() : [];
    if (server && !strays.length) { mine = server; break; }
    server?.close();
    const who = strays.length ? strays.map((s) => `process ${s.pid}`).join(', ') : await holder() || 'another check', waited = (Date.now() - start) / 1000;
    lone = strays.length && strays.every((s) => s.left) ? lone || Date.now() : 0;      // just after a check was killed its guard is still at work
    if (lone && Date.now() - lone > 4000) throw new Error(`a browser of a check that has ended is still on the graphics card: ${who}. Stop it first (kill ${strays.map((s) => s.pid).join(' ')}).`);
    if (waited >= limit) throw new Error(`another check's browser is on the graphics card: ${who}. Gave up after ${Math.round(waited)} seconds (WATCH3D_WAIT).`);
    if (waited >= told) { console.error(`waiting for the graphics card: ${who}`); told = waited + 60; }
    await pause(Math.min(500, Math.max(50, (limit - waited) * 1000)));
  }
  open++; let back = false;
  return () => { if (back) return; back = true; if (!--open) { mine.close(); mine = null; } };
}

// Reads a line from the check. None comes when the check was killed: then this ends the group and removes the profile.
const GUARD = 'read -r word; [ "$word" = done ] && exit 0; kill -9 -- "-$1" 2>/dev/null; n=0; while kill -0 -- "-$1" 2>/dev/null && [ $n -lt 50 ]; do sleep .1; n=$((n+1)); done; rm -rf -- "$2"';
const SIGNALS = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };

export function guarded(child, profile) {
  const group = child.pid, guard = group && spawn('/bin/sh', ['-c', GUARD, 'sh', String(group), profile], { detached: true, stdio: ['pipe', 'ignore', 'ignore'], cwd: '/' });
  if (guard) { guard.on('error', () => {}); guard.stdin.on('error', () => {}); guard.unref(); guard.stdin.unref?.(); }
  let ended = false;
  const kill = () => { if (group) try { process.kill(-group, 'SIGKILL'); } catch { /* already gone */ } };
  const left = () => group && LINUX && pids().some((pid) => { const [state, , g] = stat(pid); return g === String(group) && state !== 'Z'; });
  const end = () => {
    if (ended) return; ended = true; kill();
    for (let i = 0; i < 60 && left(); i++) halt(50);      // nothing may write to the profile while it is removed
    if (group && !LINUX) halt(300);
    let clean = true; try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch (e) { clean = false; console.error(`${profile} could not be removed: ${e.message}`); }
    process.off('exit', end); for (const s of Object.keys(SIGNALS)) process.off(s, stop);
    if (guard && clean) try { guard.stdin.end('done\n'); } catch { /* it ends by itself */ }
  };
  const stop = (signal) => { console.error(`stopped by ${signal}`); process.exit(128 + SIGNALS[signal]); };      // end() runs on exit
  process.on('exit', end); for (const s of Object.keys(SIGNALS)) process.on(s, stop);
  return { kill, end };
}
