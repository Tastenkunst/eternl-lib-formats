import { Big }                from '@eternl/big'

import {
  COMPACT_ORDER,
  DEFAULT_SIGN_MINUS,
  DEFAULT_SIGN_PLUS,
  DISPLAY_SIGN_MINUS,
  DISPLAY_SIGN_NONE,
  DISPLAY_SIGN_PLUS,
  STYLE_CURRENCY,
  STYLE_DECIMAL,
  STYLE_PERCENT,
}                             from './constants'
import {
  FormatError,
  toError,
}                             from './errors'
import {
  type FormatPattern,
  getNumberFormatPattern,
}                             from './internal/intl-cache'
import { resolveLocale }      from './internal/locale'
import {
  applyGrouping,
  computeNumericParts,
  normalizeNumeric,
}                             from './internal/numeric'
import {
  type CompactUnit,
  type DisplayNumberOptions,
  type NumberStyle,
  type NumericLike,
  type SignDisplay,
  SIGN_DISPLAYS,
}                             from './types'

interface CompactResult {
  value:                      Big
  suffix?:                    string
}

interface CurrencyResolution {
  value:                      string
  fromCustom:                 boolean
}

const defaultCompactThresholds: Record<CompactUnit, Big> = {

  K:                          new Big(1_000),
  M:                          new Big(1_000_000),
  B:                          new Big(1_000_000_000),
  T:                          new Big(1_000_000_000_000)
}

const defaultCompactSuffixes: Record<CompactUnit, string> = {

  K:                          'K',
  M:                          'M',
  B:                          'B',
  T:                          'T'
}

const compactThresholdCache   = new WeakMap<DisplayNumberOptions, Map<string, Big>>()
const COMPACT_DECIMAL_BUFFER  = 12

const SUBSCRIPT_DIGITS        = [

  '₀',
  '₁',
  '₂',
  '₃',
  '₄',
  '₅',
  '₆',
  '₇',
  '₈',
  '₉'

] as const

const SUBSCRIPT_TO_DIGIT      = SUBSCRIPT_DIGITS.reduce<Record<string, string>>((acc, digit, index) => {

  acc[digit]                  = index.toString()
  return acc
}, {})

const toSubscriptNumber       = (value: number): string => value
  .toString()
  .split('')
  .map((digit) => SUBSCRIPT_DIGITS[digit.charCodeAt(0) - 48])
  .join('')

const expandSubscriptDigits   = (value: string): string => {

  let result                  = ''

  for (let index = 0; index < value.length; index += 1) {

    const char                = value[index]!
    const mapped              = SUBSCRIPT_TO_DIGIT[char]

    if (mapped === undefined) {

      result                  += char
      continue
    }

    let subscriptBuffer       = mapped

    while (index + 1 < value.length) {

      const nextChar          = value[index + 1]!
      const nextMapped        = SUBSCRIPT_TO_DIGIT[nextChar]

      if (nextMapped === undefined) {

        break
      }

      subscriptBuffer         += nextMapped
      index                   += 1
    }

    const zeroCount           = Number(subscriptBuffer)

    if (Number.isNaN(zeroCount) || zeroCount <= 0) {

      continue
    }

    result                    += '0'.repeat(zeroCount)
  }

  return result
}

const compactFractionLeadingZeros = (fraction: string): string => {

  const match                 = /^(0{2,})(.+)$/.exec(fraction)

  if (!match) {

    return fraction
  }

  const [, zeros, remainder]  = match

  if (!remainder || /^0+$/.test(remainder)) {

    return fraction
  }

  const annotation            = toSubscriptNumber(zeros.length - 1)

  return `${zeros[0]}${annotation}${remainder}`
}

