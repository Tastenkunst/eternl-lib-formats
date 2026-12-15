import { type BigSource }     from '@eternl/big'

export type NumericLike       = BigSource
export type RoundingMode      = 'roundDown' | 'roundHalfUp' | 'roundHalfEven' | 'roundUp'

export const NUMBER_STYLES    = {

  decimal:                    'decimal',
  currency:                   'currency',
  percent:                    'percent'

} as const

export type NumberStyle       = typeof NUMBER_STYLES[keyof typeof NUMBER_STYLES]

export const SIGN_DISPLAYS    = {

  auto:                       'auto',
  always:                     'always',
  exceptZero:                 'exceptZero',
  never:                      'never',
  negative:                   'negative'

} as const

export type SignDisplay       = typeof SIGN_DISPLAYS[keyof typeof SIGN_DISPLAYS]

export const COMPACT_UNITS    = ['K', 'M', 'B', 'T'] as const

export type CompactUnit       = typeof COMPACT_UNITS[number]

export interface CommonNumberOptions {

  minDecimals?:                number
  maxDecimals?:                number
  precision?:                  number
  roundingMode?:               RoundingMode
  trimTrailingZeros?:          boolean
}

export interface DisplayNumberOptions extends CommonNumberOptions {

  locale?:                     string
  style?:                      NumberStyle
  currencyCode?:               string
  useSymbol?:                  boolean
  customSymbols?:              Record<string, string>
  compact?:                    boolean
  compactThresholds?:          Partial<Record<CompactUnit, BigSource>>
  compactSuffixes?:            Partial<Record<CompactUnit, string>>
  signDisplay?:                SignDisplay
  useGrouping?:                boolean
  isHidden?:                   boolean
  hiddenCharacter?:            string
  compactDecimalZeros?:        boolean
  forceSign?:                  boolean
}

export interface CsvNumberOptions extends CommonNumberOptions {

  locale?:                     string
  decimalDelimiter?:           string
}

export interface CsvDateOptions {

  format?:                     'iso' | 'utc-datetime'
}

export interface IsoDateOptions {

  timeZone?:                   string
}

export type CsvRow            = Record<string, unknown> | unknown[]

export interface CsvColumnSpec<T = CsvRow> {

  header:                     string
  accessor:                   (row: T) => unknown
  formatter?:                 (value: unknown) => string
}

export interface FormatDisplayParams {

  locale?:                     string
  options:                     Intl.NumberFormatOptions
}
