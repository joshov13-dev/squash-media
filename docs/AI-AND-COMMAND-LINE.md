# AI apps and the command line

SquashMedia can be driven by an AI app or from a terminal as well as from its window. [Back to the README](../README.md).

## Let an AI app do it for you

If you use an AI app such as Claude, Cursor, VS Code's Copilot or LM Studio, you can connect SquashMedia to it and just ask. For example:

- "Shrink every video in my Downloads folder to 1080p"
- "Make the photos in Desktop\Wedding small enough to email"
- "Convert these HEIC photos to JPEG and put them in a new folder"
- "How much space would I save compressing my Videos folder?"

The AI app runs SquashMedia on your computer, so your photos and videos are never uploaded. The AI only sees file names, sizes and the results. It follows the same rules as the window: copies are saved next to the originals unless you ask for something else, it only replaces originals if you clearly ask it to, and every run can be undone from **History**.

### Connecting an app

![The AI and command line section of Settings, with Claude connected and Cursor, Claude Code and LM Studio ready to connect.](screenshots/ai-apps.png)

1. Install SquashMedia with the Setup file (Windows), from the disk image into Applications (Mac), or with the .deb (Linux). The portable version and the AppImage can't be connected.
2. Open **Settings** and choose **AI and command line**. SquashMedia lists the AI apps it found on your computer.
3. Click **Connect** next to the app. SquashMedia adds itself to that app's settings and keeps a copy of the old settings file next to it, ending in `.before-squashmedia`.
4. Restart the AI app (the message tells you exactly what to do). You should now see SquashMedia's tools in the app, and you can start asking.

SquashMedia can connect itself to **Claude** (the desktop app), **Claude Code**, **Cursor**, **VS Code** (Copilot in agent mode), **Windsurf**, **LM Studio**, **Gemini CLI** and **Codex CLI**. Click **Remove** to take it out again.

Any other app that supports MCP servers works too. Open **Another AI app, or setting it up by hand** in the same section and copy the settings into that app's MCP settings.

### What the AI can do

SquashMedia gives the AI app these tools. The app usually asks you before using them.

| Tool | What it does |
| --- | --- |
| get_capabilities | Tells the AI what SquashMedia can do on this computer: goals, file types and which graphics card encoders work. |
| inspect_media | Reads files or folders and reports sizes, resolutions, durations and formats. Changes nothing. |
| estimate_size | Tries the settings on one file and reports the likely size (and for video, how long it will take). Saves nothing. |
| compress_media | Compresses files and folders. It can do a dry run first, to show what would happen. |
| get_compression_status | Progress, time left and results for a batch that is still running. |
| cancel_compression | Stops a batch. Finished files are kept. |
| list_history | Recent runs from the window, watched folders, the command line and AI apps. |
| undo_compression | Undoes a run, or some of its files. |

Keep the AI app open while a long batch runs: closing it stops the batch (files that already finished are kept).

## The squashmedia command

For scripts, or if you like typing, SquashMedia has a command line tool. It uses the same goals as the tiles in the window, the same settings folder as the window, and its runs appear in **History**.

To install it, open **Settings**, choose **AI and command line**, and click **Install the squashmedia command**. Then open a new terminal window (Command Prompt or PowerShell on Windows).

```text
squashmedia compress "D:\Phone backup" --goal share
squashmedia compress clip.mov --goal discord
squashmedia compress ~/Videos --resolution 1080p --out ~/Videos/small
squashmedia compress *.png --format webp --quality 80 --dry-run
squashmedia inspect ~/Pictures
squashmedia history
squashmedia undo 7042d418-cli
squashmedia help
```

| Option | What it does |
| --- | --- |
| `--goal` | `smaller` (default), `1080p`, `share`, `smallest`, `discord`, `email` or `quality` |
| `--out <folder>` | Save copies into this folder, keeping subfolders |
| `--replace` | Replace the originals, which go to the Recycle Bin |
| `--name <pattern>` | Name pattern, for example `"{date} {name}"` |
| `--target <size>` | Largest size for each file, for example `500KB` or `10MB` |
| `--format`, `--quality`, `--max-size`, `--lossless`, `--keep-metadata` | Photo settings |
| `--codec`, `--crf`, `--resolution`, `--fps`, `--encoder`, `--no-audio` | Video settings |
| `--dry-run` | Show what would happen without writing anything |
| `--json` | Print the result as JSON, for scripts |

It exits with 0 when everything worked, 1 when a file failed and 2 when the command itself was wrong.
