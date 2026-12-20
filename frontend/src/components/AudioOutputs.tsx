type AudioOutputsProps = {
  audio: Record<string, string>
}

const ORDER = ['input', 'output', 'sines', 'harmonics', 'residual', 'stochastic']

export function AudioOutputs({ audio }: AudioOutputsProps) {
  const names = ORDER.filter((name) => name in audio)
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {names.map((name) => {
        const src = `data:audio/wav;base64,${audio[name]}`
        return (
          <li key={name} className="flex flex-col gap-1 border border-line bg-well p-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-semibold tracking-[0.16em] text-dim uppercase">
                {name}
              </span>
              <a
                href={src}
                download={`${name}.wav`}
                aria-label={`Download ${name} WAV`}
                className="text-teal underline underline-offset-2 hover:text-ink"
              >
                Download
              </a>
            </div>
            <audio controls src={src} aria-label={`${name} audio`} className="h-9 w-full" />
          </li>
        )
      })}
    </ul>
  )
}
