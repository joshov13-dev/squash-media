# Something went wrong

Fixes for the problems people run into most. [Back to the README](../README.md).

### "Windows protected your PC"

This is expected, for both the installer and the portable version. Click the small underlined **More info** under the message, then the **Run anyway** button that appears. Step 2 of [the Windows instructions](../README.md#windows) goes through it.

### The Mac says SquashMedia "is damaged" or "can't be opened"

macOS says this about apps that aren't notarised by Apple, which SquashMedia isn't. Follow steps 3 to 5 of [the Mac instructions](../README.md#mac).

### It says a part of SquashMedia (FFmpeg) is missing or damaged

FFmpeg is the part of SquashMedia that reads and writes videos and iPhone (HEIC) photos. It is inside every download, so this means the copy on your computer is incomplete: usually an antivirus program removed or blocked a file, or the download was cut short. Other photos still work.

Download SquashMedia again from the [release page](https://github.com/joshov13-dev/squash-media/releases/latest) and reinstall it (or replace the portable file). If it happens again straight away, check your antivirus's quarantine list for files from SquashMedia and allow them.

### A file has red text under it

That file couldn't be compressed, and the red text says why in plain words. Hover over it to see the technical details. The usual causes:

- The file is open in another program. Close it and click the circular arrow next to the file to try again.
- The disk is full, or you picked a folder you can't save to. Choose another folder in the **Output** tab.
- The file is damaged. Check it opens in another program.
- The graphics card failed and so did the processor. That usually means the file is damaged or in an unusual format.

If you think it's a bug, hover over the file and click the clipboard button (**Copy the details**), or click **Copy details** in the box under the queue. Then paste it into a [new issue](https://github.com/joshov13-dev/squash-media/issues/new). It includes the file's details and your settings, but not its folder, which could include your name. For anything that isn't tied to one file, see [Getting the log](#getting-the-log) below.

### It says "Original kept"

The compressed version would have been bigger than the file you started with, so SquashMedia left the original as it was. This is normal for files that were already compressed hard.

### I can't find my files

Click **Help** at the top of the window. It tells you exactly where new files are being saved with your current settings. You can also click the folder icon that appears when you hover over a finished file, or look in **History**.

### I replaced my originals by mistake

Open **History**, find the run and click **Undo**. The originals come back from the Recycle Bin. If you've emptied the Recycle Bin since, they can't be brought back.

### Compressing a video is slow

Video takes time, especially long 4K videos. First check that **Use my graphics card** is on in the **Quick** tab (see [Lots of videos? Use your graphics card](USER-GUIDE.md#lots-of-videos-use-your-graphics-card)). You can also pick **Fast** or **Fastest** under **Speed**, or a lower **Resolution**. The time left shown next to each file gets more accurate the more you use SquashMedia.

### "Use my graphics card" is greyed out

SquashMedia didn't find a graphics card it can use for video. Updating your graphics driver (from NVIDIA, Intel or AMD's website) and restarting SquashMedia often fixes it. Some older or very basic graphics chips have no video encoder at all; then videos use the processor.

### My computer is slow while it works

That is expected. SquashMedia uses every processor core to finish sooner. Turn on **Keep the PC responsive** in **Settings** to let other programs go first. It goes back to normal when the queue is done.

### A watched folder says it can't be found

The folder has been moved, renamed, or is on a drive that isn't plugged in. SquashMedia tries again every 30 seconds, so plugging the drive back in is enough. Otherwise remove the folder in **Settings** > **Watch folders** and add it again.

### The AI app doesn't show SquashMedia

Make sure you restarted the AI app fully after connecting (for Claude, quit it from the tray or menu bar, not just the window). If you moved or reinstalled SquashMedia somewhere else, click **Remove** and then **Connect** again so the app has the new location.

### Getting the log

SquashMedia keeps a plain text log of what it does: files it compressed, problems it hit, watch folders, updates and AI app activity. If something doesn't seem right, run it again to make sure it's in the log, then:

1. Open **Settings** and choose **General**.
2. Under **Diagnostics**, click **Copy the log**, then paste it wherever you're describing the problem (a [new issue](https://github.com/joshov13-dev/squash-media/issues/new), for instance).

**Open the log file** next to it opens the folder the log lives in, if you'd rather attach the file itself. The log includes file names and paths but never the files themselves, and stays on your computer unless you choose to share it.

If a problem is hard to catch, turn on **Detailed logging** first (same section), reproduce the problem, then copy the log; it adds extra detail that isn't kept by default. Logs are kept for 14 days and then deleted automatically.

The `squashmedia logs` command shows the same thing from a terminal: `squashmedia logs` prints the most recent entries, `squashmedia logs --lines 500` shows more, and `squashmedia logs --path` just prints where the file is.
