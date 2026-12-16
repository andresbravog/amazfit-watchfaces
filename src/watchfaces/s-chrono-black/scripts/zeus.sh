#!/bin/sh
# Runs zeus on a copy that joins this face with the tide code and data of
# X-Shock Tide and the hands of TideMaster, so that they are not duplicated.
# Run from the s-chrono-black folder: sh scripts/zeus.sh build   (or preview)
set -e
copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
sh scripts/join.sh "$copy"
(cd "$copy" && zeus "$@")
if [ -d "$copy/dist" ]; then
  mkdir -p dist
  cp "$copy"/dist/* dist/
fi
