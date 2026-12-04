"""Build index.html, the exercise hub, from the book manuscript.

    python tools/build_exercises.py "<path to the book .docx>"

Exercises, answers and the companion-tool notes are read straight from the
manuscript, so re-running this after an edit keeps the site in step with the book.
The links from each exercise to its module page are set in LINKS below.
Needs python-docx (pip install python-docx).
"""
import html, json, os, re, sys
import docx

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = "https://hbedle-subsurface.github.io/"

# Module sets: folder, title, archived release, companion paper
SETS = {
 "seismic_resolution": ("What Can You REALLY See in Seismic?", "10.5281/zenodo.24419687", "Bedle and Moreno-Ward (2026a)"),
 "seismic-colormap": ("How Colormaps Actually Work", "10.5281/zenodo.24419854", "Bedle and Moreno-Ward (2026h)"),
 "seismic-corender": ("SEG-Y Co-render Tools", "10.5281/zenodo.24120443", "Moreno-Ward and Bedle (2026b)"),
 "single-trace": ("How Single-Trace Attributes Actually Work", "10.5281/zenodo.24419637", "Bedle and Moreno-Ward (2026b)"),
 "spectral-attributes": ("How Spectral Attributes Actually Work", "10.5281/zenodo.24419590", "Bedle and Moreno-Ward (2026f)"),
 "geometric-attributes": ("How Geometric Attributes Actually Work", "10.5281/zenodo.24419646", "Bedle and Moreno-Ward (2026c)"),
 "geometric-attributes-additional": ("More Geometric Attributes, and How They Actually Work", "10.5281/zenodo.24419652", "Bedle and Moreno-Ward (2026d)"),
 "avo-basics": ("How AVO Actually Works", "10.5281/zenodo.24419693", "Bedle and Moreno-Ward (2026e)"),
 "seismic-inversion-basics": ("Seismic Inversion, from the start", None, "Bedle and Moreno-Ward (2026g)"),
}
# (chapter, exercise) -> [(set, page, label, related?)]
L = lambda s, p, lab, rel=False: (s, p, lab, rel)
LINKS = {
 (1,1): [L("seismic_resolution","modules/wedge.html","02 The wedge model and tuning")],
 (1,2): [L("seismic_resolution","modules/wedge.html","02 The wedge model and tuning")],
 (1,3): [L("seismic_resolution","modules/wedge.html","02 The wedge model and tuning")],
 (1,4): [L("seismic_resolution","modules/fresnel.html","04 Horizontal resolution", True)],
 (2,1): [L("seismic-colormap","modules/04-sequential-diverging-cyclic.html","04 Sequential, diverging, cyclic")],
 (2,2): [L("seismic-colormap","modules/05-color-vision-deficiency.html","05 Color vision deficiency")],
 (2,3): [L("seismic-colormap","modules/06-dynamic-range-and-clipping.html","06 Dynamic range and clipping")],
 (2,4): [L("geometric-attributes-additional","modules/edgepreserve.html","02 Edge-preserving filtering")],
 (2,5): [L("seismic-colormap","modules/04-sequential-diverging-cyclic.html","04 Sequential, diverging, cyclic", True)],
 (3,1): [L("single-trace","modules/instantaneous.html","01 Instantaneous attributes")],
 (3,2): [L("single-trace","modules/instantaneous.html","01 Instantaneous attributes", True)],
 (3,4): [L("single-trace","modules/avt.html","05 Amplitude volume transform")],
 (4,1): [L("spectral-attributes","modules/tuning.html","04 Tuning")],
 (4,2): [L("spectral-attributes","modules/balancing.html","05 Spectral balancing")],
 (4,3): [L("spectral-attributes","modules/blending.html","07 RGB blending")],
 (4,4): [L("spectral-attributes","modules/shadows.html","09 Low-frequency anomalies")],
 (4,5): [L("seismic-corender","index.html","SEG-Y Co-render Tools", True)],
 (5,1): [L("geometric-attributes","modules/dip3d.html","02 Inline and crossline dip")],
 (5,2): [L("geometric-attributes","modules/dipsteer.html","03 Dip steering")],
 (5,3): [L("geometric-attributes","modules/dip.html","01 Dip", True)],
 (6,1): [L("geometric-attributes","modules/coherence.html","04 Coherence, similarity and variance")],
 (6,3): [L("geometric-attributes-additional","modules/sof.html","01 Filtering along structure"),
         L("geometric-attributes-additional","modules/edgepreserve.html","02 Edge-preserving filtering")],
 (7,1): [L("geometric-attributes","modules/curvature.html","05 Structural curvature")],
 (7,2): [L("geometric-attributes","modules/shape.html","06 Curvedness and shape index")],
 (7,3): [L("geometric-attributes","modules/ampcurv.html","07 Amplitude curvature")],
 (7,4): [L("geometric-attributes","modules/aberrancy.html","08 Aberrancy")],
 (8,1): [L("geometric-attributes-additional","modules/glcm.html","04 The co-occurrence matrix", True)],
 (8,2): [L("geometric-attributes-additional","modules/glcm.html","04 The co-occurrence matrix")],
 (8,3): [L("geometric-attributes-additional","modules/glcm.html","04 The co-occurrence matrix")],
 (8,4): [L("geometric-attributes-additional","modules/textures.html","05 The texture measures", True)],
 (9,1): [L("avo-basics","modules/intercept-gradient.html","06 Intercept, gradient and the classes")],
 (9,2): [L("avo-basics","modules/same-amplitude.html","07 Several rocks, one amplitude")],
 (9,4): [L("avo-basics","modules/reading-a-gather.html","08 Noise, error bars and what you can conclude")],
 (10,1): [L("seismic-colormap","modules/09-rgb-and-cmy-blending.html","09 RGB and CMY blending")],
 (10,2): [L("seismic-colormap","modules/09-rgb-and-cmy-blending.html","09 RGB and CMY blending")],
 (10,4): [L("seismic-corender","index.html","SEG-Y Co-render Tools")],
}