const resolveSignKind         = (isNegative:      boolean,
                                 isZero:          boolean,
                                 signDisplay?:    SignDisplay,
                                 forceSign?:      boolean): typeof DISPLAY_SIGN_MINUS | typeof DISPLAY_SIGN_PLUS | typeof DISPLAY_SIGN_NONE => {

  const mode                  = signDisplay ?? (forceSign ? SIGN_DISPLAYS.always : SIGN_DISPLAYS.auto)

  switch (mode) {

    case SIGN_DISPLAYS.always:      return isNegative ? DISPLAY_SIGN_MINUS : DISPLAY_SIGN_PLUS
    case SIGN_DISPLAYS.exceptZero:  return isNegative ? DISPLAY_SIGN_MINUS : (isZero ? DISPLAY_SIGN_NONE : DISPLAY_SIGN_PLUS)
    case SIGN_DISPLAYS.never:       return DISPLAY_SIGN_NONE
    case SIGN_DISPLAYS.negative:    return isNegative ? DISPLAY_SIGN_MINUS : DISPLAY_SIGN_NONE
    case SIGN_DISPLAYS.auto:
    default:                        return isNegative ? DISPLAY_SIGN_MINUS : DISPLAY_SIGN_NONE
  }
}

const resolveCurrencyToken    = (template:        string,
                                 options:         DisplayNumberOptions): CurrencyResolution => {

  const code                  = options.currencyCode?.toUpperCase() ?? ''

  if (options.useSymbol === false) {

    return { value: code, fromCustom: false }
  }

  const custom                = code ? options.customSymbols?.[code] : undefined

  if (custom) {

    return { value: custom, fromCustom: true }
  }

  if (template && template !== code) {

    return { value: template, fromCustom: false }
  }

  return { value: code, fromCustom: false }
}

const getNormalizedThreshold  = (options:         DisplayNumberOptions,
                                 unit:            CompactUnit): Big | undefined => {

  const overrides             = options.compactThresholds

  if (!overrides || overrides[unit] === undefined) {

    return undefined
  }

  let cache                   = compactThresholdCache.get(options)

  if (!cache) {

    cache                     = new Map()
    compactThresholdCache.set(options, cache)
  }

  let normalized              = cache.get(unit)

  if (!normalized) {

    normalized                = normalizeNumeric(overrides[unit]!, true)
    cache.set(unit, normalized)
  }

  return normalized
}

const resolveCompact          = (value:           Big,
                                 options:         DisplayNumberOptions,
                                 enabled:         boolean): CompactResult => {

  if (!enabled) {

    return { value }
  }

  const abs                   = value.abs()

  for (const unit of COMPACT_ORDER) {

    const overrideThreshold   = getNormalizedThreshold(options, unit)
    const threshold           = overrideThreshold ?? getDefaultCompactThreshold(unit)

    if (abs.gte(threshold)) {

      const suffix            = options.compactSuffixes?.[unit] ?? getDefaultCompactSuffix(unit)
      const scaled            = threshold.eq(0) ? value : value.div(threshold)

      return { value: scaled, suffix }
    }
  }

  return { value }
}

const getDefaultCompactThreshold = (unit:         CompactUnit): Big => {

  return defaultCompactThresholds[unit as keyof typeof defaultCompactThresholds]
}

const getDefaultCompactSuffix = (unit:            CompactUnit): string => {

  return defaultCompactSuffixes[unit as keyof typeof defaultCompactSuffixes]
}

const buildNumberFormatOptions = (options:        DisplayNumberOptions,
                                  style:          NumberStyle): Intl.NumberFormatOptions => {

  const nfOptions: Intl.NumberFormatOptions = {
    style,
    useGrouping:              options.useGrouping !== false
  }

  if (options.signDisplay && options.signDisplay !== SIGN_DISPLAYS.negative) {

    nfOptions.signDisplay     = options.signDisplay

  } else if (!options.signDisplay && options.forceSign) {

    nfOptions.signDisplay     = SIGN_DISPLAYS.always
  }

  if (options.minDecimals !== undefined) {

    nfOptions.minimumFractionDigits = options.minDecimals
  }

  if (options.maxDecimals !== undefined) {

    nfOptions.maximumFractionDigits = options.maxDecimals
  }

  if (style === STYLE_CURRENCY && options.currencyCode) {

    nfOptions.currency        = options.currencyCode
    nfOptions.currencyDisplay = options.useSymbol === false ? 'code' : 'symbol'
  }

  return nfOptions
}

