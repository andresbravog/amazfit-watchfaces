# V-Chrono Orange

![V-Chrono Orange](./design/preview.png)

Orange racing chronograph style watch face with tides, 24-hour dial and steps, for round Amazfit watches with Zepp OS 3.0 or later. Five screen sizes; tested only on a real T-Rex Ultra.

## How to read it

- Left dial: the hand points up at high tide and down at low tide, always clockwise.
- Right dial: the time in 24 hours, with midnight at the top. The orange part goes from sunrise to sunset, taken from the weather of the watch; without it, the dial stays as at night.
- Bottom dial: steps of today as a percentage of the goal. The hand stays at 100 once it is reached.
- Above: port nearest to the city of the weather forecast and next tide. Between 4 and 5: day of the month.

Texts are in Spanish when the watch is, and in English otherwise.

## Build

It uses the tide code and data of X-Shock Tide, the hands of TideMaster and some helpers of S-chrono Black and C-Chrono BM, which have to be next to this folder (`../x-shock-tide` or the parent folder, `../tidemaster`, `../s-chrono-black` and `../c-chrono-bm`).

- `sh scripts/zeus.sh preview` or `build`.
- `python3 design/draw.py` draws the picture of the design and `python3 design/export.py` the images of the watch.

## Licence

Code: GPL-3.0, see [LICENSE.txt](LICENSE.txt). Parts come from [X-Shock by novvember](https://github.com/novvember/amazfit-watchfaces). Tide data and fonts: see [DATA-LICENSE.md](DATA-LICENSE.md); the tides of Spain are for non-commercial use only. Tides are approximate: do not use them for navigation.

The look is inspired by classic chronographs. It is not affiliated with any watch brand.
