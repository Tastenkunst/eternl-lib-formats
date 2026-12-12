import {
  DECIMAL_DOT,
  DECIMAL_EMPTY,
  DECIMAL_ZERO,
  DEFAULT_SIGN_MINUS,
  STYLE_DECIMAL,
}                             from './constants'
import { formatCsvDate }      from './date'
import {
  getNumberFormatPattern,
}                             from './internal/intl-cache'
import { resolveLocale }      from './internal/locale'
import {
  computeNumericParts,
  normalizeNumeric,
}                             from './internal/numeric'
import {
  type CsvColumnSpec,
  type CsvNumberOptions,
  type NumericLike,
}                             from './types'

const resolveDecimalDelimiter = (options:          CsvNumberOptions): string => {

  if (options.decimalDelimiter !== undefined) {

    return options.decimalDelimiter
  }

  if (options.locale) {

    const locale              = resolveLocale(options.locale)
    const pattern             = getNumberFormatPattern(locale, { style: STYLE_DECIMAL })

    return pattern.decimalSeparator
  }

  return DECIMAL_DOT
}

const stringifyNumericParts   = (parts:             ReturnType<typeof computeNumericParts>,
                                 decimalDelimiter:  string = DECIMAL_DOT): string => {

  const fraction              = parts.fraction.length > 0 ? `${decimalDelimiter}${parts.fraction}` : DECIMAL_EMPTY
  const integer               = parts.integer || DECIMAL_ZERO
  const prefix                = parts.isNegative ? DEFAULT_SIGN_MINUS : DECIMAL_EMPTY
  const value                 = `${prefix}${integer}${fraction}`

  return value
}

export const formatCsvNumber  = (value:           NumericLike,
                                 options:         CsvNumberOptions = {}): string => {

  const parts                 = computeNumericParts(value, options)
  const delimiter             = resolveDecimalDelimiter(options)

  return stringifyNumericParts(parts, delimiter)
}

export const formatCsvPercent = (value:           NumericLike,
                                 options:         CsvNumberOptions = {}): string => {

  const scaled                = normalizeNumeric(value).times(100)
  const parts                 = computeNumericParts(scaled, options)
  const delimiter             = resolveDecimalDelimiter(options)

  return stringifyNumericParts(parts, delimiter)
}

export const csvCurrencyCode  = (code:            string,
                                 customSymbols?:  Record<string, string>,
                                 useSymbol?:      boolean): string => {

  const trimmed               = code.trim()

  if (!trimmed)               { return DECIMAL_EMPTY }

  const normalized            = trimmed.toUpperCase()

  if (useSymbol) {

    const symbol              = customSymbols?.[normalized]

    if (symbol)               { return symbol }
  }

  return normalized
}

const escapeCsvField          = (value:           string,
                                 delimiter:       string): string => {

  const needsQuoting          = value.includes(delimiter)
    || value.includes('\n')
    || value.includes('\r')
    || value.includes('"')

  if (!needsQuoting)          { return value }

  const escaped               = value.replace(/"/g, '""')

  return `"${escaped}"`
}

const defaultFormatter        = (value:          unknown): string => {

  if (value === null || value === undefined) {

    return DECIMAL_EMPTY
  }

  if (value instanceof Date) {

    return formatCsvDate(value)
  }

  if (typeof value === 'number') {

    return formatCsvNumber(value)
  }

  if (typeof value === 'string') {

    return value
  }

  if (typeof value === 'boolean') {

    return value ? 'true' : 'false'
  }

  return String(value)
}

export const buildCsv         = <T>(rows:        T[],
                                    columns:     CsvColumnSpec<T>[],
                                    delimiter:   string = ',',
                                    lineEnding:  string = '\n'): string => {

  const headerLine            = columns.map((col) => escapeCsvField(col.header, delimiter)).join(delimiter)
  const lines                 = [headerLine]

  for (const row of rows) {

    const fields              = columns.map((col) => {

      const raw               = col.accessor(row)
      const formatted         = col.formatter ? col.formatter(raw) : defaultFormatter(raw)
      const stringValue       = formatted ?? DECIMAL_EMPTY

      return escapeCsvField(stringValue, delimiter)
    })

    lines.push(fields.join(delimiter))
  }

  return `${lines.join(lineEnding)}${lineEnding}`
}
