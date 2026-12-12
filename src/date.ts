import {
  FormatError,
  toRangeError,
  toTypeError,
}                             from './errors'
import { getDateFormat }      from './internal/intl-cache'
import { resolveLocale }      from './internal/locale'
import {
  type CsvDateOptions,
  type IsoDateOptions,
}                             from './types'

const toDate                  = (value: Date | number | string): Date => {

  if (value instanceof Date) {

    const timestamp           = value.getTime()

    if (Number.isNaN(timestamp)) {

      throw toRangeError(FormatError.DateValueInvalid)
    }

    return new Date(timestamp)
  }

  if (typeof value === 'number') {

    if (!Number.isFinite(value)) {

      throw toRangeError(FormatError.DateNumberNonFinite)
    }

    const date                = new Date(value)

    if (Number.isNaN(date.getTime())) {

      throw toRangeError(FormatError.DateValueInvalid)
    }

    return date
  }

  if (typeof value === 'string') {

    const trimmed             = value.trim()

    if (!trimmed) {

      throw toRangeError(FormatError.DateStringEmpty)
    }

    const date                = new Date(trimmed)

    if (Number.isNaN(date.getTime())) {

      throw toRangeError(FormatError.InvalidDateString)
    }

    return date
  }

  throw toTypeError(FormatError.UnsupportedDateInput)
}

export const formatDisplayDate = (date:           Date | number | string,
                                  locale?:        string,
                                  options?:       Intl.DateTimeFormatOptions): string => {

  const resolvedLocale        = resolveLocale(locale)
  const parsed                = toDate(date)
  const formatter             = getDateFormat(resolvedLocale, options)

  return formatter.format(parsed)
}

const getIsoDateParts          = (date: Date | number | string,
                                  options: IsoDateOptions,
                                  includeTime: boolean): Intl.DateTimeFormatPart[] => {

  const parsed                = toDate(date)
  const formatterOptions      = {
    calendar:                 'gregory',
    numberingSystem:           'latn',
    timeZone:                  options.timeZone ?? 'UTC',
    year:                      'numeric',
    month:                     '2-digit',
    day:                       '2-digit',
    ...(includeTime ? {
      hour:                   '2-digit',
      minute:                 '2-digit',
      second:                 '2-digit',
      hourCycle:              'h23',
      timeZoneName:           'longOffset'
    } : {})
  } satisfies Intl.DateTimeFormatOptions

  return getDateFormat('en-US', formatterOptions).formatToParts(parsed)
}

const getIsoPart                 = (parts: Intl.DateTimeFormatPart[],
                                    type: Intl.DateTimeFormatPartTypes): string =>
  parts.find(part => part.type === type)?.value ?? ''

export const formatIsoDate       = (date: Date | number | string,
                                    options: IsoDateOptions = {}): string => {

  const parts                 = getIsoDateParts(date, options, false)
  const year                  = getIsoPart(parts, 'year')
  const month                 = getIsoPart(parts, 'month')
  const day                   = getIsoPart(parts, 'day')

  return `${year}-${month}-${day}`
}

export const formatIsoDateTime   = (date: Date | number | string,
                                    options: IsoDateOptions = {}): string => {

  const parts                 = getIsoDateParts(date, options, true)
  const year                  = getIsoPart(parts, 'year')
  const month                 = getIsoPart(parts, 'month')
  const day                   = getIsoPart(parts, 'day')
  const hour                  = getIsoPart(parts, 'hour')
  const minute                = getIsoPart(parts, 'minute')
  const second                = getIsoPart(parts, 'second')
  const offset                = getIsoPart(parts, 'timeZoneName')
  const isoOffset             = /^GMT(?:[+-]00:00)?$/.test(offset) ? 'Z' : offset.replace(/^GMT/, '')

  return `${year}-${month}-${day} ${hour}:${minute}:${second}${isoOffset}`
}

export const formatCsvDate    = (date:            Date | number | string,
                                 options?:        CsvDateOptions): string => {

  const parsed                = toDate(date)
  const format                = options?.format ?? 'iso'

  if (format === 'utc-datetime') {

    const year                = parsed.getUTCFullYear()
    const month               = String(parsed.getUTCMonth() + 1).padStart(2, '0')
    const day                 = String(parsed.getUTCDate()     ).padStart(2, '0')
    const hours               = String(parsed.getUTCHours()    ).padStart(2, '0')
    const minutes             = String(parsed.getUTCMinutes()  ).padStart(2, '0')
    const seconds             = String(parsed.getUTCSeconds()  ).padStart(2, '0')

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  }

  const iso                   = parsed.toISOString()
  const datePart              = iso.slice(0, 10)
  const hasTime               = parsed.getUTCHours() !== 0
    || parsed.getUTCMinutes() !== 0
    || parsed.getUTCSeconds() !== 0
    || parsed.getUTCMilliseconds() !== 0

  if (!hasTime)               { return datePart }

  const timePart              = iso.slice(11)
  const withoutMillis         = timePart.replace(/\.\d+Z$/, 'Z')

  return `${datePart} ${withoutMillis}`
}
