# X-Shock Tide

![Screenshot](./demo.png)

Watch face with tides for round Amazfit watches with Zepp OS 3.0 or later.

## Features

**Main features**
- time with seconds and 12/24 time format support
- city name
- status icons for enabled vibration, alarm, do not disturb mode, screen lock, low battery level, connection status
- battery level
- last heart rate measurement
- current steps value
- current pai value
- 12 hour tide chart with the current hour marked
- sunrise/sunset time
- time of the next high or low tide, for the port nearest to the city of the weather forecast

**Model compatibility:** Amazfit T-Rex Ultra, T-Rex Ultra 2, T-Rex 3, T-Rex 3 Pro, Balance, Balance 2, Balance 3, Balance Ultra, Cheetah (Round), Cheetah Pro, Cheetah 2 Pro, Active 2 (Round), Active 3 Premium, Active Max, Active Edge, GTR 4 and Falcon. Tested only on a real T-Rex Ultra.

**AOD:** Yes

**Tap-zones:** No

**Language:** English, and Spanish for the date and today's steps when the watch is in Spanish

**Inspired:** Casio G-Shock watches design

## Build

- `sh scripts/zeus.sh preview` shows the QR code to install it, `sh scripts/zeus.sh build` leaves the package in `dist`. Both need the [Zeus CLI](https://docs.zepp.com/docs/guides/tools/cli/).
- `python3 scripts/build-assets.py` draws the images of every screen size from `design`.
- `bun test test` runs the tests.

## License

Code: GPL-3.0, see [LICENSE.txt](LICENSE.txt). Tide data and fonts: see [DATA-LICENSE.md](DATA-LICENSE.md).

Based on [X-Shock by novvember](https://github.com/novvember/amazfit-watchfaces/tree/main/src/watchfaces/x-shock).
Modified in December 2026: tides replace the moon phase and the PAI chart, and the code was ported to Zepp OS API 3.0.

## Tide data

Predictions are computed on the watch and are not official: do not use them for navigation.

- Spain: fitted to the predictions of the [Instituto Hidrográfico de la Marina](https://ideihm.covam.es/portal/licencias/), which does not take part in this watch face or endorse it. **Non-commercial use only**, see [DATA-LICENSE.md](DATA-LICENSE.md).
- Rest of the world: [Neaps tide database](https://github.com/openwatersio/tide-database), with some stations left out and the constants rounded, from:
  - [TICON-4](https://www.seanoe.org/data/00980/109129/), Hart-Davis, M., Dettmering, D., Seitz, F. (2025), SEANOE. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  - [Kartverket](https://www.kartverket.no/en/api-and-data/tides-and-water-level-data), Norwegian Mapping Authority, Hydrographic Service. CC BY 4.0.
  - [NOAA](https://tidesandcurrents.noaa.gov/). Public domain.
- Towns without a station nearby: [EOT20](https://doi.org/10.17882/79489), Hart-Davis, M., Piccioni, G., Dettmering, D., Schwatke, C., Passaro, M., Seitz, F. (2021), SEANOE. CC BY 4.0. Only the nearest point to each town is used, with the small waves that EOT20 lacks estimated from the others. A town is accepted when the model agrees with the real stations around it.
- Rough estimates, accepted by hand: Shanghai, Bangkok, Montevideo, Mumbai and Dubai can be wrong by half an hour or much more, and Athens and Istanbul, almost without tides, by hours. London is Herne Bay plus 87 minutes, Venice the open sea plus 47 (Comune di Venezia), and Havana uses the differences of NOAA from Key West.
- Town names: [Wikidata](https://www.wikidata.org/). CC0.
