import { describe, expect, it } from 'vitest'
import { DEFAULT_IMAGE_CONFIG, DEFAULT_VIDEO_CONFIG, matchesSetup, type SavedSetup } from '@shared/presets'

const setup: SavedSetup = {
  id: 'setup-custom-1',
  name: 'Holiday videos',
  image: { ...DEFAULT_IMAGE_CONFIG, resize: { ...DEFAULT_IMAGE_CONFIG.resize } },
  video: { ...DEFAULT_VIDEO_CONFIG, codec: 'hevc', crf: 24 },
}

describe('Custom presets', () => {
  it('match the settings they were saved from, whatever the key order', () => {
    const { codec, crf, ...rest } = setup.video
    expect(matchesSetup(setup, { ...setup.image }, { crf, ...rest, codec })).toBe(true)
  })

  it('ignore the encoder and location choice, which belong to the computer and the user', () => {
    expect(matchesSetup(setup, setup.image, { ...setup.video, encoderMode: 'cpu', keepLocation: true })).toBe(true)
  })

  it('notice a changed photo or video setting', () => {
    expect(matchesSetup(setup, { ...setup.image, quality: 60 }, setup.video)).toBe(false)
    expect(matchesSetup(setup, { ...setup.image, resize: { ...setup.image.resize, mode: 'fit' } }, setup.video)).toBe(false)
    expect(matchesSetup(setup, setup.image, { ...setup.video, crf: 30 })).toBe(false)
  })
})
