import {
  describe,
  expect,
  it,
}                             from 'vitest'

import { Big }                from '@eternl/big'

import {
  buildCsv,
  csvCurrencyCode,
  extractNumberCore,
  formatCsvDate,
  formatCsvNumber,
  formatCsvPercent,
  formatDisplayCompact,
  formatDisplayCurrency,
  formatDisplayDate,
  formatDisplayNumber,
  formatDisplayPercent,
  formatIsoDate,
  formatIsoDateTime,
  formatRemainingTime,
  parseDisplayValue,
}                             from '../src'

describe('display number formatting', () => {

  it('formats localized currency with grouping', () => {

    const amount = new Big('1234567.89')
    expect(
      formatDisplayCurrency(amount, {
        currencyCode: 'USD',
        minDecimals: 2,
        maxDecimals: 2,
        useSymbol: true
      })
    ).toBe('$1,234,567.89')

    expect(
      formatDisplayCurrency(amount, {
        locale: 'de-DE',
        currencyCode: 'EUR',
        minDecimals: 2,
        maxDecimals: 2,
        useSymbol: true
      })
    ).toBe('1.234.567,89 €')
  })

  it('applies custom currency symbols', () => {

    const result = formatDisplayCurrency('123456789.123456', {
      locale: 'en-US',
      currencyCode: 'ADA',
      minDecimals: 2,
      maxDecimals: 6,
      useSymbol: true,
      customSymbols: { ADA: '₳' }
    })
    expect(result).toBe('₳123,456,789.123456')
  })

  it('falls back for non-ISO currency codes with custom symbols', () => {

    const formatted = formatDisplayCurrency('1234.56', {
      locale: 'en-US',
      currencyCode: 'tADA',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true,
      customSymbols: { tADA: 't₳' }
    })

    expect(formatted).toBe('t₳1,234.56')
  })

  it('falls back for non-ISO currency codes when showing codes', () => {

    const formatted = formatDisplayCurrency('1234.56', {
      locale: 'de-DE',
      currencyCode: 'tADA',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: false
    })

    expect(formatted).toBe('1.234,56 tADA')
  })

  it('masks currency output when hidden', () => {

    const masked = formatDisplayCurrency('1234.567', {
      locale: 'en-US',
      currencyCode: 'USD',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true,
      isHidden: true
    })
    expect(masked).toBe('$*.**')
  })

  it('honours custom mask characters', () => {

    const masked = formatDisplayCurrency('1234.567', {
      locale: 'en-US',
      currencyCode: 'USD',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true,
      isHidden: true,
      hiddenCharacter: '-'
    })
    expect(masked).toBe('$-.--')
  })

  it('masks percent output when hidden', () => {

    const masked = formatDisplayPercent('0.125', {
      locale: 'en-US',
      minDecimals: 1,
      maxDecimals: 2,
      isHidden: true
    })
    expect(masked).toBe('*.*%')
  })

  it('masks negative numbers while preserving sign', () => {

    const masked = formatDisplayNumber('-1234.5', {
      locale: 'en-US',
      minDecimals: 1,
      maxDecimals: 1,
      isHidden: true
    })
    expect(masked).toBe('-*.*')
  })

  it('renders compact notation with suffix', () => {

    const compact = formatDisplayCompact('9876543', {
      locale: 'en-US',
      compact: true,
      maxDecimals: 1
    })
    expect(compact).toBe('9.9M')
  })

  it('positions compact suffix before trailing currency symbols', () => {

    const cases = [
      { locale: 'de-DE', currencyCode: 'EUR', expected: '70,0M\u00a0€' },
      { locale: 'fr-CA', currencyCode: 'CAD', expected: '70,0M\u00a0$' },
      { locale: 'sv-SE', currencyCode: 'SEK', expected: '70,0M\u00a0kr' }
    ] as const

    for (const { locale, currencyCode, expected } of cases) {

      const formatted = formatDisplayCurrency('70000000', {
        locale,
        currencyCode,
        compact: true,
        minDecimals: 1,
        maxDecimals: 1,
        useSymbol: true
      })

      expect(formatted).toBe(expected)
    }
  })

  it('retains compact suffix placement for prefix currency locales', () => {

    const formatted = formatDisplayCurrency('70000000', {
      locale: 'en-US',
      currencyCode: 'USD',
      compact: true,
      minDecimals: 1,
      maxDecimals: 1,
      useSymbol: true
    })

    expect(formatted).toBe('$70.0M')
  })

  it('supports Indian numbering system grouping', () => {

    const result = formatDisplayNumber('123456789', {
      locale: 'en-IN',
      useGrouping: true
    })
    expect(result).toBe('12,34,56,789')
  })

  it('annotates leading fractional zeros when compact decimal flag is enabled', () => {

    const formatted = formatDisplayNumber('0.0000604', {
      maxDecimals: 7,
      compactDecimalZeros: true
    })
    expect(formatted).toBe('0.0₃604')
  })

  it('does not count compacted zeros toward max decimals', () => {

    const formatted = formatDisplayNumber('0.000000006', {
      maxDecimals: 4,
      compactDecimalZeros: true
    })

    expect(formatted).toBe('0.0₇600')
  })

  it('keeps fractional zeros when compact decimal flag is disabled', () => {

    const formatted = formatDisplayNumber('0.0000604', {
      maxDecimals: 7
    })
    expect(formatted).toBe('0.0000604')
  })

  it('handles additional locale conventions', () => {

    const amount = new Big('1234567.89')
    expect(
      formatDisplayCurrency(amount, {
        locale: 'sv-SE',
        currencyCode: 'SEK',
        minDecimals: 2,
        maxDecimals: 2,
        useSymbol: true
      })
    ).toBe('1\u00a0234\u00a0567,89\u00a0kr')

    expect(
      formatDisplayCurrency(amount, {
        locale: 'fr-CA',
        currencyCode: 'CAD',
        minDecimals: 2,
        maxDecimals: 2,
        useSymbol: true
      })
    ).toBe('1\u00a0234\u00a0567,89\u00a0$')
  })

  it('omits fractional digits for zero-decimal currency locales', () => {

    const formatted = formatDisplayCurrency('1234567', {
      locale: 'ja-JP',
      currencyCode: 'JPY',
      minDecimals: 0,
      maxDecimals: 0,
      useSymbol: true
    })
    expect(formatted).toBe('￥1,234,567')
  })

  it('shows sign according to signDisplay option', () => {

    expect(
      formatDisplayNumber(1234.5, {
        locale: 'en-US',
        minDecimals: 1,
        maxDecimals: 1,
        signDisplay: 'always'
      })
    ).toBe('+1,234.5')

    expect(
      formatDisplayNumber(-1234.5, {
        locale: 'en-US',
        minDecimals: 1,
        maxDecimals: 1,
        signDisplay: 'auto'
      })
    ).toBe('-1,234.5')
  })

  it('forces sign display when flag is enabled', () => {

    expect(
      formatDisplayNumber(1234.5, {
        maxDecimals: 1,
        forceSign: true
      })
    ).toBe('+1,234.5')

    expect(
      formatDisplayNumber(-987.6, {
        maxDecimals: 1,
        forceSign: true
      })
    ).toBe('-987.6')
  })

  it('extracts numeric portions from formatted outputs', () => {

    const usd = formatDisplayCurrency('1234.56', {
      currencyCode: 'USD',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true
    })
    expect(extractNumberCore(usd)).toBe('1,234.56')

    const eur = formatDisplayCurrency('1234.56', {
      locale: 'de-DE',
      currencyCode: 'EUR',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true
    })
    expect(extractNumberCore(eur)).toBe('1.234,56')

    const percent = formatDisplayPercent('0.125', {
      locale: 'en-US',
      minDecimals: 1,
      maxDecimals: 1
    })
    expect(extractNumberCore(percent)).toBe('12.5')
  })

  it('retains subscript annotations when extracting numeric portion', () => {

    const formatted = formatDisplayNumber('0.0000604', {
      maxDecimals: 7,
      compactDecimalZeros: true
    })
    expect(extractNumberCore(formatted)).toBe('0.0₃604')
  })

  it('preserves negative sign while removing other affixes', () => {

    const formatted = formatDisplayCurrency('-1234.56', {
      currencyCode: 'USD',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true
    })
    expect(extractNumberCore(formatted)).toBe('-1,234.56')

    const withTrailingMinus = '1,234.56-'
    expect(extractNumberCore(withTrailingMinus)).toBe('-1,234.56')

    const withExplicitPlus = formatDisplayNumber('987.65', {
      maxDecimals: 2,
      signDisplay: 'always'
    })
    expect(extractNumberCore(withExplicitPlus)).toBe('987.65')
  })

  it('keeps large integers without scientific notation', () => {

    const value = '1000000000000000000000000000000'
    const formatted = formatDisplayNumber(value, {
      locale: 'en-US',
      maxDecimals: 0
    })
    expect(formatted).toBe('1,000,000,000,000,000,000,000,000,000,000')
  })
})

