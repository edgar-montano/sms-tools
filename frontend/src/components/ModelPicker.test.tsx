import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ModelSpec } from '../api'
import { ModelPicker } from './ModelPicker'

const models: ModelSpec[] = [
  { id: 'dft', label: 'DFT', params: [] },
  { id: 'sine', label: 'Sinusoidal', params: [] },
]

describe('ModelPicker', () => {
  it('lists models and marks the selected one', () => {
    render(<ModelPicker models={models} selected="dft" onSelect={() => {}} />)
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(screen.getByRole('radio', { name: /DFT/ })).toBeChecked()
  })

  it('selects a model on click', async () => {
    const onSelect = vi.fn()
    render(<ModelPicker models={models} selected="dft" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('radio', { name: /Sinusoidal/ }))
    expect(onSelect).toHaveBeenCalledWith('sine')
  })
})
