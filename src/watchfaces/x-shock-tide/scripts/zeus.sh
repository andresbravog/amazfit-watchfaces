#!/bin/sh
# Runs zeus on a copy with only the files of the watch face: zeus puts the whole
# folder in the package, also what does not belong to it.
# Run from the project folder: sh scripts/zeus.sh build   (or preview)
set -e
copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
cp -R app.js app.json package.json LICENSE.txt DATA-LICENSE.md README.md assets utils watchface "$copy"
(cd "$copy" && zeus "$@")
if [ -d "$copy/dist" ]; then
  mkdir -p dist
  cp "$copy"/dist/* dist/
fi
