import { Big }                from '@eternl/big'

import {
  BIG_ZERO,
  DECIMALS_CARDANO,
}                             from './constants'
import { type NumericLike }   from './types'

export const bigQuantityFromAmount = (  amount?: NumericLike, decimals?: number): Big => {

  if (!amount || amount === '0' || amount === 0) { return BIG_ZERO }
  if (!decimals || decimals <= 0)                { return Big(amount) } // Don't round to 0 decimals

  return Big(amount)._mul(Math.pow(10, decimals)).round(0)
}
export const bigAmountFromQuantity = (quantity?: NumericLike, decimals?: number): Big => {

  if (!quantity || quantity === '0' || quantity === 0) { return BIG_ZERO }
  if (!decimals || decimals <= 0)                      { return Big(quantity) } // Don't round to 0 decimals

  return Big(quantity)._div(Math.pow(10, decimals)).round(decimals)
}
export const bigLovelaceFromAda    = (     ada?: NumericLike, decimals:  number = DECIMALS_CARDANO): Big => bigQuantityFromAmount(     ada, decimals)
export const bigAdaFromLovelace    = (lovelace?: NumericLike, decimals:  number = DECIMALS_CARDANO): Big => bigAmountFromQuantity(lovelace, decimals)

// For most use cases it's precise enough
// 1 ADA = 1_000_000 Lovelace
// Number.MAX_SAFE_INTEGER: 9007199254740991
// Max ADA: 9_007_199_254.740991 ADA
export const numAdaFromLovelace    = (lovelace?: NumericLike):                    number => bigAdaFromLovelace(lovelace).toNumber()
export const numLovelaceFromAda    = (ada?:      NumericLike):                    number => bigLovelaceFromAda(ada).toNumber()
export const numAmountFromQuantity = (quantity?: NumericLike, decimals?: number): number => bigAmountFromQuantity(quantity, decimals).toNumber()
export const numQuantityFromAmount = (amount?:   NumericLike, decimals?: number): number => bigQuantityFromAmount(  amount, decimals).toNumber()

export const strAdaFromLovelace    = (lovelace?: NumericLike):                    string => bigAdaFromLovelace(lovelace).toString()
export const strLovelaceFromAda    = (ada?:      NumericLike):                    string => bigLovelaceFromAda(ada).toFixed(0)
export const strAmountFromQuantity = (quantity?: NumericLike, decimals?: number): string => bigAmountFromQuantity(quantity, decimals).toString()
export const strQuantityFromAmount = (amount?:   NumericLike, decimals?: number): string => bigQuantityFromAmount(  amount, decimals).toFixed(0)
