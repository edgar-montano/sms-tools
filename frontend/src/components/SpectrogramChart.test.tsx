import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AnalyzeResult } from '../api'
import SpectrogramChart from './SpectrogramChart'

vi.mock('./Plot', () => ({ default: () => null }))

const base: AnalyzeResult = {
  fs: 1000,
  duration: 1,
  waveform: { t: [], min: [], max: [] },
  spectrogram: {
    b64: btoa(String.fromCharCode(0, 255, 51, 102)),
    frames: 2,
    bins: 2,
    dbMin: -100,
    dbMax: 0,
    hop: 100,
    binStep: 1,
    fs: 1000,
    N: 4,
  },
  audio: {},
}

describe('SpectrogramChart', () => {
  it('shows a hint when no tracks were found', () => {
    render(<SpectrogramChart result={{ ...base, tracks: { freq: [] } }} />)
    expect(screen.getByRole('status')).toHaveTextContent('0 tracks found')
  })

  it('offers track and f0 toggles when tracks exist', () => {
    render(
      <SpectrogramChart
        result={{ ...base, tracks: { freq: [[100, null]] }, f0: [100, null] }}
      />,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Partial tracks')).toBeChecked()
    expect(screen.getByLabelText('f0')).toBeChecked()
  })
})
