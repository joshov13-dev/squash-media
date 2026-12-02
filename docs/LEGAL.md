# Legal

The licence, terms, privacy details and third-party notices for SquashMedia. [Back to the README](../README.md).

### Licence

SquashMedia's own code is [MIT licensed](../LICENSE): free to use, copy, modify and redistribute, with no warranty.

### Disclaimer and terms of use

The full terms are in [`DISCLAIMER.md`](../DISCLAIMER.md). SquashMedia asks you to accept them the first time you open it, again every six months, and whenever they change. In short:

- It is free software provided as is, with no warranty, and the author isn't liable for lost or damaged files, to the extent the law allows.
- Keep backups of anything you can't replace, and check the results before deleting or replacing originals.
- You are responsible for having the rights to the photos and videos you process.
- Replace mode, watch folders and connected AI apps act on your files because you set them up to.
- The terms are governed by the law of England and Wales.

The command line and AI-app (MCP) server don't show a prompt, but using them is covered by the same terms.

### Privacy & data

SquashMedia has no account, no server and no analytics. Every photo and video is read, compressed and written on your own computer and never uploaded.

- **Update checks** (can be turned off in Settings > Updates) ask GitHub whether a newer version exists. GitHub sees your IP address and SquashMedia's version number.
- **Watch folders and AI apps** stay on your computer. The MCP server only talks to AI apps running on the same machine.
- **Metadata:** photos lose their EXIF data (camera, GPS location) and videos lose their GPS location by default, because that is often personal. The [settings](USER-GUIDE.md#what-the-settings-mean) let you keep it.
- **Logs** stay on your computer. You choose if and when to share them.

### Third-party notices

Every copy of SquashMedia includes the licence of everything it ships, and Settings > About shows them:

- `THIRD_PARTY_LICENSES.txt`: generated at build time with the full licence text of every npm package in the app, including the libraries inside sharp's libvips build.
- `FFMPEG-LICENSE.txt` and `FFMPEG-SOURCE.txt` in the `bin` folder: FFmpeg's GPL-3.0 licence, the exact version shipped, where its source code is, and a written offer to provide it.
- `LICENSES.chromium.html`: Electron's own notices for Chromium and Node.js.

The main components:

- [FFmpeg](https://ffmpeg.org) (GPL-3.0) reads and writes videos and HEIC photos. SquashMedia runs it as a separate program and does not link to it. Windows and Linux use a pinned build from [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds), and macOS a pinned build by [Martin Riedl](https://ffmpeg.martin-riedl.de). `scripts/fetch-ffmpeg.mjs` checks each download against its SHA-256.
- [sharp](https://github.com/lovell/sharp) (Apache-2.0) compresses photos, using a prebuilt [libvips](https://github.com/libvips/libvips) (LGPL-3.0-or-later) loaded at runtime.
- [Electron](https://www.electronjs.org), [React](https://react.dev), [Radix UI](https://www.radix-ui.com), [Zustand](https://github.com/pmndrs/zustand), [Tailwind CSS](https://tailwindcss.com), [Lucide](https://lucide.dev), [electron-updater](https://www.electron.build) and [systeminformation](https://systeminformation.io) (MIT or ISC).

[`THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md) explains how the licence file is built and checked.

### Security

Found a security issue rather than a regular bug? See [`SECURITY.md`](../SECURITY.md) instead of opening a public issue.

### Contributions

By submitting a pull request or other contribution to this repository, you agree that it is provided under the same [MIT Licence](../LICENSE) as the rest of the project, and that you have the right to submit it under that licence.
