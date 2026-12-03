import { CODECS, ENCODER_LABELS, ENCODER_NAMES, pickEncoderMode } from '@shared/codecs'
import { MB } from '@shared/presets'
import type { EncoderChoice, EncoderMode, MediaJob, VideoCodec, VideoInfo } from '@shared/types'
import { useVideoEditor } from '@renderer/store/editors'
import { allVideoPresets, useSettings } from '@renderer/store/settingsStore'
import { useSystem } from '@renderer/store/systemStore'
import { Field, NumberInput, Section, Segmented, Select, Slider, Toggle } from '../ui/controls'
import { SettingsHeader } from './SettingsHeader'
import { TrimControl } from './TrimControl'

const QUICK_TARGETS: Array<{ label: string; bytes: number }> = [
  { label: 'Discord 10 MB', bytes: 10 * MB },
  { label: 'Email 20 MB', bytes: 20 * MB },
  { label: '50 MB', bytes: 50 * MB },
  { label: '100 MB', bytes: 100 * MB },
]

const CODEC_DETAIL: Record<VideoCodec, string> = { h264: 'plays anywhere', hevc: 'half the size', av1: 'smallest', vp9: 'websites' }

const CODEC_SUMMARY: Record<VideoCodec, string> = {
  h264: 'H.264 plays on every phone, TV, browser and editor. Files are bigger than with the newer codecs.',
  hevc: 'H.265 makes files about half the size of H.264. Plays on recent phones, TVs and computers.',
  av1: 'AV1 makes the smallest files. Slow without a recent graphics card, and older devices cannot play it.',
  vp9: 'VP9 is for websites. Smaller than H.264 and plays in every browser.',
}

/** A plain word for a rate factor, relative to the codec's usual range. */
function crfWord(crf: number, [low, high]: [number, number]): string {
  if (crf < low) return 'very high quality'
  if (crf <= (low + high) / 2) return 'high quality'
  if (crf <= high) return 'good'
  return 'visibly softer'
}

const ENCODER_SHORT: Record<EncoderMode, string> = { cpu: 'CPU', nvenc: 'NVENC', qsv: 'QSV', amf: 'AMF', videotoolbox: 'Apple' }