describe('display parsing helpers', () => {

  it('parses localized numbers with grouping', () => {

    const options = {
      locale: 'fr-FR',
      minDecimals: 2,
      maxDecimals: 2
    }
    const formatted = formatDisplayNumber(1234567.89, options)

    expect(formatted).toBe('1\u202f234\u202f567,89')
    expect(parseDisplayValue(formatted, options)).toBeCloseTo(1234567.89)
  })

  it('parses percent strings back to base ratios', () => {

    const options = {
      locale: 'en-US',
      minDecimals: 1,
      maxDecimals: 2
    }
    const formatted = formatDisplayPercent('0.125', options)

    expect(formatted).toBe('12.5%')
    expect(parseDisplayValue(formatted, options)).toBeCloseTo(12.5)
  })

  it('parses compact numbers with suffixes', () => {

    const options = {
      locale: 'en-US',
      compact: true,
      maxDecimals: 1
    }
    const formatted = formatDisplayCompact('9876543', options)

    expect(formatted).toBe('9.9M')
    expect(parseDisplayValue(formatted, options)).toBeCloseTo(9.9)
  })

  it('parses compact decimal zero annotations', () => {

    const options = {
      maxDecimals: 4,
      compactDecimalZeros: true
    }
    const formatted = formatDisplayNumber('0.000000006', options)

    expect(formatted).toBe('0.0₇600')
    expect(parseDisplayValue(formatted, options)).toBeCloseTo(6e-8)
  })

  it('parses currency strings with custom symbols', () => {

    const options = {
      locale: 'en-US',
      currencyCode: 'tADA',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: true,
      customSymbols: { tADA: 't₳' }
    }
    const formatted = formatDisplayCurrency('1234.56', options)

    expect(formatted).toBe('t₳1,234.56')
    expect(parseDisplayValue(formatted, options)).toBeCloseTo(1234.56)
  })

  it('parses currency strings with custom codes', () => {

    const options = {
      locale: 'de-DE',
      currencyCode: 'tADA',
      minDecimals: 2,
      maxDecimals: 2,
      useSymbol: false
    }
    const formatted = formatDisplayCurrency('1234.56', options)

    expect(formatted).toBe('1.234,56\u00a0tADA')
    expect(parseDisplayValue(formatted, options)).toBeCloseTo(1234.56)
  })
})

