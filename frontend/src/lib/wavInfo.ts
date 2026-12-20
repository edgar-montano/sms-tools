export type WavInfo = { fs: number; duration: number }

export function parseWavHeader(buf: ArrayBuffer): WavInfo | null {
  const view = new DataView(buf)
  const tag = (at: number) =>
    String.fromCharCode(...new Uint8Array(buf, at, 4))
  if (buf.byteLength < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null
  let fs = 0
  let blockAlign = 0
  for (let at = 12; at + 8 <= buf.byteLength; ) {
    const size = view.getUint32(at + 4, true)
    if (tag(at) === 'fmt ' && at + 22 <= buf.byteLength) {
      fs = view.getUint32(at + 12, true)
      blockAlign = view.getUint16(at + 20, true)
    } else if (tag(at) === 'data') {
      return fs > 0 && blockAlign > 0
        ? { fs, duration: size / blockAlign / fs }
        : null
    }
    at += 8 + size + (size % 2)
  }
  return null
}
