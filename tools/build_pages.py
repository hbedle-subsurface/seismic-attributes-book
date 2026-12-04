"""Build index.html and chN.html from tools/chapters.py and the lab markup in tools/parts/chN.html.

    python tools/build_pages.py

The exercise wording and answers live in tools/chapters.py, the one place to edit them.
"""
import html, os, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, "tools"))
from chapters import CHAPTERS

E = lambda s: html.escape(s, quote=False)
HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/site.css">
</head>
<body>
<div class="wrap">
  <header class="masthead">
    <a class="brand" href="index.html"><span class="dot"></span>Seismic Attributes for Geologists &nbsp;&middot;&nbsp; <b>Labs</b></a>
    <nav>{nav}</nav>
  </header>
"""
FOOT = """
  <footer>
    <div class="foot-grid">
      <div style="flex:1 1 330px;max-width:48ch">
        <p>Companion labs for H. Bedle, <i>Seismic Attributes for Geologists</i>, SEG Geophysical Monograph Series (in preparation). Built by Dr. Heather Bedle and Dr. April Moreno-Ward, University of Oklahoma.</p>
      </div>
      <div style="flex:1 1 330px;max-width:52ch">
        <p>Licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Free to use, adapt and share, including in teaching, provided the source is credited and any adaptation is released under the same license. Everything runs in the browser, and nothing leaves it.</p>
      </div>
    </div>
  </footer>
</div>
{scripts}
</body>
</html>
"""

def built(n): return os.path.exists(os.path.join(HERE, "tools", "parts", f"ch{n}.html"))

def tabs(current):
    out = ['  <nav class="chapter-tabs" aria-label="Chapters">']
    for n, c in sorted(CHAPTERS.items()):
        inner = f'<span class="tab-no">{n}</span><span class="tab-name">{E(c["tab"])}</span>'
        if built(n):
            cur = ' aria-current="page"' if n == current else ''
            out.append(f'    <a href="ch{n}.html"{cur}>{inner}</a>')
        else:
            out.append(f'    <span class="soon" title="Lab in progress">{inner}</span>')
    out.append('  </nav>')
    return "\n".join(out)

def exercise(n, k, ex):
    btn = f'<button class="btn small" data-setup="{k}">{E(ex["button"])}</button>' if ex.get("button") else ""
    tags = "".join(f'<span class="tag{" data" if t.startswith(("A data", "Your", "Our")) else ""}">{E(t)}</span>' for t in ex.get("tags", []))
    links = f'<div class="ex-links">{btn}{tags}</div>' if (btn or tags) else ""
    return (f'        <li class="ex" id="ex{k}"><div class="ex-no">{k}</div><div class="ex-body">\n'
            f'          <p>{E(ex["text"])}</p>\n          {links}\n'
            f'          <details class="answer"><summary>Show answer</summary><p>{E(ex["answer"])}</p></details>\n'
            f'        </div></li>')

def chapter_page(n):
    c = CHAPTERS[n]
    part = open(os.path.join(HERE, "tools", "parts", f"ch{n}.html"), encoding="utf-8").read()
    exs = "\n".join(exercise(n, k, ex) for k, ex in enumerate(c["exercises"], 1))
    extra = "".join(f'<script src="{x}"></script>\n' for x in c.get("data_scripts", []))
    scripts = extra + '<script src="assets/lab.js"></script>\n<script src="labs/ch%d.js"></script>' % n
    page = HEAD.format(title=f'Chapter {n} lab: {c["lab_title_plain"]} | Seismic Attributes for Geologists',
                       desc=E(c["desc"]), nav='<a href="index.html">All chapters</a><a href="#exercises">Exercises</a>')
    page += "\n" + tabs(n) + "\n"
    page += f"""
  <section class="page-head">
    <p class="eyebrow">Chapter {n} &middot; {E(c["title"])}</p>
    <h1 class="title">{c["lab_title_html"]}</h1>
    <p class="lede">{E(c["lede"])}</p>
  </section>

  <div class="lab-grid">
{part}
    <aside class="ex-col" id="exercises">
      <h2>Exercises</h2>
      <p class="ex-intro">{E(c["ex_intro"])}</p>
      <ol class="exercises">
{exs}
      </ol>
    </aside>
  </div>
"""
    page += FOOT.format(scripts=scripts)
    open(os.path.join(HERE, f"ch{n}.html"), "w", encoding="utf-8").write(page)

def index_page():
    cards = []
    for n, c in sorted(CHAPTERS.items()):
        if built(n):
            cards.append(f'    <a class="ch-card" href="ch{n}.html"><span class="ch-no">Chapter {n}</span><span class="ch-title">{E(c["title"])}</span><span class="ch-note">{E(c["card"])}</span></a>')
        else:
            cards.append(f'    <div class="ch-card soon"><span class="ch-no">Chapter {n}</span><span class="ch-title">{E(c["title"])}</span><span class="ch-note">Lab in progress</span></div>')
    page = HEAD.format(title="Labs: Seismic Attributes for Geologists",
                       desc="Companion labs for Seismic Attributes for Geologists (SEG Geophysical Monograph Series): one interactive lab per chapter, with the chapter's exercises and short answers.",
                       nav='<a href="ch1.html">Start with Chapter 1</a>')
    page += """
  <section class="page-head">
    <p class="eyebrow">Companion site &middot; SEG Geophysical Monograph Series</p>
    <h1 class="title">Seismic Attributes <em>for Geologists</em></h1>
    <p class="lede">Each chapter of the book has one lab here, built around its figures, with that chapter's exercises beside it. A button on each exercise sets the lab up for it, and the short answers from the back of the book are one click away.</p>
    <p class="lede small">Everything runs in a web browser with nothing to install. A few exercises lean on a figure in the book, and the last one in most chapters is meant for a public data set or our own data.</p>
  </section>

  <div class="chapters">
""" + "\n".join(cards) + "\n  </div>\n"
    page += FOOT.format(scripts="")
    open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(page)

if __name__ == "__main__":
    for n in CHAPTERS:
        if built(n): chapter_page(n)
    index_page()
    print("built:", [n for n in CHAPTERS if built(n)])
