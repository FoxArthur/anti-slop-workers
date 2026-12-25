"""Usage: python build-viewer.py
Recalculates every verdict, then builds approved-designs.html from the designs in rounds/ that pass."""
import base64, html, json, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
load = lambda p: json.loads(p.read_text(encoding='utf-8-sig'))
C = load(R / 'project.json'); LIMIT = C.get('limit', 30); E = lambda s: html.escape(str(s)); groups = {}; n = 0; problems = 0
for d in sorted(p for p in (R / 'rounds').iterdir() if p.is_dir() and p.name[0] not in '_.'):
    if not (d / 'verdict.json').exists(): print(f'{d.name}: not judged yet'); continue
    v = load(d / 'verdict.json'); s = v.get('scores', [])
    if len(s) != 10 or any(type(x) is not int or not 0 <= x <= 10 for x in s): print(f'{d.name}: PROBLEM, scores must be ten whole numbers from 0 to 10'); problems += 1; continue
    total = max(sum(s), v.get('floor') or 0, 35 if max(s) >= 8 else 0); ok = total <= LIMIT and v.get('fit', True)
    print(f'{d.name}: {total}', 'pass' if ok else 'SCRAP' + ('' if v.get('fit', True) else ' (does not fit the request)'), f'({len(v["must_fix"])} must fix)' if v.get('must_fix') else '')
    missing = [x['id'] for x in C['screens'] if not (d / f'{x["id"]}.png').exists()]
    if missing: print(f'{d.name}: PROBLEM, no picture of', ', '.join(missing)); problems += 1; continue
    if ok:
        i = load(d / 'design.json') if (d / 'design.json').exists() else {}
        groups.setdefault(i.get('group', 'Approved'), []).append((d, i.get('name', d.name), i.get('text', ''), total)); n += 1
nav = body = ''
for g, ds in groups.items():
    nav += f'<b>{E(g)}</b>'; body += f'<h2>{E(g)}</h2>'
    for d, name, text, total in ds:
        nav += f'<a href="#{E(d.name)}">{E(name)}<span>{total}</span></a>'
        pics = ''.join(f'<figure><button aria-label="Enlarge {E(name)}, {E(s.get("label", s["id"]))}"><img src="data:image/png;base64,{base64.b64encode((d / (s["id"] + ".png")).read_bytes()).decode()}" alt="{E(name)}: {E(s.get("label", s["id"]))}"></button><figcaption>{E(s.get("label", s["id"]))}</figcaption></figure>' for s in C['screens'])
        body += f'<section id="{E(d.name)}"><h3>{E(name)}</h3><p>{E(text)}</p><p class="s">Slop score <strong>{total}</strong> of 100, lower is better. Folder {E(d.name)}</p><div class="p">{pics}</div></section>'
wide = min(s['width'] for s in C['screens']) > 700; cols = min(len(C['screens']), 2 if wide else 4)
css = '''*{box-sizing:border-box}html{scroll-padding-top:16px}body{margin:0;background:#e3e5e6;color:#1d2224;font:17px/1.5 "Segoe UI",system-ui,sans-serif;display:grid;grid-template-columns:230px minmax(0,1fr)}nav{position:sticky;top:0;height:100vh;overflow:auto;padding:28px 20px;background:#d5d8da}nav b{display:block;margin:20px 0 6px;font-weight:600}nav a{display:flex;justify-content:space-between;color:inherit;text-decoration:none;padding:9px 8px;margin:0 -8px;border-radius:4px}nav a:hover,nav a:focus-visible{background:#c3c8cb}main{padding:28px 40px 80px;max-width:1300px}h1{font-size:19px;font-weight:600;margin:0;line-height:1.3}h2{font-size:30px;font-weight:600;margin:8px 0 32px}section+h2{margin-top:96px}section{margin-bottom:72px}h3{font-size:23px;margin:0;font-weight:600}section p{margin:4px 0;max-width:65ch}.s,figcaption{color:#4b5356}.p{display:grid;grid-template-columns:repeat(COLS,minmax(0,1fr));gap:24px;margin-top:18px;align-items:start}figure{margin:0}figure button{display:block;border:0;padding:0;background:none;width:100%;cursor:zoom-in}img{width:100%;display:block}figcaption{margin-top:8px}dialog{border:0;padding:0;background:none;max-width:none;max-height:96vh;overflow:auto}dialog::backdrop{background:#1d2224ee}dialog img{width:auto;max-width:96vw;cursor:zoom-out}dialog img.fit{max-height:96vh}@media(max-width:800px){body{display:block}nav{position:static;height:auto}main{padding:24px 16px}.p{grid-template-columns:repeat(COLS,78vw);overflow-x:auto}}'''.replace('COLS', str(cols))
js = 'const d=document.querySelector("dialog"),i=d.firstChild;document.querySelectorAll("figure button").forEach(b=>b.onclick=()=>{const e=b.firstChild;i.src=e.src;i.alt=e.alt;i.className=e.naturalHeight>e.naturalWidth*3?"":"fit";d.showModal()});d.onclick=()=>d.close()'
out = R / 'approved-designs.html'
out.write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{E(C["title"])}: approved designs</title><style>{css}</style><nav><h1>{E(C["title"])}</h1>{nav}</nav><main>{body or "<p>No approved designs yet.</p>"}</main><dialog><img alt=""></dialog><script>{js}</script></html>', encoding='utf-8')
print(f'{n} of {C.get("target", 5)} approved. {out}'); sys.exit(1 if problems else 0)
