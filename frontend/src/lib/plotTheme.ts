const mono = 'IBM Plex Mono, monospace'

export const axisStyle = {
  gridcolor: '#232c27',
  zerolinecolor: '#2a342e',
  linecolor: '#2a342e',
  tickfont: { color: '#94a39a', family: mono, size: 11 },
  title: { font: { color: '#94a39a', family: mono, size: 11 } },
}

export const baseLayout = {
  paper_bgcolor: 'rgba(0,0,0,0)',
  plot_bgcolor: '#0a0c0b',
  font: { color: '#dde4de', family: mono },
  margin: { l: 64, r: 16, t: 8, b: 44 },
  uirevision: 'keep',
  showlegend: false,
}

export const plotConfig = { displaylogo: false, responsive: true }

export const spectrogramScale: [number, string][] = [
  [0, '#07090a'],
  [0.25, '#1a2c3a'],
  [0.5, '#2f7a78'],
  [0.75, '#d9b13b'],
  [1, '#fff4d0'],
]