describe('time formatting', () => {

  it('formats sub-minute remaining time', () => {

    expect(formatRemainingTime(45)).toBe('00h 00m 45s ')
  })

  it('pads hours minutes and seconds', () => {

    expect(formatRemainingTime(3661)).toBe('01h 01m 01s ')
  })

  it('includes day prefix for multi-day durations', () => {

    expect(formatRemainingTime(2 * 24 * 60 * 60 + 1)).toBe('2d 00h 00m 01s ')
  })
})

describe('CSV formatting', () => {

  it('emits ascii-only decimal strings', () => {

    const formatted = formatCsvNumber('0.00000001', {
      maxDecimals: 8,
      trimTrailingZeros: true
    })
    expect(formatted).toBe('0.00000001')
    expect(/^[0-9.\-]+$/.test(formatted)).toBe(true)
  })

  it('trims trailing zeros while honoring minDecimals', () => {

    expect(
      formatCsvNumber('1.23000', {
        maxDecimals: 5,
        minDecimals: 3,
        trimTrailingZeros: true
      })
    ).toBe('1.23')

    expect(
      formatCsvNumber('1.2', {
        minDecimals: 4,
        trimTrailingZeros: true
      })
    ).toBe('1.2')
  })

  it('supports precision together with maxDecimals', () => {

    const output = formatCsvNumber('12345.6789', {
      precision: 7,
      maxDecimals: 2
    })
    expect(output).toBe('12345.68')
  })

  it('formats percentages as numeric values', () => {

    expect(formatCsvPercent('0.125')).toBe('12.5')
    expect(
      formatCsvPercent('0.125', {
        minDecimals: 3
      })
    ).toBe('12.500')
  })

  it('handles extremely large values without grouping', () => {

    const formatted = formatCsvNumber(new Big('10000000000000000000000000'))
    expect(formatted).toBe('10000000000000000000000000')
  })

  it('supports comma as decimal delimiter for German locale', () => {

    expect(
      formatCsvNumber('1234.56', {
        decimalDelimiter: ','
      })
    ).toBe('1234,56')

    expect(
      formatCsvNumber('0.00000001', {
        maxDecimals: 8,
        trimTrailingZeros: true,
        decimalDelimiter: ','
      })
    ).toBe('0,00000001')
  })

  it('defaults to dot delimiter when not specified', () => {

    expect(formatCsvNumber('1234.56')).toBe('1234.56')
    expect(
      formatCsvNumber('1234.56', {
        decimalDelimiter: '.'
      })
    ).toBe('1234.56')
  })

  it('supports custom decimal delimiter for percentages', () => {

    expect(
      formatCsvPercent('0.125', {
        decimalDelimiter: ','
      })
    ).toBe('12,5')

    expect(
      formatCsvPercent('0.125', {
        minDecimals: 3,
        decimalDelimiter: ','
      })
    ).toBe('12,500')
  })

  it('handles negative numbers with comma delimiter', () => {

    expect(
      formatCsvNumber('-1234.56', {
        decimalDelimiter: ','
      })
    ).toBe('-1234,56')
  })

  it('handles integers with comma delimiter', () => {

    expect(
      formatCsvNumber('1234', {
        decimalDelimiter: ','
      })
    ).toBe('1234')
  })

  it('uses locale to determine decimal delimiter automatically', () => {

    expect(
      formatCsvNumber('1234.56', {
        locale: 'de-DE'
      })
    ).toBe('1234,56')

    expect(
      formatCsvNumber('1234.56', {
        locale: 'en-US'
      })
    ).toBe('1234.56')

    expect(
      formatCsvNumber('1234.56', {
        locale: 'fr-FR'
      })
    ).toBe('1234,56')
  })

  it('uses locale for percentages decimal delimiter', () => {

    expect(
      formatCsvPercent('0.125', {
        locale: 'de-DE'
      })
    ).toBe('12,5')

    expect(
      formatCsvPercent('0.125', {
        locale: 'en-US'
      })
    ).toBe('12.5')
  })

  it('explicit decimalDelimiter overrides locale', () => {

    expect(
      formatCsvNumber('1234.56', {
        locale: 'de-DE',
        decimalDelimiter: '.'
      })
    ).toBe('1234.56')

    expect(
      formatCsvNumber('1234.56', {
        locale: 'en-US',
        decimalDelimiter: ','
      })
    ).toBe('1234,56')
  })
})

