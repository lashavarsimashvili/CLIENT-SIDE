// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { Dialog } from './Dialogs'
import { ctx } from './context'
import { api, fileData } from './api'

vi.mock('./api', () => ({ api: { get: vi.fn(), post: vi.fn() }, fileData: vi.fn() }))
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

function openDialog(type, options = {}) {
  const value = {
    dialog: { type },
    grapes: [],
    messages: [],
    modal: vi.fn(),
    needUser: vi.fn(),
    ...options,
  }
  render(<ctx.Provider value={value}><Dialog /></ctx.Provider>)
  return value
}

test('password visibility is reversible and never submits the login form', () => {
  openDialog('login')
  expect(screen.getByRole('dialog', { name: 'შესვლა' })).toBeVisible()
  const password = screen.getByLabelText('პაროლი')
  fireEvent.click(screen.getByRole('button', { name: 'პაროლის ჩვენება' }))
  expect(password).toHaveAttribute('type', 'text')
  fireEvent.click(screen.getByRole('button', { name: 'პაროლის დამალვა' }))
  expect(password).toHaveAttribute('type', 'password')
  expect(api.post).not.toHaveBeenCalled()
})

test('photo selection starts only after the guest login callback', () => {
  const { needUser, modal } = openDialog('chat')
  fireEvent.click(screen.getByRole('button', { name: 'ფოთლის შემოწმება' }))
  expect(modal).not.toHaveBeenCalled()
  expect(needUser).toHaveBeenCalledOnce()
  needUser.mock.calls[0][0]()
  expect(modal).toHaveBeenCalledWith({ type: 'photo' })
  expect(api.get).not.toHaveBeenCalled()
})

test('an exhausted photo allowance leaves text chat available', async () => {
  api.get.mockResolvedValueOnce({ remaining: 7, photosRemaining: 0 })
  openDialog('chat', { user: { id: 'one' } })
  await screen.findByText(/7 ტექსტური კითხვა/)
  expect(screen.getByLabelText('შეკითხვა')).toBeEnabled()
  expect(screen.getByRole('button', { name: 'ფოთლის შემოწმება' })).toBeDisabled()
})

test('daily usage is refreshed after sending the last question', async () => {
  api.get.mockResolvedValueOnce({ remaining: 1, photosRemaining: 1 })
  api.post.mockResolvedValueOnce({ text: 'პასუხი', usage: { remaining: 0, photosRemaining: 0 } })
  openDialog('chat', { user: { id: 'one' }, setMessages: vi.fn() })
  await screen.findByText(/დაგრჩა 1 კითხვა/)
  fireEvent.change(screen.getByLabelText('შეკითხვა'), { target: { value: 'ტესტი' } })
  fireEvent.click(screen.getByLabelText('გაგზავნა'))
  await screen.findByText(/დღიური ლიმიტი ამოწურე/)
  expect(screen.getByLabelText('შეკითხვა')).toBeDisabled()
  expect(screen.getByRole('button', { name: 'ამ თვის სამუშაოები' })).toBeDisabled()
  expect(api.post).toHaveBeenCalledOnce()
})

test('the site limit also applies to the photo dialog opened directly', async () => {
  api.get.mockResolvedValueOnce({ remaining: 0, photosRemaining: 0, siteFull: true })
  openDialog('photo', { user: { id: 'one' } })
  await screen.findByText(/საიტის დღიური ლიმიტი/)
  expect(screen.getByLabelText('ფოტოს არჩევა')).toBeDisabled()
  expect(screen.getByRole('button', { name: 'ფოტოს ანალიზი' })).toBeDisabled()
})

test('a pending replacement cannot submit the previous photo', async () => {
  let finish
  fileData.mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
  openDialog('question', { dialog: { type: 'question', t: { photo: '/old.webp' } } })
  const file = new File(['sample'], 'leaf.png', { type: 'image/png' })
  fireEvent.change(screen.getByLabelText('ფოტოს შეცვლა'), { target: { files: [file] } })
  const save = screen.getByRole('button', { name: 'შენახვა' })
  expect(save).toBeDisabled()
  finish('/new.webp')
  await screen.findByText(/JPG, PNG, WebP/)
  expect(screen.getByAltText('არჩეული ფოტო')).toHaveAttribute('src', '/new.webp')
  expect(save).toBeEnabled()
})

test('an invalid replacement cannot send the previous image for analysis', async () => {
  fileData.mockResolvedValueOnce('/first.webp')
  openDialog('photo', { user: { name: 'საცდელი' } })
  const file = new File(['sample'], 'leaf.png', { type: 'image/png' })
  fireEvent.change(screen.getByLabelText('ფოტოს არჩევა'), { target: { files: [file] } })
  const replace = await screen.findByLabelText('ფოტოს შეცვლა')
  const invalid = new File(['sample'], 'note.txt', { type: 'text/plain' })
  fireEvent.change(replace, { target: { files: [invalid] } })
  expect(screen.getByRole('status')).toHaveTextContent('აირჩიე JPG')
  expect(screen.getByRole('button', { name: 'ფოტოს ანალიზი' })).toBeDisabled()
  expect(screen.queryByAltText('არჩეული ფოტო')).toBeNull()
  expect(api.post).not.toHaveBeenCalled()
})
