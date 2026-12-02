# Third-party notices

SquashMedia's own code is MIT licensed (see [`LICENSE`](LICENSE)). It ships software made by other people under their own licences. This page explains where those licences are and how the list is kept accurate. For the plain-English summary, see [docs/LEGAL.md](docs/LEGAL.md).

## In every copy of the app

Next to the SquashMedia program, in its resources folder:

| File | What it is |
| --- | --- |
| `THIRD_PARTY_LICENSES.txt` | The name, version, licence and full licence text of every npm package inside the app, plus the libraries inside sharp's libvips build |
| `bin/FFMPEG-LICENSE.txt` | FFmpeg's licence: the GNU GPL, version 3 |
| `bin/FFMPEG-SOURCE.txt` | The exact FFmpeg build shipped, where its source code is, and a written offer to provide it |
| `SQUASHMEDIA-LICENSE.txt`, `DISCLAIMER.md` | SquashMedia's own licence and terms |
| `LICENSES.chromium.html` (next to the program) | Electron's notices for Chromium and Node.js |

Settings > About in the app opens them.

## How the list is built

- `scripts/licenses/bundled-packages-plugin.ts` records which npm packages Rollup puts into each build (main, preload, renderer and the command line).
- `scripts/third-party-licenses.mjs` adds the production `node_modules` tree that the installer copies in. It then writes `out/licenses/THIRD_PARTY_LICENSES.txt` as part of `npm run build`.
- The build fails if a package has no licence or a licence outside the allowed list (MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0, Python-2.0, 0BSD, CC0-1.0, Unlicense, LGPL-3.0-or-later). If a package has a licence but no licence file, the build only warns and uses the standard text.
- The licence texts the generator needs are kept in [`build/licenses/`](build/licenses): GPL-3.0, LGPL-3.0 and Apache-2.0. The libvips library list comes from [lovell/sharp-libvips](https://github.com/lovell/sharp-libvips/blob/main/THIRD-PARTY-NOTICES.md).

## FFmpeg

FFmpeg (GPL-3.0) is run as a separate program; SquashMedia does not link to it. `scripts/fetch-ffmpeg.mjs` downloads one pinned build per platform and checks it against a SHA-256 kept in the script:

- **Windows and Linux:** [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds), tag `autobuild-2026-10-31-12-59`, FFmpeg `n8.1.3-27-g8dca1586f4`.
- **macOS:** [Martin Riedl's static builds](https://ffmpeg.martin-riedl.de), FFmpeg 8.1.2.

To change the build, update the pins and hashes in the script, then run the tests. `FFMPEG-SOURCE.txt` explains how to get the source code for each build.
