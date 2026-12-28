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

async function directForecast(city, signal) {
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
    { credentials: 'omit', referrerPolicy: 'no-referrer', signal },
  )
  if (!response.ok) throw new Error('Forecast unavailable')
  return checked(await response.json())
}

async function requestForecast(city) {
  const controller = new AbortController()
  const { signal } = controller
  const deadline = setTimeout(() => controller.abort(), 9500)
  let backup, timer
  try {
    const server = api
      .get('/weather/' + city, { signal })
      .then(checked)
      .then((data) => {
        if (!data.stale) return data
        backup = data
        throw new Error('Stale forecast')
      })
    // Give the server a head start. On failure, try the direct source immediately.
    const direct = new Promise((start) => {
      timer = setTimeout(start, 1200)
      server.catch(start)
    }).then(() => directForecast(city, signal))
    return await Promise.any([server, direct])
  } catch (error) {
    if (
      backup &&
      Date.now() - Date.parse(backup.fetchedAt) < 3600000 &&
      backup.daily.time[0] === dayInGeorgia.format(Date.now())
    )
      return backup
    throw error
  } finally {
    clearTimeout(timer)
    clearTimeout(deadline)
    controller.abort()
  }
}

const cacheLifetime = 10 * 60 * 1000
function readCache(key, now, day) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (
      saved?.expires > now &&
      saved.expires <= now + cacheLifetime &&
      !saved.data.stale &&
      saved.data.daily.time[0] === day
    )
      return checked(saved.data)
  } catch {
    // A blocked or malformed browser cache must not prevent a network request.
  }
}

// The home widget and the dialog share the same in-flight request.
export function forecast(city) {
  const existing = forecasts.get(city)
  const now = Date.now()
  const day = dayInGeorgia.format(now)
  if (existing?.expires > now && existing.day === day) return existing.promise
  const key = 'weather:v1:' + city
  const saved = readCache(key, now, day)
  if (saved) return Promise.resolve(saved)
  const entry = { day, expires: now + cacheLifetime }
  entry.promise = requestForecast(city)
    .then((data) => {
      if (data.stale) {
        entry.expires = Math.min(
          now + 60000,
          Date.parse(data.fetchedAt) + 3600000,
        )
      } else {
        try {
          sessionStorage.setItem(
            key,
            JSON.stringify({ expires: entry.expires, data }),
          )
        } catch {
          // The in-memory cache still works when storage is unavailable.
        }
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
