import { Big }                from '@eternl/big'

import {
  type CompactUnit,
  type NumberStyle,
  COMPACT_UNITS,
  NUMBER_STYLES,
}                             from './types'

export const STYLE_DECIMAL:   NumberStyle = NUMBER_STYLES.decimal
export const STYLE_CURRENCY:  NumberStyle = NUMBER_STYLES.currency
export const STYLE_PERCENT:   NumberStyle = NUMBER_STYLES.percent

export const DEFAULT_LOCALE   = 'en-US'

export const DISPLAY_SIGNS    = {

  minus:                      'minus',
  plus:                       'plus',
  none:                       'none'

} as const

export type DisplaySignValue    = typeof DISPLAY_SIGNS[keyof typeof DISPLAY_SIGNS]

export const DISPLAY_SIGN_MINUS = DISPLAY_SIGNS.minus
export const DISPLAY_SIGN_PLUS  = DISPLAY_SIGNS.plus
export const DISPLAY_SIGN_NONE  = DISPLAY_SIGNS.none

export const COMPACT_ORDER: CompactUnit[] = [...COMPACT_UNITS].reverse() as CompactUnit[]

export const DEFAULT_SIGN_MINUS = '-'
export const DEFAULT_SIGN_PLUS  = '+'

export const DECIMAL_ZERO       = '0'
export const DECIMAL_EMPTY      = ''
export const DECIMAL_DOT        = '.'

export const BIG_ZERO           = Big(0)

// This is a shortcut to avoid @eternl/network-id dependency in this package.
export const DECIMALS_CARDANO   = 6
