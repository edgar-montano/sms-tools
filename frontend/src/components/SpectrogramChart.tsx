import { useMemo, useState } from 'react'
import type { AnalyzeResult } from '../api'
import { decodeSpectrogram, frameTimes } from '../lib/decodeSpectrogram'
import { axisStyle, baseLayout, plotConfig, spectrogramScale } from '../lib/plotTheme'
import Plot from './Plot'

type SpectrogramChartProps = {
  result: AnalyzeResult
}

type ToggleProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-dim has-checked:text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-amber"
      />
      {label}
    </label>
  )
}

export default function SpectrogramChart({ result }: SpectrogramChartProps) {
  const { spectrogram, tracks, f0, stocEnv } = result
  const [showTracks, setShowTracks] = useState(true)
  const [showF0, setShowF0] = useState(true)
  const [showEnv, setShowEnv] = useState(false)

  const image = useMemo(() => decodeSpectrogram(spectrogram), [spectrogram])
  const noTracks = tracks !== undefined && tracks.freq.length === 0

  const data: unknown[] = [
    {
      type: 'heatmap',
      x: image.t,
      y: image.f,
      z: image.z,
      zmin: spectrogram.dbMin,
      zmax: spectrogram.dbMax,
      colorscale: spectrogramScale,
      colorbar: { title: { text: 'dB' }, tickfont: axisStyle.tickfont, thickness: 10 },
      hovertemplate: '%{x:.3f} s · %{y:.0f} Hz · %{z:.1f} dB<extra></extra>',
    },
  ]

  if (stocEnv && showEnv) {
    const bins = stocEnv[0]?.length ?? 0
    data.push({
      type: 'heatmap',
      x: frameTimes(stocEnv.length, spectrogram),
      y: Array.from({ length: bins }, (_, j) => (j * spectrogram.fs) / 2 / Math.max(1, bins - 1)),
      z: stocEnv[0] ? stocEnv[0].map((_, j) => stocEnv.map((row) => row[j])) : [],
      colorscale: [
        [0, 'rgba(0,0,0,0)'],
        [1, 'rgba(242,100,80,0.75)'],
      ],
      showscale: false,
      hoverinfo: 'skip',
    })
  }

  if (tracks && showTracks && tracks.freq.length > 0) {
    const times = frameTimes(tracks.freq[0].length, spectrogram)
    data.push({
      type: 'scattergl',
      mode: 'lines',
      x: tracks.freq.flatMap(() => [...times, null]),
      y: tracks.freq.flatMap((track) => [...track, null]),
      line: { color: '#f2b632', width: 1 },
      connectgaps: false,
      hoverinfo: 'skip',
    })
  }

  if (f0 && showF0) {
    data.push({
      type: 'scattergl',
      mode: 'lines',
      x: frameTimes(f0.length, spectrogram),
      y: f0,
      line: { color: '#ffffff', width: 2 },
      connectgaps: false,
      hovertemplate: 'f0 %{y:.1f} Hz<extra></extra>',
    })
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pb-2">
        {tracks && <Toggle label="Partial tracks" checked={showTracks} onChange={setShowTracks} />}
        {f0 && <Toggle label="f0" checked={showF0} onChange={setShowF0} />}
        {stocEnv && <Toggle label="Stochastic envelope" checked={showEnv} onChange={setShowEnv} />}
        {noTracks && (
          <p role="status" className="text-amber">
            0 tracks found. Lower the threshold or widen the frequency limits.
          </p>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <Plot
          data={data}
          layout={{
            ...baseLayout,
            xaxis: { ...axisStyle, title: { ...axisStyle.title, text: 'Time (s)' } },
            yaxis: { ...axisStyle, title: { ...axisStyle.title, text: 'Frequency (Hz)' } },
          }}
          config={plotConfig}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    </div>
  )
}