describe('percent display', () => {

  it('renders localized percent strings', () => {

    const percent = formatDisplayPercent('0.125', {
      locale: 'en-US',
      minDecimals: 1,
      maxDecimals: 2
    })
    expect(percent).toBe('12.5%')

    const percentFr = formatDisplayPercent('0.125', {
      locale: 'fr-FR',
      minDecimals: 1,
      maxDecimals: 2
    })
    expect(percentFr).toBe('12,5%')
  })

  it('removes locale whitespace before percent sign', () => {

    const percentLocales = [
      { locale: 'de-DE', expected: '12,5%' },
      { locale: 'fr-FR', expected: '12,5%' },
      { locale: 'ru-RU', expected: '12,5%' },
      { locale: 'sv-SE', expected: '12,5%' }
    ] as const

    for (const { locale, expected } of percentLocales) {

      const formatted = formatDisplayPercent('0.125', {
        locale,
        minDecimals: 1,
        maxDecimals: 2
      })

      expect(formatted).toBe(expected)
    }
  })

  it('keeps fractional precision for small ratios', () => {

    const formatted = formatDisplayPercent('0.005', {
      locale: 'en-US',
      minDecimals: 0,
      maxDecimals: 2
    })

    expect(formatted).toBe('0.5%')
  })
})

