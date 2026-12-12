import {
  describe,
  expect,
  it,
}                             from 'vitest'

import { Big }                from '@eternl/big'

import {
  csvCurrencyCode,
  formatCsvNumber,
  formatCsvPercent,
  formatDisplayCompact,
  formatDisplayCurrency,
  formatDisplayDate,
  formatDisplayNumber,
  formatDisplayPercent,
  parseDisplayValue,
}                             from '../src'
import {
  getNumberFormatPattern,
}                             from '../src/internal/intl-cache'

const LANGUAGE_TAGS = [
  'am-ET',
  'ar-AR',
  'ar-EG',
  'ar-PS',
  'ar-SA',
  'be-BY',
  'bg-BG',
  'bn-BD',
  'bs-BA',
  'ca-AD',
  'cs-CZ',
  'da-DK',
  'de-AT',
  'de-DE',
  'el-GR',
  'en-AU',
  'en-GB',
  'en-US',
  'es-ES',
  'es-MX',
  'et-EE',
  'fa-IR',
  'fi-FI',
  'fr-BE',
  'fr-FR',
  'ga-IE',
  'ha-NG',
  'he-IL',
  'hi-IN',
  'hr-HR',
  'hu-HU',
  'id-ID',
  'is-IS',
  'it-IT',
  'ja-JP',
  'ko-KR',
  'lt-LT',
  'lv-LV',
  'mk-MK',
  'mr-IN',
  'ms-MY',
  'mt-MT',
  'nl-BE',
  'nl-NL',
  'no-NO',
  'pa-IN',
  'pl-PL',
  'pt-BR',
  'pt-PT',
  'ro-RO',
  'ru-RU',
  'sk-SK',
  'sl-SI',
  'sq-AL',
  'sr-RS',
  'sv-SE',
  'sw-KE',
  'ta-IN',
  'te-IN',
  'th-TH',
  'tr-TR',
  'uk-UA',
  'ur-PK',
  'vi-VN',
  'zh-CN',
  'zh-HK',
  'zh-TW'
] as const

const CURRENCY_BY_LOCALE: Record<string, string> = {
  'am-ET': 'ETB',
  'ar-AR': 'ARS',
  'ar-EG': 'EGP',
  'ar-PS': 'ILS',
  'ar-SA': 'SAR',
  'be-BY': 'BYN',
  'bg-BG': 'BGN',
  'bn-BD': 'BDT',
  'bs-BA': 'BAM',
  'ca-AD': 'EUR',
  'cs-CZ': 'CZK',
  'da-DK': 'DKK',
  'de-AT': 'EUR',
  'de-DE': 'EUR',
  'el-GR': 'EUR',
  'en-AU': 'AUD',
  'en-GB': 'GBP',
  'en-US': 'USD',
  'es-ES': 'EUR',
  'es-MX': 'MXN',
  'et-EE': 'EUR',
  'fa-IR': 'IRR',
  'fi-FI': 'EUR',
  'fr-BE': 'EUR',
  'fr-FR': 'EUR',
  'ga-IE': 'EUR',
  'ha-NG': 'NGN',
  'he-IL': 'ILS',
  'hi-IN': 'INR',
  'hr-HR': 'EUR',
  'hu-HU': 'HUF',
  'id-ID': 'IDR',
  'is-IS': 'ISK',
  'it-IT': 'EUR',
  'ja-JP': 'JPY',
  'ko-KR': 'KRW',
  'lt-LT': 'EUR',
  'lv-LV': 'EUR',
  'mk-MK': 'MKD',
  'mr-IN': 'INR',
  'ms-MY': 'MYR',
  'mt-MT': 'EUR',
  'nl-BE': 'EUR',
  'nl-NL': 'EUR',
  'no-NO': 'NOK',
  'pa-IN': 'INR',
  'pl-PL': 'PLN',
  'pt-BR': 'BRL',
  'pt-PT': 'EUR',
  'ro-RO': 'RON',
  'ru-RU': 'RUB',
  'sk-SK': 'EUR',
  'sl-SI': 'EUR',
  'sq-AL': 'ALL',
  'sr-RS': 'RSD',
  'sv-SE': 'SEK',
  'sw-KE': 'KES',
  'ta-IN': 'INR',
  'te-IN': 'INR',
  'th-TH': 'THB',
  'tr-TR': 'TRY',
  'uk-UA': 'UAH',
  'ur-PK': 'PKR',
  'vi-VN': 'VND',
  'zh-CN': 'CNY',
  'zh-HK': 'HKD',
  'zh-TW': 'TWD'
}

