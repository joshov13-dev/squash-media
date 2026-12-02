---
name: SquashMedia
description: Local photo and video compressor where every finished file wears a shelf-edge price label.
colors:
  ground: "#e6e9ec"
  ground-dark: "#0f1312"
  panel: "#f3f5f7"
  panel-dark: "#161b19"
  raised: "#ffffff"
  raised-dark: "#1e2422"
  hover: "#e2e6ea"
  hover-dark: "#262e2b"
  press: "#d6dbe0"
  press-dark: "#303a36"
  line: "#d1d6db"
  line-dark: "#2a332f"
  ink: "#14181a"
  ink-dark: "#eef2ee"
  ink-2: "#444b50"
  ink-2-dark: "#b3bcb6"
  ink-3: "#62696e"
  ink-3-dark: "#8d968f"
  accent: "#14704e"
  accent-dark: "#4fc792"
  accent-2: "#1b8a61"
  accent-2-dark: "#39ab7b"
  accent-soft: "#d4ebdf"
  accent-soft-dark: "#1b3a2e"
  saving-ink: "#14704e"
  saving-ink-dark: "#6fd8a6"
  sticker: "#ffd23a"
  on-sticker: "#141414"
  danger: "#b42318"
  danger-dark: "#ff8d82"
  shell: "#145c43"
  on-shell: "#ffffff"
  on-shell-2: "#c9e6d8"
  on-shell-2-dark: "#a9cfbe"
  primary: "#14181a"
  primary-dark: "#f2f5f1"
  on-primary: "#ffffff"
  on-primary-dark: "#111514"
  primary-hover: "#2c3337"
  primary-hover-dark: "#ffffff"
typography:
  tag-now:
    fontFamily: "Barlow Condensed, Bahnschrift SemiCondensed, DIN Alternate, Arial Narrow, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.005em"
    fontFeature: "tnum, lnum"
  tag-was:
    fontFamily: "Barlow Condensed, Bahnschrift SemiCondensed, DIN Alternate, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.005em"
    fontFeature: "tnum, lnum"
  sticker:
    fontFamily: "Barlow Condensed, Bahnschrift SemiCondensed, DIN Alternate, Arial Narrow, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum, lnum"
  headline:
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.35
  meta:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  shell-bar:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.on-shell}"
    height: "44px"
    padding: "0 12px"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 12px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-compress:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: "44px"
  button-quiet:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 12px"
  button-quiet-hover:
    backgroundColor: "{colors.hover}"
  shelf-row:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
  shelf-tag:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.tag-now}"
    rounded: "{rounded.md}"
    padding: "4px 10px 4px 8px"
  sticker:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.on-sticker}"
    typography: "{typography.sticker}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  goal-tile:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    height: "68px"
  goal-tile-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.ink}"
  segmented:
    backgroundColor: "{colors.ground}"
    rounded: "{rounded.lg}"
    padding: "2px"
  segmented-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "28px"
---

# Design System: SquashMedia

## Overview

**Creative North Star: "The Shelf"**

A compression result is a price cut. Files sit as white tags on a cool neutral shelf under a grocer-green shell bar, and every finished file wears a shelf-edge label: the old size struck through, the new size large, a yellow "reduced" sticker carrying the saving.

The window is a dense desktop tool (13px body, 44px top bar, 6px gaps) built from three columns: the shelf of files, a preview, and a fixed 320px action column ending in one big Compress button. Everything other than the tags stays quiet so the numbers read at a glance. The dark theme is the same shop after hours; the shell bar keeps the same green in both themes because the window's own title-bar buttons sit on it.

**Key Characteristics:**
- Grocer-green shell bar, white tags, cool grey shelf ground.
- Condensed numerals for sizes and savings only; everything else in Segoe UI Variable.
- One colour, one job: yellow is savings, red is failure, green is selection and focus.
- Square-ish 6px tags and one-pixel rules; no large radii.
- State always sits in the same fixed right-hand cell of each row.

## Colors

A cool neutral shelf with one green accent and two strictly rationed signal colours. Utilities name the tokens `ember` (accent), `sage` (saving-ink) and `brick` (danger); the CSS variables are `--sm-*`. Light is the base key; `-dark` keys hold the dark theme where it differs.

### Primary
- **Grocer Green** (`accent`): selection, focus rings, the active goal tile's border and icon, the caret, and "own settings" notes. The job is "this is the one chosen".
- **Grocer Green Mid** (`accent-2`): filled tracks only (slider range, switch on, progress bars, meters).
- **Green Wash** (`accent-soft`): text selection, the active goal tile's fill, the slider's sweet-spot band.
- **Shell Green** (`shell`): the top bar only, identical in both themes. Text on it uses `on-shell` and `on-shell-2`; its buttons tint with white at 10 to 20%.

### Secondary
- **Reduced Yellow** (`sticker`, text `on-sticker`): the savings sticker and the sticker drawn in the logo. Same in both themes.
- **Saving Green** (`saving-ink`): the saved amount written as text (status bar "Saved 73.0 MB").

