export enum FormatError {

  NonNegativeIntegerRequired  = 'nonNegativeIntegerRequired',
  PositiveIntegerRequired     = 'positiveIntegerRequired',
  NumericValueNonFinite       = 'numericValueNonFinite',
  NumericStringEmpty          = 'numericStringEmpty',
  UnsupportedNumericInput     = 'unsupportedNumericInput',
  MaxDecimalsLessThanMinimum  = 'maxDecimalsLessThanMinimum',
  MissingLocale               = 'missingLocale',
  MissingCurrencyCode         = 'missingCurrencyCode',
  DateValueInvalid            = 'dateValueInvalid',
  DateStringEmpty             = 'dateStringEmpty',
  DateNumberNonFinite         = 'dateNumberNonFinite',
  InvalidDateString           = 'invalidDateString',
  UnsupportedDateInput        = 'unsupportedDateInput'
}

type ErrorDetails             = Record<string, string>

type ErrorMessageMap          = Record<FormatError, string>

const FORMAT_ERROR_MESSAGES   = {

  [FormatError.NonNegativeIntegerRequired]:       '%label% must be a non-negative integer',
  [FormatError.PositiveIntegerRequired]:          '%label% must be a positive integer',
  [FormatError.NumericValueNonFinite]:            'Numeric value must be a finite number',
  [FormatError.NumericStringEmpty]:               'Numeric string cannot be empty',
  [FormatError.UnsupportedNumericInput]:          'Unsupported numeric input type',
  [FormatError.MaxDecimalsLessThanMinimum]:       'maxDecimals cannot be less than minDecimals',
  [FormatError.MissingLocale]:                    'Display formatting requires a locale',
  [FormatError.MissingCurrencyCode]:              'Currency formatting requires a currencyCode',
  [FormatError.DateValueInvalid]:                 'Invalid date value',
  [FormatError.DateStringEmpty]:                  'Date string cannot be empty',
  [FormatError.DateNumberNonFinite]:              'Date number must be finite',
  [FormatError.InvalidDateString]:                'Invalid date string',
  [FormatError.UnsupportedDateInput]:             'Unsupported date input type'

} satisfies ErrorMessageMap

const applyDetails            = (template:        string,
                                 details?:        ErrorDetails): string => {

  if (!details)                    { return template }

  return Object.keys(details).reduce((message, key) => message.replace(new RegExp(`%${key}%`, 'g'), details[key]), template)
}

export const getFormatErrorMessage = (code:       FormatError,
                                      details?:   ErrorDetails): string => applyDetails(FORMAT_ERROR_MESSAGES[code], details)

export const toRangeError     = (code: FormatError, details?: ErrorDetails): RangeError => new RangeError(getFormatErrorMessage(code, details))
export const toTypeError      = (code: FormatError, details?: ErrorDetails): TypeError  => new  TypeError(getFormatErrorMessage(code, details))
export const toError          = (code: FormatError, details?: ErrorDetails): Error      => new      Error(getFormatErrorMessage(code, details))