const formatFromPattern       = (options:         DisplayNumberOptions,
                                 style:           NumberStyle,
                                 integerPart:     string,
                                 fractionPart:    string,
                                 sign:            typeof DISPLAY_SIGN_MINUS | typeof DISPLAY_SIGN_PLUS | typeof DISPLAY_SIGN_NONE,
                                 pattern:         FormatPattern,
                                 suffix?:         string,
                                 currencyOverride?: string,
                                 currencyOverrideIsCustom?: boolean): string => {
  const parts                 = sign === DISPLAY_SIGN_MINUS ? pattern.negative : pattern.positive
  const useGrouping           = options.useGrouping !== false
  const groupedInteger        = applyGrouping(integerPart, {
    separator:                pattern.groupSeparator,
    primary:                  pattern.grouping.primary,
    secondary:                pattern.grouping.secondary
  }, useGrouping)

  const hasFraction           = fractionPart.length > 0
  let result                  = ''
  let integerInjected         = false
  let currencyMeta: CurrencyResolution | undefined
  let previousType: Intl.NumberFormatPart['type'] | undefined
  let suffixInjected          = false

  const appendSuffix          = (): void => {

    if (!suffix || suffixInjected) {

      return
    }

    result                    += suffix
    suffixInjected            = true
  }

  const stripTrailingWhitespace = (): void => {

    if (!result) {

      return
    }

    const trimmed             = result.replace(/\s+$/gu, '')

    if (trimmed !== result) {

      result                  = trimmed
    }
  }

  for (const part of parts) {

    switch (part.type) {

      case 'integer': {

        if (!integerInjected) {

          result              += groupedInteger
          integerInjected     = true

          if (!hasFraction) {

            appendSuffix()
          }
        }
        break
      }
      case 'group':
        break
      case 'decimal': {

        if (hasFraction) {

          result              += pattern.decimalSeparator
        }
        break
      }
      case 'fraction': {

        if (hasFraction) {

          result              += fractionPart
          appendSuffix()
        }
        break
      }
      case 'minusSign': {

        if (sign === DISPLAY_SIGN_MINUS) {

          result              += pattern.minusSign ?? part.value ?? DEFAULT_SIGN_MINUS
        }
        break
      }
      case 'plusSign': {

        if (sign === DISPLAY_SIGN_PLUS) {

          result              += pattern.plusSign ?? part.value ?? DEFAULT_SIGN_PLUS
        }
        break
      }
      case 'currency': {

        if (integerInjected) {

          appendSuffix()
        }
        if (currencyOverride !== undefined) {

          currencyMeta        = {
            value:            currencyOverride,
            fromCustom:       currencyOverrideIsCustom ?? false
          }

        } else {

          currencyMeta        = currencyMeta ?? resolveCurrencyToken(part.value, options)
        }
        result                += currencyMeta.value
        break
      }
      case 'percentSign': {

        stripTrailingWhitespace()
        result                += part.value
        break
      }
      case 'literal': {

        if (previousType === 'currency' && currencyMeta?.fromCustom && /^\s+$/.test(part.value)) {

          break
        }
        result                += part.value
        break
      }
      default: {
        result                += part.value
        break
      }
    }

    previousType              = part.type
  }

  appendSuffix()

  return result
}

const resolveDisplayStyle     = (options:         DisplayNumberOptions,
                                 overrideStyle?:  NumberStyle): NumberStyle => {

  const style                 = overrideStyle ?? options.style ?? STYLE_DECIMAL

  if (style === STYLE_CURRENCY && !options.currencyCode) {

    throw toError(FormatError.MissingCurrencyCode)
  }

  return style
}

