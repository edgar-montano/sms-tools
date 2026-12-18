import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function wavFile(): File {
  const bytes = new Uint8Array(48)
  const view = new DataView(bytes.buffer)
  bytes.set([...'RIFF'].map((c) => c.charCodeAt(0)), 0)
  view.setUint32(4, 40, true)
  bytes.set([...'WAVEfmt '].map((c) => c.charCodeAt(0)), 8)
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 8000, true)
  view.setUint32(28, 16000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  bytes.set([...'data'].map((c) => c.charCodeAt(0)), 36)
  view.setUint32(40, 4000, true)
  return new File([bytes], 'tone.wav', { type: 'audio/wav' })
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('compute', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the backend detail message in an alert', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/models'
          ? json([{ id: 'dft', label: 'DFT', params: [] }])
          : json({ detail: 'FFT size (N=1000) is not a power of 2' }, 422),
      ),
    )
    render(
      <QueryClientProvider client={new QueryClient()}>
        <App />
      </QueryClientProvider>,
    )
    await screen.findByRole('radio', { name: /DFT/ })
    await userEvent.upload(screen.getByLabelText(/drop a wav/i), wavFile())
    await screen.findByText('tone.wav')
    await userEvent.click(screen.getByRole('button', { name: 'Compute' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'FFT size (N=1000) is not a power of 2',
    )
  })
})
