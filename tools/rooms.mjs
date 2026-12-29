// npm run rooms [-- ids...] [--preview] [--missing] [--size=768] [--samples=24]: makes the look-around pictures shown in the room cards. Rerun for a room after its furniture moves.
// Uses the Chrome or Edge on this computer, in a separate temporary profile.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const args = process.argv.slice(2), preview = args.includes('--preview'), size = +(args.find((a) => a.startsWith('--size='))?.slice(7) ?? 768), samples = +(args.find((a) => a.startsWith('--samples='))?.slice(10) ?? 24), only = args.filter((a) => !a.startsWith('--')), out = preview ? join(tmpdir(), 'rooms-preview') : 'public/assets/rooms';
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync); if (!exe) throw new Error('Chrome or Edge is needed.');
const server = await createServer({ cacheDir: 'node_modules/.vite-rooms', logLevel: 'error', server: { port: 5195, strictPort: true, hmr: false, watch: null }, plugins: [{ name: 'save', configureServer(s) { s.middlewares.use('/save', (q, a) => { const m = /^\/([\w-]+)\/([\w-]+\.webp)$/.exec(q.url), parts = []; q.on('data', (d) => parts.push(d)).on('end', () => { if (m) { mkdirSync(join(out, m[1]), { recursive: true }); writeFileSync(join(out, m[1], m[2]), Buffer.concat(parts)); } a.end(); }); }); } }] });
await server.listen();
const profile = mkdtempSync(join(tmpdir(), 'rooms-')), chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--window-size=900,900', '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=d3d11', '--no-first-run', '--disable-background-timer-throttling', 'http://localhost:5195/tools/rooms.html'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let code = 0;
try {
  let page; for (let i = 0; i < 60 && !page; i++) { await wait(500); page = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).then((l) => l.find((t) => t.url.includes('rooms.html'))).catch(() => null); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map(); let n = 0; await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); } else if (m.method === 'Runtime.consoleAPICalled') { const s = m.params.args[0]?.value; if (m.params.type === 'error' || args.includes('--verbose') && String(s).startsWith('[rooms]')) console.log(String(s ?? m.params.args[0]?.description).slice(0, 300)); } else if (m.method === 'Runtime.exceptionThrown') console.log('page error', m.params.exceptionDetails.exception?.description?.slice(0, 300)); };
  const send = (method, params) => new Promise((r) => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), run = async (expression) => { const { result } = await Promise.race([send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }), wait(420000).then(() => { throw new Error('No answer for 7 minutes; stopped.'); })]); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text); return result.result.value; };
  await send('Runtime.enable'); for (let i = 0; !(await run('!!window.rooms?.ready()')); i++) { if (i > 80) throw new Error('The viewer did not start.'); await wait(500); }
  const ids = only.length ? only : await run('rooms.ids'); mkdirSync(out, { recursive: true });
  for (const id of ids) { const t = Date.now(); if (args.includes('--missing') && existsSync(join(out, id, 'down.webp'))) continue; if (preview) writeFileSync(join(out, `${id}.jpg`), Buffer.from((await run(`rooms.preview('${id}')`)).split(',')[1], 'base64')); else { const e = await run(`rooms.make('${id}',${size},${samples})`); console.log(id, 'exposure', e.toFixed(2), `${((Date.now() - t) / 1000).toFixed(0)}s`); } }
  if (preview) console.log('Previews in', out);
} catch (e) { console.error(e.message); code = 1; } finally { spawn('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); await wait(1200); server.close(); await wait(800); try { rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); }
