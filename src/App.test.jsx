// @vitest-environment jsdom
import { test, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api } from './api'
import { forecast } from './forecast'
import App from './App'
import '@testing-library/jest-dom/vitest'
vi.mock('./forecast', () => ({ forecast: vi.fn(async () => null) }))
vi.mock('./api', () => ({
  feed: async () => [],
  api: {
    post: vi.fn(),
    get: async (path) =>
      path === '/catalog'
        ? {
            grapes: [
              {
                title: 'საფერავი',
                region: 'კახეთი',
                color: 'წითელი',
                image: 'purple',
                description: 'ვაზი',
              },
            ],
            articles: [],
            diseases: [],
            tasks: Array.from({ length: 12 }, (_, i) => ({
              month: i + 1,
              title: 'კალენდარი',
              items: ['შემოწმება'],
            })),
          }
        : path === '/me'
          ? { role: 'admin', id: '1', name: 'მევენახე', saved: [], done: [] }
          : path === '/admin/users'
            ? []
            : false,
  },
}))
window.scrollTo = vi.fn()
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  forecast.mockReset()
  sessionStorage.clear()
})
function visit(route) {
  render(
    <MemoryRouter initialEntries={['/' + route]}>
      <App />
    </MemoryRouter>,
  )
}
test('home and weather are usable while the catalog is pending', async () => {
  const get = vi
    .spyOn(api, 'get')
    .mockImplementationOnce(() => new Promise(() => {}))
  visit('home')
  expect(await screen.findByRole('heading', { level: 1 })).toBeVisible()
  expect(get).toHaveBeenCalledWith('/catalog', expect.anything())
  expect(forecast).toHaveBeenCalledWith(0)
  expect(screen.getByText('კალენდრის ნახვა')).toBeVisible()
})
test('weather dialog shows the daily highs and updates today’s high by region', async () => {
  forecast.mockImplementation(async (city) => ({
    current: {
      temperature_2m: 3,
      relative_humidity_2m: 60,
      wind_speed_10m: 6,
      weather_code: 2,
    },
    daily: {
      time: ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'],
      temperature_2m_max: city === 0 ? [8.8, 8.9, 8.6, 4.5, 1.7] : [0, -2.5, 4, 6, 9],
      weather_code: [2, 3, 0, 61, 73],
    },
    source: city === 0 ? 'open-meteo' : 'met.no',
  }))
  visit('home')
  fireEvent.click(await screen.findByRole('button', { name: /თელავი/ }))
  const note = await screen.findByText(/დღის მაქსიმუმი/)
  expect(note).toHaveTextContent('დღის მაქსიმუმი 8.8°C · Open-Meteo')
  const highs = screen.getByRole('group', { name: 'ხუთი დღის მაქსიმუმები' })
  for (const [date, high] of [
    ['დღეს', '8.8°C'],
    ['29/12', '8.9°C'],
    ['30/12', '8.6°C'],
    ['31/12', '4.5°C'],
    ['01/01', '1.7°C'],
  ]) {
    const day = within(highs).getByText(date).closest('div')
    expect(within(day).getByText(high)).toBeVisible()
  }
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'ქართლი' } })
  expect(await screen.findByText(/დღის მაქსიმუმი/)).toHaveTextContent(
    /დღის მაქსიმუმი 0°C .*MET Norway/,
  )
  expect(screen.getByText('-2.5°C')).toBeVisible()
})
for (const [path, title] of Object.entries({
  home: 'საქართველო',
  forum: 'მევენახეთა ფორუმი',
  care: 'ვაზის მოვლა',
  grapes: 'ვაზის ჯიშები',
  market: 'პროდუქცია',
  calendar: 'კალენდარი',
  about: 'ჩვენ შესახებ',
  vine: 'ჩემი ვენახი',
  profile: 'ჩემი პროფილი',
  admin: 'მართვის პანელი',
})) {
  test(path, async () => {
    sessionStorage.setItem('token', 'test')
    visit(path)
    expect(
      await screen.findByRole('heading', { level: 1, name: new RegExp(title) }),
    ).toBeVisible()
  })
}
test('auth required', async () => {
  visit('forum')
  fireEvent.click(await screen.findByText('დასვი კითხვა'))
  expect(await screen.findByLabelText('ელფოსტა')).toBeVisible()
})
test('new listing', async () => {
  sessionStorage.setItem('token', 'test')
  visit('market')
  await screen.findByText('პროფილი')
  fireEvent.click(screen.getByText('პროდუქტის დამატება'))
  expect(await screen.findByText('ტელეფონი ან ელფოსტა')).toBeVisible()
})
test('chat', async () => {
  visit('home')
  fireEvent.click(screen.getByLabelText('ვაზი AI ასისტენტი'))
  expect(await screen.findByRole('dialog')).toBeVisible()
})

test('chat sends user and assistant roles on follow-up', async () => {
  sessionStorage.setItem('token', 'test')
  api.post.mockResolvedValueOnce({ text: 'First reply' }).mockResolvedValueOnce({ text: 'Second reply' })
  visit('home')
  await screen.findByText('პროფილი')
  fireEvent.click(screen.getByLabelText('ვაზი AI ასისტენტი'))
  const ask = (value) => {
    fireEvent.change(screen.getByLabelText('შეკითხვა'), { target: { value } })
    fireEvent.click(screen.getByLabelText('გაგზავნა'))
  }
  ask('First question')
  await screen.findByText('First reply')
  ask('Second question')
  await screen.findByText('Second reply')
  expect(api.post.mock.calls[0][1].history).toEqual([])
  expect(api.post.mock.calls[1][1].history).toEqual([
    { mine: true, text: 'First question' },
    { mine: false, text: 'First reply' },
  ])
})
