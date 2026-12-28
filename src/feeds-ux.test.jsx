// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import '@testing-library/jest-dom/vitest'
import App from './App'
import { api, feed } from './api'

vi.mock('./forecast', () => ({ forecast: async () => null }))
vi.mock('./api', () => ({ api: { get: vi.fn() }, feed: vi.fn() }))

const guide = {
  grapes: [{ title: 'საფერავი' }],
  articles: [],
  diseases: [],
  tasks: Array.from({ length: 12 }, (_, i) => ({
    month: i + 1, title: 'სამუშაოები', items: ['ვაზის შემოწმება'],
  })),
}

beforeEach(() => {
  window.scrollTo = vi.fn()
  api.get.mockImplementation(async (path) =>
    path === '/me' ? { id: '1', name: 'მევენახე' } : guide,
  )
  feed.mockResolvedValue([])
})

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.resetAllMocks()
})

function visit(path) {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

test.each([
  ['/', 'questions', true],
  ['/forum.html', 'questions', false],
  ['/market.html', 'listings', false],
  ['/calendar.html', null, true],
  ['/about.html', null, false],
])('%s only requests data it displays', async (path, source, needsGuide) => {
  visit(path)
  expect(await screen.findByRole('heading', { level: 1 })).toBeVisible()
  expect(feed.mock.calls).toEqual(source ? [[source]] : [])
  expect(api.get.mock.calls.map(([url]) => url)).toEqual(needsGuide ? ['/catalog'] : [])
})

test('calendar offers one catalog retry, independent of community feeds', async () => {
  api.get.mockRejectedValueOnce(new Error('კატალოგი ვერ ჩაიტვირთა.'))
  visit('/calendar.html')
  expect(await screen.findByRole('alert')).toHaveTextContent('კატალოგი ვერ ჩაიტვირთა.')
  expect(screen.getAllByText(/კატალოგი ვერ ჩაიტვირთა/)).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'კატალოგის ხელახლა ჩატვირთვა' }))
  expect(await screen.findByText('ვაზის შემოწმება')).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(api.get).toHaveBeenCalledTimes(2)
  expect(feed).not.toHaveBeenCalled()
})

test('a forum retry refreshes only the failed feed', async () => {
  feed.mockRejectedValueOnce(new Error('კითხვები ვერ ჩაიტვირთა.'))
  visit('/forum.html')
  expect(await screen.findByRole('alert')).toHaveTextContent('კითხვები ვერ ჩაიტვირთა.')
  fireEvent.click(screen.getByRole('button', { name: 'ხელახლა ცდა' }))
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  expect(feed.mock.calls).toEqual([['questions'], ['questions']])
  expect(api.get).not.toHaveBeenCalled()
})

test('home catalog retry keeps the weather and forum independently available', async () => {
  api.get.mockRejectedValueOnce(new Error('კატალოგი ვერ ჩაიტვირთა.'))
  visit('/')
  expect(await screen.findByRole('alert')).toHaveTextContent('კატალოგი ვერ ჩაიტვირთა.')
  expect(screen.getByRole('button', { name: /თელავი/ })).toBeVisible()
  expect(screen.getByText('ყველა კითხვა')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'ხელახლა ცდა' }))
  expect(await screen.findByText('ვაზის შემოწმება')).toBeVisible()
  expect(feed.mock.calls).toEqual([['questions']])
})

test('profile loads questions for signed-in users without waiting for saved articles', async () => {
  sessionStorage.setItem('token', 'test')
  api.get.mockImplementation(async (path) =>
    path === '/me' ? { id: '1', name: 'მევენახე' } : new Promise(() => {}),
  )
  feed.mockResolvedValue([{ id: 'q', owner: '1', title: 'ჩემი შეკითხვა' }])
  visit('/profile.html')
  expect(await screen.findByText('ჩემი შეკითხვა')).toBeVisible()
  expect(feed.mock.calls).toEqual([['questions']])
})

test('a late failure from the previous page does not replace the new feed', async () => {
  const pending = Promise.withResolvers()
  feed.mockReturnValueOnce(pending.promise)
  visit('/market.html')
  await waitFor(() => expect(feed).toHaveBeenCalledWith('listings'))
  fireEvent.click(document.querySelector('a[href="/forum.html"]'))
  await waitFor(() => expect(feed).toHaveBeenCalledWith('questions'))
  await act(async () => pending.reject(new Error('გვიანი შეცდომა')))
  expect(screen.queryByText(/გვიანი შეცდომა/)).toBeNull()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('მევენახეთა ფორუმი')
})