const formatDisplayInternal   = (value:           NumericLike,
                                 options:         DisplayNumberOptions,
                                 styleOverride?:  NumberStyle,
                                 forceCompact?:   boolean): string => {

  const style                 = resolveDisplayStyle(options, styleOverride)
  const base                  = normalizeNumeric(value)
  const percentAdjusted       = style === STYLE_PERCENT ? base.times(100) : base
  const {
    value: scaled,
    suffix
  }                           = resolveCompact(percentAdjusted, options, forceCompact ?? options.compact === true)
  const numericParts          = computeNumericParts(scaled, options)
  const sign                  = resolveSignKind(numericParts.isNegative, numericParts.isZero, options.signDisplay, options.forceSign)
  let integerPart             = numericParts.integer
  let fractionPart            = numericParts.fraction
  const locale                = resolveLocale(options.locale)
  let pattern: FormatPattern
  let currencyOverride: string | undefined
  let currencyOverrideIsCustom = false

  if (options.compactDecimalZeros && !options.isHidden) {

    const baseMatch           = /^(0{2,})(.+)$/.exec(fractionPart)
    const baseRemainder       = baseMatch?.[2]
    const hasBaseDigits       = baseMatch && baseRemainder && !/^0+$/.test(baseRemainder)

    if (hasBaseDigits) {

      fractionPart            = compactFractionLeadingZeros(fractionPart)

    } else {

      const extendedMax       = options.maxDecimals !== undefined ? options.maxDecimals + COMPACT_DECIMAL_BUFFER : undefined

      const extendedOptions: DisplayNumberOptions = {
        ...options,
        maxDecimals:          extendedMax,
        trimTrailingZeros:    false
      }

      const extendedParts     = computeNumericParts(scaled, extendedOptions)
      const extendedFraction  = extendedParts.fraction
      const match             = /^(0{2,})(.+)$/.exec(extendedFraction)

      if (match) {

        const zerosPortion    = match[1]
        let remainder         = match[2]

        if (!/^0+$/.test(remainder)) {

          const targetMax     = options.maxDecimals
          const targetMin     = options.minDecimals ?? 0

          if (targetMax === 0) {

            fractionPart      = ''

          } else {

            let digits        = zerosPortion
            const remainderNeeded = targetMax !== undefined ? Math.max(targetMax - 1, 0) : remainder.length

            if (remainderNeeded > 0) {

              if (remainder.length < remainderNeeded) {

                remainder     = remainder.padEnd(remainderNeeded, '0')
              }

              digits          += remainder.slice(0, remainderNeeded)
            }

            if (targetMax === undefined && digits.length < targetMin) {

              const extraNeeded = targetMin - digits.length
              let extraSource   = remainder.slice(remainderNeeded)

              if (extraSource.length < extraNeeded) {

                extraSource   = extraSource.padEnd(extraNeeded, '0')
              }

              digits          += extraSource.slice(0, extraNeeded)
            }

            if (targetMax !== undefined && digits.length < targetMin) {

              digits          = digits.padEnd(targetMin, '0')
            }

            if (options.trimTrailingZeros) {

              const minKeep   = Math.max(targetMin, zerosPortion ? 1 : 0)

              while (digits.length > Math.max(minKeep, zerosPortion.length) && digits.endsWith('0')) {

                digits        = digits.slice(0, -1)
              }
            }

            fractionPart      = compactFractionLeadingZeros(digits)
            integerPart       = extendedParts.integer
          }
        }
      }
    }
  }

  if (options.isHidden) {

    const maskChar            = options.hiddenCharacter && options.hiddenCharacter.length > 0
      ? options.hiddenCharacter[0]
      : '*'
    integerPart               = maskChar
    fractionPart              = fractionPart.length > 0 ? maskChar.repeat(fractionPart.length) : fractionPart
  }
  try {

    const nfOptions           = buildNumberFormatOptions(options, style)
    pattern                   = getNumberFormatPattern(locale, nfOptions)

  } catch (error) {

    if (!(error instanceof RangeError) || style !== STYLE_CURRENCY || !options.currencyCode) {

      throw error
    }

    const placeholderOptions: DisplayNumberOptions = {
      ...options,
      currencyCode:           'USD'
    }
    const nfOptionsFallback   = buildNumberFormatOptions(placeholderOptions, STYLE_CURRENCY)
    pattern                   = getNumberFormatPattern(locale, nfOptionsFallback)

    const rawCode             = options.currencyCode
    const code                = rawCode.toUpperCase()

    if (options.useSymbol === false) {

      currencyOverride        = rawCode

    } else {

      const customSymbol      = options.customSymbols?.[code] ?? options.customSymbols?.[rawCode]

      if (customSymbol) {

        currencyOverride      = customSymbol
        currencyOverrideIsCustom = true

      } else {

        currencyOverride      = rawCode
      }
    }
  }

  return formatFromPattern(options, style, integerPart, fractionPart, sign, pattern, suffix, currencyOverride, currencyOverrideIsCustom)
}

