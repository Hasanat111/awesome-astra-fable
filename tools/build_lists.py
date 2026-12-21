#!/usr/bin/env python3
"""Regenerates README.md and lists/*.md from data/demos.csv.   python3 tools/build_lists.py
Add or fix demos by editing data/demos.csv, then run this. No extra packages needed."""
import csv, re, sys
from collections import defaultdict, Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://YOUR-USERNAME.github.io/awesome-astra-fable"   # replace YOUR-USERNAME with your GitHub name
OWNER = "Abul Hasanat"
LINKEDIN = ""                                        # your LinkedIn profile URL
TOP_PER_TOPIC = 6

rows = list(csv.DictReader((ROOT / "data/demos.csv").open(encoding="utf-8")))
for r in rows:
    r["views"] = int(r["views"] or 0)
esc = lambda s: re.sub(r"([\[\]])", r"\\\1", (s or "").replace("|", "/")).strip()
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
compact = lambda n: (f"{n/1e6:.1f}M" if n >= 1e6 else f"{n/1e3:.0f}K" if n >= 1e3 else str(n))

def entry(r):
    if not r["post_url"]:
        return None
    what = (r["description"] or "").replace("...", "").strip()
    if not what:
        what = r["you_give_it"]
    first = re.split(r"(?<=[a-z0-9\)])\. ", what, maxsplit=1)[0].rstrip(".")
    if len(first) > 150:
        first = first[:150].rsplit(" ", 1)[0] + "..."
    parts = [(esc(first) + ("" if first.endswith("...") else ".")) if first else ""]
    by = r["author"] or (("@" + r["handle"]) if r["handle"] else "")
    meta = [x for x in (("By " + esc(by)) if by else "", r["models"].replace(" | ", ", "), (compact(r["views"]) + " views") if r["views"] else "", "video" if r["video_url"] else "") if x]
    line = f"- [{esc(r['title'])}]({r['post_url']})"
    body = " ".join(p for p in parts if p)
    if body:
        line += " - " + body
    if meta:
        line += " (" + "; ".join(meta) + ")"
    return line

by_topic = defaultdict(list)
for r in rows:
    by_topic[r["topic"]].append(r)
curated = sorted((t for t in by_topic if not t.startswith("Community: ")), key=lambda t: -len(by_topic[t]))
community = sorted((t for t in by_topic if t.startswith("Community: ")), key=lambda t: -len(by_topic[t]))

out = ROOT / "lists"
out.mkdir(exist_ok=True)
for f in out.glob("*.md"):
    f.unlink()
rank = lambda lst: sorted(lst, key=lambda r: (-r["views"], not r["video_url"], r["title"]))
for t in curated + community:
    name = t.replace("Community: ", "Community picks: ")
    lines = [f"# {name}", "", f"[Back to the list](../README.md) | {len(by_topic[t])} demos", ""]
    groups = defaultdict(list)
    for r in rank(by_topic[t]):
        groups[r["group"] or "Other"].append(r)
    for g, lst in sorted(groups.items(), key=lambda kv: -len(kv[1])):
        lines += [f"## {esc(g)}", ""] + [e for e in map(entry, lst) if e] + [""]
    (out / f"{slug(t)}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

models = Counter()
for r in rows:
    for m in filter(None, r["models"].split(" | ")):
        models[m] += 1
with_link = sum(1 for r in rows if r["post_url"])
cur = f"Curated by **{OWNER}**" + (f" ([LinkedIn]({LINKEDIN}))" if LINKEDIN else "")
L = []
L += ["# Awesome Astra and Fable [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)", "",
      "> A curated list of real demos of what **GPT-6.3 Astra** and **Claude Fable 5.2** can do, collected from creators on X and the web.", "",
      f"{cur}. {len(rows):,} demos, {sum(1 for r in rows if r['video_url']):,} with a video. Every entry credits its creator and links to their original post.", "",
      f"**Browse them with video previews, search and filters: [{SITE.replace('https://','')}]({SITE})**", "",
      "Demos are claims by their creators. Many are single tests and have not been verified. Check the note on each before you rely on one.", "",
      "## Contents", ""]
L += [f"- [{esc(t)}](#{slug(t)})" for t in curated]
L += ["- [Community picks](#community-picks)", "- [Models covered](#models-covered)", "- [Contributing](#contributing)", "- [License](#license)", ""]
for t in curated:
    top = [e for e in map(entry, rank(by_topic[t])[:TOP_PER_TOPIC]) if e]
    L += [f"## {esc(t)}", "", f"Top {len(top)} of {len(by_topic[t])}. [See all {len(by_topic[t])}](lists/{slug(t)}.md).", ""] + top + [""]
L += ["## Community picks", "", "Extra demos from the open [Awesome GPT-6.3 Astra](https://github.com/flowith-ai/awesome-gpt-6.3-astra) list (CC0), grouped by theme.", ""]
L += [f"- [{esc(t.replace('Community: ',''))}](lists/{slug(t)}.md) ({len(by_topic[t])})" for t in community] + [""]
L += ["## Models covered", ""] + [f"- {m}: {n:,} demos" for m, n in models.most_common()] + [
      "", "Model names are the exact versions the creators named. Names and logos belong to their owners. This list is independent and not affiliated with OpenAI, Anthropic or Google.", "",
      "## Contributing", "", "Found a demo that is missing or wrong? See [CONTRIBUTING.md](CONTRIBUTING.md). Creators can ask for a demo to be changed or removed with the takedown issue form.", "",
      "## License", "", "[![CC0](https://licensebuttons.net/p/zero/1.0/88x31.png)](LICENSE)", "",
      f"The list itself is CC0. The linked posts, videos and pictures belong to their creators.", ""]
(ROOT / "README.md").write_text("\n".join(L), encoding="utf-8")
print(f"README.md + {len(list(out.glob('*.md')))} list files; {with_link} entries with a link; {len(rows)-with_link} skipped (no post link)")
