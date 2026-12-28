import { expect, test, vi, afterEach } from 'vitest'
import { api } from './api'
import { forecast } from './forecast'
vi.mock('./api', () => ({ api: { get: vi.fn() } }))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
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
test('fast backend results avoid a second request', async () => {
  vi.useFakeTimers()
  api.get.mockResolvedValueOnce(data)
  const direct = vi.fn()
  vi.stubGlobal('fetch', direct)
  expect(await forecast(4)).toEqual(data)
  await vi.advanceTimersByTimeAsync(10000)
  expect(direct).not.toHaveBeenCalled()
})
test('slow Render starts one fallback at 1.2s and cancels the losing request', async () => {
  vi.useFakeTimers()
  api.get.mockReturnValueOnce(new Promise(() => {}))
  const direct = vi.fn().mockResolvedValue({ ok: true, json: async () => data })
  vi.stubGlobal('fetch', direct)
  const pending = forecast(5)
  expect(forecast(5)).toBe(pending)
  await vi.advanceTimersByTimeAsync(1199)
  expect(direct).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(direct).toHaveBeenCalledTimes(1)
  expect(await pending).toEqual(data)
  expect(api.get.mock.calls[0][1].signal.aborted).toBe(true)
})
test('a direct 429 does not discard a slower MET Norway response', async () => {
  vi.useFakeTimers()
  const met = { ...data, source: 'met.no' }
  api.get.mockReturnValueOnce(
    new Promise((resolve) => setTimeout(() => resolve(met), 2000)),
  )
  const direct = vi.fn().mockResolvedValue({ ok: false, status: 429 })
  vi.stubGlobal('fetch', direct)
  const pending = forecast(6)
  await vi.advanceTimersByTimeAsync(2000)
  expect(direct).toHaveBeenCalledTimes(1)
  expect(await pending).toEqual(met)
})
test('two stalled requests share one 9.5s deadline and allow retry', async () => {
  vi.useFakeTimers()
  const stalled = (_, { signal }) =>
    new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
    })
  api.get.mockImplementationOnce(stalled).mockResolvedValueOnce(data)
  vi.stubGlobal('fetch', stalled)
  const failed = expect(forecast(8)).rejects.toThrow()
  await vi.advanceTimersByTimeAsync(9500)
  await failed
  expect(await forecast(8)).toEqual(data)
})
test('a reload reuses a fresh forecast without extending its 10-minute lifetime', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-28T12:00:00Z'))
  const storage = new Map()
  vi.stubGlobal('sessionStorage', {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  })
  const fresh = {
    ...data,
    daily: { ...data.daily, time: ['2026-12-28', 'b', 'c', 'd', 'e'] },
  }
  api.get.mockResolvedValue(fresh)
  await forecast(7)
  vi.resetModules()
  const reloaded = await import('./forecast')
  await vi.advanceTimersByTimeAsync(9 * 60000)
  expect(await reloaded.forecast(7)).toEqual(fresh)
  expect(api.get).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(60000)
  await reloaded.forecast(7)
  expect(api.get).toHaveBeenCalledTimes(2)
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
