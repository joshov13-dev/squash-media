import { KB, MB } from '@shared/presets'
import type { ImageJobConfig } from '@shared/types'
import { useImageEditor } from '@renderer/store/editors'
import { allImagePresets, useSettings } from '@renderer/store/settingsStore'
import { Field, NumberInput, Section, Segmented, Select, Slider, Toggle } from '../ui/controls'
import { SettingsHeader } from './SettingsHeader'

const QUALITY_HINTS: Record<ImageJobConfig['format'], string> = {
  original: 'Around 80 is hard to tell from the original for most photos.',
  jpeg: '75 to 85 is the sweet spot. Below 60, blocky marks start to show.',
  png: 'Lower uses fewer colours, like TinyPNG. Great for screenshots and graphics.',
  webp: 'About 30% smaller than JPEG at the same setting. 75 to 85 suits most photos.',
  avif: '50 to 65 looks like JPEG at 80, in a much smaller file. Slower to save.',
}

const LOSSLESS_HINTS: Record<ImageJobConfig['format'], string> = {
  original: 'JPEGs keep their exact pixels and only lose hidden details. PNG, WebP, AVIF and TIFF are packed more tightly with no change to the picture.',
  jpeg: 'JPEGs that stay JPEG keep their exact pixels and only lose hidden details. Converted or resized photos are saved at quality 100.',
  png: 'Tries several ways of packing the file and keeps the smallest. The picture does not change.',
  webp: 'Lossless WebP. The picture does not change, and it is usually much smaller than PNG.',
  avif: 'Lossless AVIF. Good for graphics. Photos can come out bigger than they started.',
}

const FORMAT_SUMMARY: Record<ImageJobConfig['format'], string> = {
  original: 'Each photo keeps its own format.',
  jpeg: 'Every photo is saved as JPEG. Transparent parts become white.',
  png: 'Every photo is saved as PNG. Good for graphics, big for photos.',
  webp: 'Every photo is saved as WebP. Much smaller, works almost everywhere.',
  avif: 'Every photo is saved as AVIF. Smallest, but slower and less widely supported.',
}

/** A plain word for a quality value, so the number means something. */
function qualityWord(q: number): string {
  if (q >= 90) return 'near perfect'
  if (q >= 70) return 'looks the same'
  if (q >= 50) return 'good'
  return 'visibly softer'
}

const QUICK_TARGETS = [200 * KB, 500 * KB, 1 * MB, 2 * MB]

function TargetSize({ image, setImage }: { image: ImageJobConfig; setImage: (patch: Partial<ImageJobConfig>) => void }) {
  const inMb = image.targetMaxSizeBytes >= MB
  const unit = inMb ? MB : KB
  const value = Math.round((image.targetMaxSizeBytes / unit) * 100) / 100
  return (
    <Field label="Maximum file size" hint="Finds the highest quality that fits, then shrinks the image if it still does not. Metadata is always removed.">
      <div className="flex gap-2">
        <div className="flex-1">
          <NumberInput
            ariaLabel="Maximum size"
            value={value}
            min={1}
            step={inMb ? 0.5 : 10}
            onChange={(v) => setImage({ targetMaxSizeBytes: Math.max(1, Math.round(v * unit)) })}
          />
        </div>
        <Segmented
          className="w-28"
          value={inMb ? 'mb' : 'kb'}
          onChange={(u) => setImage({ targetMaxSizeBytes: Math.round(value * (u === 'mb' ? MB : KB)) })}
          options={[
            { value: 'kb', label: 'KB' },
            { value: 'mb', label: 'MB' },
          ]}
        />
      </div>
      <div className="flex gap-1">
        {QUICK_TARGETS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setImage({ targetMaxSizeBytes: t })}
            className="num h-6 rounded px-1.5 text-[12px] text-ink-3 hover:bg-hover hover:text-ink"
          >
            {t >= MB ? `${t / MB} MB` : `${t / KB} KB`}
          </button>
        ))}
      </div>
    </Field>
  )
}

