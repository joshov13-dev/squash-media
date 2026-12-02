# SquashMedia

SquashMedia makes photos and videos smaller. You drop files in, check the before and after side by side, and press one button. It runs on Windows 10 and 11, macOS and Linux.

With the default settings most photos and videos from phones and cameras shrink by half or more, and the difference is hard to see. That isn't guaranteed for every file: something that was already compressed hard may barely shrink, and a low quality setting or a small size limit will show. Your originals are kept unless you choose otherwise, and if a new copy would come out bigger, SquashMedia keeps the original instead. Use the side-by-side comparison to check before you commit.

It does the job of two well-known free tools in one window: Caesium for photos and HandBrake for videos. Nothing is uploaded anywhere. Everything happens on your own computer.

![SquashMedia comparing an original photo with the compressed version. The compressed file is 82% smaller.](docs/screenshots/compare.png)

## Contents

- [Install it](#install-it)
- [Quick start](#quick-start)
- [Guides](#guides)
- [Legal](#legal)

## Install it

SquashMedia's code and downloads live on GitHub, in the project called **squash-media**. Open the [latest release page](https://github.com/joshov13-dev/squash-media/releases/latest) and scroll down to **Assets**. Pick the file for your computer from the table, then follow the steps for it below. Ignore the two **Source code** files; those are for programmers. If the Source code files are the only ones you can see, the release is brand new and its downloads are still being built. Wait ten minutes and refresh the page.

| Your computer | Download |
| --- | --- |
| Windows | `SquashMedia-Setup-0.5.0-x64.exe` (the version number may be higher) |
| Mac with an Apple chip (M1, M2, M3, M4...) | `SquashMedia-0.5.0-mac-arm64.dmg` |
| Older Mac with an Intel chip | `SquashMedia-0.5.0-mac-x64.dmg` |
| Linux (Ubuntu, Mint, Debian) | `SquashMedia-0.5.0-amd64.deb` |
| Other Linux | `SquashMedia-0.5.0-x86_64.AppImage` |

The downloads are big (about 160 MB on Windows, 160 to 180 MB on a Mac and 210 MB on Linux, measured on version 0.4.0) because each one contains everything it needs, including its own copy of FFmpeg for video. Once installed it takes about 650 MB of disk space (measured on Linux). Nothing else needs installing. Apart from checking GitHub for new versions (which you can turn off), it doesn't go online.

Not sure which Mac you have? Click the Apple menu at the top left and choose **About This Mac**. If it says **Chip: Apple M...**, take the arm64 one. If it says **Processor: Intel**, take x64.

### Windows

1. Open your Downloads folder and double-click the Setup file you just downloaded.
2. Windows will probably show a blue box that says **Windows protected your PC**. Don't worry: Windows shows this for any new program that hasn't paid for a code-signing certificate, and SquashMedia hasn't (yet). To get past it:
   - Click the small underlined words **More info**, just under the message. At first the only button is **Don't run**, so it's easy to miss.
   - The box now shows the file name and a second button, **Run anyway**. Click **Run anyway**.

   You only need to do this once. Later versions install themselves (see [Updates](#updates)).
3. The installer asks a couple of questions. The answers it already has are fine, so keep clicking **Next**, then **Install**, then **Finish**.
4. SquashMedia opens. Next time, click the Start button and type `SquashMedia`, or use the shortcut on your desktop.

**Would rather not install anything?** Download `SquashMedia-Portable-0.5.0-x64.exe` instead and double-click it. You'll get the same blue box the first time: click **More info**, then **Run anyway**. It runs straight away without installing, but it opens a few seconds slower each time, doesn't update itself, and can't add the right-click menu in File Explorer or connect to AI apps.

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

- **The .deb file** (Ubuntu, Linux Mint, Debian, Pop!_OS): double-click it and click **Install**, or run `sudo apt install ./SquashMedia-0.5.0-amd64.deb` in the folder you downloaded it to. SquashMedia then appears in your apps menu.
- **The AppImage** (any other Linux): right-click it, open **Properties**, tick **Allow executing file as program**, then double-click it. Or in a terminal: `chmod +x SquashMedia-*.AppImage && ./SquashMedia-*.AppImage`. The AppImage can't connect to AI apps, because it moves each time it runs; use the .deb for that.

### Updates

SquashMedia checks for a new version when it starts and every few hours after that.

- **Installed on Windows, or the Linux AppImage:** the new version downloads in the background. When it's ready, **Restart to update** appears at the top of the window. Click it, or just carry on: it installs the next time SquashMedia starts.
- **Mac, the Windows portable version and the .deb:** these can't replace themselves, so a dot appears on **Settings**. Open **Settings**, then **Updates**, and click **Download** to get the new version from the release page.

You can turn the checks off, or check straight away, in **Settings** > **Updates**.

## Quick start

1. Open SquashMedia and pick **Simple** or **Normal** view (you can change it later).
2. Drag photos, videos or whole folders onto the window.
3. In Normal view, click a photo to compare the original with the compressed version, or click **Preview sample** on a video.
4. Press **Compress**. New files are saved next to the originals with `_compressed` added to the name, and your originals are left alone.

The [user guide](docs/USER-GUIDE.md) goes through each step with screenshots.

## Guides

| Guide | What's in it |
| --- | --- |
| [Using SquashMedia](docs/USER-GUIDE.md) | Compressing step by step, using your graphics card, watch folders, history and undo, common jobs, every setting, keyboard shortcuts |
| [AI apps and the command line](docs/AI-AND-COMMAND-LINE.md) | Connecting Claude, Cursor, VS Code and other AI apps, and the `squashmedia` command |
| [Something went wrong](docs/TROUBLESHOOTING.md) | Install warnings, failed files, slow videos, getting the log |
| [Developing SquashMedia](docs/DEVELOPING.md) | Building, testing, releasing and the code layout |

## Legal

SquashMedia is [MIT licensed](LICENSE) and comes with no warranty. Everything happens on your own computer: nothing is uploaded, and the only thing it checks online is whether there's a new version, which you can turn off. **Always keep your own backups of anything irreplaceable before compressing it.**

The full disclaimer, privacy details and third-party notices are in [docs/LEGAL.md](docs/LEGAL.md). To report a security issue, see [SECURITY.md](SECURITY.md).
