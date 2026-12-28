// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { api } from './api'

vi.mock('./api', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() }, feed: async () => [] }))
vi.mock('./forecast', () => ({ forecast: async () => null }))

const account = { name: 'მევენახე', saved: ['ძველი სტატია'], done: ['წინა საქმე'] }
const guide = {
  grapes: [{ title: 'საფერავი' }],
  articles: [{ title: 'გასხვლა', category: 'მოვლა', summary: 'ვაზის მოვლა' }],
  diseases: [],
  tasks: Array.from({ length: 12 }, (_, i) => ({
    month: i + 1, title: 'საქმეები', items: ['გასხვლა', 'შემოწმება'],
  })),
}
beforeEach(() => {
  window.scrollTo = vi.fn()
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
  api.get.mockImplementation(async (path) => path === '/me' ? account : guide)
  api.patch.mockImplementation(async (_, data) => ({ ...account, ...data }))
})
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.resetAllMocks()
})

function visit(path) {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

async function signIn(user) {
  api.post.mockResolvedValueOnce({ user, token: 'test' })
  const dialog = within(await screen.findByRole('dialog'))
  fireEvent.change(dialog.getByLabelText('ელფოსტა'), { target: { value: 'demo@example.invalid' } })
  fireEvent.change(dialog.getByLabelText('პაროლი'), { target: { value: 'example-only' } })
  fireEvent.click(dialog.getByRole('button', { name: 'შესვლა' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

test('a calendar selection made as a guest adds to existing work after login', async () => {
  visit('/calendar.html')
  const task = await screen.findByRole('checkbox', { name: 'გასხვლა' })
  fireEvent.click(task)
  expect(api.patch).not.toHaveBeenCalled()
  await signIn(account)
  expect(api.patch).toHaveBeenCalledWith('/me', { done: ['წინა საქმე', 'გასხვლა'] })
  await waitFor(() => expect(task).toBeChecked())
  expect(screen.getByRole('progressbar')).toHaveValue(1)
})

test('guest save keeps bookmarks and does not toggle off an already saved article', async () => {
  visit('/care.html')
  fireEvent.click(await screen.findByRole('button', { name: 'შენახვა' }))
  await signIn({ ...account, saved: [...account.saved, 'გასხვლა'] })
  expect(api.patch).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'შენახულებიდან ამოღება' })).toBeEnabled()
})

test('saving a new article from its detail view keeps previous bookmarks', async () => {
  visit('/care.html')
  fireEvent.click(await screen.findByText('გასხვლა'))
  fireEvent.click(screen.getByRole('button', { name: 'სტატიის შენახვა' }))
  await signIn(account)
  expect(api.patch).toHaveBeenCalledWith('/me', { saved: ['ძველი სტატია', 'გასხვლა'] })
})

test('pending tasks reject a second change and errors leave the prior list intact', async () => {
  const request = Promise.withResolvers()
  api.patch.mockReturnValueOnce(request.promise)
  sessionStorage.setItem('token', 'test')
  visit('/calendar.html')
  const [first, second] = await screen.findAllByRole('checkbox')
  fireEvent.click(first)
  expect(second).toBeDisabled()
  expect(screen.getByText('ინახება…')).toBeVisible()
  await act(async () => request.reject(new Error('შენახვა ვერ მოხერხდა')))
  expect(screen.getByText('შენახვა ვერ მოხერხდა')).toBeVisible()
  expect(first).not.toBeChecked()
  expect(second).toBeEnabled()
  fireEvent.click(second)
  await waitFor(() => expect(second).toBeChecked())
  expect(api.patch).toHaveBeenLastCalledWith('/me', { done: ['წინა საქმე', 'შემოწმება'] })
})

test('opening the same forum page preserves an in-progress search', async () => {
  visit('/forum.html')
  const input = await screen.findByRole('searchbox')
  fireEvent.change(input, { target: { value: 'მოვლა' } })
  fireEvent.click(document.querySelector('header a[href="/forum.html"]'))
  expect(screen.getByRole('searchbox')).toHaveValue('მოვლა')
})

test('vertical swipes and touch gestures on buttons do not switch the hero', async () => {
  visit('/')
  await screen.findByText('საქმეები')
  const hero = screen.getByRole('region', { name: 'მევენახის გზამკვლევი' })
  const swipe = (element, y) => {
    fireEvent.touchStart(element, { touches: [{ clientX: 230, clientY: 240 }] })
    fireEvent.touchEnd(element, { changedTouches: [{ clientX: 110, clientY: y }] })
  }
  swipe(hero, 50)
  swipe(within(hero).getByRole('button', { name: 'გზამკვლევი' }), 240)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ვაზის სამშობლო')
  swipe(hero, 245)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ოთხივე სეზონზე')
})