describe('date helpers', () => {

  it('formats ISO dates in the requested timezone', () => {

    const value = new Date('2026-08-12T23:30:00.000Z')

    expect(formatIsoDate(value, { timeZone: 'UTC' })).toBe('2026-08-12')
    expect(formatIsoDate(value, { timeZone: 'Asia/Tokyo' })).toBe('2026-08-13')
  })

  it('formats ISO date-times with the timezone offset', () => {

    const value = new Date('2026-08-12T23:30:14.000Z')

    expect(formatIsoDateTime(value, { timeZone: 'UTC' })).toBe('2026-08-12 23:30:14Z')
    expect(formatIsoDateTime(value, { timeZone: 'Europe/Berlin' })).toBe('2026-08-13 01:30:14+02:00')
  })

  it('formats display dates using Intl cache', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 12, 0, 0))
    const formatted = formatDisplayDate(value, 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC'
    })
    expect(formatted).toBe('10/06/2025')
  })

  it('defaults to en-US when locale is omitted', () => {

    const value = new Date(Date.UTC(2025, 0, 2, 8, 30, 0))
    const formatted = formatDisplayDate(value, undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC'
    })
    expect(formatted).toBe('January 2, 2025')
  })

  it('formats dates with time components', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 18, 45, 0))
    const formatted = formatDisplayDate(value, 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC'
    })

    expect(formatted).toBe('Oct 6, 2025, 06:45 PM')
  })

  it('formats the reported transaction timestamp in UTC', () => {

    const value                 = new Date(1786092119 * 1000)
    const formatted             = formatDisplayDate(value, 'en-US', {
      year:                     'numeric',
      month:                    '2-digit',
      day:                      '2-digit',
      hour:                     '2-digit',
      minute:                   '2-digit',
      second:                   '2-digit',
      timeZone:                 'UTC'
    })

    expect(formatted).toBe('08/07/2026, 08:41:59 AM')
  })

  it('includes seconds and timezone name when requested', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 18, 45, 9))
    const formatted = formatDisplayDate(value, 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
      timeZoneName: 'short'
    })

    expect(formatted).toBe('October 6, 2025 at 06:45:09 PM UTC')
  })

  it('respects 24-hour clock configuration', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 18, 45, 0))
    const formatted = formatDisplayDate(value, 'en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC'
    })

    expect(formatted).toBe('06/10/2025, 18:45')
  })

  it('returns ISO strings suitable for CSV', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 12, 0, 0))
    expect(formatCsvDate(value)).toBe('2025-10-06 12:00:00Z')

    const midnight = new Date(Date.UTC(2025, 9, 6, 0, 0, 0))
    expect(formatCsvDate(midnight)).toBe('2025-10-06')
  })

  it('formats dates in UTC datetime format for Koinly', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 12, 30, 45))
    expect(formatCsvDate(value, { format: 'utc-datetime' })).toBe('2025-10-06 12:30:45')

    const midnight = new Date(Date.UTC(2025, 9, 6, 0, 0, 0))
    expect(formatCsvDate(midnight, { format: 'utc-datetime' })).toBe('2025-10-06 00:00:00')

    const withMillis = new Date(Date.UTC(2025, 0, 1, 23, 59, 59, 999))
    expect(formatCsvDate(withMillis, { format: 'utc-datetime' })).toBe('2025-01-01 23:59:59')
  })

  it('defaults to ISO format when format option is not specified', () => {

    const value = new Date(Date.UTC(2025, 9, 6, 12, 30, 45))
    expect(formatCsvDate(value)).toBe('2025-10-06 12:30:45Z')
    expect(formatCsvDate(value, { format: 'iso' })).toBe('2025-10-06 12:30:45Z')
  })
})

describe('csv builder', () => {

  it('applies per-column formatters and quoting rules', () => {

    const rows = [
      { date: new Date('2025-10-06T12:00:00Z'), amount: '1234567.890123', currency: 'ADA', note: 'Price, high"' }
    ]

    const csv = buildCsv(rows, [
      { header: 'date', accessor: (row) => row.date, formatter: (val) => formatCsvDate(val as Date) },
      { header: 'amount', accessor: (row) => row.amount, formatter: (val) => formatCsvNumber(val as string, { maxDecimals: 6 }) },
      { header: 'currency', accessor: (row) => row.currency, formatter: (val) => csvCurrencyCode(String(val), { ADA: '₳' }, false) },
      { header: 'note', accessor: (row) => row.note }
    ])

    expect(csv).toBe('date,amount,currency,note\n2025-10-06 12:00:00Z,1234567.890123,ADA,"Price, high"""\n')
    expect(csv.includes('1234567.890123')).toBe(true)
    expect(csv.includes('"1234567.890123"')).toBe(false)
  })
})

describe('currency helpers', () => {

  it('returns custom symbols when requested', () => {

    expect(csvCurrencyCode('ada', { ADA: '₳' }, true)).toBe('₳')
    expect(csvCurrencyCode('ada')).toBe('ADA')
  })
})
