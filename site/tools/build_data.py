#!/usr/bin/env python3
"""Build the website data from the content files.

    python3 tools/build_data.py

Reads
  site.config.json            name, links, site URL, texts
  content/demos.xlsx          the main workbook (one tab per topic)
  content/additions.csv       demos you add by hand (optional, merged in)
  content/enrich.json         extra details for known X posts (optional)

Writes
  public/data/demos.json      small list used by the grid and filters
  public/data/details.json    long text (prompts, notes), loaded on demand
  public/data/meta.json       facet lists and counts
  public/index.html           from tools/templates/index.html with the config filled in
  public/sitemap.xml, public/robots.txt, public/site.webmanifest

Needs: pip install openpyxl
"""
import csv, hashlib, json, re, sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "site.config.json").read_text(encoding="utf-8"))
SRC = ROOT / "content"
OUT = ROOT / "public"

MODEL_ORDER = ["GPT-6.3 Astra", "GPT-6.2 Astra", "GPT-6 Astra", "Claude Fable 5.2", "Claude Opus 5.5", "Gemini 4 Neon"]
INPUT_ORDER = ["Text", "Image", "Video", "Sound", "Screen", "Signal"]


def norm_url(u):
    u = (u or "").strip().split("?")[0].rstrip("/")
    return re.sub(r"^https?://(www\.)?(twitter|x)\.com/", "x.com/", u, flags=re.I).lower()


def sid(*parts):
    return hashlib.sha1("|".join(parts).encode("utf-8")).hexdigest()[:8]


def models_of(text):
    t = text or ""
    out = []
    if re.search(r"6\.3", t) or (re.search(r"Astra", t) and not re.search(r"6\.2|GPT-6 Astra", t)):
        out.append("GPT-6.3 Astra")
    if re.search(r"6\.2", t):
        out.append("GPT-6.2 Astra")
    if re.search(r"GPT-6 Astra|GPT-6\b(?!\.)", t) and not re.search(r"6\.[23]", t):
        out.append("GPT-6 Astra")
    if re.search(r"Fable", t):
        out.append("Claude Fable 5.2")
    if re.search(r"Opus", t):
        out.append("Claude Opus 5.5")
    if re.search(r"Gemini", t):
        out.append("Gemini 4 Neon")
    seen = []
    for m in out:
        if m not in seen:
            seen.append(m)
    return seen


def split_plus(text):
    return [p.strip() for p in re.split(r"\s*\+\s*", text or "") if p.strip()]


def handle_of(url):
    m = re.search(r"(?:x|twitter)\.com/([^/]+)/status", url or "")
    return m.group(1) if m else ""


def clean(s):
    s = (s or "")
    s = str(s).replace("\u2014", ", ").replace("\u2013", "-")
    return re.sub(r"\s+", " ", s).strip()


