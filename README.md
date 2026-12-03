<p align="center"><img src="docs/banner.svg" alt="SquashMedia: smaller photos and videos, on your own computer." width="100%"></p>

# SquashMedia

SquashMedia makes photos and videos smaller. Drop files in, check the before and after side by side, and press one button. It runs on Windows 10 and 11, macOS and Linux, and nothing is uploaded anywhere.

With the default settings most photos and videos from phones and cameras shrink by half or more, and the difference is hard to see. That isn't guaranteed for every file: something already compressed hard may barely shrink, and a low quality setting or a small size limit will show. Your originals are kept unless you choose otherwise, and if a new copy would come out bigger, SquashMedia keeps the original instead.

![The SquashMedia window after a run. Each file has a price tag with its old size crossed out, its new size, and a yellow sticker with the saving.](docs/screenshots/done.png)

| | |
| --- | --- |
| **Drop and go** | Files, whole folders and iPhone photos (HEIC). Pick what they're for: same look, up to 1080p, sharing online, smallest, Discord, email or best quality. |
| **See before you save** | Drag across any photo to compare the original with the result, or preview a few seconds of a video. |
| **Safe by default** | New copies go next to your originals. Replace mode sends originals to the Recycle Bin, and History can undo any run. |
| **Fast on big piles** | Uses your graphics card for video when it can (NVIDIA, Intel, AMD, Apple), and can watch folders so new files are done for you. |

## Contents