def href(s, page="index.html"):
    if os.path.isdir(os.path.join(HERE, "modules", s)): return f"modules/{s}/{page}"
    return LIVE + s + "/" + ("" if page == "index.html" else page)

def read_book(path):
    d = docx.Document(path); chapters = {}; answers = {}
    ch = None; sec = None; in_ans = False; ans_ch = None
    for p in d.paragraphs:
        t = p.text.strip(); st = p.style.name
        if st == "Heading 1":
            m = re.match(r"(\d+)\. (.*)", t); in_ans = t == "Answers to the Exercises"
            ch = int(m.group(1)) if m else None; sec = None
            if ch: chapters[ch] = dict(title=m.group(2), tools=[], intro="", ex=[])
            continue
        if st.startswith("Heading"):
            sec = t
            if in_ans:
                m = re.match(r"Chapter (\d+)", t); ans_ch = int(m.group(1)) if m else None
            continue
        if not t: continue
        if in_ans and ans_ch:
            m = re.match(r"(\d+)\. (.*)", t)
            if m: answers[(ans_ch, int(m.group(1)))] = m.group(2)
        elif ch and sec == "Companion Tools":
            chapters[ch]["tools"].append(t)
        elif ch and sec == "Exercises":
            m = re.match(r"(\d+)\. (.*)", t)
            if m: chapters[ch]["ex"].append((int(m.group(1)), m.group(2)))
            elif not chapters[ch]["intro"]: chapters[ch]["intro"] = t
    return chapters, answers

E = html.escape
def button_text(lab, rel):
    m = re.match(r"(\d\d) (.*)", lab)
    name = f"module {m.group(1)}: {m.group(2)}" if m else f"the {lab}"
    return E(("Related " if rel else "Open ") + name) if m else E(("Related: " if rel else "Open ") + name)
def tags(text):
    out = []
    figs = re.findall(r"Figures? \d+[a-z]?|Math Box \d+\.\d+", text)
    if figs: out.append(("book", "Book: " + ", ".join(dict.fromkeys(figs))))
    if re.search(r"your own data|public data set|data set you know|prestack data and well control", text):
        out.append(("data", "Your data or a public data set"))
    return out

