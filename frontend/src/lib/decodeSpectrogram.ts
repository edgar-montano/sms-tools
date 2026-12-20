import type { SpectrogramPayload } from '../api'

export type DecodedSpectrogram = {
  z: number[][]
  t: number[]
  f: number[]
}

export function decodeSpectrogram(s: SpectrogramPayload): DecodedSpectrogram {
  const raw = atob(s.b64)
  const span = s.dbMax - s.dbMin
  const z = Array.from({ length: s.bins }, (_, bin) =>
    Array.from(
      { length: s.frames },
      (_, frame) =>
        s.dbMin + (raw.charCodeAt(frame * s.bins + bin) / 255) * span,
    ),
  )
  const t = Array.from({ length: s.frames }, (_, i) => (i * s.hop) / s.fs)
  const f = Array.from({ length: s.bins }, (_, j) => (j * s.binStep * s.fs) / s.N)
  return { z, t, f }
}

// Tracks, f0 and stocEnv are computed at the model hop while the spectrogram
// may skip frames, so spread them over the spectrogram's time span to stay aligned.
export function frameTimes(count: number, s: SpectrogramPayload): number[] {
  const step = count > 0 ? (s.hop * s.frames) / count : 0
  return Array.from({ length: count }, (_, i) => (i * step) / s.fs)
}