### Tertiary
- **Failure Red** (`danger`): a failed file, an error message, a size that went over its limit.

### Neutral
- **Shelf** (`ground`): window ground, input wells, the segmented control's track.
- **Panel** (`panel`): side columns, drawer, status bar, dialog footers.
- **Tag White** (`raised`): tags, rows, tiles, dialogs, popovers.
- **Hover / Press** (`hover`, `press`): interaction fills; `press` also draws empty tracks and thumbnail placeholders.
- **Rule** (`line`): every one-pixel border and divider.
- **Ink, Ink 2, Ink 3** (`ink`, `ink-2`, `ink-3`): text in three steps: content, secondary, meta and icons.
- **Till Black** (`primary`): the primary button and tooltips. It inverts to near white in dark.

### Named Rules
**The One Colour, One Job Rule.** Yellow appears only where a saving is shown. Red appears only where something failed or missed its limit. Green marks the current choice and focus. If a new signal needs a colour, it does not borrow one of these.

**The Same Green Rule.** The shell bar uses the one `shell` token in both themes; do not theme it.

## Typography

**Display Font:** Barlow Condensed 600 and 700, self-hosted (with Bahnschrift SemiCondensed, DIN Alternate, Arial Narrow)
**Body Font:** Segoe UI Variable Text (with Segoe UI, system-ui)

Headline and title roles are UI titles, not a display voice; their family is not fixed by this system (see the note in Do's and Don'ts).

**Character:** Shop-shelf numerals against a quiet native Windows text face. The condensed face is the price; the system face is the shop talking.

### Hierarchy
- **Tag now** (700, 19px, line-height 1, tabular lining): the new size, a progress percentage, or "?" in a tag.
- **Tag was** (600, 13px, line-height 1): the original size, struck through in `ink-3` once done.
- **Sticker** (700, 14px; 13px inline in video stats): the "−N%" saving.
- **Headline** (600, 22px): the empty-shelf prompt; 20px for the terms dialog title, 18px for the drop overlay.
- **Title** (600, 13 to 16px): dialog titles (16px), the drawer title (15px), panel and section headings (13px).
- **Body** (400, 13px, 1.45): base text.
- **Label** (500, 12px): buttons at small size, tiles, segmented options, field labels; hints at 12px regular in `ink-3`.
- **Meta** (400, 10 to 11px): the tag's "aim / fits / over" line (10px) and row status lines such as "Next up" (11px).

Other numbers in running text (counts, dimensions, the status bar) use the text face with tabular figures.

### Named Rules
**The Price Only Rule.** Barlow Condensed sets sizes, percentages and savings. It never sets a label, a heading or a button.

## Layout

A fixed desktop frame: 44px shell bar, a 32px status bar footer, and between them three columns on the `ground` shelf. The file shelf is 440px (500px at xl), the preview takes the remaining width, and the action column is 320px on `panel` with a 1px left rule. When the list is empty the shelf and preview give way to a centred drop zone (max 640px, 12vh from the top) drawn as a rule and three empty tag slots. Fine-tune is a 380px drawer from the right.

Rhythm: 6px between rows and between goal tiles, 10px row padding, 12px shelf gutters, 16px panel padding, 24px between action-column sections. Each shelf row puts its state in a fixed 150px right-hand cell so every tag lines up down the list.

## Elevation & Depth

Mostly flat. Tags, rows and tiles are separated by 1px `line` borders and the white-on-grey step, not shadows. Shadows appear only on things that float above the shelf: the stuck sticker, the selected segment, slider thumbs, tooltips, popovers, the finish banner, the drawer and dialogs. Overlays dim with `ground` at 75 to 85% (dialogs) or black at 25% (drawer). Exact shadow values are in `.impeccable/design.json`.

### Named Rules
**The Floating Only Rule.** A shadow means the element sits above the shelf (sticker, popover, dialog, drawer). Rows and tiles at rest never carry one.

## Shapes

Square-ish. Tags, rows, buttons, inputs and the segmented thumb use a 6px radius (`md`). Containers one level up (goal tiles, the Fine-tune card, segmented track, finish banner, dialogs, popovers) use 8px (`lg`). The sticker alone uses 4px (`sm`) and is rotated −3°. Fully round shapes are reserved for slider and progress tracks, thumbs, switches and status dots. Borders are always 1px; a dashed 1px border marks an empty tag slot.

## Components

### Shelf Tag (signature)
A shelf-edge label in the row's fixed right cell: `raised` fill, 1px `line` border, 6px radius, numbers right-aligned.
- **Pending:** was size above, "?" as the now value. With a size goal, a meta line reads "aim 10 MB".
- **In progress:** now slot counts up as "42%"; a 2px `accent` rule fills along the tag's bottom edge.
- **Done, smaller:** was size struck through, new size large, and the yellow sticker overhangs the top-right corner (offset up and right, −3°, small shadow) reading "−N%".
- **Done, not smaller:** no sticker; an 11px `ink-3` note reads "no change" or "N% bigger".
- **Limit goals:** "fits 10 MB" in `ink-3` when under, "over 10 MB" in `danger` when over.
- The same tag summarises a whole run in the finish banner.