export const formatDisplayNumber   = (value: NumericLike, options: DisplayNumberOptions): string => formatDisplayInternal(value, options)
export const formatDisplayCurrency = (value: NumericLike, options: DisplayNumberOptions): string => formatDisplayInternal(value, options, STYLE_CURRENCY)
export const formatDisplayPercent  = (value: NumericLike, options: DisplayNumberOptions): string => formatDisplayInternal(value, options, STYLE_PERCENT)
export const formatDisplayCompact  = (value: NumericLike, options: DisplayNumberOptions): string => formatDisplayInternal(value, options, undefined, true)

const stripGroupSeparators    = (value:           string,
                                 separator:       string): string => {

  if (!separator)             { return value }

  return value.split(separator).join('')
}

const normalizeNumericCore    = (core:            string,
                                 pattern:         FormatPattern): string => {

  let normalized              = expandSubscriptDigits(core)

  if (pattern.groupSeparator) {

    normalized                = stripGroupSeparators(normalized, pattern.groupSeparator)
  }

  normalized                  = normalized.replace(/\s+/gu, '')

  if (pattern.decimalSeparator && pattern.decimalSeparator !== '.') {

    normalized                = normalized.replace(pattern.decimalSeparator, '.')
  }

  if (pattern.minusSign && pattern.minusSign !== DEFAULT_SIGN_MINUS) {

    normalized                = normalized.split(pattern.minusSign).join(DEFAULT_SIGN_MINUS)
  }

  if (pattern.plusSign && pattern.plusSign !== DEFAULT_SIGN_PLUS) {

    normalized                = normalized.split(pattern.plusSign).join(DEFAULT_SIGN_PLUS)
  }

  return normalized
}

