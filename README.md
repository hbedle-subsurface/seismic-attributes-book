# Seismic Attributes for Geologists: exercises and companion modules

The end-of-chapter exercises from *Seismic Attributes for Geologists* (H. Bedle, SEG Geophysical Monograph Series, in preparation), with the browser modules they use, in one site.

Live site: https://hbedle-subsurface.github.io/seismic-attributes-book/

- `index.html` is the exercise hub: one tab per chapter, each exercise linked to the module page it needs, and the short answers from the back of the book behind a "Show answer" button. A chapter can be linked directly as `#ch3`, and a single exercise as `#ch3-ex4`.
- `modules/` holds a copy of each module set the book uses, so readers stay on one site. Every module page has a small "Book exercises" link back to the hub.
- `tools/` holds the two scripts that build the site.

## Updating the site

After an edit to the exercises or answers in the manuscript:

```
python tools/build_exercises.py "path/to/SEG_book_compiled_draft.docx"
```

When a module set has a new release, put its GitHub zip (for example `single-trace-main.zip`) in one folder with the others and run:

```
python tools/import_modules.py "path/to/folder/with/zips"
```

The links from each exercise to its module page are set in `LINKS` near the top of `tools/build_exercises.py`, and the archived release of each module set in `SETS`. `build_exercises.py` needs python-docx (`pip install python-docx`).

## Publishing on GitHub Pages

Create a repository named `seismic-attributes-book` under `hbedle-subsurface`, push this folder to it, and turn on Pages from the `main` branch, root folder.

## License and credit

Modules built for teaching by Dr. Heather Bedle and Dr. April Moreno-Ward, University of Oklahoma, with the AASPI consortium. Each module set has its own archived release and companion paper, listed on the site under All modules. Licensed CC BY-SA 4.0.
