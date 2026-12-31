// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import '@testing-library/jest-dom/vitest'
import App from './App'
import { api } from './api'
import { legacyTarget } from './seo'

vi.mock('./forecast', () => ({ forecast: async () => null }))
vi.mock('./api', () => ({
  api: { get: vi.fn(async () => ({
    grapes: [{ title: 'საფერავი', color: 'წითელი', region: 'კახეთი', image: 'purple', description: 'ჯიში' }],
    articles: [],
    diseases: [{ title: 'ჭრაქი', summary: 'ნიშნები', description: 'აღწერა', image: 'leaf' }],
    tasks: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, title: 'საქმეები', items: ['ვაზი'] })),
  })) },
  feed: async (path) => [path === 'questions'
    ? { id: 'fixture', title: 'ტესტის კითხვა', user: 'Example User', body: 'კითხვის ტექსტი', replies: [] }
    : { id: 'item', title: 'ტესტის ყურძენი', user: 'Example User', category: 'ყურძენი',
      region: 'კახეთი', body: 'აღწერა', contact: 'example@example.invalid' }],
}))
window.scrollTo = vi.fn()
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }

function openPage(path) {
  window.history.replaceState(null, '', path)
  render(<BrowserRouter><App /></BrowserRouter>)
}
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  document.head.querySelectorAll('[data-seo],title').forEach((node) => node.remove())
})
const publicPaths = {
  home: '/', grapes: '/grapes.html', care: '/care.html', calendar: '/calendar.html',
  about: '/about.html', forum: '/forum.html', market: '/market.html',
}
const privatePaths = {
  notifications: '/notifications.html',
  admin: '/admin.html', profile: '/profile.html', vine: '/vine.html', 'forum/fixture': '/thread.html?id=fixture',
}
const canonical = () => document.querySelector('link[rel="canonical"]')?.href
const robots = () => document.querySelector('meta[name="robots"]')?.content
const origin = 'https://mevenakhis-gzamkvlevi.onrender.com'

for (const [name, path] of Object.entries({ ...publicPaths, ...privatePaths })) {
  test('old bookmark and direct load agree for ' + name, async () => {
    for (const url of ['/#/' + name, path]) {
      openPage(url)
      await waitFor(() => expect(window.location.pathname + window.location.search + window.location.hash).toBe(path))
      if (name in publicPaths) {
        expect(await screen.findByRole('heading', { level: 1 })).toBeVisible()
        expect(document.querySelectorAll('h1')).toHaveLength(1)
        expect(canonical()).toBe(origin + path)
        expect(robots()).toMatch(/^index, follow/)
        expect(document.head.innerHTML).not.toMatch(/Example User|example.invalid|ტესტის კითხვა/)
        if (name === 'care' || name === 'grapes') {
          expect(await screen.findByRole('heading', { level: 2 })).toBeVisible()
        }
      } else {
        expect(robots()).toContain('noindex')
        expect(canonical()).toBeUndefined()
        expect(document.head.querySelector('script[type="application/ld+json"]')).toBeNull()
        if (name === 'profile' || name === 'admin' || name === 'notifications') {
          expect(await within(document.querySelector('main')).findByText('შესვლა')).toBeVisible()
          expect(api.get).not.toHaveBeenCalledWith('/admin/users')
        }
        if (name === 'forum/fixture') expect(await screen.findByLabelText('შენი პასუხი')).toBeVisible()
      }
      cleanup()
    }
  })
}

test('links, back navigation and threads update the actual URL and remove stale tags', async () => {
  openPage('/')
  const forum = await screen.findByText('ყველა კითხვა')
  expect(forum).toHaveAttribute('href', '/forum.html')
  expect(document.querySelector('a[href^="#/"]')).toBeNull()
  fireEvent.click(forum)
  const question = await screen.findByRole('heading', { name: 'ტესტის კითხვა' })
  expect(question.closest('a')).toHaveAttribute('href', '/thread.html?id=fixture')
  expect(canonical()).toBe(origin + '/forum.html')
  fireEvent.click(question)
  expect(await screen.findByLabelText('შენი პასუხი')).toBeVisible()
  expect(robots()).toContain('noindex')
  expect(canonical()).toBeUndefined()
  expect(document.querySelector('[property="og:title"]')).toBeNull()
  window.history.back()
  await waitFor(() => expect(canonical()).toBe(origin + '/forum.html'))
  expect(document.querySelectorAll('meta[name="robots"]')).toHaveLength(1)
  expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1)
})

test('market details remain interactive and contacts stay out of metadata', async () => {
  openPage('/market.html')
  const product = await screen.findByText('ტესტის ყურძენი')
  expect(product.closest('[data-nosnippet]')).not.toBeNull()
  expect(screen.queryByText('example@example.invalid')).toBeNull()
  fireEvent.click(product)
  expect(await screen.findByText('example@example.invalid')).toBeVisible()
  expect(document.head.innerHTML).not.toContain('example@example.invalid')
})

test('unknown paths do not become the home page and hashes cannot redirect off-site', async () => {
  expect(legacyTarget('#//example.invalid')).toBeUndefined()
  expect(legacyTarget('#/forum/../../admin')).toBeUndefined()
  openPage('/missing.html')
  expect(await screen.findByText('გვერდი ვერ მოიძებნა.')).toBeVisible()
  expect(robots()).toContain('noindex')
  expect(canonical()).toBeUndefined()
})
