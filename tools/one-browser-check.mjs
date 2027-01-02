// Whether a check's browser is ended and its profile removed however the check ends, and whether only one at a time has the graphics card
// (one-browser.mjs, through withPage of watch3d-browser.mjs). Plain node with a stand-in for the browser: nothing is drawn and no card is used.
//
//   node tools/one-browser-check.mjs            exit 0 good, 1 something stays behind or two run at once
//
// The stand-in answers the DevTools protocol, writes to its profile all the time, has a process of its own beside it as Chromium has, and takes
// no notice of SIGTERM; in one case it does not close when it is asked to either, and its second process outlives it.
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), LIB = path.resolve(process.argv[2] || path.join(HERE, 'watch3d-browser.mjs'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
if (process.platform !== 'linux') { console.log('one-browser: only Linux has the turn and the process list this looks at; nothing was checked'); process.exit(0); }

const BROWSER = `#!${process.execPath}
const fs = require('fs'), http = require('http'), crypto = require('crypto'), { spawn } = require('child_process');
const profile = process.argv.find((a) => a.startsWith('--user-data-dir=')).slice(16);
if (process.argv.includes('--type=gpu')) { process.on('SIGTERM', () => {}); const first = process.ppid; setInterval(() => { if (!process.env.STUBBORN && process.ppid !== first) process.exit(); try { fs.mkdirSync(profile + '/cache', { recursive: true }); fs.writeFileSync(profile + '/cache/' + Math.random(), 'x'); } catch {} }, 5); return; }
process.on('SIGTERM', () => {});
spawn(process.execPath, [__filename, '--user-data-dir=' + profile, '--type=gpu'], { stdio: 'ignore' });
const frame = (text) => { const b = Buffer.from(text), n = b.length; return Buffer.concat([n < 126 ? Buffer.from([129, n]) : Buffer.from([129, 126, n >> 8, n & 255]), b]); };
const server = http.createServer();
server.on('upgrade', (q, s) => {
  s.write('HTTP/1.1 101 Switching Protocols\\r\\nUpgrade: websocket\\r\\nConnection: Upgrade\\r\\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\\r\\n\\r\\n');
  let have = Buffer.alloc(0); s.on('error', () => {});
  s.on('data', (d) => {
    have = Buffer.concat([have, d]);
    while (have.length > 1) {
      let n = have[1] & 127, at = 2; if (n === 126) { if (have.length < 4) return; n = have.readUInt16BE(2); at = 4; } if (have.length < at + 4 + n) return;
      const key = have.subarray(at, at + 4), text = Buffer.from(have.subarray(at + 4, at + 4 + n)).map((b, i) => b ^ key[i % 4]), op = have[0] & 15; have = have.subarray(at + 4 + n); if (op !== 1) continue;
      const m = JSON.parse(text); if (m.method === 'Browser.close') { if (!process.env.STUBBORN) process.exit(0); } else s.write(frame(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: m.method === 'Runtime.evaluate' ? { result: { value: 7 } } : { targetId: 't', sessionId: 's' } })));
    }
  });
});
server.listen(0, '127.0.0.1', () => process.stderr.write('DevTools listening on ws://127.0.0.1:' + server.address().port + '/x\\n'));
`;
// A check: opens a page, writes its marks, then does as it is told.
const CHECK = `const [lib, how, name, log] = process.argv.slice(2); const { appendFileSync } = await import('node:fs'); const { pathToFileURL } = await import('node:url');
const { withPage, run, sleep } = await import(pathToFileURL(lib).href); const say = (w) => appendFileSync(log, name + ' ' + w + '\\n');
await run(async () => withPage({ width: 10, height: 10 }, async (page) => {
  if (await page.evaluate('7') !== 7) throw new Error('the stand-in does not answer'); say('open');
  if (how === 'throws') throw new Error('as told');
  if (how === 'exits') process.exit(3);
  if (how === 'uncaught') { setTimeout(() => { throw new Error('as told'); }, 10); await sleep(60000); }
  if (how === 'two pages') await withPage({ width: 10, height: 10 }, async () => say('second page'));
  await sleep(how === 'waits' ? 60000 : 300); say('closing'); return 0;
}));
`;

const tmp = mkdtempSync(path.join(os.tmpdir(), 'one-browser-')), card = `one-browser-${process.pid}`, browser = path.join(tmp, 'browser.cjs'), check = path.join(tmp, 'check.mjs'), log = path.join(tmp, 'log'), profiles = path.join(tmp, 'p');
writeFileSync(browser, BROWSER); chmodSync(browser, 0o755); writeFileSync(check, CHECK); mkdirSync(profiles);
const env = { ...process.env, CHROME: browser, WATCH3D_CARD: card, WATCH3D_RENDERER: 'gpu', WATCH3D_FLAGS: '', WATCH3D_WAIT: '', TMPDIR: profiles };
const lines = () => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : []);
/** Starts a check; words: a command it is run under. */
const start = (how, name = how, more = {}, words = []) => {
  const [cmd, ...args] = [...words, process.execPath, check, LIB, how, name, log], child = spawn(cmd, args, { env: { ...env, ...more }, stdio: ['ignore', 'ignore', 'pipe'] });
  const it = { child, text: '', code: undefined }; child.stderr.on('data', (d) => { it.text += d; }); it.end = new Promise((resolve) => child.on('exit', (code, signal) => { it.code = code ?? signal; resolve(it.code); })); return it;
};
const until = async (fn, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await sleep(20); } return fn(); };
/** What is left: browsers' processes that are not over, and profiles. */
const left = () => [...readdirSync('/proc').filter((n) => /^\d+$/.test(n)).filter((n) => { try { return readFileSync(`/proc/${n}/cmdline`, 'utf8').includes(browser) && !/^\d+ \(.*\) Z/s.test(readFileSync(`/proc/${n}/stat`, 'utf8')); } catch { return false; } }).map((n) => `process ${n}`), ...readdirSync(profiles)];

