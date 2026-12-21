#!/usr/bin/env python3
"""Builds ONE self-contained HTML file (all data, styles, script, fonts inside).
Open it by double-click, or upload that single file anywhere.

    python3 tools/build_data.py && python3 tools/build_single.py
"""
import base64, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
P = ROOT / "public"
b64 = lambda path, mime: f"data:{mime};base64," + base64.b64encode((P / path).read_bytes()).decode()
safe = lambda t: t.replace("</", "<\\/")

html = (P / "index.html").read_text(encoding="utf-8")
css = (P / "assets/css/app.css").read_text(encoding="utf-8")
css = re.sub(r"url\(\.\./fonts/([^)]+\.woff2)\)", lambda m: f"url({b64('assets/fonts/' + m.group(1), 'font/woff2')})", css)
theme = (P / "assets/js/theme.js").read_text(encoding="utf-8")
app = (P / "assets/js/app.js").read_text(encoding="utf-8")
logo = b64("assets/img/logo-mark.svg", "image/svg+xml")

html = re.sub(r'<link rel="preload"[^>]*>\n?', "", html)
html = re.sub(r'<link rel="(?:manifest|canonical|apple-touch-icon)"[^>]*>\n?', "", html)
html = re.sub(r'<meta property="og:(?:image|url)[^>]*>\n?|<meta name="twitter:image"[^>]*>\n?', "", html)
html = re.sub(r'<link rel="icon"[^>]*>\n?', f'<link rel="icon" href="{logo}">\n', html, count=1)
html = html.replace('<link rel="preconnect" href="https://pbs.twimg.com" crossorigin>\n', "")
html = html.replace('<link rel="stylesheet" href="assets/css/app.css">', "<style>" + css + "</style>")
html = html.replace('<script src="assets/js/theme.js"></script>', "<script>" + theme + "</script>")
html = html.replace("assets/img/logo-mark.svg", logo)
data = "".join(f'<script type="application/json" id="d-{k}">{safe((P / "data" / (f + ".json")).read_text(encoding="utf-8"))}</script>\n'
               for k, f in (("demos", "demos"), ("details", "details"), ("meta", "meta")))
html = html.replace('<script src="assets/js/app.js" defer></script>', data + "<script>" + safe(app) + "</script>")
html = html.replace('href="./"', 'href="#"')
out = ROOT / "AI-demos.html"
out.write_text(html, encoding="utf-8")
print(out, f"{out.stat().st_size/1048576:.1f} MB")
