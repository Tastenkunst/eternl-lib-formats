interface GroupingMetadata {

  primary:                    number
  secondary?:                 number
}

export interface FormatPattern {

  positive:                   Intl.NumberFormatPart[]
  negative:                   Intl.NumberFormatPart[]
  groupSeparator:             string
  decimalSeparator:           string
  grouping:                   GroupingMetadata
  minusSign?:                 string
  plusSign?:                  string
}

const numberFormatCache       = new Map<string, Intl.NumberFormat>()
const numberFormatMetaCache   = new Map<string, FormatPattern>()
const dateFormatCache         = new Map<string, Intl.DateTimeFormat>()

const serializeOptions        = (options: Intl.NumberFormatOptions | Intl.DateTimeFormatOptions): string => {

  const entries               = Object.entries(options)
    .filter( ([, value]) => value !== undefined )
    .sort( ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0) )
    .map( ([key, value]) => {

      if (value
        && typeof value === 'object'
        && !Array.isArray(value)) { return `${key}:{${serializeOptions(value as Intl.NumberFormatOptions)}}` }
      if (Array.isArray(value))   { return `${key}:[${value.join('|')}]` }

                                    return `${key}:${String(value)}`
    } )

  return entries.join(',')
}

const buildNumberFormatKey    = (locale: string,  options: Intl.NumberFormatOptions):   string => `${locale}|${serializeOptions(options)}`
const buildDateFormatKey      = (locale: string, options?: Intl.DateTimeFormatOptions): string => `${locale}|${options ? serializeOptions(options) : ''}`

export const getNumberFormat  = (locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat => {

  const key                   = buildNumberFormatKey(locale, options)
  const cached                = numberFormatCache.get(key)

  if (cached)                 { return cached }

  const nf                    = new Intl.NumberFormat(locale, options)

  numberFormatCache.set(key, nf)

  return nf
}

const deriveGrouping          = (parts: Intl.NumberFormatPart[]): GroupingMetadata => {

  const integerParts          = parts.filter((part) => part.type === 'integer')

  if (integerParts.length <= 1) { return { primary: 0 } }

  const lengths               = integerParts.map((part) => part.value.length)
  const primary               = lengths[lengths.length - 1]
  const secondary             = lengths.length > 1 ? lengths[lengths.length - 2] : undefined

  if (secondary === primary)  { return { primary } }

  return { primary, secondary }
}

const analyzePattern          = (nf: Intl.NumberFormat): FormatPattern => {

  const sampleValue           = 1234567.89123456
  const positiveParts         = nf.formatToParts(sampleValue)
  const negativeParts         = nf.formatToParts(-sampleValue)
  const plusProbe             = nf.formatToParts(1)

  const groupSeparator        = positiveParts.find((part) => part.type === 'group')?.value ?? ''
  const decimalSeparator      = positiveParts.find((part) => part.type === 'decimal')?.value ?? '.'
  const grouping              = deriveGrouping(positiveParts)
  const minusSign             = negativeParts.find((part) => part.type === 'minusSign')?.value
  const plusSign              = plusProbe.find((part) => part.type === 'plusSign')?.value

  return {

    positive:                 positiveParts,
    negative:                 negativeParts,
    groupSeparator,
    decimalSeparator,
    grouping,
    minusSign,
    plusSign
  }
}

export const getNumberFormatPattern = (locale: string, options: Intl.NumberFormatOptions): FormatPattern => {

  const key                   = buildNumberFormatKey(locale, options)
  const cached                = numberFormatMetaCache.get(key)

  if (cached)                 { return cached }

  const nf                    = getNumberFormat(locale, options)
  const pattern               = analyzePattern(nf)

  numberFormatMetaCache.set(key, pattern)

  return pattern
}

export const getDateFormat    = (locale: string, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {

  const key                   = buildDateFormatKey(locale, options)
  const cached                = dateFormatCache.get(key)

  if (cached)                 { return cached }

  const df                    = new Intl.DateTimeFormat(locale, options)

  dateFormatCache.set(key, df)

  return df
}