const decimalSample          = 1234567.89
const percentSample          = 0.12345
const compactSample          = new Big('9876543210')
const digitMapCache         = new Map<string, Map<string, string>>()
const dateOnlySample        = new Date(Date.UTC(2025, 9, 6, 0, 0, 0))
const dateTimeSample        = new Date(Date.UTC(2025, 9, 6, 18, 45, 9))

interface GroupingMeta {

  primary:                    number
  secondary?:                 number
  separator:                  string
  decimalSeparator:           string
}

const buildDigitMap         = (locale: string): Map<string, string> => {

  const nf                  = new Intl.NumberFormat(locale, { useGrouping: false })
  const map                 = new Map<string, string>()

  for (let digit = 0; digit <= 9; digit += 1) {

    const parts             = nf.formatToParts(digit)
    const integerPart       = parts.find((part) => part.type === 'integer')?.value ?? nf.format(digit)
    map.set(integerPart, String(digit))
  }

  return map
}

const normalizeDigits       = (locale: string, value: string): string => {

  let map                   = digitMapCache.get(locale)

  if (!map) {

    map                     = buildDigitMap(locale)
    digitMapCache.set(locale, map)
  }

  return value.replace(/\p{Nd}/gu, (char) => map!.get(char) ?? char)
}
const sanitizedPercent       = (locale: string, value: number): string => {

  const raw                  = new Intl.NumberFormat(locale, {
    style:                    'percent',
    minimumFractionDigits:    2,
    maximumFractionDigits:    2
  }).format(value)

  const normalized           = normalizeDigits(locale, raw)

  return normalized.replace(/\s+(?=[%٪])/gu, '')
}

const DATE_ONLY_OPTIONS      = {
  year:                       'numeric',
  month:                      'long',
  day:                        'numeric',
  timeZone:                   'UTC'
} as const satisfies Intl.DateTimeFormatOptions

const DATE_TIME_OPTIONS      = {
  year:                       'numeric',
  month:                      'short',
  day:                        'numeric',
  hour:                       '2-digit',
  minute:                     '2-digit',
  second:                     '2-digit',
  timeZone:                   'UTC'
} as const satisfies Intl.DateTimeFormatOptions

const getGroupingMeta       = (locale: string,
                               options: Intl.NumberFormatOptions): GroupingMeta => {

  const pattern             = getNumberFormatPattern(locale, options)

  return {

    primary:                pattern.grouping.primary,
    secondary:              pattern.grouping.secondary,
    separator:              pattern.groupSeparator,
    decimalSeparator:       pattern.decimalSeparator
  }
}

const applyGroupingMeta     = (digits: string, meta: GroupingMeta): string => {

  if (!meta.separator || meta.primary === 0 || digits.length <= meta.primary) {

    return digits
  }

  const groups              = [] as string[]
  let index                 = digits.length
  let usePrimary            = true

  while (index > 0) {

    const size              = usePrimary ? meta.primary : (meta.secondary ?? meta.primary)

    if (size <= 0) {

      groups.unshift(digits.slice(0, index))
      break
    }

    const start             = Math.max(index - size, 0)
    groups.unshift(digits.slice(start, index))
    index                   = start
    usePrimary              = false
  }

  return groups.join(meta.separator)
}

const enforceGrouping       = (locale: string,
                               options: Intl.NumberFormatOptions,
                               normalized: string): string => {

  const meta                = getGroupingMeta(locale, options)

  if (!meta.separator || meta.primary === 0) {

    return normalized
  }

  const decimalIndex        = normalized.indexOf(meta.decimalSeparator)
  const searchEnd           = decimalIndex === -1 ? normalized.length : decimalIndex
  const prefix              = normalized.slice(0, searchEnd)
  const match               = prefix.match(/(\d+)(?!.*\d)/)

  if (!match) {

    return normalized
  }

  const digits              = match[1]

  if (digits.length <= meta.primary) {

    return normalized
  }

  const grouped             = applyGroupingMeta(digits, meta)

  return `${normalized.slice(0, match.index!)}${grouped}${normalized.slice(match.index! + digits.length)}`
}

