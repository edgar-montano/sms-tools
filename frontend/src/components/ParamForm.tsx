import { useState } from 'react'
import type { ParamSpec, ParamValue, ParamValues } from '../api'
import { clampParam } from '../lib/storedParams'

type ParamFormProps = {
  specs: ParamSpec[]
  values: ParamValues
  onChange: (values: ParamValues) => void
}

type NumberParamProps = {
  spec: ParamSpec
  value: number
  onCommit: (value: number) => void
}

const control =
  'border border-edge bg-well px-2 py-1 text-ink focus-visible:outline-amber'

function NumberParam({ spec, value, onCommit }: NumberParamProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const id = `param-${spec.name}`
  return (
    <div className="grid grid-cols-[1fr_6rem] items-center gap-x-2 gap-y-1">
      <label htmlFor={id} className="text-dim">
        {spec.label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={spec.min ?? undefined}
        max={spec.max ?? undefined}
        step={spec.step ?? undefined}
        value={draft ?? String(value)}
        onChange={(e) => {
          setDraft(e.target.value)
          const parsed = e.target.valueAsNumber
          if (Number.isFinite(parsed)) onCommit(clampParam(spec, parsed))
        }}
        onBlur={() => setDraft(null)}
        className={`${control} text-right tabular-nums`}
      />
      <input
        type="range"
        aria-label={`${spec.label} slider`}
        min={spec.min ?? undefined}
        max={spec.max ?? undefined}
        step={spec.step ?? undefined}
        value={value}
        onChange={(e) => {
          setDraft(null)
          onCommit(clampParam(spec, e.target.valueAsNumber))
        }}
        className="col-span-2 w-full"
      />
    </div>
  )
}

export function ParamForm({ specs, values, onChange }: ParamFormProps) {
  const set = (name: string, value: ParamValue) =>
    onChange({ ...values, [name]: value })

  return (
    <div className="flex flex-col gap-3">
      {specs.map((spec) => {
        const value = values[spec.name] ?? spec.default
        if (spec.type === 'choice') {
          const id = `param-${spec.name}`
          return (
            <div
              key={spec.name}
              className="grid grid-cols-[1fr_9rem] items-center gap-2"
            >
              <label htmlFor={id} className="text-dim">
                {spec.label}
              </label>
              <select
                id={id}
                value={String(value)}
                onChange={(e) => set(spec.name, e.target.value)}
                className={control}
              >
                {spec.choices?.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )
        }
        return (
          <NumberParam
            key={spec.name}
            spec={spec}
            value={Number(value)}
            onCommit={(v) => set(spec.name, v)}
          />
        )
      })}
    </div>
  )
}