def tool_card(t):
    m = re.search(r"hbedle-subsurface\.github\.io/([\w\-]+)", t)
    if not m: return None
    s = m.group(1); title = SETS.get(s, (t.split(",")[0],))[0]
    note = re.sub(r"^.*?\)\.\s*|^[^,]+,\s*hbedle-subsurface\.github\.io/[\w\-]+\.\s*", "", t, count=1)
    note = re.sub(r"\s*Companion paper .*$", "", note)
    doi = SETS.get(s, (None, None))[1]
    local = os.path.isdir(os.path.join(HERE, "modules", s))
    return (f'<a class="tool" href="{href(s)}" target="_blank" rel="noopener">'
            f'<span class="tool-title">{E(title)}</span><span class="tool-note">{E(note)}</span>'
            f'<span class="tool-meta">{"" if local else "Opens the live site &middot; "}'
            f'{("Archived release " + E(doi)) if doi else "Archived release to come"}</span></a>')

def build(path):
    chapters, answers = read_book(path)
    tabs, panels = [], []
    for n in sorted(chapters):
        c = chapters[n]; cid = f"ch{n}"
        tabs.append(f'<button role="tab" id="tab-{cid}" aria-controls="panel-{cid}" data-ch="{cid}">'
                    f'<span class="tab-no">{n}</span><span class="tab-name">{E(c["title"].split(":")[0])}</span></button>')
        tools = "".join(x for x in (tool_card(t) for t in c["tools"]) if x)
        exs = []
        for k, text in c["ex"]:
            links = LINKS.get((n, k), [])
            btns = "".join(
                f'<a class="btn small{" ghost" if rel else ""}" href="{href(s, pg)}" target="_blank" rel="noopener">'
                f'{button_text(lab, rel)} &rarr;</a>' for s, pg, lab, rel in links)
            tg = "".join(f'<span class="tag {cls}">{E(x)}</span>' for cls, x in tags(text))
            ans = answers.get((n, k))
            ans_html = (f'<details class="answer"><summary>Show answer</summary><p>{E(ans)}</p></details>'
                        if ans else "")
            exs.append(f'<li class="ex" id="{cid}-ex{k}"><div class="ex-no">{k}</div><div class="ex-body">'
                       f'<p>{E(text)}</p><div class="ex-links">{btns}{tg}</div>{ans_html}</div></li>')
        panels.append(f'<section class="chapter" role="tabpanel" id="panel-{cid}" aria-labelledby="tab-{cid}" hidden>'
                      f'<p class="eyebrow">Chapter {n}</p><h2>{E(c["title"])}</h2>'
                      f'<h3 class="sub">Modules for this chapter</h3><div class="tools">{tools}</div>'
                      f'<h3 class="sub">Exercises</h3><ol class="exercises">{"".join(exs)}</ol></section>')
    sets = "".join(
        f'<a class="tool" href="{href(s)}" target="_blank" rel="noopener"><span class="tool-title">{E(t)}</span>'
        f'<span class="tool-note">Companion paper {E(paper)}</span><span class="tool-meta">'
        f'{"" if os.path.isdir(os.path.join(HERE,"modules",s)) else "Opens the live site &middot; "}'
        f'{("Archived release " + E(doi)) if doi else "Archived release to come"}</span></a>'
        for s, (t, doi, paper) in SETS.items())
    tabs.append('<button role="tab" id="tab-all" aria-controls="panel-all" data-ch="all"><span class="tab-no">&#9638;</span>'
                '<span class="tab-name">All modules</span></button>')
    panels.append(f'<section class="chapter" role="tabpanel" id="panel-all" aria-labelledby="tab-all" hidden>'
                  f'<p class="eyebrow">Every module set</p><h2>All the modules in one place</h2>'
                  f'<div class="tools">{sets}</div></section>')
    page = open(os.path.join(HERE, "tools", "template.html"), encoding="utf-8").read()
    page = page.replace("{{TABS}}", "\n".join(tabs)).replace("{{PANELS}}", "\n".join(panels))
    open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(page)
    print(f"index.html: {len(chapters)} chapters, {sum(len(c['ex']) for c in chapters.values())} exercises, "
          f"{len(answers)} answers")
    for n in sorted(chapters):
        for k, _ in chapters[n]["ex"]:
            if (n, k) not in answers: print(f"  no answer found for chapter {n}, exercise {k}")

if __name__ == "__main__":
    build(sys.argv[1])
