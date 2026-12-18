import type { ModelSpec } from '../api'

type ModelPickerProps = {
  models: ModelSpec[]
  selected: string
  onSelect: (id: string) => void
}

export function ModelPicker({ models, selected, onSelect }: ModelPickerProps) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 font-display text-xs font-semibold tracking-[0.16em] text-dim uppercase">
        Model
      </legend>
      <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
        {models.map((m) => (
          <label
            key={m.id}
            className="flex cursor-pointer min-h-11 items-center gap-2 border border-edge px-2.5 py-1.5 lg:min-h-0 text-ink transition-colors has-checked:border-amber has-checked:bg-amber has-checked:text-amber-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber hover:border-dim"
          >
            <input
              type="radio"
              name="model"
              value={m.id}
              checked={m.id === selected}
              onChange={() => onSelect(m.id)}
              className="sr-only"
            />
            <span className="w-[11ch] shrink-0 text-[11px] uppercase opacity-70">{m.id}</span>
            <span className="font-medium">{m.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