export function ImageSettings() {
  const editor = useImageEditor()
  const custom = useSettings((s) => s.customImagePresets)
  const savePreset = useSettings((s) => s.saveImagePreset)
  const deletePreset = useSettings((s) => s.deletePreset)
  const { config: image, set: setImage, setResize } = editor
  const showProgressive = image.format === 'jpeg' || image.format === 'original'

  return (
    <div className="pt-1">
      <SettingsHeader
        kind="photo"
        job={editor.job}
        scope={editor.scope}
        onScope={editor.setScope}
        presets={allImagePresets(custom)}
        presetId={editor.presetId}
        onPreset={editor.applyPreset}
        onReset={editor.reset}
        onSavePreset={savePreset}
        onDeletePreset={deletePreset}
      />
      <Section
        title="Format"
        info="The type of file to save. Same is the safe choice. WebP and AVIF are much smaller but a few older programs cannot open them."
      >
        <Segmented
          value={image.format}
          onChange={(format) => setImage({ format })}
          options={[
            {
              value: 'original',
              label: 'Same',
              hint: 'Keeps each file’s format, so nothing changes for programs that open it. BMP becomes PNG and HEIC becomes JPEG.',
            },
            { value: 'jpeg', label: 'JPEG', hint: 'Opens everywhere. Best for photos. No transparency.' },
            { value: 'png', label: 'PNG', hint: 'Best for screenshots, logos and graphics with sharp edges or transparency. Large for photos.' },
            { value: 'webp', label: 'WebP', hint: 'About 30% smaller than JPEG. Works in all browsers and most apps.' },
            { value: 'avif', label: 'AVIF', hint: 'The smallest files. Slower to save, and some older programs cannot open it.' },
          ]}
        />
        <p className="text-[12px] leading-snug text-ink-3">{FORMAT_SUMMARY[image.format]}</p>
      </Section>

      <Section title="Compression" info="How hard to squeeze. Pick a quality level, keep every pixel, or give a size the file must fit in.">
        <Segmented
          value={image.mode}
          onChange={(mode) => setImage({ mode })}
          options={[
            { value: 'quality', label: 'Quality', hint: 'You choose how good it looks. The file is as small as that allows.' },
            { value: 'lossless', label: 'Lossless', hint: 'Every pixel stays exactly the same. Saves less space.' },
            { value: 'targetSize', label: 'Max size', hint: 'You choose the biggest the file may be. Quality is set to fit.' },
          ]}
        />
        {image.mode === 'quality' && (
          <Field
            label="Quality"
            value={`${image.quality} · ${qualityWord(image.quality)}`}
            hint={QUALITY_HINTS[image.format]}
            info="Higher looks better but makes bigger files. The shaded part of the slider is where most photos look the same as the original."
          >
            <Slider ariaLabel="Quality" value={image.quality} min={1} max={100} band={[70, 85]} onChange={(quality) => setImage({ quality })} />
          </Field>
        )}
        {image.mode === 'lossless' && <p className="text-[12px] leading-relaxed text-ink-3">{LOSSLESS_HINTS[image.format]}</p>}
        {image.mode === 'targetSize' && <TargetSize image={image} setImage={setImage} />}
        {showProgressive && image.mode !== 'lossless' && (
          <Toggle
            label="Progressive JPEG"
            hint="On a website, the photo appears blurry first and sharpens as it loads. Often slightly smaller. Leave on unless a program has trouble with it."
            checked={image.progressive}
            onChange={(progressive) => setImage({ progressive })}
          />
        )}
      </Section>

      <Section title="Metadata" info="Hidden details saved inside photos by cameras and phones.">
        <Toggle
          label="Remove hidden details"
          hint="Removes where the photo was taken, the camera and its settings. Makes files smaller and safer to share. Photos are turned the right way up first."
          checked={image.stripMetadata}
          onChange={(stripMetadata) => setImage({ stripMetadata })}
        />
      </Section>

      <Section title="Resize" info="Making the picture smaller in pixels saves the most space. Phone photos are often far bigger than a screen needs.">
        <Segmented
          value={image.resize.mode}
          onChange={(mode) => setResize({ mode })}
          options={[
            { value: 'none', label: 'Off', hint: 'Keeps the picture size.' },
            { value: 'percentage', label: 'Percent', hint: 'Shrinks every photo by the same amount.' },
            { value: 'fit', label: 'Fit in box', hint: 'Shrinks big photos to fit a width and height. Small ones are left alone.' },
          ]}
        />
        {image.resize.mode === 'percentage' && (
          <Field label="Scale" value={`${image.resize.percentage}%`}>
            <Slider ariaLabel="Scale" value={image.resize.percentage} min={5} max={100} onChange={(percentage) => setResize({ percentage })} />
          </Field>
        )}
        {image.resize.mode === 'fit' && (
          <Field label="Biggest width and height" hint="Keeps the shape. 1920 suits most screens, 2560 suits big ones. Smaller images are left alone.">
            <div className="flex items-center gap-2">
              <NumberInput
                ariaLabel="Maximum width"
                value={image.resize.maxWidth}
                min={1}
                max={65535}
                suffix="W"
                onChange={(maxWidth) => setResize({ maxWidth: Math.round(maxWidth) })}
              />
              <span className="text-ink-3">×</span>
              <NumberInput
                ariaLabel="Maximum height"
                value={image.resize.maxHeight}
                min={1}
                max={65535}
                suffix="H"
                onChange={(maxHeight) => setResize({ maxHeight: Math.round(maxHeight) })}
              />
            </div>
          </Field>
        )}
        {image.resize.mode !== 'none' && (
          <Field label="Resampling" info="How pixels are blended when shrinking. Lanczos suits almost everything.">
            <Select
              ariaLabel="Resampling"
              value={image.resize.kernel}
              onChange={(kernel) => setResize({ kernel })}
              options={[
                { value: 'lanczos3', label: 'Lanczos', detail: 'sharpest' },
                { value: 'mitchell', label: 'Mitchell', detail: 'softer' },
                { value: 'nearest', label: 'Nearest neighbour', detail: 'pixel art' },
              ]}
            />
          </Field>
        )}
      </Section>
    </div>
  )
}
