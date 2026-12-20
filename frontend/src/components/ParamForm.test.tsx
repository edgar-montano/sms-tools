import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ParamSpec } from '../api'
import { ParamForm } from './ParamForm'

const specs: ParamSpec[] = [
  { name: 'window', label: 'Window', type: 'choice', default: 'hamming', min: null, max: null, step: null, choices: ['hamming', 'hann'] },
  { name: 'M', label: 'Window size (M)', type: 'int', default: 1001, min: 3, max: 16385, step: 2 },
]
const values = { window: 'hamming', M: 1001 }

describe('ParamForm', () => {
  it('renders a labelled control per spec', () => {
    render(<ParamForm specs={specs} values={values} onChange={() => {}} />)
    expect(screen.getByLabelText('Window')).toHaveValue('hamming')
    expect(screen.getByLabelText('Window size (M)')).toHaveValue(1001)
    expect(screen.getByLabelText('Window size (M) slider')).toHaveValue('1001')
  })

  it('clamps out-of-range input to max', async () => {
    const onChange = vi.fn()
    render(<ParamForm specs={specs} values={values} onChange={onChange} />)
    const input = screen.getByLabelText('Window size (M)')
    await userEvent.clear(input)
    await userEvent.type(input, '99999')
    expect(onChange).toHaveBeenLastCalledWith({ window: 'hamming', M: 16385 })
  })

  it('clamps below-range input to min', async () => {
    const onChange = vi.fn()
    render(<ParamForm specs={specs} values={values} onChange={onChange} />)
    const input = screen.getByLabelText('Window size (M)')
    await userEvent.clear(input)
    await userEvent.type(input, '-5')
    expect(onChange).toHaveBeenLastCalledWith({ window: 'hamming', M: 3 })
  })
})
