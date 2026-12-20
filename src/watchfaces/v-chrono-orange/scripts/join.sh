#!/bin/sh
# Copies everything that the face needs to the folder $1
set -e
# X-Shock Tide, with the tide code and data: next to this folder or around it
shared=..
if [ -d ../x-shock-tide ]; then shared=../x-shock-tide; fi
cp -R app.js app.json package.json LICENSE.txt DATA-LICENSE.md assets watchface "$1"
mkdir -p "$1/utils"
for name in createImageText findPort normalizePlace ports tides worldFormat worldPorts; do
  cp "$shared/utils/$name.js" "$1/utils/"
done
for name in createHands getPort getTideProgress; do
  cp "../tidemaster/utils/$name.js" "$1/utils/"
done
cp ../s-chrono-black/utils/shortenName.js ../s-chrono-black/utils/getDaylight.js ../c-chrono-bm/utils/createDaylight.js utils/*.js "$1/utils/"
for target in "$1"/assets/*/; do cp -R "$shared/design/raw" "$target"; done