describe('locale formatting coverage', () => {

  for (const locale of LANGUAGE_TAGS) {

    const currency           = CURRENCY_BY_LOCALE[locale] ?? 'USD'

    it(`${locale} matches Intl decimal formatting`, () => {

      const expectedRaw      = new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(decimalSample)
      const expected         = normalizeDigits(locale, expectedRaw)

      const actual           = formatDisplayNumber(decimalSample.toString(), {
        locale,
        minDecimals:          2,
        maxDecimals:          2
      })

      expect(actual).toBe(expected)
      expect(parseDisplayValue(actual, { locale })).toBeCloseTo(decimalSample)
    })

    it(`${locale} matches Intl decimal formatting without grouping and explicit sign`, () => {

      const expectedRaw      = new Intl.NumberFormat(locale, {
        useGrouping:          false,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        signDisplay:          'always'
      }).format(1234.56)
      const expected         = normalizeDigits(locale, expectedRaw)

      const actual           = formatDisplayNumber('1234.56', {
        locale,
        useGrouping:          false,
        minDecimals:          2,
        maxDecimals:          2,
        signDisplay:          'always'
      })

      expect(actual).toBe(expected)
      expect(parseDisplayValue(actual, { locale, useGrouping: false, signDisplay: 'always' })).toBeCloseTo(1234.56)
    })

    it(`${locale} matches Intl currency symbol formatting`, () => {

      const currencyOptions  = {
        style:                 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      } satisfies Intl.NumberFormatOptions
      const expectedRaw      = new Intl.NumberFormat(locale, currencyOptions).format(1234.56)
      const normalized       = normalizeDigits(locale, expectedRaw)
      const expected         = enforceGrouping(locale, currencyOptions, normalized)

      const actual           = formatDisplayCurrency('1234.56', {
        locale,
        currencyCode:         currency,
        minDecimals:          2,
        maxDecimals:          2,
        useSymbol:            true
      })

      expect(actual).toBe(expected)
      expect(parseDisplayValue(actual, { locale })).toBeCloseTo(1234.56)
    })

    it(`${locale} matches Intl currency code formatting`, () => {

      const currencyOptions  = {
        style:                 'currency',
        currency,
        currencyDisplay:      'code',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      } satisfies Intl.NumberFormatOptions
      const expectedRaw      = new Intl.NumberFormat(locale, currencyOptions).format(1234.56)
      const normalized       = normalizeDigits(locale, expectedRaw)
      const expected         = enforceGrouping(locale, currencyOptions, normalized)

      const actual           = formatDisplayCurrency('1234.56', {
        locale,
        currencyCode:         currency,
        minDecimals:          2,
        maxDecimals:          2,
        useSymbol:            false
      })

      expect(actual).toBe(expected)
      expect(parseDisplayValue(actual, { locale })).toBeCloseTo(1234.56)
    })

    it(`${locale} matches sanitized Intl percent formatting`, () => {

      const expected         = sanitizedPercent(locale, percentSample)
      const actual           = formatDisplayPercent(percentSample.toString(), {
        locale,
        minDecimals:          2,
        maxDecimals:          2
      })

      expect(actual).toBe(expected)
      const expectedNumeric  = parseDisplayValue(expected, { locale })
      expect(parseDisplayValue(actual, { locale })).toBeCloseTo(expectedNumeric)
    })

    it(`${locale} renders compact output with locale separators`, () => {

      const scaled           = Number(compactSample.div(1_000_000_000).toFixed(2))
      const expectedBaseRaw  = new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(scaled)
      const expectedBase     = normalizeDigits(locale, expectedBaseRaw)
      const expected         = `${expectedBase}B`

      const actual           = formatDisplayCompact(compactSample.toString(), {
        locale,
        compact:              true,
        minDecimals:          2,
        maxDecimals:          2
      })

      expect(actual).toBe(expected)
      const expectedNumeric  = parseDisplayValue(expectedBase, { locale })
      expect(parseDisplayValue(actual, { locale })).toBeCloseTo(expectedNumeric)
    })

    it(`${locale} matches Intl date-only formatting`, () => {

      const expectedRaw      = new Intl.DateTimeFormat(locale, DATE_ONLY_OPTIONS).format(dateOnlySample)
      const expected         = normalizeDigits(locale, expectedRaw)
      const actualRaw        = formatDisplayDate(dateOnlySample, locale, DATE_ONLY_OPTIONS)
      const actual           = normalizeDigits(locale, actualRaw)

      expect(actual).toBe(expected)
      const parsedExpected   = parseDisplayValue(expected, { locale })
      expect(parseDisplayValue(actual, { locale })).toBe(parsedExpected)
    })

    it(`${locale} matches Intl date-time formatting`, () => {

      const expectedRaw      = new Intl.DateTimeFormat(locale, DATE_TIME_OPTIONS).format(dateTimeSample)
      const expected         = normalizeDigits(locale, expectedRaw)
      const actualRaw        = formatDisplayDate(dateTimeSample, locale, DATE_TIME_OPTIONS)
      const actual           = normalizeDigits(locale, actualRaw)

      expect(actual).toBe(expected)
      const parsedExpected   = parseDisplayValue(expected, { locale })
      expect(parseDisplayValue(actual, { locale })).toBe(parsedExpected)
    })
  }
})

