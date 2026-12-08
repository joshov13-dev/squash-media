# Using SquashMedia

How to compress files in the window, plus watch folders, undo, common jobs and every setting explained. [Back to the README](../README.md).

## Compress your first files

### The window

Everything happens in one window. Your files sit in a list on the left, each with a price tag. The middle shows the selected file before and after. On the right you choose what the files are for and where the new ones go, and press **Compress**.

![The empty SquashMedia window: drop photos or videos here, with Add files and Add folder buttons, and the choices on the right.](screenshots/empty.png)

The first time it opens, SquashMedia shows its terms and asks whether you want it **light**, **dark** or **the same as my computer**. You can change that later in **Settings** > **General** > **Theme**.

### 1. Add your files

Drag photos or videos from File Explorer (Finder on a Mac) onto the SquashMedia window. You can drag a whole folder too; SquashMedia finds every photo and video inside it, including in subfolders. If you prefer buttons, use **Add files** or **Add folder** at the top left.

Your files appear in the list on the left. Each one has a tag showing its size now and a **?** for its size after compressing. You can mix photos and videos, including iPhone photos (HEIC).

### 2. Check what you'll get

Click any photo in the list. The big picture in the middle is split in two: the left half is your original, the right half is how it will look after compressing. Drag the round handle in the middle left and right to compare.

The numbers under the picture tell you the original size, the new size and how much you save.

To look closely, scroll your mouse wheel over the picture to zoom in, and drag to move around. Double-click to jump to 100% (one screen pixel per photo pixel) and double-click again to go back.

For a video, click **Preview sample**. SquashMedia compresses 4 seconds from the middle of the video, shows you the same frame before and after, and estimates the final size and how long the whole video will take.

![A video preview: the same frame before and after, with the estimated size and encoding speed underneath.](screenshots/video-preview.png)

### 3. Say what they're for (optional)

On the right, under **What are they for?**, click a tile and every photo and video setting is chosen for you. **Same look** is already picked and suits most files, so you can skip this step. Rest the mouse on a tile to see exactly what it does to your files.

| Tile | When |
| --- | --- |
| Same look | You want smaller files with no difference you'd normally notice. Keeps each file's type and picture size. |
| Up to 1080p | You have a mix of video sizes, like downloads at 480p to 4K, landscape or portrait. Anything bigger than 1080p comes down to 1080p, smaller videos keep their size, and all of them stay high quality. Slower to make. |
| Share online | Photos and videos are going on a website or social media. |
| Smallest | Space matters most and you don't mind waiting a bit longer. |
| Discord | You're posting to Discord without Nitro (under 10 MB). |
| Email | You're attaching things to an email (under 20 MB). |
| Best quality | Nothing may look any different. Saves less space. |