### Reduced Sticker
Two forms: stuck on a tag (rotated, overhanging, shadowed, animated in) and flat inline in preview stats (no rotation, no shadow). Both use `sticker` on `on-sticker` in the tag face.

### Shelf Row
A 6px-radius white row: 44px thumbnail, file name (13px medium), source line (12px `ink-3`), state cell. At rest `raised` at 70% with a `line` border; hover goes full `raised`; selected gets an `accent` border. Row actions (show in folder, do again, remove or stop) appear in a small bordered toolbar on hover or focus. Other states in the cell: "Original kept" (bordered chip with a tooltip), "Failed" (red-bordered button opening a popover with the reason and Copy details), "Stopped" (plain `ink-3` text).

### Buttons
- **Shape:** 6px radius, 32px tall with a 13px medium label (small: 28px, 12px), icons 13 to 15px.
- **Primary:** `primary` fill, `on-primary` text; hover `primary-hover`. The Compress button is the full-width 44px version with the file count in its label.
- **Quiet:** `raised` fill; hover `hover`, active `press`. **Raised:** `hover` fill for buttons on white. **Plain:** text only, `ink-2`.
- **Shell buttons:** white text on green, hover white at 12%, "Add files" carries a resting white 10% fill.
- **Disabled:** 40% opacity.

### Goal Tiles
A 3×2 radio grid of 68px tiles: a 18px line icon over a two-word label, 8px radius, 1px `line` border on `raised`. Hover darkens the border to `ink-3`. Selected: `accent` border, `accent-soft` fill, icon in `accent`. Arrow keys move the choice. The full explanation is the tooltip.

### Segmented Control
A `ground` track (8px radius, 2px inset) of equal-width options; the active one is a `raised` 6px pill with a 1px ring and a faint shadow. Radio semantics with arrow keys.

### Inputs / Fields
Selects and number inputs are 32px `ground` wells with no border, 6px radius; focus and hover fill with `hover`. Switches are 32×18 tracks, `press` off and `accent-2` on, with an `ink` thumb. Sliders have a 4px `press` track, `accent-2` range and a 14px `ink` thumb. Focus is a 2px `accent` outline offset by 2px; number inputs show focus as a `hover` fill instead.

### Fine-tune Drawer
A 380px `panel` sheet from the right with a 1px left rule and a soft leftward shadow, titled "Fine-tune", tabbed by a segmented control (Photos, Videos, Names & saving).

### Finish Banner
An 8px `raised` card at the foot of the shelf: "N files done" (or "N of M files failed" in `danger`), elapsed time, the run's total shelf tag, Open folder, a History reminder, and Copy details when something failed.

### Motion
- **Sticker in:** 220ms, `cubic-bezier(0.16,1,0.3,1)`, from scale 1.35 and −8° to scale 1 and −3°. One press; nothing else moves.
- **Drawer in:** 200ms, same curve, from 24px right and transparent.
- **Sweep:** 1.2s indeterminate shimmer on progress bars with no progress stream; runs only when motion is allowed.
- Widths of progress fills ease over 300ms. Under `prefers-reduced-motion` every animation and transition collapses to 0.01ms, and the sticker and drawer animations are also gated to motion-safe.

## Do's and Don'ts

### Do:
- **Do** put every size, percentage and saving in Barlow Condensed with tabular lining figures, and nothing else.
- **Do** keep each row's state in the fixed right-hand cell, so tags line up.
- **Do** use 6px radius for tags, rows and controls, 8px for containers, 4px for the sticker, and 1px `line` rules for separation.
- **Do** show a saving with the yellow sticker and a missing saving with a plain grey note.
- **Do** write interface copy in plain words and sentence case: "Compress 3 files", "Original kept", "Changed your mind? History can undo it."
- **Do** name what a control does and where files go; say "Replace" and then say the originals go to the bin.
- **Do** keep the shell bar the same green in light and dark.

_Not canonized:_ the build sets headings in Segoe UI Variable Display, a system display face; that is a carried defect, not a rule for new surfaces.

### Don't:
- **Don't** use the sticker yellow for anything but a saving: no badges, update dots, highlights or warnings.
- **Don't** use red for anything but a failure, an error or a missed size limit.
- **Don't** put icons inside accent-tinted squares or circles as decoration. The only accent-tinted tile is the selected goal tile; the neutral thumbnail placeholder and the compare handle are not decoration.
- **Don't** use radii above 8px (no rounded-xl or rounded-2xl); fully round is only for tracks, thumbs, switches and status dots.
- **Don't** set labels, headings or buttons in the condensed tag face.
- **Don't** use em dashes or title case in interface copy.
- **Don't** add shadows to rows, tags or tiles at rest.
