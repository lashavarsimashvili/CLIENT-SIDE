import { expect, test, vi, afterEach } from 'vitest'
import { api } from './api'
import { forecast } from './forecast'
vi.mock('./api', () => ({ api: { get: vi.fn() } }))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})
const data = {
  current: {
    temperature_2m: 0,
    relative_humidity_2m: 50,
    wind_speed_10m: 0,
    weather_code: 0,
  },
  daily: {
    time: ['a', 'b', 'c', 'd', 'e'],
    temperature_2m_max: [1, 2, 3, 4, 5],
    weather_code: [0, 1, 2, 3, 4],
  },
}
test('Kakheti: Render 503 uses a single anonymous Open-Meteo request', async () => {
  api.get.mockRejectedValueOnce(new Error('503'))
  const direct = vi.fn().mockResolvedValue({ ok: true, json: async () => data })
  vi.stubGlobal('fetch', direct)
  expect(await Promise.all([forecast(0), forecast(0)])).toEqual([data, data])
  expect(direct).toHaveBeenCalledTimes(1)
  const [url, options] = direct.mock.calls[0]
  expect(url).toContain('latitude=41.92&longitude=45.47')
  expect(options.credentials).toBe('omit')
  expect(options.headers).toBeUndefined()
})
test('invalid responses are not cached and retry works', async () => {
  api.get.mockResolvedValueOnce({}).mockResolvedValueOnce(data)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
  await expect(forecast(1)).rejects.toThrow()
  expect(await forecast(1)).toEqual(data)
})
test('fresh direct data takes priority over a cached server response', async () => {
  api.get.mockResolvedValueOnce({ ...data, stale: true })
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, json: async () => data }),
  )
  expect(await forecast(2)).toEqual(data)
})
test('provider outage uses labeled recent data only until the next Georgian day', async () => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date('2026-12-28T19:59:45Z'))
    const backup = {
      ...data,
      stale: true,
      fetchedAt: '2026-12-28T19:36:00Z',
      daily: {
        ...data.daily,
        time: [
          '2026-12-28',
          '2026-12-29',
          '2026-12-30',
          '2026-12-31',
          '2027-01-01',
        ],
      },
    }
    api.get.mockResolvedValue(backup)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    expect(await forecast(3)).toEqual(backup)
    vi.setSystemTime(new Date('2026-12-28T20:00:01Z'))
    await expect(forecast(3)).rejects.toThrow()
  } finally {
    vi.useRealTimers()
  }
})
