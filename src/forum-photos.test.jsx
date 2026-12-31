// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import { Forum } from './Community'
import { Home } from './Pages'
import { ctx, img } from './context'
import { api } from './api'

vi.mock('./api', () => ({ api: { post: vi.fn(), put: vi.fn() } }))
vi.mock('./forecast', () => ({ forecast: () => new Promise(() => {}) }))

const first = {
  id: 'a', owner: 'a', user: 'მევენახე', title: 'რომელი ჯიში შევარჩიო?',
  region: 'კახეთი', category: 'ჯიშები', body: 'სოფელი წინანდალი',
  createdAt: '2026-10-01', likes: 0, replies: [],
}
const second = {
  ...first, id: 'b', region: 'იმერეთი', category: 'მოვლა', title: 'როდის გავასხლა ვაზი?',
  replies: [{ id: 'r', user: 'მევენახე', text: 'სად არის ვენახი?' }],
}
function mount(options = {}, element = <Forum />) {
  const user = { id: 'reader' }
  const value = {
    user, questions: [first, second], needUser: fn => fn(user),
    mutate: async fn => { await fn(); return true },
    ...options,
  }
  render(<MemoryRouter><ctx.Provider value={value}>{element}</ctx.Provider></MemoryRouter>)
}
afterEach(() => { cleanup(); vi.resetAllMocks() })

test('the forum keeps all topics, hides empty counts, and still opens answered threads', () => {
  mount()
  expect(screen.queryByText('უპასუხო')).toBeNull()
  expect(screen.queryByText('0 პასუხი')).toBeNull()
  expect(screen.getByText('1 პასუხი')).toHaveAttribute('href', '/thread.html?id=b')
  expect(screen.getByText(first.title).closest('a')).toHaveAttribute('href', '/thread.html?id=a')
  fireEvent.click(screen.getByRole('button', { name: 'ჯიშები' }))
  expect(screen.getByText(first.title)).toBeVisible()
  expect(screen.queryByText(second.title)).toBeNull()
})

test('inline replies keep the draft and filter, refocus on reopen and send exactly once', async () => {
  const pending = Promise.withResolvers()
  api.post.mockReturnValueOnce(pending.promise)
  mount()
  const search = screen.getByRole('searchbox')
  fireEvent.change(search, { target: { value: 'კახეთი' } })
  const trigger = screen.getByRole('button', { name: 'უპასუხე' })
  fireEvent.click(trigger)
  const input = screen.getByRole('textbox', { name: 'შენი პასუხი' })
  expect(input).toHaveFocus()
  expect(screen.getByRole('button', { name: 'პასუხის დამატება' })).toBeDisabled()
  fireEvent.change(input, { target: { value: '  საცდელი პასუხი  ' } })
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(trigger).toHaveFocus()
  fireEvent.click(trigger)
  expect(screen.getByLabelText('შენი პასუხი')).toHaveValue('  საცდელი პასუხი  ')
  const send = screen.getByRole('button', { name: 'პასუხის დამატება' })
  fireEvent.click(send)
  expect(send).toBeDisabled()
  expect(trigger).toBeDisabled()
  expect(api.post).toHaveBeenCalledExactlyOnceWith('/questions/a/replies', { text: 'საცდელი პასუხი' })
  pending.resolve({})
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
  expect(search).toHaveValue('კახეთი')
  fireEvent.click(trigger)
  expect(screen.getByLabelText('შენი პასუხი')).toHaveValue('')
})

test('failed send keeps the reply attached to the right question', async () => {
  mount({ mutate: async () => false })
  const post = within(screen.getAllByRole('article')[1])
  fireEvent.click(post.getByRole('button', { name: 'უპასუხე' }))
  const input = post.getByLabelText('შენი პასუხი')
  fireEvent.change(input, { target: { value: 'ტექსტი' } })
  const send = post.getByRole('button', { name: 'პასუხის დამატება' })
  fireEvent.click(send)
  await waitFor(() => expect(send).toBeEnabled())
  expect(input).toHaveValue('ტექსტი')
})

test('a guest can read replies and is prompted to sign in before posting', () => {
  const needUser = vi.fn()
  mount({ user: null, needUser, thread: 'b' })
  expect(screen.getByText('სად არის ვენახი?')).toBeVisible()
  expect(screen.queryByLabelText('პასუხის წაშლა')).toBeNull()
  fireEvent.change(screen.getByLabelText('შენი პასუხი'), { target: { value: 'ტესტი' } })
  fireEvent.click(screen.getByRole('button', { name: 'შესვლა და პასუხის დამატება' }))
  expect(needUser).toHaveBeenCalledOnce()
  expect(api.post).not.toHaveBeenCalled()
})

