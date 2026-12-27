import { api } from './api'

const cities = [
  [41.92, 45.47],
  [41.98, 44.11],
  [42.27, 42.7],
  [42.52, 43.15],
  [41.92, 42.01],
  [42.51, 41.87],
  [41.6, 41.94],
  [42.65, 42.77],
  [41.64, 42.98],
  [43, 41.02],
]
const forecasts = new Map()
function checked(data) {
  const { current, daily } = data || {}
  if (
    ![
      current?.temperature_2m,
      current?.wind_speed_10m,
      current?.relative_humidity_2m,
      current?.weather_code,
    ].every(Number.isFinite) ||
    !Array.isArray(daily?.time) ||
    daily.time.length !== 5 ||
    !daily.time.every(
      (date, i) =>
        typeof date === 'string' &&
        Number.isFinite(daily.temperature_2m_max?.[i]) &&
        Number.isFinite(daily.weather_code?.[i]),
    )
  )
    throw new Error('Invalid forecast')
  return data
}

const dayInGeorgia = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Tbilisi',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

async function requestForecast(city) {
  let backup
  try {
    const data = checked(await api.get('/weather/' + city, { timeout: 9500 }))
    if (!data.stale) return data
    backup = data
  } catch {
    // The anonymous request below also handles Render timeouts and HTTP 503.
  }
  try {
    // Never use the authenticated Axios client for a third-party API.
    const [latitude, longitude] = cities[city]
    const params = new URLSearchParams({
      latitude,
      longitude,
      timezone: 'Asia/Tbilisi',
      forecast_days: 5,
      current:
        'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
      daily: 'temperature_2m_max,weather_code',
    })
    const response = await fetch(
      'https://api.open-meteo.com/v1/forecast?' + params,
      {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(9000),
      },
    )
    if (!response.ok) throw new Error('Forecast unavailable')
    return checked(await response.json())
  } catch (error) {
    if (
      backup &&
      Date.now() - Date.parse(backup.fetchedAt) < 3600000 &&
      backup.daily.time[0] === dayInGeorgia.format(Date.now())
    )
      return backup
    throw error
  }
}

// The home widget and the dialog share the same in-flight request.
export function forecast(city) {
  const existing = forecasts.get(city)
  const now = Date.now()
  const day = dayInGeorgia.format(now)
  if (existing?.expires > now && existing.day === day) return existing.promise
  const entry = { day, expires: now + 10 * 60 * 1000 }
  entry.promise = requestForecast(city)
    .then((data) => {
      if (data.stale) {
        entry.expires = Math.min(
          now + 60000,
          Date.parse(data.fetchedAt) + 3600000,
        )
      }
      return data
    })
    .catch((error) => {
      if (forecasts.get(city) === entry) forecasts.delete(city)
      throw error
    })
  forecasts.set(city, entry)
  return entry.promise
}