let bad = 0; const say = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const sweep = async () => { for (const l of left()) if (l.startsWith('process ')) try { process.kill(+l.slice(8), 'SIGKILL'); } catch { /* gone */ } await sleep(100); for (const p of readdirSync(profiles)) rmSync(path.join(profiles, p), { recursive: true, force: true, maxRetries: 5 }); writeFileSync(log, ''); };
try {
  for (const [how, code] of [['good', 0], ['deaf', 0], ['throws', 1], ['exits', 3], ['uncaught', 1], ['two pages', 0]]) {
    const it = start(how, how, how === 'deaf' ? { STUBBORN: '1' } : {}); await it.end; const l = left();
    say(it.code === code && !l.length && lines().includes(`${how} open`), `a check that ${{ good: 'is good', deaf: 'has a browser that will not close', throws: 'throws', exits: 'leaves by process.exit', uncaught: 'fails outside its own course', 'two pages': 'opens a second page beside its first' }[how]} leaves nothing (exit ${it.code}${l.length ? '; left: ' + l.join(', ') : ''})`); await sweep();
  }
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGKILL']) {
    const it = start('waits'); await until(() => lines().includes('waits open')); const had = left().length; it.child.kill(signal); await it.end;
    if (signal === 'SIGKILL') await until(() => !left().length, 6000); const l = left();
    say(had >= 3 && !l.length, `stopped by ${signal} it leaves nothing${l.length ? ' (left: ' + l.join(', ') + ')' : ''}`); await sweep();
  }
  { const it = start('waits', 'waits', {}, ['timeout', '-k', '5', '2']); await it.end; await sleep(100); const l = left(); say(it.code === 124 && lines().includes('waits open') && !l.length, `stopped by the time limit of watch3d-render it leaves nothing (exit ${it.code}${l.length ? '; left: ' + l.join(', ') : ''})`); await sweep(); }
  { const a = start('good', 'a'); await until(() => lines().includes('a open')); const b = start('good', 'b'), c = start('good', 'c'); await Promise.all([a.end, b.end, c.end]); const l = lines(), order = l.map((x) => x.split(' ')[0]).join('');
    say(l.length === 6 && /^(aa)(bbcc|ccbb)$/.test(order) && !a.code && !b.code && !c.code, `three at once run one after another (${order})`); say(/waiting for the graphics card: check.mjs \(process \d+\)/.test(b.text), `the one that waits says for whom (${b.text.trim().split('\n')[0]})`); await sweep(); }
  { const a = start('waits', 'a'); await until(() => lines().includes('a open')); const b = start('good', 'b', { WATCH3D_WAIT: '0' }); await b.end; say(b.code === 1 && /another check's browser is on the graphics card: check\.mjs/.test(b.text) && !lines().includes('b open'), 'with WATCH3D_WAIT=0 the second is refused at once');
    const c = start('good', 'c'); await until(() => /waiting/.test(c.text)); a.child.kill('SIGKILL'); await c.end; say(c.code === 0 && lines().includes('c open'), 'when the first is killed the second has its turn'); await sweep(); }
  { const a = start('waits', 'a'); await until(() => lines().includes('a open')); const b = start('good', 'b', { WATCH3D_RENDERER: 'software' }); await b.end; say(b.code === 0, 'one that draws without the card does not wait'); a.child.kill(); await a.end; await sweep(); }
  { // watch3d-shot.mjs starts a browser of its own: the stand-in never tells it its port, so it waits there until it is stopped
    const json = path.join(tmp, 'shot.json'), shot = (more = {}) => { const child = spawn(process.execPath, [path.join(path.dirname(LIB), 'watch3d-shot.mjs'), path.join(tmp, 'shot.png'), json, 'http://127.0.0.1/', '60', 'http://127.0.0.1/', browser, '--enable-gpu'], { env: { ...env, ...more }, stdio: 'ignore' }); return { child, end: new Promise((resolve) => child.on('exit', (code, signal) => resolve(code ?? signal))) }; };
    const told = () => { try { return JSON.parse(readFileSync(json, 'utf8')).problem; } catch { return ''; } };
    for (const signal of ['SIGTERM', 'SIGKILL']) {
      rmSync(json, { force: true }); const it = shot(); await until(() => left().length >= 3); const had = left().length; it.child.kill(signal); await it.end; if (signal === 'SIGKILL') await until(() => !left().length, 6000); const l = left();
      say(had >= 3 && !l.length && (signal === 'SIGKILL' || told() === 'stopped by SIGTERM'), `watch3d-shot.mjs stopped by ${signal} leaves nothing${l.length ? ' (left: ' + l.join(', ') + ')' : ''}`); await sweep();
    }
    const a = start('waits', 'a'); await until(() => lines().includes('a open')); const code = await shot({ WATCH3D_WAIT: '0' }).end; say(code === 1 && /another check's browser is on the graphics card: check\.mjs/.test(told()), 'watch3d-shot.mjs takes its turn too'); a.child.kill('SIGKILL'); await a.end; await until(() => !left().length, 6000); await sweep();
  }
  { // a browser of an older copy of the tools, whose check is gone
    const old = spawn('/bin/sh', ['-c', `"${browser}" "--user-data-dir=${path.join(profiles, `${card}-old`)}" 2>/dev/null & sleep .3`], { stdio: 'ignore' }); await new Promise((r) => old.on('exit', r));
    const b = start('good', 'b'); await b.end; say(b.code === 1 && /a check that has ended is still on the graphics card: process \d+/.test(b.text), `one left by an older copy is named, not drawn beside (${b.text.trim().split('\n').pop()})`); await sweep(); }
} finally { await sweep(); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); }
console.log(bad ? `one-browser check: ${bad} failed` : 'one-browser check: good'); process.exit(bad ? 1 : 0);