- [Install it](#install-it)
- [Updates](#updates)
- [Quick start](#quick-start)
- [More screenshots](#more-screenshots)
- [Guides](#guides)
- [Licence, terms and disclaimer](#licence-terms-and-disclaimer)

## Install it

SquashMedia's code and downloads live on GitHub, in the project called **squash-media**. Open the [latest release page](https://github.com/joshov13-dev/squash-media/releases/latest) and scroll down to **Assets**. Pick the file for your computer from the table, then follow the steps for it below. Ignore the two **Source code** files and the FFmpeg source files; those are for programmers. If the Source code files are the only ones you can see, the release is brand new and its downloads are still being built. Wait ten minutes and refresh the page.

| Your computer | Download |
| --- | --- |
| Windows | `SquashMedia-Setup-0.6.0-x64.exe` (the number changes with each version) |
| Mac with an Apple chip (M1, M2, M3, M4...) | `SquashMedia-0.6.0-mac-arm64.dmg` |
| Older Mac with an Intel chip | `SquashMedia-0.6.0-mac-x64.dmg` |
| Linux (Ubuntu, Mint, Debian) | `SquashMedia-0.6.0-amd64.deb` |
| Other Linux | `SquashMedia-0.6.0-x86_64.AppImage` |

The downloads are big (about 160 MB on Windows, 160 to 180 MB on a Mac and 210 MB on Linux) because each one contains everything it needs, including its own copy of FFmpeg for video. Once installed it takes about 650 MB of disk space. Nothing else needs installing. Apart from checking GitHub for new versions (which you can turn off), it doesn't go online.

Not sure which Mac you have? Click the Apple menu at the top left and choose **About This Mac**. If it says **Chip: Apple M...**, take the arm64 one. If it says **Processor: Intel**, take x64.

**The first time it opens**, SquashMedia shows its terms and asks whether you want it light, dark or the same as your computer. It shows the terms again every six months, and whenever they change.

![The first-launch window: the terms in short, a choice of light, dark or same as my computer, a box to accept the terms and a Continue button.](docs/screenshots/first-launch.png)

### Windows

1. Open your Downloads folder and double-click the Setup file you just downloaded.
2. Windows will probably show a blue box that says **Windows protected your PC**. Windows shows this for any new program that hasn't paid for a code-signing certificate, and SquashMedia hasn't (yet). To get past it:
   - Click the small underlined words **More info**, just under the message. At first the only button is **Don't run**, so it's easy to miss.
   - The box now shows the file name and a second button, **Run anyway**. Click **Run anyway**.

   You only need to do this once. Later versions install themselves (see [Updates](#updates)).
3. The installer asks a couple of questions. The answers it already has are fine, so keep clicking **Next**, then **Install**, then **Finish**.
4. SquashMedia opens. Next time, click the Start button and type `SquashMedia`, or use the shortcut on your desktop.

**Would rather not install anything?** Download `SquashMedia-Portable-0.6.0-x64.exe` instead and double-click it. You'll get the same blue box the first time: click **More info**, then **Run anyway**. It runs straight away without installing, but it opens a few seconds slower each time, can't add the right-click menu in File Explorer, and can't connect to AI apps. It can still fetch new versions for you.

**Removing it:** open **Settings**, then **Apps**, find **SquashMedia** and click **Uninstall**. Your photos and videos are not touched.

### Mac

SquashMedia isn't notarised by Apple, because that needs a paid Apple developer account. It is signed "ad hoc", which is enough for it to run on Apple silicon Macs, but macOS still stops it the first time you open it. You only need to get past this once.

1. Double-click the `.dmg` file in your Downloads folder. A window opens with the SquashMedia icon and your Applications folder.
2. Drag SquashMedia onto the Applications folder, then close the window.
3. Open your Applications folder and double-click SquashMedia. macOS says it can't check the app, or that it can't be opened. Click **Done** (not **Move to Bin**).
4. Open **System Settings**, go to **Privacy & Security** and scroll down to **Security**. Next to the message about SquashMedia, click **Open Anyway**, enter your password if asked, then click **Open**.

   On macOS 14 (Sonoma) and earlier you can skip step 4: **right-click** SquashMedia, choose **Open**, then click **Open** in the box that appears.
5. If macOS says the app **is damaged and can't be opened**, and there's no **Open Anyway** button, open the **Terminal** app, paste this line, press Return, and open SquashMedia again. It removes the "downloaded from the internet" mark that macOS puts on the app.

   ```bash
   xattr -dr com.apple.quarantine /Applications/SquashMedia.app
   ```

**Removing it:** drag SquashMedia from Applications to the Bin.

### Linux

- **The .deb file** (Ubuntu, Linux Mint, Debian, Pop!_OS): double-click it and click **Install**, or run `sudo apt install ./SquashMedia-0.6.0-amd64.deb` in the folder you downloaded it to. SquashMedia then appears in your apps menu.
- **The AppImage** (any other Linux): right-click it, open **Properties**, tick **Allow executing file as program**, then double-click it. Or in a terminal: `chmod +x SquashMedia-*.AppImage && ./SquashMedia-*.AppImage`. The AppImage can't connect to AI apps, because it moves each time it runs; use the .deb for that.

## Updates

SquashMedia checks for a new version when it starts and every few hours after that. When there is one, a strip appears under the green bar with **What's new**, **Skip this version**, and a cross to hide it until next time.

![The update strip under the green bar: a new version is out, with Download, Skip this version and a close button.](docs/screenshots/update.png)

- **Installed on Windows, or the Linux AppImage:** the new version downloads in the background. Click **Restart to update**, or carry on: it installs the next time SquashMedia starts.
- **Mac, the Windows portable version and the .deb:** these can't replace themselves. Click **Download** and SquashMedia saves the right file for your computer to your Downloads folder, then checks it against the release's list of checksums. A Mac then opens the disk image, a .deb opens in your software installer, and the portable version shows you the new file to run.

The checksum check proves the file arrived whole and matches what the release lists. It isn't a signature, so it can't prove who made the release.

**Skip this version** keeps quiet about that version until a newer one comes out. To see it again, or to check straight away, open **Settings** > **Updates** and click **Check now**. You can turn the checks off there too.

**Coming from 0.5.0 on Linux (AppImage)?** That version can't update itself, so download the new one from the [latest release page](https://github.com/joshov13-dev/squash-media/releases/latest) once. Later versions update as described above.

## Quick start

1. Open SquashMedia and drag photos, videos or whole folders onto the window (or click **Add files**).
2. On the right, pick what they're for. Not sure? Leave it on **Same look**.
3. Click a photo to compare the original with the result. For a video, click **Preview sample**.
4. Press **Compress**. Each file's tag counts up, then shows its new size and the saving. New files are saved next to the originals with `_compressed` added to the name.

Everything else (format, quality, size limits, trimming videos, file names) is under **Fine-tune**, and the **Custom** tile saves your own settings as presets. The [user guide](docs/USER-GUIDE.md) goes through each step with screenshots.

## More screenshots

| | |
| --- | --- |
| ![The empty window: drop photos or videos here, with Add files and Add folder buttons.](docs/screenshots/empty.png) | ![Comparing the original photo with the compressed one, split down the middle, with the saving under the picture.](docs/screenshots/compare.png) |
| Ready for files | Before and after |
| ![The Fine-tune panel on the Videos tab, with trim, codec, encoder and quality settings.](docs/screenshots/finetune-videos.png) | ![A Discord run: each tag says whether the file fits under 10 MB.](docs/screenshots/discord.png) |
| Fine-tune | Size limits |
| ![The same window in the dark theme, part way through a run.](docs/screenshots/dark.png) | ![The History window, listing files from one run with an Undo button.](docs/screenshots/history.png) |
| Dark theme | History and undo |

## Guides

| Guide | What's in it |
| --- | --- |
| [Using SquashMedia](docs/USER-GUIDE.md) | Compressing step by step, using your graphics card, watch folders, history and undo, common jobs, every setting, keyboard shortcuts |
| [AI apps and the command line](docs/AI-AND-COMMAND-LINE.md) | Connecting Claude, Cursor, VS Code and other AI apps, and the `squashmedia` command |
| [Something went wrong](docs/TROUBLESHOOTING.md) | Install warnings, failed files, slow videos, updates, getting the log |
| [Developing SquashMedia](docs/DEVELOPING.md) | Building, testing, releasing and the code layout |
| [Legal](docs/LEGAL.md) | Licence, terms, privacy and third-party notices |

## Licence, terms and disclaimer

SquashMedia's own code is [MIT licensed](LICENSE). Copyright © 2026 Josh.

It is free software provided **as is, with no warranty**, and the author isn't liable for lost or damaged files, to the extent the law allows. **Keep your own backups of anything you can't replace, and check the results before you delete or replace originals.** You are responsible for having the right to process the photos and videos you use it on. The full terms are in [DISCLAIMER.md](DISCLAIMER.md); the app asks you to accept them on first launch, every six months, and whenever they change.

Nothing is uploaded. The only thing SquashMedia checks online is whether there's a new version, and you can turn that off. Details are in [docs/LEGAL.md](docs/LEGAL.md).

SquashMedia includes FFmpeg, licensed under the GNU GPL version 3, plus libvips, sharp and other open source parts. Their licences and FFmpeg's source offer are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md), and the app lists them under **Settings** > **About and licences**. To report a security issue, see [SECURITY.md](SECURITY.md).
