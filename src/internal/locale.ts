import { DEFAULT_LOCALE }     from '../constants'

export const resolveLocale    = (value?: string): string => {

  const candidate             = value?.trim()

  return candidate && candidate.length > 0 ? candidate : DEFAULT_LOCALE
}
