import { Big }                from '@eternl/big'

import {
  BIG_ZERO,
  DECIMAL_DOT,
  DECIMAL_EMPTY,
  DECIMAL_ZERO,
  DEFAULT_SIGN_MINUS,
}                             from '../constants'
import {
  FormatError,
  toRangeError,
  toTypeError,
}                             from '../errors'
import {
  type CommonNumberOptions,
  type NumericLike,
  type RoundingMode,
}                             from '../types'

const ROUNDING_MODE_MAP       = {
  roundDown:                   Big.roundDown,
  roundHalfUp:                 Big.roundHalfUp,
  roundHalfEven:               Big.roundHalfEven,
  roundUp:                     Big.roundUp
} satisfies Record<RoundingMode, Big.RoundingMode>

export interface NumericParts {

  big:                         Big
  integer:                     string
  fraction:                    string
  isNegative:                  boolean
  isZero:                      boolean
}

export interface GroupingConfig {

  separator:                   string
  primary:                     number
  secondary?:                  number
}

const assertNonNegativeInteger = (value:          number | undefined,
                                  label:          string): number | undefined => {

  if (value === undefined) {

    return undefined
  }

  if (!Number.isInteger(value) || value < 0) {

    throw toRangeError(FormatError.NonNegativeIntegerRequired, { label })
  }

  return value
}

const assertPositiveInteger   = (value:           number | undefined,
                                 label:           string): number | undefined => {

  if (value === undefined) {

    return undefined
  }

  if (!Number.isInteger(value) || value <= 0) {

    throw toRangeError(FormatError.PositiveIntegerRequired, { label })
  }

  return value
}

const isZeroString            = (input:           string): boolean => {

  return /^[-+]?0+(?:\.0+)?$/.test(input)
}

export const normalizeNumeric = (value:           NumericLike,
                                 clone:           boolean = false): Big => {

  if (value instanceof Big) {

    return clone ? new Big(value) : value
  }

  if (typeof value === 'number') {

    if (!Number.isFinite(value)) {

      throw toRangeError(FormatError.NumericValueNonFinite)
    }

    return value === 0 ? BIG_ZERO : new Big(value)
  }

  if (typeof value === 'string') {

    const trimmed              = value.trim()

    if (!trimmed) {

      throw toRangeError(FormatError.NumericStringEmpty)
    }

    if (isZeroString(trimmed)) {

      return BIG_ZERO
    }

    return new Big(trimmed)
  }

  throw toTypeError(FormatError.UnsupportedNumericInput)
}

const mapRoundingMode         = (mode?:           RoundingMode): Big.RoundingMode => {

  if (!mode) {

    return Big.roundHalfUp
  }

  return ROUNDING_MODE_MAP[mode]
}

export const toFixedNoSci     = (value:           Big,
                                 fractionDigits?: number,
                                 roundingMode?:   RoundingMode): string => {

  const rm                    = mapRoundingMode(roundingMode)
  let working                 = value

  if (fractionDigits !== undefined) {

    working                   = working.round(fractionDigits, rm)
  }

  return bigToDecimalString(working)
}

export const computeNumericParts = (value:        NumericLike,
                                    options:      CommonNumberOptions = {}): NumericParts => {

  const minDecimals           = assertNonNegativeInteger(options.minDecimals, 'minDecimals') ?? 0
  const maxDecimals           = assertNonNegativeInteger(options.maxDecimals, 'maxDecimals')
  const precision             = assertPositiveInteger(options.precision, 'precision')
  const roundingMode          = mapRoundingMode(options.roundingMode)

  if (maxDecimals !== undefined && maxDecimals < minDecimals) {

    throw toRangeError(FormatError.MaxDecimalsLessThanMinimum)
  }

  let bigValue                = normalizeNumeric(value)

  if (precision !== undefined) {

    bigValue                  = bigValue.prec(precision, roundingMode)
  }

  if (maxDecimals !== undefined) {

    bigValue                  = bigValue.round(maxDecimals, roundingMode)
  }

  const isZero                = bigValue.eq(0)
  const isNegative            = !isZero && bigValue.s < 0
  const canonical             = bigToDecimalString(bigValue.abs())
  let [integerPart,
       fractionPart = DECIMAL_EMPTY] = canonical.split(DECIMAL_DOT)

  integerPart                 = integerPart.replace(/^(0+)(\d)/, '$2')

  if (!integerPart) {

    integerPart               = DECIMAL_ZERO
  }

  if (!options.trimTrailingZeros && fractionPart.length < minDecimals) {

    fractionPart              = fractionPart.padEnd(minDecimals, DECIMAL_ZERO)
  }

  if (maxDecimals !== undefined && fractionPart.length > maxDecimals) {

    fractionPart              = fractionPart.slice(0, maxDecimals)
  }

  if (options.trimTrailingZeros) {

    const minKeep             = minDecimals

    while (fractionPart.length > minKeep && fractionPart.endsWith(DECIMAL_ZERO)) {

      fractionPart            = fractionPart.slice(0, -1)
    }
  }

  return {
    big:                      bigValue,
    integer:                  integerPart,
    fraction:                 fractionPart,
    isNegative,
    isZero
  }
}

export const bigToDecimalString = (value:         Big): string => {

  const coefficient           = (value.c ?? [0]) as number[]
  const exponent              = value.e ?? 0
  const sign                  = value.s < 0 ? DEFAULT_SIGN_MINUS : DECIMAL_EMPTY

  if (coefficient.every((digit) => digit === 0)) {

    return DECIMAL_ZERO
  }

  const digits                = coefficient.join('')
  const decimalIndex          = exponent + 1

  if (decimalIndex <= 0) {

    const zeros               = DECIMAL_ZERO.repeat(Math.abs(decimalIndex))

    return `${sign}${DECIMAL_ZERO}${DECIMAL_DOT}${zeros}${digits}`.replace(/\.$/, DECIMAL_EMPTY)
  }

  if (decimalIndex >= digits.length) {

    const zeros               = DECIMAL_ZERO.repeat(decimalIndex - digits.length)

    return `${sign}${digits}${zeros}`
  }

  const integerPart           = digits.slice(0, decimalIndex)
  const fractionPart          = digits.slice(decimalIndex)

  return `${sign}${integerPart}${DECIMAL_DOT}${fractionPart}`
}

export const applyGrouping    = (integer:         string,
                                 grouping:        GroupingConfig,
                                 enableGrouping:  boolean): string => {

  if (!enableGrouping || grouping.primary === 0 || integer.length <= grouping.primary) {

    return integer
  }

  const groups                = [] as string[]
  const primary               = grouping.primary
  const secondary             = grouping.secondary ?? primary
  let index                   = integer.length
  let usePrimary              = true

  while (index > 0) {

    const size                = usePrimary ? primary : secondary

    if (size <= 0) {

      groups.unshift(integer.slice(0, index))
      break
    }

    const start               = Math.max(index - size, 0)

    groups.unshift(integer.slice(start, index))
    index                     = start

    if (index <= 0) {

      break
    }

    usePrimary                = false
  }

  return groups.join(grouping.separator)
}
