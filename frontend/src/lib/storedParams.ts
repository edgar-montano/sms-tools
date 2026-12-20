import type { ModelSpec, ParamSpec, ParamValue, ParamValues } from '../api'

const storageKey = (modelId: string) => `sms-tools.params.${modelId}`

export function clampParam(spec: ParamSpec, value: number): number {
  const lo = spec.min ?? -Infinity
  const hi = spec.max ?? Infinity
  const clamped = Math.min(hi, Math.max(lo, value))
  return spec.type === 'int' ? Math.round(clamped) : clamped
}

function sanitize(spec: ParamSpec, value: unknown): ParamValue {
  if (spec.type === 'choice') {
    return typeof value === 'string' && spec.choices?.includes(value)
      ? value
      : spec.default
  }
  return typeof value === 'number' && Number.isFinite(value)
    ? clampParam(spec, value)
    : spec.default
}

function readStored(modelId: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(storageKey(modelId)) ?? '{}',
    )
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

export function loadParams(model: ModelSpec): ParamValues {
  const stored = readStored(model.id)
  return Object.fromEntries(
    model.params.map((spec) => [spec.name, sanitize(spec, stored[spec.name])]),
  )
}

export function saveParams(modelId: string, values: ParamValues): void {
  try {
    localStorage.setItem(storageKey(modelId), JSON.stringify(values))
  } catch {
    // storage unavailable or full: values still apply for this session
  }
}
