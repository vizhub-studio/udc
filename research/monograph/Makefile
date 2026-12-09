SHELL := /bin/sh
SVG := $(wildcard figures/*.svg)
FIG := $(patsubst figures/%.svg,build/figures/%.pdf,$(SVG))
TEX := $(wildcard chapters/*.tex appendices/*.tex) main.tex preamble.tex
.PHONY: all check clean publish
all: build/main.pdf
build/figures/%.pdf: figures/%.svg
	@mkdir -p build/figures
	inkscape "$<" --export-type=pdf --export-filename="$@"
build/main.pdf: $(TEX) references.bib $(FIG)
	@mkdir -p build/chapters build/appendices
	latexmk -pdf -interaction=nonstopmode -halt-on-error -file-line-error -outdir=build main.tex
check: all
	@if grep -Ei 'undefined (references|citations)|Citation .* undefined|Reference .* undefined' build/main.log; then exit 1; fi
publish: all
	cp build/main.pdf udc-monograph.pdf
clean:
	rm -rf build