test('guests can read unranked replies but need to log in to like one', () => {
  const needUser = vi.fn()
  mount({ user: null, needUser, thread: 'b' })
  expect(screen.queryByText('საუკეთესო პასუხი')).toBeNull()
  const like = screen.getByRole('button', { name: 'პასუხის მოწონება' })
  expect(like).toHaveTextContent('0')
  fireEvent.click(like)
  expect(needUser).toHaveBeenCalledOnce()
  expect(api.put).not.toHaveBeenCalled()
})

test('only the first ranked reply has a badge, and an existing vote can be removed', async () => {
  const replies = [
    { ...second.replies[0], likes: 3, liked: true },
    { id: 's', text: 'სხვა პასუხი', user: 'თამარი', likes: 3, liked: false },
  ]
  mount({ questions: [{ ...second, replies }], thread: 'b' })
  const best = screen.getByText('საუკეთესო პასუხი').closest('article')
  expect(best).toHaveTextContent(second.replies[0].text)
  const like = within(best).getByRole('button', { name: 'პასუხის მოწონება', pressed: true })
  expect(like).toHaveTextContent('3')
  fireEvent.click(like)
  await waitFor(() => expect(like).toBeEnabled())
  expect(api.put).toHaveBeenCalledExactlyOnceWith('/questions/b/replies/r/like', { liked: false })
})

test('one pending vote prevents a second submission and leaves the draft in place', async () => {
  const pending = Promise.withResolvers()
  api.put.mockReturnValueOnce(pending.promise)
  mount({ thread: 'b' })
  const draft = screen.getByLabelText('შენი პასუხი')
  fireEvent.change(draft, { target: { value: 'ჩემი ტექსტი' } })
  const like = screen.getByRole('button', { name: 'პასუხის მოწონება', pressed: false })
  fireEvent.click(like)
  expect(like).toBeDisabled()
  fireEvent.click(like)
  expect(api.put).toHaveBeenCalledExactlyOnceWith('/questions/b/replies/r/like', { liked: true })
  pending.resolve({ likes: 1, liked: true })
  await waitFor(() => expect(like).toBeEnabled())
  expect(draft).toHaveValue('ჩემი ტექსტი')
})

test('an empty thread goes straight to the reply box', () => {
  mount({ thread: 'a' })
  expect(screen.queryByText(/პასუხები \(0\)|ჯერ არავის უპასუხია/)).toBeNull()
  expect(screen.getByLabelText('შენი პასუხი')).toBeVisible()
})

test('the opening slide uses the vineyard artwork for each screen size', () => {
  mount({ city: 0 }, <Home />)
  const hero = screen.getByRole('region', { name: 'მევენახის გზამკვლევი' })
  const sources = hero.querySelectorAll('picture source')
  expect(sources[0]).toHaveAttribute('media', '(max-width: 690px)')
  expect(sources[0]).toHaveAttribute('srcset', '/valley-mobile.webp')
  expect(sources[1]).toHaveAttribute('srcset', '/valley.webp')
  fireEvent.click(within(hero).getByRole('button', { name: 'შემდეგი სლაიდი' }))
  expect(hero.querySelector('picture source')).toBeNull()
  fireEvent.click(within(hero).getByRole('button', { name: 'წინა სლაიდი' }))
  expect(hero.querySelector('picture source')).toHaveAttribute('srcset', '/valley-mobile.webp')
})

test('the illustrated guide links to all four sections', () => {
  mount({ city: 0 }, <Home />)
  const guide = screen.getByRole('navigation', { name: 'გზამკვლევის განყოფილებები' })
  expect(within(guide).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([
    '/grapes.html', '/care.html', '/calendar.html', '/forum.html',
  ])
})

test('carousel files stay separate from the journal and catalog images', () => {
  mount({ city: 0 }, <Home />)
  const slides = document.querySelectorAll('.dots button')
  expect(slides.length).toBe(3)
  const originals = ['/hero.webp', '/summer.webp', '/purple.webp']
  slides.forEach((button, i) => {
    fireEvent.click(button)
    expect(document.querySelector('.heroimg')).toHaveAttribute('src', originals[i])
  })
  const artwork = [...originals, '/valley.webp', '/valley-mobile.webp']
  const journalPhotos = document.querySelectorAll('#explore img')
  expect(journalPhotos.length).toBeGreaterThan(0)
  for (const photo of journalPhotos) {
    expect(artwork).not.toContain(photo.getAttribute('src'))
  }
  expect(Object.values(img).filter(path => artwork.includes(path))).toEqual([])
  expect(screen.queryByText(/0 პასუხი/)).toBeNull()
})
