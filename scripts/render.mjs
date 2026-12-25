// Usage: node render.mjs [D01-name ...]     (no names: every design in rounds/)
// Renders each screen from project.json to PNG, makes sheet.png, and reports flaws a script can see.
// Needs only Node 18+ and Chrome or Edge. The browser runs with a temporary profile and without network access.
import fs from 'fs'; import os from 'os'; import path from 'path'; import {spawn} from 'child_process'; import {fileURLToPath, pathToFileURL} from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'project.json'), 'utf8')); const minText = cfg.min_text ?? 14;
const env = process.env, chrome = [env.CHROME_PATH,
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(p => [p + '/Google/Chrome/Application/chrome.exe', p + '/Microsoft/Edge/Application/msedge.exe']),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && fs.existsSync(p));
if (!chrome) { console.error('No Chrome or Edge found. Set CHROME_PATH.'); process.exit(1); }

// Talks to the browser over a private pipe (Chrome DevTools Protocol: JSON messages that end in a zero byte).
async function launch() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'anti-slop-')), waiting = new Map(), listeners = new Map(); let id = 0, rest = Buffer.alloc(0), gone = null;
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--disable-extensions',
    '--disable-sync', '--disable-background-networking', '--disable-component-update', '--host-resolver-rules=MAP * ~NOTFOUND', '--allow-file-access-from-files', 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']});
  const exited = new Promise(r => { const end = why => { gone ??= new Error('browser stopped: ' + why); for (const w of waiting.values()) w.reject(gone); waiting.clear(); r() }; proc.on('exit', c => end('exit code ' + c)); proc.on('error', e => end(e.message)) });
  proc.stdio[3].on('error', () => {}); proc.stdio[4].on('error', () => {});
  proc.stdio[4].on('data', d => {
    rest = Buffer.concat([rest, d]);
    for (let i; (i = rest.indexOf(0)) >= 0;) {
      const m = JSON.parse(rest.subarray(0, i).toString('utf8')); rest = rest.subarray(i + 1);
      if (!m.id) { listeners.get(m.sessionId)?.(m.method, m.params); continue }
      const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w?.reject(new Error(`${w.method}: ${m.error.message}`)); else w?.resolve(m.result);
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (gone) return reject(gone);
    const n = ++id, timer = setTimeout(() => { waiting.delete(n); reject(new Error(method + ' took longer than 30 seconds')) }, 30000), done = f => x => { clearTimeout(timer); f(x) };
    waiting.set(n, {method, resolve: done(resolve), reject: done(reject)}); proc.stdio[3].write(JSON.stringify({id: n, method, params, sessionId}) + '\0');
  });
  async function open(file, width, height, scale, note = () => {}) {
    const {targetId} = await send('Target.createTarget', {url: 'about:blank'}), {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true}), call = (m, p) => send(m, p, sessionId);
    const urls = new Map(); let loaded; const load = new Promise(r => loaded = r);
    listeners.set(sessionId, (m, p) => {
      if (m === 'Page.loadEventFired') loaded();
      if (m === 'Network.requestWillBeSent') { urls.set(p.requestId, p.request.url); if (/^https?:/.test(p.request.url)) note('remote file (blocked): ' + p.request.url) }
      if (m === 'Network.loadingFailed' && !/^https?:/.test(urls.get(p.requestId))) note('failed: ' + urls.get(p.requestId));
      if (m === 'Runtime.exceptionThrown') note('script error: ' + (p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).split('\n')[0]);
    });
    await Promise.all([call('Page.enable'), call('Network.enable'), call('Runtime.enable'), call('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: scale, mobile: false})]);
    const nav = await call('Page.navigate', {url: pathToFileURL(file).href}); if (nav.errorText) throw new Error(`${file}: ${nav.errorText}`);
    let timer; await Promise.race([load, exited.then(() => { throw gone }), new Promise((_, no) => timer = setTimeout(() => no(new Error(file + ' did not load within 20 seconds')), 20000))]).finally(() => clearTimeout(timer));
    const run = async (f, ...args) => { const r = await call('Runtime.evaluate', {expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value };
    await run(() => document.fonts.ready.then(() => new Promise(r => setTimeout(r, 200))));
    const shoot = async (png, whole) => {
      const size = whole ? (await call('Page.getLayoutMetrics')).cssContentSize : {width, height};
      const {data} = await call('Page.captureScreenshot', {format: 'png', captureBeyondViewport: whole, clip: {x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1}}); fs.writeFileSync(png, Buffer.from(data, 'base64'));
    };
    return {run, shoot, close: async () => { listeners.delete(sessionId); await send('Target.closeTarget', {targetId}) }};
  }
  const close = async () => {
    send('Browser.close').catch(() => {}); const t = setTimeout(() => proc.kill(), 5000); await exited; clearTimeout(t);
    try { fs.rmSync(profile, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}) } catch {}
  };
  return {open, close, profile};
}

function inspect(minText, W, H) {
  const out = [], e = document.documentElement;
  if (e.scrollWidth > W + 1) out.push(`too wide: ${e.scrollWidth} of ${W}`);
  if (H && e.scrollHeight > H + 1) out.push(`too tall: ${e.scrollHeight} of ${H}`);
  for (const f of document.fonts) if (f.status === 'error') out.push('font failed: ' + f.family);
  const rgb = c => { const m = c.match(/^rgba?\(([^)]+)\)/); return m && m[1].split(/[\s,\/]+/).map(Number) };
  const lum = c => { const v = c.slice(0, 3).map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
  while (t = w.nextNode()) {
    const s = t.textContent.trim().slice(0, 32), el = t.parentElement, cs = getComputedStyle(el);
    if (!s || cs.visibility === 'hidden' || ['STYLE', 'SCRIPT', 'TITLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    const g = document.createRange(); g.selectNodeContents(t); const r = g.getBoundingClientRect(); if (r.width < 2) continue;
    if (r.left < -1 || r.right > W + 1 || r.top + scrollY < -1 || (H && r.bottom > H + 1)) out.push(`text off canvas: "${s}"`);
    if (parseFloat(cs.fontSize) < minText) out.push(`small text ${cs.fontSize}: "${s}"`);
    if (el.namespaceURI.includes('svg')) continue;
    let x = el, bg = null; for (; x; x = x.parentElement) { const c = getComputedStyle(x), b = rgb(c.backgroundColor); if (c.backgroundImage !== 'none') { bg = null; break } if (b && (b[3] ?? 1) > .99) { bg = b; break } }
    if (!x) bg = [255, 255, 255]; const fg = rgb(cs.color); if (!bg || !fg || (fg[3] ?? 1) < .99) continue;
    const a = lum(fg), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), big = parseFloat(cs.fontSize) >= 24;
    if (k < (big ? 3 : 4.5)) out.push(`contrast ${k.toFixed(1)}: "${s}"`);
  }
  return [...new Set(out)];
}
// One browser per design: several tabs in one headless browser can stall each other's screenshots.
async function design(name) {
  const dir = path.join(root, 'rounds', name), b = await launch(); let bad = false;
  try {
    for (const s of cfg.screens) {
      const f = path.join(dir, s.id + '.html'), png = path.join(dir, s.id + '.png');
      if (!fs.existsSync(f)) { const has = fs.existsSync(png); if (!has) bad = true; console.log(name, s.id, has ? 'png supplied, not checked' : 'MISSING'); continue }
      const H = s.height === 'auto' ? 0 : s.height, notes = [], p = await b.open(f, s.width, H || 900, s.scale ?? 2, n => notes.push(n));
      notes.push(...await p.run(inspect, minText, s.width, H)); if (notes.length) bad = true;
      console.log(name, s.id, notes.length ? '\n  - ' + notes.join('\n  - ') : 'ok');
      await p.shoot(png, !H); await p.close();
    }
    const im = cfg.screens.map(s => path.join(dir, s.id + '.png')).filter(p => fs.existsSync(p)).map(p => `<img src="${pathToFileURL(p).href}">`);
    if (im.length) {
      const w = Math.min(...cfg.screens.map(s => s.width)) > 700 ? 900 : 560, f = path.join(b.profile, 'sheet.html');
      fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#8b8b8b;display:flex;align-items:flex-start;gap:28px;padding:28px"><style>img{width:${w}px;display:block}</style>${im.join('')}</body>`);
      const p = await b.open(f, im.length * (w + 28) + 28, 600, 1); await p.shoot(path.join(dir, 'sheet.png'), true); await p.close();
    }
  } catch (e) { bad = true; console.log(name, 'ERROR', e.message) } finally { await b.close() }
  return bad;
}
const args = process.argv.slice(2), queue = args.length ? args : fs.readdirSync(path.join(root, 'rounds')).filter(n => !/^[_.]/.test(n)); let bad = false;
await Promise.all([1, 2, 3].map(async () => { while (queue.length) bad = await design(queue.shift()) || bad }));
console.log(bad ? 'Done, with points to look at.' : 'Done, all ok.');