export function VideoSettings() {
  const editor = useVideoEditor()
  const custom = useSettings((s) => s.customVideoPresets)
  const savePreset = useSettings((s) => s.saveVideoPreset)
  const deletePreset = useSettings((s) => s.deletePreset)
  const { config: video, set: setVideo } = editor
  const hardware = useSystem((s) => s.hardware)
  const spec = CODECS[video.codec]
  const supported = hardware?.encoderSupport[video.codec] ?? ['cpu']
  const resolved = pickEncoderMode(video.encoderMode, video.codec, supported)
  const hwEncoder = resolved !== 'cpu'
  const twoPassPossible = !hwEncoder && video.codec !== 'av1'
  const autoPick = pickEncoderMode('auto', video.codec, supported)

  const encoderOptions: Array<{ value: EncoderChoice; label: string; disabled?: boolean; hint: string }> = [
    {
      value: 'auto',
      label: 'Auto',
      hint:
        autoPick === 'cpu'
          ? `No graphics card here can encode ${spec.label}, so Auto uses the CPU`
          : `Uses ${ENCODER_LABELS[autoPick]} (much faster), and the CPU if it ever fails`,
    },
  ]
  for (const mode of ['cpu', 'nvenc', 'qsv', 'amf', 'videotoolbox'] as EncoderMode[]) {
    // Only offer VideoToolbox on a Mac, and the others everywhere else.
    if ((mode === 'videotoolbox') !== (window.api.platform === 'darwin') && mode !== 'cpu') continue
    const exists = ENCODER_NAMES[video.codec][mode] !== null
    const works = supported.includes(mode)
    let hint = `${ENCODER_LABELS[mode]}: ${ENCODER_NAMES[video.codec][mode]}`
    if (!exists) hint = `${ENCODER_LABELS[mode]} cannot encode ${spec.label}`
    else if (!works) hint = mode === 'cpu' ? 'This FFmpeg build lacks the encoder' : `${ENCODER_LABELS[mode]} was not detected on this PC`
    encoderOptions.push({ value: mode, label: ENCODER_SHORT[mode], disabled: !works, hint })
  }
  const encoderValue: EncoderChoice = video.encoderMode === 'auto' || supported.includes(video.encoderMode) ? video.encoderMode : 'cpu'

  const codecOptions = (Object.keys(CODECS) as VideoCodec[]).map((codec) => ({
    value: codec,
    label: CODECS[codec].label,
    detail: CODEC_DETAIL[codec],
    disabled: hardware ? hardware.encoderSupport[codec].length === 0 : false,
  }))

  return (
    <div className="pt-1">
      <SettingsHeader
        kind="video"
        job={editor.job}
        scope={editor.scope}
        onScope={editor.setScope}
        presets={allVideoPresets(custom)}
        presetId={editor.presetId}
        onPreset={editor.applyPreset}
        onReset={editor.reset}
        onSavePreset={savePreset}
        onDeletePreset={deletePreset}
      />
      {editor.job && <TrimControl job={editor.job as MediaJob & { info: VideoInfo }} />}
      <Section title="Format" info="The codec decides how small the video gets and what can play it. The file type is the container it is saved in.">
        <p className="text-[12px] leading-snug text-ink-3">{CODEC_SUMMARY[video.codec]}</p>
        <div className="grid grid-cols-[1fr_96px] gap-2">
          <Field label="Codec">
            <Select ariaLabel="Codec" value={video.codec} onChange={(codec) => setVideo({ codec })} options={codecOptions} />
          </Field>
          <Field label="File type" info="MP4 plays almost everywhere. MKV suits PC players but some phones and TVs skip it. WebM is for websites.">
            <Select
              ariaLabel="Container"
              value={video.container}
              onChange={(container) => setVideo({ container })}
              options={[
                { value: 'mp4', label: 'MP4', detail: 'most devices' },
                { value: 'mkv', label: 'MKV', detail: 'PC players' },
                { value: 'webm', label: 'WebM', detail: 'websites' },
              ]}
            />
          </Field>
        </div>
        <Field
          label="Encoder"
          info="What does the work. A graphics card is many times faster. The CPU is slower but makes the smallest files. Auto picks for you."
          value={video.encoderMode === 'auto' ? (resolved === 'cpu' ? 'using the CPU' : `using ${ENCODER_SHORT[resolved]}`) : undefined}
          hint={
            hwEncoder
              ? 'The graphics card is many times faster. Files come out a little bigger for the same quality.'
              : 'The CPU makes the smallest files. A graphics card is much faster for big batches.'
          }
        >
          <Segmented value={encoderValue} onChange={(encoderMode) => setVideo({ encoderMode })} options={encoderOptions} />
        </Field>
        <Field
          label="Speed"
          info="Slower takes longer but makes smaller files at the same quality. It does not change how good the video looks."
          hint={
            hwEncoder ? 'The graphics card is fast at every setting. Slower gives slightly smaller files.' : 'Medium is a good balance of time and file size.'
          }
        >
          <Segmented
            value={video.preset}
            onChange={(preset) => setVideo({ preset })}
            options={[
              { value: 'ultrafast', label: 'Fastest', hint: 'Quickest, but the biggest files.' },
              { value: 'fast', label: 'Fast', hint: 'Quick, with files a little bigger than Medium.' },
              { value: 'medium', label: 'Medium', hint: 'A good balance of time and size.' },
              { value: 'slow', label: 'Slow', hint: 'About twice as long as Medium for slightly smaller files.' },
            ]}
          />
        </Field>
      </Section>

      <Section title="Quality" info="Choose how good it looks, a size it must fit in, or a fixed bitrate. Quality is right for most people.">
        <Segmented
          value={video.rateControl}
          onChange={(rateControl) => setVideo({ rateControl })}
          options={[
            { value: 'crf', label: 'Quality', hint: 'You choose how good it looks. Each video gets the size that needs. Best for most uses.' },
            { value: 'targetSize', label: 'Target size', hint: 'You choose the file size, for example to fit an upload limit. Quality is set to fit.' },
            { value: 'bitrate', label: 'Bitrate', hint: 'A fixed amount of data per second. For streaming, or when a site asks for a bitrate.' },
          ]}
        />
        {video.rateControl === 'crf' && (
          <Field
            label={video.codec === 'h264' || video.codec === 'hevc' ? 'Rate factor (RF)' : 'CRF'}
            value={`${video.crf} · ${crfWord(video.crf, spec.sweetSpot)}`}
            hint={`Lower looks better but makes bigger files. ${spec.sweetSpot[0]} to ${spec.sweetSpot[1]} (the shaded part) suits most videos.`}
            info="Unlike photos, lower numbers mean better quality here. A change of about 6 roughly halves or doubles the file size."
          >
            <Slider
              ariaLabel="Constant rate factor"
              value={video.crf}
              min={spec.crfMin}
              max={spec.crfMax}
              band={spec.sweetSpot}
              onChange={(crf) => setVideo({ crf })}
            />
          </Field>
        )}
        {video.rateControl === 'targetSize' && (
          <Field label="Target file size" hint="The bitrate is worked out from the duration. If the result overshoots, it is re-encoded to fit.">
            <NumberInput
              ariaLabel="Target size in megabytes"
              value={Math.round((video.targetMaxSizeBytes / MB) * 10) / 10}
              min={1}
              step={1}
              suffix="MB"
              onChange={(mb) => setVideo({ targetMaxSizeBytes: Math.max(1, mb) * MB })}
            />
            <div className="flex flex-wrap gap-1">
              {QUICK_TARGETS.map((t) => (
                <button
                  key={t.bytes}
                  type="button"
                  onClick={() => setVideo({ targetMaxSizeBytes: t.bytes })}
                  className="h-6 rounded px-1.5 text-[12px] text-ink-3 hover:bg-hover hover:text-ink"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </Field>
        )}
        {video.rateControl === 'bitrate' && (
          <Field label="Average video bitrate" hint="About 5,000 kbps suits 1080p and 2,500 kbps suits 720p.">
            <NumberInput
              ariaLabel="Bitrate"
              value={video.targetBitrateKbps}
              min={100}
              max={200000}
              step={100}
              suffix="kbps"
              onChange={(v) => setVideo({ targetBitrateKbps: Math.round(v) })}
            />
          </Field>
        )}
        {video.rateControl !== 'crf' && (
          <Toggle
            label="Two-pass encoding"
            hint={
              twoPassPossible
                ? 'Reads the video once first, so busy scenes get more data and still ones less. Better quality, about twice as long.'
                : 'Not available with a graphics card or AV1.'
            }
            checked={video.twoPass && twoPassPossible}
            disabled={!twoPassPossible}
            onChange={(twoPass) => setVideo({ twoPass })}
          />
        )}
      </Section>

      <Section
        title="Picture"
        info="Smaller pictures and fewer frames per second make much smaller files. Phones often film in 4K at 60 fps, more than most people need."
      >
        <div className="grid grid-cols-2 gap-2">
          <Field label="Resolution">
            <Select
              ariaLabel="Resolution"
              value={video.scale}
              onChange={(scale) => setVideo({ scale })}
              options={[
                { value: 'original', label: 'Original' },
                { value: '2160p', label: '4K (2160p)' },
                { value: '1440p', label: '1440p' },
                { value: '1080p', label: '1080p', detail: 'Full HD' },
                { value: '720p', label: '720p', detail: 'phones' },
                { value: '480p', label: '480p', detail: 'tiny' },
              ]}
            />
          </Field>
          <Field label="Frame rate">
            <Select
              ariaLabel="Frame rate"
              value={String(video.fpsLimit)}
              onChange={(v) => setVideo({ fpsLimit: Number(v) })}
              options={[
                { value: '0', label: 'Original' },
                { value: '60', label: '60 fps max' },
                { value: '30', label: '30 fps max' },
                { value: '24', label: '24 fps max' },
              ]}
            />
          </Field>
        </div>
        <p className="text-[12px] text-ink-3">Never makes a video bigger. Upright phone videos are measured on their short side.</p>
      </Section>

      <Section title="Audio" info="Sound is a small part of most videos. Copy keeps it exactly as it is.">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Codec">
            <Select
              ariaLabel="Audio codec"
              value={video.audioCodec}
              onChange={(audioCodec) => setVideo({ audioCodec })}
              options={[
                { value: 'copy', label: 'Copy', detail: 'unchanged' },
                { value: 'aac', label: 'AAC', detail: 'plays anywhere', disabled: video.container === 'webm' },
                { value: 'opus', label: 'Opus', detail: 'smaller' },
                { value: 'none', label: 'No audio' },
              ]}
            />
          </Field>
          <Field label="Bitrate" info="128 kbps is fine for speech and most music. Use 160 or more for music you care about.">
            <Select
              ariaLabel="Audio bitrate"
              value={String(video.audioBitrateKbps)}
              onChange={(v) => setVideo({ audioBitrateKbps: Number(v) })}
              options={[64, 96, 128, 160, 192, 256, 320].map((k) => ({ value: String(k), label: `${k} kbps` }))}
            />
          </Field>
        </div>
        <Toggle
          label="Downmix to stereo"
          hint="Turns surround sound into left and right. Smaller, and fine for phones and headphones."
          checked={video.downmixStereo}
          disabled={video.audioCodec === 'copy' || video.audioCodec === 'none'}
          onChange={(downmixStereo) => setVideo({ downmixStereo })}
        />
      </Section>

      <Section title="Privacy">
        <Toggle
          label="Remove the location"
          hint="Phones record where each video was filmed. It is removed unless you turn this off. The date it was filmed is always kept."
          checked={!video.keepLocation}
          onChange={(remove) => setVideo({ keepLocation: !remove })}
        />
      </Section>
    </div>
  )
}
