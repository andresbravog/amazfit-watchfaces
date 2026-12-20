# C-Chrono BM

![C-Chrono BM](./design/preview.png)

Chronograph style watch face with a grainy green dial, colour blocks, tides, 24-hour dial and steps, for round Amazfit watches with Zepp OS 3.0 or later. Five screen sizes; tested only on a real T-Rex Ultra.

## How to read it

- Left dial: the hand points up at high tide and down at low tide, always clockwise.
- Right dial: the time in 24 hours, with midnight at the top. The yellow border goes from sunrise to sunset, taken from the weather of the watch; without it, the dial stays as at night.
- Above: port nearest to the city of the weather forecast and next tide. Below: steps of today. At 6: day of the month.
- Outer ring: tachymeter. Start when the second hand is at 12; after one kilometre or mile it points at the speed per hour.

Texts are in Spanish when the watch is, and in English otherwise.

## Build

It uses the tide code and data of X-Shock Tide, the hands of TideMaster and some helpers of S-chrono Black, which have to be next to this folder (`../x-shock-tide` or the parent folder, `../tidemaster` and `../s-chrono-black`).

- `sh scripts/zeus.sh preview` or `build`.
- `python3 design/draw.py` draws the picture of the design and `python3 design/export.py` the images of the watch.

## Licence

Code: GPL-3.0, see [LICENSE.txt](LICENSE.txt). Parts come from [X-Shock by novvember](https://github.com/novvember/amazfit-watchfaces). Tide data and fonts: see [DATA-LICENSE.md](DATA-LICENSE.md); the tides of Spain are for non-commercial use only. Tides are approximate: do not use them for navigation.

The look is inspired by classic chronographs. It is not affiliated with any watch brand.
