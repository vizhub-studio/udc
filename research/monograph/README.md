# The Universal Data Cube — research monograph

A standalone, multi-file LaTeX working manuscript synthesizing UDC's 2014 roots, the current TypeScript implementation, foundational interoperability research (R01–R07), the Digital Twin for Earth report and the subsequent formal foundations (R08–R17). The 68 engineering scopes and 38 canonical conformance scenarios are retained in appendices. Source baseline: main at a190743cc969ca284f71d7e17efdb31b7bf194ec, after #50.

## Build the PDF

From this directory, with GNU Make, Inkscape 1.x, latexmk and a TeX Live installation with pdfLaTeX, BibTeX, Latin Modern, natbib and the standard AMS/table packages:

```sh
make
# build/main.pdf
make clean
```

For Debian/Ubuntu a typical package set is `make inkscape latexmk lmodern texlive-latex-base texlive-latex-recommended texlive-latex-extra texlive-fonts-recommended`. No network access is required after installation.

Alternatively, build in the pinned container image (no host toolchain required):

````sh
cd research/monograph
docker build -t udc-latex .
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp \
  -v "$PWD":/work -w /work udc-latex sh -c 'make clean && make check'
``` The Makefile exports the editable, self-contained SVGs to vector PDF using Inkscape and then invokes latexmk. TeX shell escape is not required. Open the SVG files directly in a browser or vector editor; all figures are original schematic diagrams, not maps or empirical plots. Generated PDFs and auxiliary files are ignored.

## Reading and editing

- `main.tex`: front matter, parts and chapter ordering.
- `preamble.tex`: formatting and mathematical notation.
- `chapters/`: 16 thematic chapters, from current foundations through proposed planetary guarantees.
- `figures/`: hand-authored raw SVG source (no remote images, scripts or fonts).
- `references.bib`: cited primary literature, official standards and project documentation.
- `appendices/`: snapshot of canonical roadmap, conformance and research inventories with stable IDs.

The canonical [research index](../../docs/research/README.md), [planning index](../../docs/planning/README.md) and [evidence register](../../docs/research/references.md) remain the source of truth; reconcile these snapshots when they change. The monograph is a working research synthesis, not a new API contract or peer-reviewed publication. Synthetic examples are not empirical validation; uncertain benchmark claims are deliberately qualified. Bibliographic checks inherit the selective verification and limitations of the canonical documents.

## Build validation

Run `make check` for a clean compilation with latexmk and a check for unresolved references/citations. The compiled artifact is committed as `udc-monograph.pdf`; refresh it with `make publish` after content changes. Review page layout and SVG rendering after compilation before distribution.
````
