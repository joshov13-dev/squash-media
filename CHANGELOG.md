# Changelog

Each version's downloads are on its [release page](https://github.com/joshov13-dev/squash-media/releases). Versions up to 0.4.0 were called SquashForge.

## 0.6.1 (2 December 2026)

- **Up to 1080p** goal: videos above 1080p come down to 1080p (short side, so portrait works too), smaller ones keep their size, all in high-quality H.265 with the original frame rate and audio. `--goal 1080p` on the command line.
- Tests confirm Replace mode never swaps in a bigger file; the user guide says so.

## 0.6.0 (2 December 2026)

- **One window** replaces the Simple and Normal views. Files sit on a shelf with price tags showing the old size, the new size and the saving. Goals are six tiles; everything else is under Fine-tune.
- **Light, dark or system theme**, chosen on first launch.
- **Updates for every copy.**
  - Installed Windows and AppImage copies update themselves; that never worked before 0.6.0.
  - Portable, Mac and .deb copies download the new version in one click, checked against `SHA256SUMS.txt`.
  - There's an update strip with What's new and Skip this version.
- **Damaged photos fail** instead of being saved half grey and counted as a saving.
- **Reliability:**
  - Replace mode rolls back if a step fails.
  - History and settings saves can no longer clash or corrupt each other.
  - Stalled videos are stopped, and temp files are cleaned up.
  - Very large photos are limited to what fits in memory.
- **Terms** are shown on first launch and every six months. Full licences ship with the app, and the exact FFmpeg source is attached to each release.
- Accessibility: AA contrast in both themes, arrow keys in choice groups, and failure reasons reachable by keyboard.

## 0.5.0 (26 September 2026)

- Renamed to SquashMedia.
- Simple view, a first-run view chooser, and only the settings that apply to the files you added.

## 0.4.0 (26 September 2026)

- A log file for troubleshooting, copied or opened from Settings, or `squashforge logs`.

## 0.3.0 (25 September 2026)

- Connect an AI app (Claude, Cursor, VS Code and more), and a command line.
- macOS and Linux builds, auto-updates, watch folders, History with undo, and HEIC support.

## 0.2.0 (24 September 2026)

- Uses the graphics card for video by default.
- A Settings window and a Quick tab of one-click presets.

## 0.1.0 (24 September 2026)

- First release, for Windows.
