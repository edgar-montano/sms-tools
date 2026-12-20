import { describe, expect, it } from 'vitest'
import type { SpectrogramPayload } from '../api'
import { decodeSpectrogram, frameTimes } from './decodeSpectrogram'

const sample: SpectrogramPayload = {
  b64: btoa(String.fromCharCode(0, 255, 51, 102)),
  frames: 2,
  bins: 2,
  dbMin: -100,
  dbMax: 0,
  hop: 100,
  binStep: 2,
  fs: 1000,
  N: 20,
}

describe('decodeSpectrogram', () => {
  it('maps uint8 frames x bins to a bins x frames dB matrix', () => {
    const { z } = decodeSpectrogram(sample)
    expect(z).toEqual([
      [-100, -80],
      [0, -60],
    ])
  })

  it('derives time and frequency axes from hop, fs, binStep and N', () => {
    const { t, f } = decodeSpectrogram(sample)
    expect(t).toEqual([0, 0.1])
    expect(f).toEqual([0, 100])
  })
})

describe('frameTimes', () => {
  it('spreads frames over the spectrogram time span', () => {
    expect(frameTimes(4, sample)).toEqual([0, 0.05, 0.1, 0.15])
  })
})
