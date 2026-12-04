"""Copy the module sets into modules/<name>/ from their GitHub zips, and add a small
link on every page back to the book exercises.

    python tools/import_modules.py "<folder with the *-main.zip files>"

Re-run it whenever a module set gets a new release. Existing files are overwritten in place; nothing is deleted.
"""
import os, re, sys, shutil, zipfile

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(HERE, "modules")
# Module sets the book uses. The DQ set is left out on purpose.
SETS = ["seismic_resolution", "seismic-colormap", "seismic-corender", "single-trace",
        "spectral-attributes", "geometric-attributes", "geometric-attributes-additional",
        "avo-basics", "seismic-inversion-basics"]
# Development files in the module repositories that the pages never load.
SKIP_FILES = re.compile(r"""(
    (^|/)(docs|dev|tools)/                       # notes, test harnesses, measuring scripts
  | (^|/)(?!LICENSE)[^/]+\.md$                    # dev notes and READMEs (licenses are kept)
  | (^|/)package\.json$ | (^|/)CITATION\.cff$ | (^|/)[^/]+\.py$
  | ^(harness|verify|measure|make|set)-[^/]*\.js$  # top-level helper scripts
  | ^SEGY_Corender_simple_V5\.html$                # superseded Co-render versions
  | ^SEGY_co-render_advanced_V(5|6\.1|6\.3|6\.4\.2)\.html$
)""", re.X)
SKIP_PATHS = {"single-trace/instantaneous.html"}   # stray copy of modules/instantaneous.html
LINK = ('<a class="book-backlink" href="{rel}index.html" title="Back to the exercises for '
        'Seismic Attributes for Geologists" style="position:fixed;left:12px;bottom:12px;z-index:2147483000;'
        'font:500 12px/1 \'IBM Plex Sans\',system-ui,sans-serif;background:#1B5E8C;color:#fff;'
        'padding:7px 12px;border-radius:999px;text-decoration:none;opacity:.9;'
        'box-shadow:0 1px 4px rgba(0,0,0,.25)">&larr; Book exercises</a>\n')

def main(src):
    found = []
    for name in SETS:
        zips = [f for f in os.listdir(src) if f.lower().endswith(".zip") and
                re.sub(r"(-main)?( \(\d+\))?\.zip$", "", f) == name]
        if not zips:
            print(f"  missing: {name} (no zip found, the hub links to the live site instead)")
            continue
        z = os.path.join(src, sorted(zips)[-1])
        out = os.path.join(DEST, name)
        # Files are overwritten in place, never deleted.
        with zipfile.ZipFile(z) as zf:
            for info in zf.infolist():
                parts = info.filename.split("/", 1)
                if len(parts) < 2 or not parts[1] or info.is_dir(): continue
                rel = parts[1]
                if SKIP_FILES.search(rel) or f"{name}/{rel}" in SKIP_PATHS: continue
                path = os.path.join(out, rel)
                os.makedirs(os.path.dirname(path), exist_ok=True)
                data = zf.read(info)
                if rel.endswith(".html") and b"</body>" in data:
                    data = re.sub(rb'<a class="book-backlink"[^\n]*</a>\n', b"", data)
                    depth = rel.count("/")
                    link = LINK.format(rel="../" * (depth + 2)).encode("utf-8")
                    i = data.rfind(b"</body>")
                    data = data[:i] + link + data[i:]
                with open(path, "wb") as f: f.write(data)
        found.append(name); print(f"  copied: {name}  <-  {os.path.basename(z)}")
    return found

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