def main():
    enrich = {}
    ep = SRC / "enrich.json"
    if ep.exists():
        enrich = {norm_url(k): v for k, v in json.loads(ep.read_text(encoding="utf-8")).items()}

    wb = openpyxl.load_workbook(SRC / "demos.xlsx", read_only=True, data_only=True)
    items, skipped = [], []
    seen_ids = set()

    def add(it, key):
        base = sid(key)
        i, n = base, 1
        while i in seen_ids:
            n += 1
            i = sid(key, str(n))
        seen_ids.add(i)
        it["id"] = i
        items.append(it)

    for ws in wb.worksheets:
        rows = ws.iter_rows(values_only=True)
        head = [str(h or "") for h in next(rows)]
        col = {h: i for i, h in enumerate(head)}
        community = ws.title.startswith("More - ")
        topic = "Community: " + ws.title[7:] if community else ws.title
        for n, row in enumerate(rows, start=2):
            g = lambda h: clean(row[col[h]]) if h in col and col[h] < len(row) and row[col[h]] is not None else ""
            post, mp4 = g("Post link"), g("MP4 link")
            if not (post or mp4):
                skipped.append((ws.title, n, g("It can") or g("Title")))
                continue
            e = enrich.get(norm_url(post), {})
            a = e.get("author") or {}
            if community:
                title = g("Title")
                what = g("What it is")
                au = g("Author")
                m = re.match(r"(.*?)\s*@(\S+)$", au)
                name, handle = (m.group(1), m.group(2)) if m else (au, handle_of(post))
                it = dict(t=title, w=what, tp=topic, cm=1, md=["GPT-6.3 Astra"], wf=[], ac=[], gr="",
                          si="", au=name, h=handle, d=g("Posted")[:10], v=int(row[col["Views"]] or 0),
                          l=int(row[col["Likes"]] or 0))
            else:
                handle = a.get("handle", "").lstrip("@") or handle_of(post)
                it = dict(t=g("It can"), w=clean(e.get("what", "")), tp=topic, cm=0,
                          md=models_of(g("Model")), wf=split_plus(g("Works from")),
                          ac=split_plus(g("Action")), gr=g("Group"), si=g("You give it"), cl=[x.strip() for x in g("Collection").split("|") if x.strip()], ev=g("Evidence"),
                          au=a.get("name", "") or (("@" + handle) if handle else ""), h=handle,
                          d=(e.get("posted") or "")[:10], v=int(e.get("views") or 0), l=int(e.get("likes") or 0))
                if not it["md"]:
                    it["md"] = ["GPT-6.3 Astra"] if not g("Model") else []
            it["cv"] = e.get("cover", "")
            it["mp"] = mp4 or e.get("mp4", "")
            it["po"] = post
            it["nt"] = g("Note")
            it["_key"] = norm_url(post) or (ws.title + "|" + it["t"])
            it["_e"] = e
            add(it, it["_key"])

    # hand-added rows
    ap = SRC / "additions.csv"
    if ap.exists():
        with ap.open(encoding="utf-8-sig", newline="") as f:
            for n, r in enumerate(csv.DictReader(f), start=2):
                r = {k.strip().lower(): clean(v) for k, v in r.items() if k}
                if not r.get("title") or not (r.get("post_url") or r.get("video_url")):
                    if any(r.values()):
                        skipped.append(("additions.csv", n, r.get("title", "")))
                    continue
                post = r.get("post_url", "")
                it = dict(t=r["title"], w=r.get("description", ""), tp=r.get("topic") or "New additions", cm=0,
                          md=models_of(r.get("model", "")) or ["GPT-6.3 Astra"], wf=split_plus(r.get("works_from", "")),
                          ac=split_plus(r.get("action", "")), gr=r.get("group", ""), si=r.get("you_give_it", ""),
                          au=r.get("author", "") or (("@" + handle_of(post)) if handle_of(post) else ""),
                          h=handle_of(post), d=r.get("date", "")[:10], v=0, l=0,
                          cv=r.get("cover_url", ""), mp=r.get("video_url", ""), po=post, nt=r.get("note", ""), nw=1)
                it["_key"] = norm_url(post) or ("add|" + it["t"])
                it["_e"] = {}
                add(it, it["_key"])

    # details (long text), kept apart from the list
    details = {}
    for it in items:
        e = it.pop("_e")
        it.pop("_key")
        d = {}
        if e.get("prompt"):
            d["pr"] = e["prompt"]
        if e.get("says"):
            d["sy"] = e["says"][:4]
        if e.get("recipe"):
            d["rc"] = e["recipe"]
        if e.get("stack"):
            d["st"] = e["stack"][:12]
        if e.get("tools"):
            d["tl"] = e["tools"][:12]
        if e.get("links"):
            d["lk"] = e["links"][:6]
        if e.get("what") and not it["w"]:
            it["w"] = clean(e["what"])
        if it.get("w") and len(it["w"]) > 220 and "dw" not in d:
            d["dw"] = it["w"]
            it["w"] = it["w"][:200].rsplit(" ", 1)[0] + "..."
        if d:
            details[it["id"]] = d
        for k in ("w", "si", "gr", "au", "h", "d", "cv", "mp", "nt", "ev"):
            if not it.get(k):
                it.pop(k, None)
        for k in ("wf", "ac", "md"):
            if not it.get(k):
                it.pop(k, None)
        if not it.get("v"):
            it.pop("v", None)
        if not it.get("l"):
            it.pop("l", None)
        if not it.get("cm"):
            it.pop("cm", None)

    # facets
    from collections import Counter
    def facet(key):
        c = Counter()
        for it in items:
            v = it.get(key)
            for x in (v if isinstance(v, list) else ([v] if v else [])):
                c[x] += 1
        return c

    tc = Counter((it["tp"], it.get("cm", 0)) for it in items)
    topics = sorted(tc, key=lambda k: (k[1], -tc[k]))
    meta = dict(
        total=len(items),
        withVideo=sum(1 for i in items if i.get("mp")),
        topics=[dict(n=k[0], c=tc[k], cm=k[1]) for k in topics],
        models=[dict(n=m, c=facet("md")[m]) for m in MODEL_ORDER if facet("md")[m]],
        inputs=[dict(n=m, c=facet("wf")[m]) for m in INPUT_ORDER if facet("wf")[m]],
        actions=[dict(n=k, c=c) for k, c in facet("ac").most_common()],
        collections=[dict(n=k, c=c) for k, c in facet("cl").most_common()],
        built=__import__("datetime").date.today().isoformat(),
    )
    # newest first by default so new data shows up on top
    items.sort(key=lambda i: i.get("d", ""), reverse=True)  # stable: undated rows keep workbook order

    # compact encoding: lookup tables for repeated words, stripped URL prefixes.
    # app.js reverses this on load (see decode() there).
    tables = {k: [] for k in ("tp", "gr", "md", "wf", "ac", "cl")}
    ix = lambda k, v: tables[k].index(v) if v in tables[k] else (tables[k].append(v) or len(tables[k]) - 1)
    PFX = {"po": "https://x.com/", "mp": "https://video.twimg.com/", "cv": "https://pbs.twimg.com/"}
    packed = []
    for it in items:
        o = dict(it)
        o["tp"] = ix("tp", o["tp"])
        if o.get("gr"):
            o["gr"] = ix("gr", o["gr"])
        for k in ("md", "wf", "ac", "cl"):
            if k in o:
                o[k] = [ix(k, v) for v in o[k]]
        for k, p in PFX.items():
            if o.get(k, "").startswith(p):
                o[k] = o[k][len(p):]
        if o.get("h") and ("x.com/" + o["h"] + "/status") in (PFX["po"] + o.get("po", "")).replace("twitter.com", "x.com"):
            o.pop("h")
        if len(o.get("w", "")) > 170:
            o["w"] = o["w"][:167].rsplit(" ", 1)[0] + "..."
        packed.append(o)
    meta["tables"] = tables
    meta["prefix"] = PFX

    (OUT / "data").mkdir(parents=True, exist_ok=True)
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    (OUT / "data/demos.json").write_text(dump(packed), encoding="utf-8")
    (OUT / "data/details.json").write_text(dump(details), encoding="utf-8")
    (OUT / "data/meta.json").write_text(dump(meta), encoding="utf-8")

    # page + seo files from the config
    import os
    site = (os.environ.get("SITE_URL") or CFG["siteUrl"]).rstrip("/")
    tpl = (ROOT / "tools/templates/index.html").read_text(encoding="utf-8")
    li = CFG.get("linkedin", "")
    rep = {
        "{{SITE_URL}}": site, "{{BRAND}}": CFG["brand"], "{{TAGLINE}}": CFG["tagline"],
        "{{DESCRIPTION}}": CFG["description"].replace("{total}", f"{len(items):,}"),
        "{{OWNER}}": CFG["owner"], "{{INITIALS}}": "".join(w[0] for w in CFG["owner"].split()[:2]).upper(), "{{LINKEDIN}}": li, "{{TOTAL}}": f"{len(items):,}",
        "{{VIDEOS}}": f"{meta['withVideo']:,}", "{{YEAR}}": str(__import__("datetime").date.today().year),
        "{{EMAIL}}": CFG.get("email", ""),
        "{{SVG_OPENAI}}": (ROOT / "tools/templates/logos/openai.svg").read_text(encoding="utf-8"),
        "{{SVG_CLAUDE}}": (ROOT / "tools/templates/logos/claude.svg").read_text(encoding="utf-8"),
        "{{N_ASTRA}}": f"{facet('md')['GPT-6.3 Astra']:,}", "{{N_FABLE}}": f"{facet('md')['Claude Fable 5.2']:,}",
        "{{LINKEDIN_JSONLD}}": json.dumps([li] if li else []),
    }
    import html as _h
    for k, v in rep.items():
        if k in ("{{BRAND}}", "{{TAGLINE}}", "{{DESCRIPTION}}", "{{OWNER}}"):
            v = _h.escape(v, quote=True)
        tpl = tpl.replace(k, v)
    (OUT / "index.html").write_text(tpl, encoding="utf-8")
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f'<url><loc>{site}/</loc><lastmod>{meta["built"]}</lastmod></url></urlset>\n', encoding="utf-8")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site}/sitemap.xml\n", encoding="utf-8")
    (OUT / "site.webmanifest").write_text(json.dumps({
        "name": CFG["brand"], "short_name": CFG["brand"], "start_url": "./", "display": "standalone",
        "background_color": "#f4f1ec", "theme_color": "#a8381f",
        "icons": [{"src": "assets/img/icon-192.png", "sizes": "192x192", "type": "image/png"},
                  {"src": "assets/img/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=2), encoding="utf-8")

    sz = lambda p: f"{(OUT/p).stat().st_size/1024:.0f} KB"
    print(f"{len(items)} demos | {meta['withVideo']} with video | list {sz('data/demos.json')} | details {sz('data/details.json')}")
    if skipped:
        print(f"{len(skipped)} rows skipped (no link yet):")
        for s in skipped[:15]:
            print("  ", s)
        if len(skipped) > 15:
            print("   ...")
    if not li:
        print("NOTE: set \"linkedin\" in site.config.json so your LinkedIn button shows.", file=sys.stderr)


if __name__ == "__main__":
    main()
