const checkTime               = (i: number): string => (
  i == 0 ? '00' : (
    ((i < 10) ? '0' : '') + i)
)

export const formatRemainingTime = (seconds: number): string => {

  const days                  = Math.floor( seconds / (24 * 60 * 60) ); seconds -= days  * (24 * 60 * 60)
  const hours                 = Math.floor( seconds / (     60 * 60) ); seconds -= hours * (     60 * 60)
  const mins                  = Math.floor( seconds / (          60) ); seconds -= mins * (           60)
  const secs                  = Math.floor( seconds )

  let str                     = ''

  if (days > 0)               { str = days + 'd ' }
  if (hours >= 0)             { str = str + checkTime(hours) + 'h ' }
  if (mins >= 0)              { str = str + checkTime(mins) + 'm ' }
  if (secs >= 0)              { str = str + checkTime(secs) + 's ' }

  return str
}
