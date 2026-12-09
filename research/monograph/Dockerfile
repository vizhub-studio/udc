# Reproducible build environment for the UDC research monograph.
# Usage (from this directory):
#   docker build -t udc-latex .
#   docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp \
#     -v "$PWD":/work -w /work udc-latex sh -c 'make clean && make check'
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      make inkscape latexmk lmodern \
      texlive-latex-base texlive-latex-recommended \
      texlive-latex-extra texlive-fonts-recommended \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /work
