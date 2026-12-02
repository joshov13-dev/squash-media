# SquashMedia: rules for AI assistants

SquashMedia is a desktop app (Electron, React 19, TypeScript, Tailwind v4) that makes photos and videos smaller on the user's own computer, with sharp/libvips for photos and a bundled FFmpeg for video. It also has a command line (`squashmedia`) and an MCP server for AI apps. Read this before changing anything.

## Commands

```bash
npm ci                       # install
npm run fetch:ffmpeg         # pinned FFmpeg into binaries/ (needed for video tests and builds)
npm run check                # typecheck + lint + tests (under 30 s)
npm run fix                  # format and apply safe lint fixes
npm run typecheck
npm test                     # vitest, headless
npm run build                # electron-vite build + THIRD_PARTY_LICENSES.txt
npm run dist:dir             # unpacked app in release/<version>/ (fast local check)
npm run dist:win             # installer + portable exe (dist:mac, dist:linux for the others)
```

Run `npm run check` before every commit. Biome formats on save in VS Code; `npm run fix` does the same from the command line. Formatting-only commits go in `.git-blame-ignore-revs`. Code layout, environment variables and release steps are in [docs/DEVELOPING.md](docs/DEVELOPING.md).

## Hard rules

1. **Never break installed copies.**
   - Do not change `appId` (`com.squashmedia.app`), `productName` or any `artifactName` in `electron-builder.json5`.
   - Leave the `latest.yml` / `latest-linux.yml` / `SHA256SUMS.txt` release flow alone. The updater (`src/main/updateCore.ts`) rebuilds file names from those patterns.
   - Saved data must keep loading: goal, preset and setting ids, `preferences.json`, `history.json`, `terms.json`, and the renderer's persisted store. That store is versioned in `src/renderer/src/store/settingsStore.ts`; add a migration when its shape changes.
2. **Ask before anything public or irreversible.** No merge, tag, release, force-push or history rewrite without the owner's explicit yes in chat. One branch and one PR per piece of work.
3. **Testing must never show a window or make a sound.** The owner may be in a game. Run the app with `SQUASHMEDIA_HEADLESS=1` (hidden, muted, no browser/installer/file opening) and drive it over the DevTools protocol, as `scripts/screenshots/capture.mjs` does. Never capture the real screen, never use Win32/GUI automation, never run an installer. Test update flows with `SQUASHMEDIA_UPDATE_URL=http://127.0.0.1:<port>`, which is loopback only and downloads into the settings folder.
4. **Nothing personal ships or gets pushed.**
   - No user-folder paths, real names or personal emails in source, build output, screenshots, logs, commit messages or PR text.
   - Commits use the GitHub no-reply address.
   - Screenshots use the synthetic samples from `scripts/screenshots/make-samples.mjs`.
   - Before a release, scan `app.asar` for `C:/Users/`, `/Users/` and `/home/`.
5. **Licences stay correct.**
   - New runtime packages must have a licence on the `ALLOWED` list in `scripts/third-party-licenses.mjs`; the build fails otherwise.
   - FFmpeg is GPL-3.0 and pinned with SHA-256 in `scripts/fetch-ffmpeg.mjs`. If the pin changes, update the source URLs in `.github/workflows/build.yml` and `THIRD-PARTY-NOTICES.md` to match.
   - If `DISCLAIMER.md` changes in a way users should see, bump `TERMS_VERSION` in `src/shared/terms.ts`.
6. **Originals are sacred.**
   - Replace mode moves the original aside, swaps the new file in, then sends the original to the Recycle Bin, rolling back on failure.
   - Temp files are tracked and removed.
   - A file that fails or would grow keeps its original.
   - Do not weaken any of this, and test data-loss paths with real files in temp folders, never the owner's files.
7. **Security.**
   - IPC handlers validate paths (`assertMediaPath`, `assertJob`).
   - External links go through the allowlist in `src/main/index.ts`.
   - AI apps can't use Replace mode unless the user turns on `aiCanReplace`.
   - Update downloads are only used after their SHA-256 matches, and their names are rebuilt from the version, never taken from the checksum list.

## Writing and design

- **UI text** is plain UK English:
  - sentence case, short;
  - no em dashes, no filler words;
  - say what happened and what to do next;
  - error messages come from `src/main/services/friendlyErrors.ts`, with the technical text behind Copy details.
- **Design rules** are in [DESIGN.md](DESIGN.md) and the product brief in [PRODUCT.md](PRODUCT.md):
  - the green shell bar and shelf-tag world;
  - yellow only for savings, red only for failures;
  - Barlow Condensed for sizes only;
  - radius 8px or less.
  - After UI changes, re-take screenshots with the capture script and look at both themes.
- **Docs** for users are `README.md` and `docs/*.md`. Update them, and `src/renderer/src/components/HelpPopover.tsx`, when the UI changes.

## Releasing

Follow "Making a release" in [docs/DEVELOPING.md](docs/DEVELOPING.md):

1. Bump the version.
2. Add release notes in `.github/release-notes/vX.Y.Z.md`.
3. Merge to `main`, then publish a normal (not draft, not pre-release) GitHub release.
4. Wait for every platform job and then **Checksums**. macOS runners are sometimes unavailable; re-run that job if it fails to start.
5. Update [CHANGELOG.md](CHANGELOG.md).
