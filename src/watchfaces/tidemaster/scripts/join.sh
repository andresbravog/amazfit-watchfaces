#!/bin/sh
# Copies everything that the face needs to the folder $1.
# VARIANT=dial makes the full dial without compass, see variants/dial
set -e
# X-Shock Tide, with the tide code and data: next to this folder or around it
shared=..
if [ -d ../x-shock-tide ]; then shared=../x-shock-tide; fi
cp -R app.js app.json package.json LICENSE.txt DATA-LICENSE.md assets watchface "$1"
mkdir -p "$1/utils"
for name in createImageText findPort normalizePlace ports tides transliterateToLatin worldFormat worldPorts; do
  cp "$shared/utils/$name.js" "$1/utils/"
done
cp utils/*.js "$1/utils/"
if [ -n "$VARIANT" ]; then
  rm -r "$1/assets"
  cp -R "variants/$VARIANT/"* "$1/"
  rm -rf "$1/store"
fi
for target in "$1"/assets/*/; do cp -R "$shared/design/raw" "$target"; done
