# Seismic Attributes for Geologists: companion labs

One interactive lab per chapter of *Seismic Attributes for Geologists* (H. Bedle, SEG Geophysical Monograph Series, in preparation), with the chapter's exercises beside it. Each exercise has a button that sets the lab up for it, and the short answers from the back of the book.

Live site: https://hbedle-subsurface.github.io/seismic-attributes-book/

## Layout

- `index.html`: the overview, one card per chapter.
- `chN.html`: the lab and exercises for chapter N.
- `assets/site.css`: the shared style (blue and green).
- `assets/lab.js`: shared helpers (Ricker wavelet, the Balance-style color bar, plotting).
- `labs/chN.js`: the lab for chapter N.
- `data/maui4.js`: the Maui-4 impedance log used in the Chapter 3 relative impedance panel.
- `tools/chapters.py`: the exercise and answer wording for every chapter, matching the book.
- `tools/parts/chN.html`: the markup of each chapter's lab panels.
- `tools/build_pages.py`: writes `index.html` and the chapter pages from the two above (`python tools/build_pages.py`).

The site itself is plain HTML, CSS and JavaScript, with nothing to install. The Python builder is only needed after editing an exercise, an answer or a lab's markup.

## Status

All ten chapters have a lab:

1. The trace, tuning and resolution
2. Color, display and conditioning
3. The complex trace
4. Spectra, components and the shadow test
5. Dip, steering and gradients
6. Measuring similarity
7. Curvature, shape and aberrancy
8. The co-occurrence matrix
9. Rocks, intercept and gradient
10. Blending and clustering

## Publishing

Push this folder to `hbedle-subsurface/seismic-attributes-book` and turn on GitHub Pages from the `main` branch, root folder.

## License

Licensed CC BY-SA 4.0, except the Maui-4 log in `data/maui4.js`, which is open-file data from New Zealand Petroleum & Minerals (NZP&M Geodata Catalogue, Petroleum Report 543), used with acknowledgement. Built by Dr. Heather Bedle and Dr. April Moreno-Ward, University of Oklahoma.
