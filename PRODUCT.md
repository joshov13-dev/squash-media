# Product

<!-- impeccable:product-schema 1 -->

Written from the owner's brief and the repository on 2 December 2026. The owner asked for the redesign and delegated visual choices ("you choose what fits best"); facts marked *(inferred)* come from the brief and code, not an interview.

## Platform

web

## Users

People with a pile of photos or videos that are too big: phone and camera files to email, post on Discord, upload to a site, or keep on a full drive. Many are not technical and do not know what a codec, CRF or WebP is. *(inferred from the README and the owner's brief: "any non-technical user can pick it up immediately")*

A smaller group runs big batches overnight, uses watch folders for camera uploads, or drives it from an AI app or the command line.

## Product Purpose

Make photos and videos smaller on the person's own computer, with a before/after check, in a few clicks. Success: someone drops files in, picks what they are for, presses one button, and gets smaller files that look the same, with their originals untouched.

## Positioning

One local window that does the jobs of Caesium (photos) and HandBrake (videos), with plain-language goals instead of encoder settings, a live before/after comparison, undo for every run, and the same engine available to AI apps and scripts. Nothing is uploaded.

## Operating Context

- **Desktop app:** an Electron app on Windows 10/11, macOS and Linux. People often run it while doing something else, including games and video calls, so it must never steal focus and must stay quiet.
- **Typical input:** a folder dragged from File Explorer or Finder. Batches range from 2 to thousands of files, and video jobs can run for hours.
- **Saving:** results go next to the originals, into a chosen folder, or replace the originals (which go to the bin, with History to undo).
- **Watch folders:** compress new files in the background while the window is minimised.

## Capabilities and Constraints

- **Goals:** smaller (same look), share online, smallest, Discord (10 MB), email (20 MB), best quality. Goal ids, preset ids and settings keys must not change: the CLI, AI server and saved watch folders use them.
- **Photos:** JPEG, PNG, WebP, AVIF, HEIC and more, with quality, lossless, max size, resize and metadata stripping.
- **Videos:** H.264, H.265, AV1 and VP9, with graphics-card encoders, trimming, target size and resolution.
- **Output naming:** patterns, per-file overrides, History and undo, "when done" sleep or shut down, and a log for troubleshooting.
- **Before any compression:** a terms step on first run and every six months.
- **Themes:** light, dark and system, picked on first launch (system preselected).
- **Packaging:** installed copies update themselves. The app ID, artifact names and saved-data formats must stay compatible.

## Brand Commitments

- **Name and author:** "SquashMedia", by Josh. MIT licensed.
- **Theme:** the owner wants light, dark and follow-the-system, chosen on first launch.
- **Logo:** may be redesigned.

## Evidence on Hand

- Real app behaviour and copy in `src/`.
- Screenshots of the 0.5.0 interface in `docs/screenshots/`. These are the old look, used as evidence only.
- No testimonials, user counts or benchmarks exist. Do not invent them.

## Product Principles

1. The first screen asks for files, nothing else.
2. Plain goals over settings; every setting is still reachable, one step away.
3. Originals are sacred: say clearly where new files go and how to undo.
4. Show what happened per file (saved, kept, failed and why) without making people read.
5. Stay out of the way: no pop-ups, no focus stealing, no sound.

## Accessibility & Inclusion

- **Keyboard:** fully usable, with visible focus.
- **Readability:** text contrast meets WCAG AA in both themes.
- **Motion:** respects `prefers-reduced-motion`.
- **Errors:** details are reachable by keyboard and copyable.
