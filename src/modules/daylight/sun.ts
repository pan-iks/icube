import type { DaylightConfig, SunInfo } from './types'

const RAD = Math.PI / 180
const HOUR = 3_600_000
const DAY = 24 * HOUR

const sin = (degrees: number) => Math.sin(degrees * RAD)
const cos = (degrees: number) => Math.cos(degrees * RAD)
/** To -180…180 */
const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180

/** Position of the sun, good to about 0.01° (Astronomical Almanac, low precision formulas) */
function sunAt(ms: number, latitude: number, longitude: number) {
  const n = ms / DAY - 10957.5 // days since J2000
  const anomaly = 357.528 + 0.9856003 * n
  const ecliptic = 280.46 + 0.9856474 * n + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly)
  const tilt = 23.439 - 0.0000004 * n
  const declination = Math.asin(sin(tilt) * sin(ecliptic)) / RAD
  const rightAscension = Math.atan2(cos(tilt) * sin(ecliptic), cos(ecliptic)) / RAD
  /** Degrees the sun is past its highest point; 15° = 1 hour */
  const hourAngle = wrap(280.46062 + 360.98564737 * n + longitude - rightAscension)

  const elevation =
    Math.asin(sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle)) / RAD
  const azimuth =
    Math.atan2(
      -sin(hourAngle) * cos(declination),
      sin(declination) * cos(latitude) - cos(declination) * sin(latitude) * cos(hourAngle),
    ) / RAD
  return { elevation, azimuth: (azimuth + 360) % 360, declination, hourAngle }
}

/** Sunrise (direction -1) or sunset (1) of the day with the given noon */
function horizonCrossing(noon: number, direction: -1 | 1, latitude: number, longitude: number) {
  let ms = noon
  for (let i = 0; i < 3; i++) {
    const { declination, hourAngle } = sunAt(ms, latitude, longitude)
    // The upper edge of the sun shows when its center is still 0.833° below the horizon
    const c = (sin(-0.833) - sin(latitude) * sin(declination)) / (cos(latitude) * cos(declination))
    if (Math.abs(c) > 1) return null
    ms += ((direction * Math.acos(c)) / RAD - hourAngle) * (HOUR / 15)
  }
  return new Date(ms)
}

/** What to add to UTC to get the time on the clock */
function zoneOffset(ms: number, timeZone?: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(ms)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return wall - Math.floor(ms / 1000) * 1000
}

/** Clock time (as if it were UTC) to the real moment */
function fromWall(wall: number, timeZone?: string) {
  // The offset depends on the result: the second pass settles days when the clocks change
  const guess = wall - zoneOffset(wall, timeZone)
  return wall - zoneOffset(guess, timeZone)
}

function parseTime(time: string | undefined, timeZone?: string) {
  if (time === undefined) return Date.now()
  const exact = /T.*(Z|[+-]\d\d:?\d\d)$/i.test(time)
  const ms = Date.parse(exact ? time : time.includes('T') ? `${time}Z` : `${time}T12:00Z`)
  if (Number.isNaN(ms)) {
    console.warn(`[icube] daylight: invalid time "${time}", using the current time`)
    return Date.now()
  }
  return exact ? ms : fromWall(ms, timeZone)
}

/** Where the sun is, and when it rises and sets that day */
export function getSunInfo({
  time,
  timeZone,
  latitude,
  longitude,
}: Pick<DaylightConfig, 'time' | 'timeZone' | 'latitude' | 'longitude'>): SunInfo {
  const ms = parseTime(time, timeZone)
  const { azimuth, elevation } = sunAt(ms, latitude, longitude)
  const wall = ms + zoneOffset(ms, timeZone)
  const noon = fromWall(Math.floor(wall / DAY) * DAY + DAY / 2, timeZone)
  return {
    date: new Date(ms),
    azimuth,
    elevation,
    sunrise: horizonCrossing(noon, -1, latitude, longitude),
    sunset: horizonCrossing(noon, 1, latitude, longitude),
  }
}
