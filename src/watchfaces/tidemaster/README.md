# TideMaster

![Full dial](./design/idea-b-full.png)

Chronograph style watch face with tides, for round Amazfit watches with Zepp OS 3.0 or later. There are two versions with the same code:

- **TideMaster** (`variants/dial`): the dial fills the screen. Five screen sizes; tested only on a real T-Rex Ultra.
- **TideMaster Compass**: smaller dial inside a compass ring, only for the T-Rex Ultra.

## How to read it

- Left dial: the hand points up at high tide and down at low tide, always clockwise.
- Right dial: steps of today as a percentage of the goal. The hand stays at 100 once it is reached.
- Below: port nearest to the city of the weather forecast, next tide and day of the month.

Texts are in Spanish when the watch is, and in English otherwise.

## Build

It uses the tide code and data of X-Shock Tide, which has to be in the parent folder or in `../x-shock-tide`.

- `VARIANT=dial sh scripts/zeus.sh preview` or `build` for the full dial; without `VARIANT`, the version with compass.
- `python3 design/explore.py` draws the pictures of the design and `python3 design/export.py` the images of the watch.

## Licence

Code: GPL-3.0, see [LICENSE.txt](LICENSE.txt). Parts come from [X-Shock by novvember](https://github.com/novvember/amazfit-watchfaces). Tide data and fonts: see [DATA-LICENSE.md](DATA-LICENSE.md); the tides of Spain are for non-commercial use only. Tides are approximate: do not use them for navigation.

The look is inspired by classic chronographs. It is not affiliated with any watch brand.