Under **Save new files**, choose **Same folder** (next to the originals), **Other folder**, or **Replace** (the new file takes the original's place).

Want more control? Click **Fine-tune**. It opens a panel with every setting on three tabs: **Photos**, **Videos** and **Names & saving**. Only the tabs that apply are shown: with just photos in the list, there's no Videos tab. The Photos and Videos tabs each have a preset menu at the top:

![The Fine-tune panel on the Photos tab: preset, format, compression, metadata and resize.](screenshots/finetune-photos.png)

| Preset | Use it when |
| --- | --- |
| Balanced | You want smaller photos that look much the same. |
| Web (WebP) | Photos are going on a website. |
| Smallest (AVIF) | Every kilobyte counts and you don't mind waiting a bit longer. |
| Lossless | Not a single pixel may change. Saves less space. |
| Under 500 KB, Under 2 MB | A form or website has a file size limit. |
| Standard (H.264) | You want a smaller video that plays on anything. |
| HQ 1080p (H.265) | You want the smallest file at high quality and your devices are less than about 8 years old. |
| Discord (10 MB), Discord (50 MB) | You're posting a video to Discord. |
| Email (20 MB) | You're attaching a video to an email. |

Not sure what a setting does? Rest the mouse on an option, or on the small **i** next to a heading, for a plain explanation.

#### Your own presets (Custom)

If you change settings in Fine-tune, the **Custom** tile is picked. To keep those settings for next time:

1. Click **Custom**, then **Change settings** and set photos and videos how you like.
2. Click **Save current settings as a preset** and give it a name, such as "Holiday videos".
3. Next time, click **Custom** and then your preset's name. Both the photo and video settings come back.

If you change a setting after picking one of your presets, an **Update** button appears so you can save the change into it. The bin icon next to a preset deletes it. Click any other tile to go back to the ready-made ones.

### 4. Press Compress

Click **Compress** at the bottom right (or press Ctrl + Enter). Each file's tag counts up and shows how long it has left. The bar at the bottom of the window shows the whole run.

![SquashMedia part way through. Finished files show their saving, the one being worked on counts up, and the rest wait with a question mark.](screenshots/compressing.png)

You can keep using your computer while it works, but it may feel slower than usual because SquashMedia uses the whole processor. If that bothers you, turn on **Keep the PC responsive** in **Settings**. Your computer won't go to sleep on its own until the run is finished.

### 5. Find your new files

When everything is done, each tag shows the old size crossed out, the new size, and a yellow sticker with the saving. A box under the list adds it all up. Click **Open folder** to see your new files.

![A finished run: every file's tag shows its saving, and the box under the list shows the total.](screenshots/done.png)

Unless you change it, each new file is saved next to its original with `_compressed` added to the name. So `holiday.jpg` becomes `holiday_compressed.jpg`. Your originals are left alone.

SquashMedia never writes over a file that's already there. If the name is taken (say you compress the same photo twice), the new copy gets a number: `holiday_compressed (2).jpg`.

If a compressed file would come out bigger than the original (it happens with files that were already squeezed hard), SquashMedia keeps the original and its tag says **Original kept**.

### If a file fails

A file that couldn't be compressed shows a red **Failed** button instead of a tag. Click it to see why, in plain words, and **Copy details** if you want to report it. The rest of the files carry on. Damaged files, such as a download that was cut short, fail rather than being saved half-grey.

![A failed file with its reason open: the picture looks damaged, with a Copy details button.](screenshots/failed.png)

## Lots of videos? Use your graphics card

Compressing video on the processor is slow. Most graphics cards from the last eight years or so have a separate video encoder built in, and it is many times faster: often the difference between a whole day and an hour or two for a big pile of videos. SquashMedia works with NVIDIA (NVENC), Intel (Quick Sync) and AMD (AMF) on Windows and Linux, and with Apple's VideoToolbox on every Mac.

You don't need to do anything to turn it on. The video encoder is set to **Auto** from the start. Auto uses your graphics card if SquashMedia found one that works when it opened, and the processor if not. To check, open **Fine-tune** > **Videos** and look at **Encoder**: **Auto** names the graphics card encoder it found.

![The Fine-tune panel on the Videos tab, with the encoder set to Auto.](screenshots/finetune-videos.png)

The trade-off is size: for the same quality, a graphics card makes files a little bigger than the processor does. Choose **CPU** as the encoder when you want the smallest possible files and have time to wait.

If the graphics card ever fails on a file, for example because of an old driver, SquashMedia redoes that file on the processor and carries on with the rest. The file shows a short note saying so.

### Settings for big batches

Click **Settings** at the top of the window. The **General** section has these:

![The Settings window.](screenshots/settings.png)

| Setting | What it does |
| --- | --- |
| Videos at once | How many videos are compressed side by side. With a graphics card, 2 or 3 gets a big batch done sooner. On the processor, leave it at 1. |
| Photos at once | How many photos are compressed side by side. **Auto** picks a number for your processor. |
| Read videos on the graphics card too | The graphics card also reads (decodes) the original video, taking more work off the processor. If it can't read a file, SquashMedia reads that one on the processor instead. |
| Keep the PC responsive | Runs compression at a lower priority so games, video calls and other programs stay smooth. Takes a little longer. |
| Leave out earlier copies | When you add a folder, files named like your earlier results (such as `holiday_compressed.jpg`) are left out, so nothing gets compressed twice. |
| Skip files that are already done | If a file's compressed copy already exists, leave it. Handy for carrying on with a big batch another day: add the same folder again and press **Compress**. |
| Stop the PC going to sleep | Keeps the computer awake while files are being compressed, then lets it sleep as normal. |
| Show a notification when it finishes | Pops up a notification when the run is done and you're using another program. |
| Ask before quitting mid-way | Warns you if you close SquashMedia while it's still working. |

**Reset all settings** at the bottom puts everything, including Fine-tune, back to how it was on first launch. Presets you saved and your theme are kept.

A tip for really big jobs: add one folder at a time and use **When done** at the bottom of the window to put the computer to sleep when it's finished.

## Watch folders

SquashMedia can keep an eye on a folder and compress every new photo or video that lands in it: your phone's camera backup, your screenshots, or where your screen recorder saves. It waits until each file has finished copying, so half-copied videos are never touched. Files already in the folder are left alone.

![The Watch folders section of Settings, watching a Camera Uploads folder with the Share online goal.](screenshots/watch-folders.png)

1. Open **Settings** and choose **Watch folders**.
2. Click **Add a folder** and pick the folder.
3. Under **Compress as**, pick one of the goals (Same look, Share online and so on).
4. Under **Save copies**, choose **Next to the originals** (named like `IMG_0042_compressed.jpg`) or **In another folder**.

New files join the list and start straight away, with a short note under the list. Watching only works while SquashMedia is open, but minimised is fine. On Windows and Mac, turn on **Open SquashMedia when I sign in** and it starts minimised with the computer, so watching carries on after a restart.

## History and undo

Changed your mind? Click **History** at the top of the window. Every file SquashMedia has made is listed there, newest first, including files made by watched folders, the command line and AI apps.

![The History window, listing 7 files from one run with an Undo button.](screenshots/history.png)

- **Undo** next to a run undoes the whole run. Click the run to see its files and undo just one.
- Undo moves the compressed copy to the Recycle Bin (the Bin on a Mac).
- If you used **Replace**, undo also puts the original back from the Recycle Bin, where SquashMedia sent it. This only works while the original is still in the Recycle Bin, so don't empty it until you're happy.

## Common jobs, step by step

### Make a video small enough for Discord

On the right, pick **Discord** and press **Compress**. Each tag then says whether the file **fits 10 MB**. (To do it for one video only, click the video, open **Fine-tune** > **Videos**, choose **This video only** and then **Discord (10 MB)** from the preset menu.) SquashMedia works out the right quality for the length of your video. If the result still comes out too big, it tries again automatically.

![A Discord run: each tag says whether the file fits under 10 MB, and files already small enough are kept as they are.](screenshots/discord.png)

For a different limit, change **Quality** to **Target size** and type the size in MB.

### Cut the start or end off a video

Click the video and open **Fine-tune** > **Videos**. Under **Trim**, drag the two dots on the slider, or type the start and end times (for example `0:02` and `1:15`). The trim only applies to that one video.

### Turn iPhone photos (HEIC) into JPEGs

Add the `.heic` files and press **Compress**. With the format on **Same**, HEIC photos come out as JPEG, because hardly anything else can write HEIC and JPEG opens everywhere. Choose **WebP** or **AVIF** in **Fine-tune** > **Photos** for smaller files. If **Strip metadata** is off, the date taken and location are kept.

### Get photos under a size limit

Open **Fine-tune** > **Photos** and choose **Under 500 KB** or **Under 2 MB** from the preset menu. For any other size, choose **Max size** under **Compression** and type the limit. SquashMedia picks the best quality that fits. If even the lowest quality is too big, it shrinks the photo until it fits.

### Give one file different settings

Click the file, open **Fine-tune**, then choose **This photo only** (or **This video only**) at the top. Anything you change now only affects that file, and the list marks it with "own settings". Choose **All photos** to put it back on the shared settings.

### Save everything into one folder

Under **Save new files**, choose **Other folder** and pick where the files should go. If you added a whole folder, **Keep subfolders** (in **Fine-tune** > **Names & saving**) recreates its layout inside the destination, so two files called `IMG_0001.jpg` from different days won't clash.

### Choose how new files are named

Open **Fine-tune** > **Names & saving**. **File name** is a pattern: `{name}_compressed` is the default. Click the buttons under it to add a piece. For example, `{date} {name}` turns `beach.jpg` into `2026-09-25 beach.jpg`, and `Trip-{n}` numbers them `Trip-001`, `Trip-002` and so on. The line underneath shows an example as you type.

![The Names & saving tab with the file name pattern and its buttons.](screenshots/names-and-saving.png)

When saving to another folder, files keep their names unless you turn on **Rename the files too**.

### Replace the originals

Under **Save new files**, choose **Replace**. Each compressed file takes the original's place, and the original goes to the Recycle Bin. **History** can put it back, as long as you haven't emptied the Recycle Bin. If the original can't be moved to the Recycle Bin, SquashMedia leaves it alone and says so. If a compressed file would come out bigger, the original isn't replaced at all: it stays exactly where it was and its tag says **Original kept**.

Changing the format in Replace mode (say PNG to WebP) gives the new file a new extension. If a file with that name is already there, the new one gets a number instead of writing over it.

### Compress straight from File Explorer

If you installed SquashMedia on Windows, right-click a photo, a video or a folder and choose **Compress with SquashMedia**. On Windows 11, click **Show more options** first. You can also select lots of files, right-click, and choose **Send to**, then **SquashMedia**. Dropping files onto the SquashMedia icon on your desktop works too.

### Let it run overnight

Once compressing has started, the bar at the bottom of the window shows **When done**. Choose **Sleep** or **Shut down**. When the run finishes you get a minute to cancel before it happens.

### Pick a specific encoder

In **Fine-tune** > **Videos**, the **Encoder** row has **Auto**, **CPU**, and your computer's graphics card encoders: **NVENC** (NVIDIA), **QSV** (Intel) and **AMF** (AMD) on Windows and Linux, or **Apple** (VideoToolbox) on a Mac. Auto is right for almost everyone. Greyed-out options mean that graphics card isn't in your computer, or its driver is too old for it.

## What the settings mean

Most options have a short explanation right under them in the app. Here is the longer version.

### Photos

| Setting | What it does |
| --- | --- |
| Format | **Same** keeps each file's type (HEIC becomes JPEG, BMP becomes PNG). **JPEG** works everywhere. **PNG** is for graphics and screenshots. **WebP** is about 30% smaller than JPEG and fine for websites. **AVIF** is the smallest but slowest to make. |
| Quality | 1 to 100. Around 80 is hard to tell from the original for most photos. Below 60 you may start to see blotches. |
| Lossless | Makes the file smaller without changing any pixels. For JPEGs it removes hidden data only. Saves less than Quality mode. |
| Max size | Finds the best quality that fits under a size you choose. |
| Strip metadata | Removes hidden information such as the camera model and the GPS location where the photo was taken. On by default, for privacy. Photos are turned the right way up first. With **Max size** the information is always removed, to make room. |
| Resize | Makes photos smaller in pixels. **Percent** scales everything by the same amount. **Fit in box** keeps photos inside a width and height you choose. It never makes a photo bigger. |

### Videos

| Setting | What it does |
| --- | --- |
| Codec | **H.264** plays on everything. **H.265** makes files about half the size, but some older devices can't play it. **AV1** is the smallest but slow to make. **VP9** is mainly for websites. |
| Container | The file type: **MP4** for most uses, **MKV** keeps extra subtitle tracks, **WebM** is for websites. |
| Encoder | **Auto** uses your graphics card when it can and the processor when it can't. **CPU** gives the smallest files. The others force a particular graphics card encoder. |
| Speed | Slower settings squeeze the file harder at the same quality. |
| Quality | Lower numbers mean better quality and bigger files. The shaded part of the slider is the range most people use. |
| Target size | Aims for an exact file size instead of a quality level. |
| Resolution | Makes the picture smaller, for example 4K down to 1080p. It never makes a video bigger. |
| Frame rate | Caps the frames per second. 30 is plenty for most clips. |
| Audio | **Passthrough** keeps the sound exactly as it is. **AAC** and **Opus** re-compress it. **No audio** removes it. |
| Remove the location | Phones record where each video was filmed. SquashMedia removes that from the compressed copy unless you turn this off. The date it was filmed is kept either way. |

### Names & saving

| Setting | What it does |
| --- | --- |
| Same folder | Saves the new file next to the original, named with the pattern in **File name**. |
| Other folder | Saves everything into a folder you choose. Names stay the same unless you turn on **Rename the files too**. |
| Replace | The new file takes the original's place. Originals go to the Recycle Bin, and **History** can put them back. If an original can't go to the Recycle Bin, it is left as it was. |
| File name | The pattern for new names. `{name}` is the original name, `{folder}` the folder it's in, `{date}` today's date, `{modified}` the date the file was last changed, `{n}` a number (001, 002...) and `{format}` the new file type. |
| Keep the original if the result is bigger | Leaves files alone when compressing wouldn't help. |
| Keep the modified date | Gives the new file the same date as the original, so photo apps keep them in order. |

Your settings are remembered the next time you open SquashMedia. In Fine-tune, the arrow button next to the preset menu puts a tab back to its defaults. The bookmark button saves your current settings as a preset of your own.

## Keyboard shortcuts

| Keys | What it does |
| --- | --- |
| Ctrl + O | Add files |
| Ctrl + Enter | Start compressing |
| Up / Down arrows | Move through the list |
| Delete | Take the selected file off the list (it stays on your disk) |
| Left / Right arrows | Move between the choices in a group (goal tiles, switches) |
| Mouse wheel over the picture | Zoom in and out |
| Double-click the picture | Zoom to 100% and back |
| Double-click a finished file | Open the compressed file |

On a Mac, use Cmd instead of Ctrl.

![The Help box inside SquashMedia: four steps and the keyboard shortcuts.](screenshots/help.png)
