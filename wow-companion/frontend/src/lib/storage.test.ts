import { beforeEach, describe, expect, it, vi } from 'vitest'
import { load, save } from './storage'

describe('stockage local', () => {
  beforeEach(() => localStorage.clear())

  it('relit ce qui a été enregistré', () => {
    save('k', { a: 1 })
    expect(load('k')).toEqual({ a: 1 })
    expect(load('absent')).toBeNull()
  })

  it('ne plante pas si le stockage est indisponible ou corrompu', () => {
    localStorage.setItem('bad', '{pas du json')
    expect(load('bad')).toBeNull()
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    expect(() => save('k', 1)).not.toThrow()
    spy.mockRestore()
  })
})
