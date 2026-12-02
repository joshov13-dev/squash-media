# Developing SquashMedia

Building, testing and releasing SquashMedia, and how the code is laid out. [Back to the README](../README.md).

SquashMedia is an Electron app written in TypeScript, with a React 19, Tailwind CSS and Zustand interface. Photos go through [sharp](https://sharp.pixelplumbing.com) (libvips) and videos, plus HEIC decoding, through a bundled FFmpeg. The same engine runs without a window as the `squashmedia` command and as an MCP server for AI apps.

### Build it

You need Node.js 22 or newer. Build each platform on that platform, because `npm install` fetches the image library for the machine it runs on.

```bash
npm install

# Windows
npm run fetch:ffmpeg                # FFmpeg into binaries/win
npm run dist:win                    # Setup and portable .exe in release/<version>

# macOS
npm run fetch:ffmpeg -- mac-arm64
npm run fetch:ffmpeg -- mac-x64
npm run dist:mac                    # a .dmg for Apple silicon and one for Intel

# Linux
npm run fetch:ffmpeg -- linux
npm run dist:linux                  # AppImage and .deb
```

GitHub Actions builds all three on every push. The files are under that run's **Artifacts**.

### Run it while you work on it

```bash
npm run fetch:ffmpeg -- linux   # or the command for your platform
npm run dev                     # opens the app and reloads when you save
npm test                        # engine, queue, CLI, MCP and ETA tests, including real encodes
npm run typecheck
npm run check                   # typecheck + lint (Biome) + tests
npm run fix                     # format and apply safe lint fixes
```

The video and HEIC tests need FFmpeg and are skipped without it (the summary counts them as skipped). Set `SQUASHMEDIA_REQUIRE_FFMPEG=1` to make a missing FFmpeg fail the run instead, as CI does. A few tests only run on some systems: the Linux Trash tests on Linux, and the broken-FFmpeg test everywhere but Windows.

If you run the app from source without FFmpeg, it says a part of the app is missing, because installed copies always have it. Fetch it with `npm run fetch:ffmpeg` as above.

Without fetched binaries the app uses `ffmpeg` and `ffprobe` from your `PATH`. `SQUASHMEDIA_FFMPEG_DIR` points it at another folder, and `SQUASHMEDIA_USER_DATA` gives it a separate settings folder.

Two more are for automated checks:

- `SQUASHMEDIA_HEADLESS=1` keeps the window off screen and muted, and stops update flows opening a browser, a file or an installer. Screenshots are taken over the DevTools protocol, so nothing ever takes focus.
- `SQUASHMEDIA_UPDATE_URL=http://127.0.0.1:<port>` points update checks at a pretend release on this computer. Anything that isn't `127.0.0.1`, `localhost` or `[::1]` is ignored, and downloads go into the settings folder instead of Downloads.

### Screenshots

The README and user guide pictures come from the real app:

```bash
npm run dist:dir
node scripts/screenshots/make-samples.mjs <samples folder>
node scripts/screenshots/capture.mjs <path to SquashMedia.exe> <samples folder> <out folder> docs dark
```

`make-samples.mjs` draws synthetic landscapes and test-pattern videos (safe to publish) and a cut-off JPEG to show a failure. `docs` takes the guide set in light; `light` and `dark` take a review set of every state.

After `npm run build`, the command line and MCP server run from `out/main/cli.js`:

```bash
ELECTRON_RUN_AS_NODE=1 npx electron out/main/cli.js help
ELECTRON_RUN_AS_NODE=1 npx electron out/main/cli.js mcp     # MCP over stdio
```

### Making a release

1. Change `version` in `package.json` (and `package-lock.json`, with `npm version <x.y.z> --no-git-tag-version`) and merge it into `main`.
2. Create a release on GitHub with a new tag such as `v0.6.0` on `main`, and paste `.github/release-notes/v0.6.0.md` (or the file for your version) into its notes. The app shows them under What's new. Keep it a normal published release, not a draft or pre-release: copies look at `releases/latest`.
3. The workflow builds every platform and attaches the installers to the release, with `latest.yml` and `latest-linux.yml`, plus the exact FFmpeg source (GPL). Installed copies use the `.yml` files to update themselves, so leave them in place.
4. When every platform has finished, the **Checksums** job attaches `SHA256SUMS.txt`. Copies that can't replace themselves (portable, Mac, .deb) only see a new version once that file is there, so if a platform job fails, re-run it and let Checksums finish.
5. Before the first release that relies on it, rehearse a self-update on an installed Windows copy: it is the one path the tests can't run.

### How the code is laid out

```text
src/
├── main/                      Electron main process
│   ├── index.ts               window, taskbar progress, notifications, quit guard
│   ├── hardware.ts            CPU, GPU and RAM detection, encoder test runs
│   ├── systemMonitor.ts       live CPU, GPU and encoder load
│   ├── power.ts               sleep or shut down when a run is done
│   ├── preferences.ts         the Settings window's options, shared through preferences.json
│   ├── appPaths.ts            the settings folder, worked out without Electron
│   ├── trash.ts               Recycle Bin / Trash, and finding files there again
│   ├── watcher.ts             watch folders
│   ├── updater.ts             update checks, downloads and installs
│   ├── updateCore.ts          release file names, SHA256SUMS.txt, checked downloads (no Electron)
│   ├── logger.ts              the log file: rotation, retention, size cap
│   ├── services/
│   │   ├── imageProcessor.ts  sharp pipelines, target-size search, previews
│   │   ├── heic.ts            HEIC decoding through FFmpeg, keeping EXIF
│   │   ├── jpegStrip.ts       lossless JPEG metadata removal
│   │   ├── bmp.ts             BMP decoder (sharp's libvips has none)
│   │   ├── videoProcessor.ts  ffprobe, FFmpeg arguments, two-pass, trims, previews
│   │   ├── etaCalculator.ts   hardware speed model, live ETA, per-PC calibration
│   │   ├── jobQueue.ts        photo and video lanes, safe saving, run totals
│   │   ├── history.ts         the record of every file written, and undo
│   │   ├── friendlyErrors.ts  plain-English error messages
│   │   ├── mediaResolver.ts   expands dropped folders and reads media info
│   │   └── outputPaths.ts     output naming rules
│   ├── automation/            the engine without a window, and option parsing
│   ├── cli/                   the squashmedia command
│   ├── mcp/                   the MCP server and its tools
│   ├── integrations/          connecting AI apps, installing the command
│   └── ipc/handlers.ts        messages between the window and the main process
├── preload/index.ts           the window.api bridge
├── renderer/src/              the interface
└── shared/                    types, codec tables, presets, name patterns, formatting
build/installer.nsh            adds the right-click menu and Send to entry on Windows
scripts/screenshots/           sample media and hidden, muted screenshots of the real app
```

The build uses [electron-vite](https://electron-vite.org), so its config is `electron.vite.config.ts`. Packaging settings are in `electron-builder.json5`.
