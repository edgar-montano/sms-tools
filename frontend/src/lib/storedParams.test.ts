import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ModelSpec } from '../api'
import { loadParams, saveParams } from './storedParams'

const model: ModelSpec = {
  id: 'dft',
  label: 'DFT',
  params: [
    { name: 'window', label: 'Window', type: 'choice', default: 'hamming', min: null, max: null, step: null, choices: ['hamming', 'hann'] },
    { name: 'M', label: 'Window size (M)', type: 'int', default: 1001, min: 3, max: 16385, step: 2 },
  ],
}

describe('storedParams', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('falls back to defaults when stored JSON is corrupt', () => {
    localStorage.setItem('sms-tools.params.dft', '{not json')
    expect(loadParams(model)).toEqual({ window: 'hamming', M: 1001 })
  })

  it('replaces invalid and out-of-range stored values', () => {
    localStorage.setItem(
      'sms-tools.params.dft',
      JSON.stringify({ window: 'nope', M: 999999 }),
    )
    expect(loadParams(model)).toEqual({ window: 'hamming', M: 16385 })
  })

  it('does not throw when storage rejects writes', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => saveParams('dft', { M: 5 })).not.toThrow()
  })
})
