import { useMutation, useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { analyze, fetchModels, type ParamValues } from './api'
import { AudioOutputs } from './components/AudioOutputs'
import { FileDrop, type LoadedFile } from './components/FileDrop'
import { ModelPicker } from './components/ModelPicker'
import { ParamForm } from './components/ParamForm'
import { loadParams, saveParams } from './lib/storedParams'

const WaveformChart = lazy(() => import('./components/WaveformChart'))
const SpectrogramChart = lazy(() => import('./components/SpectrogramChart'))

type PanelProps = { title: string; className?: string; children: ReactNode }

function Panel({ title, className = '', children }: PanelProps) {
  return (
    <section className={`flex min-h-0 flex-col border border-line bg-panel/95 p-3 ${className}`}>
      <h2 className="m-0 mb-2 font-display text-xs font-semibold tracking-[0.16em] text-dim uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Elapsed() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])
  return <span className="tabular-nums">{seconds}s</span>
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-3.5 animate-spin rounded-full border-2 border-amber-ink border-t-transparent"
    />
  )
}

export default function App() {
  const models = useQuery({ queryKey: ['models'], queryFn: fetchModels })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [overrides, setOverrides] = useState<Record<string, ParamValues>>({})
  const [loaded, setLoaded] = useState<LoadedFile | null>(null)
  const compute = useMutation({ mutationFn: analyze })

  const model = models.data?.find((m) => m.id === selectedId) ?? models.data?.[0]
  const values = model ? (overrides[model.id] ?? loadParams(model)) : {}

  function changeValues(next: ParamValues) {
    if (!model) return
    saveParams(model.id, next)
    setOverrides((o) => ({ ...o, [model.id]: next }))
  }

  function run() {
    if (model && loaded) {
      compute.mutate({ model: model.id, file: loaded.file, params: values })
    }
  }

  const result = compute.data

  return (
    <div className="mx-auto flex min-h-screen max-w-[1800px] flex-col gap-3 p-3">
      <header className="flex flex-wrap items-stretch gap-3">
        <h1 className="m-0 flex flex-col justify-center border-l-4 border-amber pl-3 font-display text-lg leading-tight font-semibold">
          sms-tools
          <span className="text-xs font-medium tracking-[0.16em] text-dim uppercase">
            analysis bench
          </span>
        </h1>
        <FileDrop
          loaded={loaded}
          onFile={(next) => {
            setLoaded(next)
            compute.reset()
          }}
        />
        <button
          type="button"
          onClick={run}
          disabled={!model || !loaded || compute.isPending}
          className="flex min-w-36 cursor-pointer items-center justify-center gap-2 border border-amber bg-amber px-5 py-2 font-display text-sm font-semibold tracking-[0.12em] text-amber-ink uppercase transition-colors hover:bg-transparent hover:text-amber disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-dim"
        >
          {compute.isPending ? (
            <>
              <Spinner />
              <span role="status">
                Computing <Elapsed />
              </span>
            </>
          ) : (
            'Compute'
          )}
        </button>
      </header>

      {compute.isError && (
        <p role="alert" className="m-0 border border-danger bg-danger/10 px-3 py-2 text-danger">
          {compute.error.message}
        </p>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[21rem_1fr]">
        <aside className="flex flex-col gap-4 border border-line bg-panel/95 p-3 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          {models.isPending && <p className="m-0 text-dim">Loading models…</p>}
          {models.isError && (
            <p role="alert" className="m-0 text-danger">
              Could not load models: {models.error.message}
            </p>
          )}
          {models.data && model && (
            <>
              <ModelPicker
                models={models.data}
                selected={model.id}
                onSelect={(id) => {
                  setSelectedId(id)
                  compute.reset()
                }}
              />
              <div>
                <h2 className="m-0 mb-3 font-display text-xs font-semibold tracking-[0.16em] text-dim uppercase">
                  Parameters
                </h2>
                <ParamForm specs={model.params} values={values} onChange={changeValues} />
              </div>
            </>
          )}
        </aside>

        <main className="flex min-w-0 flex-col gap-3">
          {result ? (
            <>
              <Panel title="Waveform" className="h-48">
                <div className="min-h-0 flex-1">
                  <Suspense fallback={<p className="text-dim">Loading chart…</p>}>
                    <WaveformChart waveform={result.waveform} />
                  </Suspense>
                </div>
              </Panel>
              <Panel title="Spectrogram" className="h-[28rem]">
                <div className="min-h-0 flex-1">
                  <Suspense fallback={<p className="text-dim">Loading chart…</p>}>
                    <SpectrogramChart result={result} />
                  </Suspense>
                </div>
              </Panel>
              <Panel title="Audio">
                <AudioOutputs audio={result.audio} />
              </Panel>
            </>
          ) : (
            <div className="flex min-h-64 flex-1 items-center justify-center border border-dashed border-line p-6 text-center text-dim">
              {loaded
                ? 'Choose a model, tune parameters, then press Compute.'
                : 'Load a WAV file to begin.'}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
