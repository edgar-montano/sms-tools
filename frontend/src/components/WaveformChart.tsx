import type { AnalyzeResult } from '../api'
import { axisStyle, baseLayout, plotConfig } from '../lib/plotTheme'
import Plot from './Plot'

type WaveformChartProps = {
  waveform: AnalyzeResult['waveform']
}

export default function WaveformChart({ waveform }: WaveformChartProps) {
  const line = { color: '#4fd8b8', width: 1 }
  return (
    <Plot
      data={[
        { type: 'scatter', mode: 'lines', x: waveform.t, y: waveform.max, line, hoverinfo: 'skip' },
        {
          type: 'scatter',
          mode: 'lines',
          x: waveform.t,
          y: waveform.min,
          line,
          fill: 'tonexty',
          fillcolor: 'rgba(79,216,184,0.35)',
          hoverinfo: 'skip',
        },
      ]}
      layout={{
        ...baseLayout,
        xaxis: { ...axisStyle, title: { ...axisStyle.title, text: 'Time (s)' } },
        yaxis: { ...axisStyle, range: [-1, 1], title: { ...axisStyle.title, text: 'Amplitude' } },
      }}
      config={plotConfig}
      useResizeHandler
      style={{ width: '100%', height: '100%' }}
    />
  )
}
