// @vitest-environment jsdom
import { test, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import '@testing-library/jest-dom/vitest'
vi.mock('./api', () => ({
  feed: async () => [],
  api: {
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
  sessionStorage.clear()
})
function visit(route) {
  render(
    <MemoryRouter initialEntries={['/' + route]}>
      <App />
    </MemoryRouter>,
  )
}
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
