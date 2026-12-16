# S-chrono Black

![S-chrono Black](./design/preview.png)

Black chronograph style watch face with tides, daylight and steps, for round Amazfit watches with Zepp OS 3.0 or later. Five screen sizes; tested only on a real T-Rex Ultra.

## How to read it

- Left dial: the hand points up at high tide and down at low tide, always clockwise.
- Right dial: 24 hours, midnight at the top. The ring is light from sunrise to sunset; it stays dark when the watch has no weather data.
- Bottom dial: steps of today as a percentage of the goal. The hand stays at 100 once it is reached.
- Above: port nearest to the city of the weather forecast and next tide. Between 4 and 5: day of the month.

Texts are in Spanish when the watch is, and in English otherwise.

## Build

It uses the tide code and data of X-Shock Tide and the hands of TideMaster, which have to be next to this folder (`../x-shock-tide` or the parent folder, and `../tidemaster`).

- `sh scripts/zeus.sh preview` or `build`.
- `python3 design/draw.py` draws the picture of the design and `python3 design/export.py` the images of the watch.

## Licence

Code: GPL-3.0, see [LICENSE.txt](LICENSE.txt). Parts come from [X-Shock by novvember](https://github.com/novvember/amazfit-watchfaces). Tide data and fonts: see [DATA-LICENSE.md](DATA-LICENSE.md); the tides of Spain are for non-commercial use only. Tides are approximate: do not use them for navigation.

The look is inspired by classic chronographs. It is not affiliated with any watch brand.
