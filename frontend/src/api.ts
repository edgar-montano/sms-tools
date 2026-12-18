export type ParamValue = number | string
export type ParamValues = Record<string, ParamValue>

export type ParamSpec = {
  name: string
  label: string
  type: 'int' | 'float' | 'choice'
  default: ParamValue
  min: number | null
  max: number | null
  step: number | null
  choices?: string[]
}

export type ModelSpec = {
  id: string
  label: string
  params: ParamSpec[]
}

export type SpectrogramPayload = {
  b64: string
  frames: number
  bins: number
  dbMin: number
  dbMax: number
  hop: number
  binStep: number
  fs: number
  N: number
}

export type AnalyzeResult = {
  fs: number
  duration: number
  waveform: { t: number[]; min: number[]; max: number[] }
  spectrogram: SpectrogramPayload
  tracks?: { freq: (number | null)[][] }
  f0?: (number | null)[]
  stocEnv?: number[][]
  audio: Record<string, string>
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function failure(res: Response): Promise<ApiError> {
  const body: unknown = await res.json().catch(() => null)
  const detail =
    typeof body === 'object' && body !== null && 'detail' in body
      ? body.detail
      : null
  const message =
    typeof detail === 'string' ? detail : `Request failed (${res.status})`
  return new ApiError(res.status, message)
}

export async function fetchModels(): Promise<ModelSpec[]> {
  const res = await fetch('/api/models')
  if (!res.ok) throw await failure(res)
  return res.json()
}

export type AnalyzeInput = {
  model: string
  file: File
  params: ParamValues
}

export async function analyze({
  model,
  file,
  params,
}: AnalyzeInput): Promise<AnalyzeResult> {
  const body = new FormData()
  body.append('file', file)
  body.append('params', JSON.stringify(params))
  const res = await fetch(`/api/analyze/${model}`, { method: 'POST', body })
  if (!res.ok) throw await failure(res)
  return res.json()
}
