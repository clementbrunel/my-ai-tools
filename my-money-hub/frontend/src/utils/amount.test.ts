import { apiErrorMessage, parseAmount, todayIso } from './amount'

describe('parseAmount', () => {
  it.each([
    ['1 234,56', 1234.56],
    ['1\u00a0234,5', 1234.5],
    ['1234.56', 1234.56],
    ['-42', -42],
    ['0,07', 0.07],
  ])('parses %s', (input, expected) => {
    expect(parseAmount(input)).toBe(expected)
  })

  it.each(['', 'abc', '12,345', '1.2.3', '12€'])('rejects %s', (input) => {
    expect(parseAmount(input)).toBeNaN()
  })
})

describe('todayIso', () => {
  afterEach(() => vi.useRealTimers())

  it('formats the local date as YYYY-MM-DD', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 5, 23, 30))
    expect(todayIso()).toBe('2026-01-05')
  })
})

describe('apiErrorMessage', () => {
  it('returns the backend message when present', () => {
    expect(apiErrorMessage({ response: { data: { message: 'Compte inconnu' } } }, 'fallback')).toBe('Compte inconnu')
  })

  it('falls back otherwise', () => {
    expect(apiErrorMessage(new Error('network'), 'fallback')).toBe('fallback')
    expect(apiErrorMessage(undefined, 'fallback')).toBe('fallback')
  })
})
