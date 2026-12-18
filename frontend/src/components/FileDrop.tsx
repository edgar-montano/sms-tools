import { useId, useState, type DragEvent } from 'react'
import { parseWavHeader, type WavInfo } from '../lib/wavInfo'

export type LoadedFile = { file: File } & WavInfo

type FileDropProps = {
  loaded: LoadedFile | null
  onFile: (loaded: LoadedFile) => void
}

export function FileDrop({ loaded, onFile }: FileDropProps) {
  const inputId = useId()
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)

  async function accept(file: File | undefined) {
    if (!file) return
    const info = file.name.toLowerCase().endsWith('.wav')
      ? parseWavHeader(await file.arrayBuffer())
      : null
    if (!info) {
      setError(`${file.name} is not a readable WAV file`)
      return
    }
    setError(null)
    onFile({ file, ...info })
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setOver(false)
    void accept(e.dataTransfer.files[0])
  }

  return (
    <div className="min-w-0 flex-1">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 border border-dashed px-3 py-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber ${
          over ? 'border-amber bg-amber/10' : 'border-dim hover:border-amber'
        }`}
      >
        <input
          id={inputId}
          type="file"
          accept=".wav,audio/wav,audio/x-wav"
          onChange={(e) => {
            void accept(e.target.files?.[0])
            e.target.value = ''
          }}
          className="sr-only"
        />
        {loaded ? (
          <>
            <span className="max-w-full truncate font-medium text-ink">
              {loaded.file.name}
            </span>
            <span className="text-dim tabular-nums">
              {loaded.fs} Hz · {loaded.duration.toFixed(2)} s
            </span>
          </>
        ) : (
          <span className="text-dim">
            Drop a WAV file here or <u>browse</u>
          </span>
        )}
      </label>
      {error && (
        <p role="alert" className="mt-1 text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
