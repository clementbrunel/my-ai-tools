import { formatDayHeader, formatMoney } from './format'

describe('formatMoney', () => {
  it('formats euros the French way', () => {
    expect(formatMoney(1234.5)).toMatch(/^1\s234,50\s€$/)
  })

  it('rounds when fraction digits are given', () => {
    expect(formatMoney(-420.5, 'EUR', 0)).toMatch(/^-421\s€$/)
  })

  it('keeps the account currency', () => {
    expect(formatMoney(10, 'USD')).toMatch(/\$/)
  })
})

describe('formatDayHeader', () => {
  const today = new Date(2026, 11, 20, 18, 30)

  it('names today and yesterday', () => {
    expect(formatDayHeader('2026-12-20', today)).toBe("Aujourd'hui")
    expect(formatDayHeader('2026-12-19', today)).toBe('Hier')
  })

  it('shows older days as a short date', () => {
    expect(formatDayHeader('2026-12-17', today)).toBe('17 déc. 2026')
  })

  it('crosses month and year boundaries', () => {
    expect(formatDayHeader('2026-12-31', new Date(2027, 0, 1))).toBe('Hier')
  })
})
