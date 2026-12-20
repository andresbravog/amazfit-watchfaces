# Watchfaces for Amazfit Smartwatches

This repository contains watchfaces I have made for round Amazfit watches. Some are original designs; others are inspired by watches, devices, or images I have come across. They are all built for Zepp OS.

Most watchfaces adapt to different round screen sizes and require Zepp OS 2 or later. Check the README inside a watchface folder for any model-specific details.

## Tide Watchfaces

This fork adds six watchfaces that show the tides, for round Amazfit watches with Zepp OS 3.0 or later. The rest of the repository is the work of [novvember](https://github.com/novvember/amazfit-watchfaces).

| | | |
|:---:|:---:|:---:|
| <a href="./src/watchfaces/x-shock-tide/"><img src="./src/watchfaces/x-shock-tide/demo.png" width="220" alt="X-Shock Tide"></a> <br> **[X-Shock Tide](./src/watchfaces/x-shock-tide/)** <br> Digital, with a 12-hour tide chart, heart rate, steps and battery | <a href="./src/watchfaces/tidemaster/"><img src="./src/watchfaces/tidemaster/variants/dial/store/preview-en.png" width="220" alt="TideMaster"></a> <br> **[TideMaster](./src/watchfaces/tidemaster/)** <br> Black chronograph with tide and steps dials | <a href="./src/watchfaces/s-chrono-black/"><img src="./src/watchfaces/s-chrono-black/store/preview-en.png" width="220" alt="S-chrono Black"></a> <br> **[S-chrono Black](./src/watchfaces/s-chrono-black/)** <br> Black chronograph with tide, daylight and steps dials |
| <a href="./src/watchfaces/k-chrono-green/"><img src="./src/watchfaces/k-chrono-green/store/preview-en.png" width="220" alt="K-Chrono Green"></a> <br> **[K-Chrono Green](./src/watchfaces/k-chrono-green/)** <br> White ring and textured green centre, with tide and steps dials | <a href="./src/watchfaces/c-chrono-bm/"><img src="./src/watchfaces/c-chrono-bm/store/preview-en.png" width="220" alt="C-Chrono BM"></a> <br> **[C-Chrono BM](./src/watchfaces/c-chrono-bm/)** <br> Grainy green dial and colour blocks, with tides, day and night dial and tachymeter | <a href="./src/watchfaces/v-chrono-orange/"><img src="./src/watchfaces/v-chrono-orange/store/preview-en.png" width="220" alt="V-Chrono Orange"></a> <br> **[V-Chrono Orange](./src/watchfaces/v-chrono-orange/)** <br> Orange racing chronograph with tide, day and night and steps dials |

- **Tides:** the next high or low tide at the port nearest to the city of the weather forecast, for places around the world. They are computed on the watch, without internet, and are approximate: do not use them for navigation.
- **Languages:** Spanish when the watch is in Spanish, and English otherwise.
- **Screens:** 480, 466, 454, 416 and 360 px. Tested only on a real T-Rex Ultra.
- **Build:** go to the folder of a watchface and run `sh scripts/zeus.sh preview` to get its QR code. They share code, so keep all six folders together. For TideMaster use `VARIANT=dial sh scripts/zeus.sh preview`.
- **Licence:** the code is GPL-3.0, but the tide data of Spain are for non-commercial use only. See the `DATA-LICENSE.md` file of each watchface and the [sources of the data](./src/watchfaces/x-shock-tide/README.md#tide-data).

The looks are inspired by existing watches. These watchfaces are not affiliated with any watch brand.

## Bugs, Questions, and Feature Requests

I do my best to keep the watchfaces working well, but I cannot test every watch model and Zepp OS version. If you find a bug, have a question, or want to suggest an improvement, feel free to get in touch:

- [Open an issue on GitHub](https://github.com/novvember/amazfit-watchfaces/issues)

- Email me at [n.demitsuri@gmail.com](mailto:n.demitsuri@gmail.com)

## Donations

All watchfaces are free to use. If you would like to support their development or simply say thanks, you can [make a donation on Boosty](https://boosty.to/novvember/donate).

## Watchfaces Gallery

| | | |
|:---:|:---:|:---:|
| ![](./src/watchfaces/text-lines/demo.png) <br> [Text Lines](./src/watchfaces/text-lines/) | ![](./src/watchfaces/spin/demo.png) <br> [Spin](./src/watchfaces/spin/) | ![](./src/watchfaces/gauge/demo.png) <br> [Gauge](./src/watchfaces/gauge/) |
| ![](./src/watchfaces/bourne/demo.png) <br> [Bourne](./src/watchfaces/bourne/) | ![](./src/watchfaces/celeste/demo.png) <br> [Celeste](./src/watchfaces/celeste/) | ![](./src/watchfaces/nothing-dial/demo.png) <br> [Nothing Dial](./src/watchfaces/nothing-dial/) |
| ![](./src/watchfaces/spin-2/demo.png) <br> [Spin 2](./src/watchfaces/spin-2/) | ![](./src/watchfaces/11-weeks/demo.png) <br> [11 weeks](./src/watchfaces/11-weeks/) | ![](./src/watchfaces/verbarius/demo.png) <br> [Verbarius](./src/watchfaces/verbarius/) |
| ![](./src/watchfaces/elaborate/demo.png) <br> [Elaborate](./src/watchfaces/elaborate/) | ![](./src/watchfaces/nothing-sector/demo.png) <br> [Sektor](./src/watchfaces/nothing-sector/) | ![](./src/watchfaces/solar-circle/demo.png) <br> [Solar circle](./src/watchfaces/solar-circle/) |
| ![](./src/watchfaces/anicorn-k452-nemesis/demo.png) <br> [Anicorn K452 Nemesis](./src/watchfaces/anicorn-k452-nemesis/) | ![](./src/watchfaces/spin-3/demo.png) <br> [Spin 3](./src/watchfaces/spin-3/) | ![](./src/watchfaces/x-shock/demo.png) <br> [X-Shock](./src/watchfaces/x-shock/) |
| ![](./src/watchfaces/grotesque/demo.png) <br> [Grotesque](./src/watchfaces/grotesque/) | ![](./src/watchfaces/time-machine/demo.png) <br> [Time Machine](./src/watchfaces/time-machine/) | ![](./src/watchfaces/concentric-data/demo.png) <br> [Concentric Data](./src/watchfaces/concentric-data/) |
| ![](./src/watchfaces/opposite-time/demo.png) <br> [Opposite Time](./src/watchfaces/opposite-time/) | ![](./src/watchfaces/sometimes/demo.png) <br> [Sometimes](./src/watchfaces/sometimes/) | ![](./src/watchfaces/rider-1991/demo.png) <br> [Rider 1991](./src/watchfaces/rider-1991/) |
| ![](./src/watchfaces/kinetik/demo.png) <br> [Kinetik](./src/watchfaces/kinetik/) | ![](./src/watchfaces/repelling-radial/demo.png) <br> [Repelling Radial](./src/watchfaces/repelling-radial/) | ![](./src/watchfaces/modular/demo.png) <br> [Modular](./src/watchfaces/modular/) |
| ![](./src/watchfaces/ara/demo.png) <br> [Ara](./src/watchfaces/ara/) | ![](./src/watchfaces/symmetry-broken/demo.png) <br> [Symmetry Broken](./src/watchfaces/symmetry-broken/) | ![](./src/watchfaces/regulus/demo.png) <br> [Regulus](./src/watchfaces/regulus/) |
| ![](./src/watchfaces/horizon/demo.png) <br> [Horizon](./src/watchfaces/horizon/) | ![](./src/watchfaces/circlock/demo.png) <br> [Circlock](./src/watchfaces/circlock/) | ![](./src/watchfaces/needle/demo.png) <br> [Needle](./src/watchfaces/needle/) |
| ![](./src/watchfaces/astro/demo.png) <br> [Astro](./src/watchfaces/astro/) | ![](./src/watchfaces/gyroscope/demo.png) <br> [Gyroscope](./src/watchfaces/gyroscope/) | ![](./src/watchfaces/slices-of-time/demo.png) <br> [Slices of Time](./src/watchfaces/slices-of-time/) |
| ![](./src/watchfaces/horizon-2/demo.png) <br> [Horizon 2](./src/watchfaces/horizon-2/) | ![](./src/watchfaces/glyph-matrix/demo.png) <br> [Glyph Matrix](./src/watchfaces/glyph-matrix/) | ![](./src/watchfaces/enigma/demo.png) <br> [Enigma](./src/watchfaces/enigma/) |
| ![](./src/watchfaces/typeface/demo.png) <br> [Typeface](./src/watchfaces/typeface/) | ![](./src/watchfaces/typeface-2/demo.png) <br> [Typeface 2](./src/watchfaces/typeface-2/) | ![](./src/watchfaces/corsa/demo.png) <br> [Corsa](./src/watchfaces/corsa/) |
| ![](./src/watchfaces/gradient-watch/demo.png) <br> [Gradient Watch](./src/watchfaces/gradient-watch/) | ![](./src/watchfaces/asterisk-artclock/demo.png) <br> [Asterisk Artclock](./src/watchfaces/asterisk-artclock/) | ![](./src/watchfaces/nonius/demo.png) <br> [Nonius](./src/watchfaces/nonius/) |
| ![](./src/watchfaces/segment-34/demo.png) <br> [Segment 34](./src/watchfaces/segment-34/) | ![](./src/watchfaces/outbound/demo.png) <br> [Outbound](./src/watchfaces/outbound/) | ![](./src/watchfaces/gear-time/demo.png) <br> [Gear Time](./src/watchfaces/gear-time/) |
| ![](./src/watchfaces/flux/demo.png) <br> [Flux](./src/watchfaces/flux/) | ![](./src/watchfaces/fluid-pixels/demo.png) <br> [Fluid Pixels](./src/watchfaces/fluid-pixels/) | ![](./src/watchfaces/regarder/demo.png) <br> [Regarder](./src/watchfaces/regarder/) |
| ![](./src/watchfaces/atan2/demo.png) <br> [atan2](./src/watchfaces/atan2/) | ![](./src/watchfaces/echo/demo.png) <br> [Echo](./src/watchfaces/echo/) | ![](./src/watchfaces/spin-4/demo.png) <br> [Spin 4](./src/watchfaces/spin-4/) |
| ![](./src/watchfaces/glyph-matrix-2/demo.png) <br> [Glyph Matrix 2](./src/watchfaces/glyph-matrix-2/) | ![](./src/watchfaces/ascii/demo.png) <br> [ASCII](./src/watchfaces/ascii/) | ![](./src/watchfaces/unlikeables/demo.png) <br> [The Unlikeables](./src/watchfaces/unlikeables/) |
| ![](./src/watchfaces/nothing-clock/demo.png) <br> [Nothing Clock](./src/watchfaces/nothing-clock/) | ![](./src/watchfaces/nothing-clock-2/demo.png) <br> [Nothing Clock 2](./src/watchfaces/nothing-clock-2/) | ![](./src/watchfaces/x-shock-2/demo.png) <br> [X-Shock 2](./src/watchfaces/x-shock-2/) |

[X-Shock 2](./src/watchfaces/x-shock-2/) recreates the design of one of the Casio G-Shock variants, with segmented time digits, a date display, status indicators, and AOD support.

## Repository Structure

```text
├── scripts/                  # Build and release scripts
├── src/
│   ├── adapters/             # Zepp OS API 1 helpers
│   ├── adapters2/            # Zepp OS API 2 helpers
│   ├── types/                # Zepp OS type declarations
│   ├── utils/                # Shared utility functions
│   └── watchfaces/           # One mini-project per watchface
│       └── <watchface>/
│           ├── assets/       # Images, fonts, and other resources
│           ├── page/         # Settings and translations, when used
│           ├── utils/        # Watchface-specific helpers
│           ├── watchface/    # Watchface source code
│           ├── app.js
│           ├── app.json
│           └── README.md
├── jsconfig.json
├── package.json
└── README.md
```

## Installing a Watchface

### Option 1: Official Store (Easiest)

1. Open the Zepp app and look for the watchface in the official store. Most of the watchfaces in this repository are available there, but the store does not currently provide search or direct links.
2. Install the watchface from the store.

### Option 2: Unofficial Store

1. Open the [unofficial Zepp watchface catalog](https://mmk.pw/en/zepp_explorer/explorer/watch/?filters=%7B%22publisher%22:%201640%7D). Some watchfaces from the official store are added there automatically.
2. Download the watchface or use the provided QR code.

### Option 3: ZIP File

This option works on older Zepp OS versions that allow mini-apps to be installed from ZIP files.

1. Open the repository’s [Releases page](https://github.com/novvember/amazfit-watchfaces/releases).
2. Download the latest ZIP file for your watch model:

   - **Amazfit GTR Mini (default):** `...-MHS-416x416.zip`
   - **Amazfit GTR 4:** `...-NXP-466x466.zip`
   - **Amazfit GTR 3:** `...-NXP-454x454.zip`
   - **Amazfit GTR 3 Pro:** `...-NXP-480x480.zip`

3. Copy the file to your phone.
4. Install it from your phone’s storage using a compatible app.

### Option 4: QR Code

1. Download the ZIP file as described above.
2. Convert the ZIP file to a ZPK file using a compatible tool, then generate a QR code for it.
3. Enable developer mode in the Zepp app and scan the QR code to install the watchface.

### Important Notes

- Some watchfaces use custom fonts. Custom fonts require Zepp OS 2 or later and do not work on older models such as the GTR 3 and GTR 3 Pro.
- If a custom font does not appear correctly after installation, restart the watch.

## Development

### Getting Started

- Follow the [official Zepp OS quick start guide](https://docs.zepp.com/docs/guides/quick-start/).
- Install Node.js. If the CLI does not work, try a different Node.js version.
- Install Python 3 (`python3`) to prepare device ZIPs after building. Their names use `cpuPlatform` and `screenResolution` from the ZAB manifest.
- Install the Zepp OS CLI globally so the `zeus` command is available:

  ```sh
  npm install --global @zeppos/zeus-cli
  ```

### Useful Links

- [Zepp OS Watchface API](https://docs.zepp.com/docs/watchface/api/hmUI/createWidget/)
- [Official Watchface Maker](https://watchface.zepp.com/create)
- [GTR 4 watchface community on 4PDA](https://4pda.to/forum/index.php?showtopic=1055207)
