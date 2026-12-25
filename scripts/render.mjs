// Usage: node render.mjs [D01-name ...]     (no names: every design in rounds/)
// Renders each screen from project.json to PNG, makes sheet.png, and reports flaws a script can see.
import fs from 'fs'; import path from 'path'; import {fileURLToPath, pathToFileURL} from 'url';
import puppeteer from 'puppeteer-core';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'project.json'), 'utf8')); const minText = cfg.min_text ?? 14;
const env = process.env, chrome = [env.CHROME_PATH,
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(p => [p + '/Google/Chrome/Application/chrome.exe', p + '/Microsoft/Edge/Application/msedge.exe']),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && fs.existsSync(p));
if (!chrome) { console.error('No Chrome or Edge found. Set CHROME_PATH.'); process.exit(1); }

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
  const dir = path.join(root, 'rounds', name), b = await puppeteer.launch({executablePath: chrome, headless: true, args: ['--allow-file-access-from-files']}); let bad = false;
  try {
    for (const s of cfg.screens) {
      const f = path.join(dir, s.id + '.html'), png = path.join(dir, s.id + '.png');
      if (!fs.existsSync(f)) { const has = fs.existsSync(png); if (!has) bad = true; console.log(name, s.id, has ? 'png supplied, not checked' : 'MISSING'); continue }
      const p = await b.newPage(), H = s.height === 'auto' ? 0 : s.height, notes = [];
      await p.setViewport({width: s.width, height: H || 900, deviceScaleFactor: s.scale ?? 2});
      p.on('request', r => { if (/^https?:/.test(r.url())) notes.push('remote file: ' + r.url()) }); p.on('requestfailed', r => notes.push('failed: ' + r.url())); p.on('pageerror', e => notes.push('script error: ' + e.message));
      await p.goto(pathToFileURL(f).href, {waitUntil: 'load', timeout: 20000}); await p.evaluate(() => document.fonts.ready.then(() => new Promise(r => setTimeout(r, 200))));
      notes.push(...await p.evaluate(inspect, minText, s.width, H)); if (notes.length) bad = true;
      console.log(name, s.id, notes.length ? '\n  - ' + notes.join('\n  - ') : 'ok');
      await p.screenshot({path: png, fullPage: !H}); await p.close();
    }
    const im = cfg.screens.filter(s => fs.existsSync(path.join(dir, s.id + '.png'))).map(s => `<img src="data:image/png;base64,${fs.readFileSync(path.join(dir, s.id + '.png')).toString('base64')}">`);
    if (im.length) {
      const p = await b.newPage(), w = Math.min(...cfg.screens.map(s => s.width)) > 700 ? 900 : 560; await p.setViewport({width: im.length * (w + 28) + 28, height: 600});
      await p.setContent(`<body style="margin:0;background:#8b8b8b;display:flex;align-items:flex-start;gap:28px;padding:28px"><style>img{width:${w}px;display:block}</style>${im.join('')}</body>`); await p.screenshot({path: path.join(dir, 'sheet.png'), fullPage: true});
    }
  } catch (e) { bad = true; console.log(name, 'ERROR', e.message) } finally { await b.close() }
  return bad;
}
const args = process.argv.slice(2), queue = args.length ? args : fs.readdirSync(path.join(root, 'rounds')).filter(n => !/^[_.]/.test(n)); let bad = false;
await Promise.all([1, 2, 3].map(async () => { while (queue.length) bad = await design(queue.shift()) || bad }));
console.log(bad ? 'Done, with points to look at.' : 'Done, all ok.');
