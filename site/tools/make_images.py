#!/usr/bin/env python3
"""Regenerates the PNG icons and the social share image (needs: pip install playwright; a Chrome/Chromium).
Run from the site folder:  python3 tools/make_images.py
"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "public/assets/img"
FONTS = (ROOT / "public/assets/fonts").as_uri()
cfg = json.loads((ROOT / "site.config.json").read_text(encoding="utf-8"))
meta = json.loads((ROOT / "public/data/meta.json").read_text(encoding="utf-8"))

svg = lambda name: (IMG / name).read_text(encoding="utf-8")
OA = (ROOT / "tools/templates/logos/openai.svg").read_text(encoding="utf-8")
CL = (ROOT / "tools/templates/logos/claude.svg").read_text(encoding="utf-8")
OG = f"""<html><head><style>
@font-face{{font-family:F;src:url({FONTS}/fraunces-latin-opsz-normal.woff2);font-weight:100 900}}
@font-face{{font-family:F;src:url({FONTS}/fraunces-latin-opsz-italic.woff2);font-weight:100 900;font-style:italic}}
@font-face{{font-family:S;src:url({FONTS}/schibsted-grotesk-latin-wght-normal.woff2);font-weight:400 900}}
*{{box-sizing:border-box;margin:0}}
body{{width:1200px;height:630px;background:#f4f1ec;font-family:S;color:#1b1916;position:relative;overflow:hidden}}
.l{{position:absolute;left:72px;top:70px;width:640px}}
.by{{display:flex;align-items:center;gap:16px;margin-bottom:34px}}
.av{{width:64px;height:64px;border-radius:50%;background:#a8381f;color:#fff;display:grid;place-items:center;font:600 26px F}}
.by small{{display:block;font-size:15px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a8381f}}
.by b{{font:600 38px F}}
h1{{font:560 64px/1.04 F;letter-spacing:-.015em}}
h1 span{{display:block}} .a{{color:#0e8f70}} .c{{color:#c4623f}} .and{{font:italic 400 34px F;color:#6a645c;margin:4px 0}}
.sub{{position:absolute;left:72px;bottom:58px;font-size:27px;color:#6a645c}}
.k{{position:absolute;width:260px;height:290px;border-radius:30px;padding:26px;color:#fff;box-shadow:0 24px 50px -16px rgba(27,25,22,.45);overflow:hidden}}
.k svg{{width:96px;height:96px}}
.k b{{position:absolute;left:26px;bottom:48px;font:600 29px/1.1 F}} .k i{{position:absolute;left:26px;bottom:22px;font-style:normal;font-size:16px;letter-spacing:.12em;text-transform:uppercase;opacity:.85;font-weight:700}}
.k1{{right:330px;top:70px;background:linear-gradient(150deg,#12b08a,#0a5e4a);transform:rotate(-5deg)}}
.k2{{right:60px;top:250px;background:linear-gradient(150deg,#e48a67,#a94b2a);transform:rotate(4deg)}}
</style></head><body>
<div class="l"><div class="by"><div class="av">{"".join(w[0] for w in cfg['owner'].split()[:2])}</div><div><small>Curated by</small><b>{cfg['owner']}</b></div></div>
<h1><span class="a">GPT-6.3 Astra</span><span class="and">and</span><span class="c">Claude Fable 5.2</span></h1></div>
<div class="k k1">{OA}<b>GPT-6.3 Astra</b><i>OpenAI</i></div><div class="k k2">{CL}<b>Claude Fable 5.2</b><i>Anthropic</i></div>
<div class="sub">Real demo videos. {meta['total']:,} demos.</div></body></html>"""

with sync_playwright() as p:
    try:
        b = p.chromium.launch()
    except Exception:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    def shot(html, w, h, out, transparent=False):
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.set_content(html); pg.wait_for_timeout(400)
        pg.screenshot(path=str(IMG / out), omit_background=transparent)
        pg.close()
    one = lambda name, s: f"<body style='margin:0;background:transparent'><div style='width:{s}px;height:{s}px'>{svg(name).replace('width=\"64\" height=\"64\"', f'width=\"{s}\" height=\"{s}\"')}</div></body>"
    shot(one("logo-mark.svg", 192), 192, 192, "icon-192.png", True)
    shot(one("logo-mark.svg", 512), 512, 512, "icon-512.png", True)
    (IMG / "_apple.svg").write_text(svg("logo-mark.svg").replace('rx="16"', 'rx="0"'), encoding="utf-8")
    shot(one("_apple.svg", 180), 180, 180, "apple-touch-icon.png")
    (IMG / "_apple.svg").unlink()
    shot(OG, 1200, 630, "og.png")
    b.close()
print("images written to", IMG)
