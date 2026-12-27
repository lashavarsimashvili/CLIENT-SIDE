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