describe('formatting option coverage', () => {

  it('supports precision across rounding modes', () => {

    const value              = '1234.555'

    const roundDown          = formatDisplayNumber(value, {
      locale:                'en-US',
      precision:             4,
      roundingMode:          'roundDown'
    })
    expect(roundDown).toBe('1,234')
    expect(parseDisplayValue(roundDown, { locale: 'en-US' })).toBe(1234)

    const roundHalfUp        = formatDisplayNumber(value, {
      locale:                'en-US',
      precision:             4,
      roundingMode:          'roundHalfUp'
    })
    expect(roundHalfUp).toBe('1,235')
    expect(parseDisplayValue(roundHalfUp, { locale: 'en-US' })).toBe(1235)

    const roundHalfEven      = formatDisplayNumber(value, {
      locale:                'en-US',
      precision:             4,
      roundingMode:          'roundHalfEven'
    })
    expect(roundHalfEven).toBe('1,235')
    expect(parseDisplayValue(roundHalfEven, { locale: 'en-US' })).toBe(1235)

    const roundUp            = formatDisplayNumber(value, {
      locale:                'en-US',
      precision:             4,
      roundingMode:          'roundUp'
    })
    expect(roundUp).toBe('1,235')
    expect(parseDisplayValue(roundUp, { locale: 'en-US' })).toBe(1235)
  })

  it('applies min/max decimals, trimming and grouping controls', () => {

    const value              = '1234.5'
    const padded             = formatDisplayNumber(value, {
      locale:                'en-US',
      minDecimals:           3,
      maxDecimals:           3,
      trimTrailingZeros:     false
    })
    expect(padded).toBe('1,234.500')
    expect(parseDisplayValue(padded, { locale: 'en-US' })).toBeCloseTo(1234.5)

    const trimmed            = formatDisplayNumber(value, {
      locale:                'en-US',
      minDecimals:           0,
      maxDecimals:           3,
      trimTrailingZeros:     true,
      useGrouping:           false
    })
    expect(trimmed).toBe('1234.5')
    expect(parseDisplayValue(trimmed, { locale: 'en-US', useGrouping: false })).toBeCloseTo(1234.5)
  })

  it('supports hidden output and custom mask characters', () => {

    const hiddenDefault      = formatDisplayCurrency('1234.56', {
      locale:                'en-US',
      currencyCode:          'USD',
      minDecimals:           2,
      maxDecimals:           2,
      useSymbol:             true,
      isHidden:              true
    })
    expect(hiddenDefault).toBe('$*.**')
    expect(Number.isNaN(parseDisplayValue(hiddenDefault, { locale: 'en-US' }))).toBe(true)

    const hiddenHash         = formatDisplayCurrency('1234.56', {
      locale:                'en-US',
      currencyCode:          'USD',
      minDecimals:           2,
      maxDecimals:           2,
      useSymbol:             true,
      isHidden:              true,
      hiddenCharacter:       '#'
    })
    expect(hiddenHash).toBe('$#.##')
    expect(Number.isNaN(parseDisplayValue(hiddenHash, { locale: 'en-US' }))).toBe(true)
  })

  it('respects forceSign when signDisplay is omitted', () => {

    const forced             = formatDisplayNumber('987.65', {
      locale:                'en-US',
      maxDecimals:           2,
      forceSign:             true
    })
    expect(forced).toBe('+987.65')
    expect(parseDisplayValue(forced, { locale: 'en-US' })).toBeCloseTo(987.65)
  })

  it('supports custom currency symbols', () => {

    const customSymbol       = formatDisplayCurrency('1234.56', {
      locale:                'en-US',
      currencyCode:          'USD',
      minDecimals:           2,
      maxDecimals:           2,
      useSymbol:             true,
      customSymbols:         { USD: 'US$' }
    })
    expect(customSymbol).toBe('US$1,234.56')
    expect(parseDisplayValue(customSymbol, { locale: 'en-US' })).toBeCloseTo(1234.56)
  })

  it('applies custom compact thresholds and suffixes', () => {

    const value              = '950'
    const result             = formatDisplayCompact(value, {
      locale:                'en-US',
      compact:               true,
      maxDecimals:           0,
      compactThresholds:     { K: 900 },
      compactSuffixes:       { K: 'k' }
    })

    expect(result).toBe('1k')
    expect(parseDisplayValue(result, { locale: 'en-US' })).toBe(1)
  })

  it('annotates compact decimal zeros when requested', () => {

    const value              = '0.0000456'
    const formatted          = formatDisplayNumber(value, {
      locale:                'en-US',
      maxDecimals:           7,
      compactDecimalZeros:   true
    })

    expect(formatted).toBe('0.0₃456')
    expect(parseDisplayValue(formatted, { locale: 'en-US', maxDecimals: 7 })).toBeCloseTo(Number(value))
  })

  it('formats CSV numbers with rounding, precision, and trimming', () => {

    const value              = '1234.5678'
    const csvRounded         = formatCsvNumber(value, {
      precision:             6,
      roundingMode:          'roundHalfUp'
    })
    expect(csvRounded).toBe('1234.57')
    expect(parseDisplayValue(csvRounded, { locale: 'en-US' })).toBeCloseTo(1234.57)

    const csvTrimmed         = formatCsvNumber(value, {
      maxDecimals:           4,
      trimTrailingZeros:     true
    })
    expect(csvTrimmed).toBe('1234.5678')
    expect(parseDisplayValue(csvTrimmed, { locale: 'en-US' })).toBeCloseTo(1234.5678)

    const csvRoundedDown     = formatCsvNumber(value, {
      maxDecimals:           2,
      roundingMode:          'roundDown'
    })
    expect(csvRoundedDown).toBe('1234.56')
    expect(parseDisplayValue(csvRoundedDown, { locale: 'en-US' })).toBeCloseTo(1234.56)
  })

  it('formats CSV percents against numeric output', () => {

    const value              = '0.123456'
    const percent            = formatCsvPercent(value, {
      minDecimals:           2,
      maxDecimals:           2,
      roundingMode:          'roundHalfEven'
    })
    expect(percent).toBe('12.35')
    expect(parseDisplayValue(percent, { locale: 'en-US' })).toBeCloseTo(12.35)
  })

  it('returns symbols and codes via csvCurrencyCode helper', () => {

    const usdSymbol          = csvCurrencyCode('usd', { USD: 'US$' }, true)
    expect(usdSymbol).toBe('US$')
    expect(Number.isNaN(parseDisplayValue(usdSymbol, { locale: 'en-US' }))).toBe(true)

    const eurCode            = csvCurrencyCode('eur', undefined, false)
    expect(eurCode).toBe('EUR')
    expect(Number.isNaN(parseDisplayValue(eurCode, { locale: 'en-US' }))).toBe(true)
  })
})