const parseDisplayInternal    = (formatted:       string,
                                 options?:        DisplayNumberOptions): number => {

  const numericCore           = extractNumberCore(formatted)

  if (!numericCore)           { return Number.NaN }

  const locale                = options?.locale

  if (locale) {

    const resolvedLocale      = resolveLocale(locale)
    const nfOptions           = buildNumberFormatOptions(options ?? {}, STYLE_DECIMAL)
    const pattern             = getNumberFormatPattern(resolvedLocale, nfOptions)
    const normalizedCore      = normalizeNumericCore(numericCore, pattern)

    if (!normalizedCore || normalizedCore === DEFAULT_SIGN_MINUS || normalizedCore === DEFAULT_SIGN_PLUS) {

      return Number.NaN
    }

    try {

      return Big(normalizedCore).toNumber()

    } catch (error) {

      // fall back to locale-agnostic heuristics below when locale pattern parsing fails
    }
  }

  let normalized              = expandSubscriptDigits(numericCore)
  normalized                  = normalized.replace(/['’`_\s\u00A0]/gu, '')

  const lastDot               = normalized.lastIndexOf('.')
  const lastComma             = normalized.lastIndexOf(',')

  if (lastDot !== -1 || lastComma !== -1) {

    let decimalIndex          = Math.max(lastDot, lastComma)
    let decimalChar           = decimalIndex === lastDot ? '.' : ','

    if (lastDot !== -1 && lastComma !== -1) {

      decimalChar             = decimalIndex === lastDot ? '.' : ','
      const thousandsChar     = decimalChar  ===     '.' ? ',' : '.'
      normalized              = normalized.split(thousandsChar).join('')

    } else if (lastComma !== -1) {

      const fractionalPart    = normalized.slice(lastComma + 1)

      if (fractionalPart.length === 3 && normalized.slice(0, lastComma).replace(/[^0-9]/g, '').length > 3) {

        normalized            = normalized.replace(/,/g, '')
        decimalChar           = '.'

      } else {

        decimalChar           = ','
      }

    } else if (lastDot !== -1) {

      const fractionalPart    = normalized.slice(lastDot + 1)

      if (fractionalPart.length === 3 && normalized.slice(0, lastDot).replace(/[^0-9]/g, '').length > 3) {

        decimalChar           = ','
        normalized            = normalized.replace(/\./g, '')

      } else {

        decimalChar           = '.'
      }
    }

    if (decimalChar !== '.') {

      normalized              = normalized.split(decimalChar).join('.')
    }
  }

  normalized                  = normalized.replace(/,/g, '')

  if (!normalized || normalized === DEFAULT_SIGN_MINUS || normalized === DEFAULT_SIGN_PLUS) {

    return Number.NaN
  }

  try {

    return Big(normalized).toNumber()

  } catch (error) {

    return Number.NaN
  }
}
export const parseDisplayValue = (formatted: string, options?: DisplayNumberOptions): number => parseDisplayInternal(formatted, options)

const NUMERIC_OR_SUBSCRIPT        = /[0-9₀-₉]/
const MINUS_SIGNS                 = new Set(['-', '−', '﹣', '－'])
const isWhitespace                = (char: string): boolean => /\s/.test(char)

export const extractNumberCore    = (formatted: string): string => {

  let startIndex              = -1
  let endIndex                = -1

  for (let i = 0; i < formatted.length; i += 1) {

    if (NUMERIC_OR_SUBSCRIPT.test(formatted[i]!)) {

      startIndex              = i
      break
    }
  }

  if (startIndex === -1) {

    return ''
  }

  for (let i = formatted.length - 1; i >= startIndex; i -= 1) {

    if (NUMERIC_OR_SUBSCRIPT.test(formatted[i]!)) {

      endIndex                = i
      break
    }
  }

  if (endIndex === -1) {

    return ''
  }

  let signPrefix             = ''

  for (let idx = startIndex - 1; idx >= 0; idx -= 1) {

    const candidate          = formatted[idx]!

    if (isWhitespace(candidate)) {

      continue
    }

    if (MINUS_SIGNS.has(candidate)) {

      signPrefix             = candidate
      break
    }

    if (NUMERIC_OR_SUBSCRIPT.test(candidate)) {

      break
    }
  }

  if (!signPrefix) {

    for (let idx = endIndex + 1; idx < formatted.length; idx += 1) {

      const candidate        = formatted[idx]!

      if (isWhitespace(candidate)) {

        continue
      }

      if (MINUS_SIGNS.has(candidate)) {

        signPrefix           = candidate
        break
      }

      if (NUMERIC_OR_SUBSCRIPT.test(candidate)) {

        break
      }
    }
  }

  return `${signPrefix}${formatted.slice(startIndex, endIndex + 1)}`
}
