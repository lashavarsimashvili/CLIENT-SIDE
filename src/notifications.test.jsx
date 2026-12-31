// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { api } from './api'
import { useInbox } from './useInbox'

vi.mock('./api', () => ({ api: { get: vi.fn(), patch: vi.fn() } }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.resetAllMocks()
})

const older = { id: '01', actor: 'ნინო', read: false }
const newer = { id: '02', actor: 'გიორგი', read: false }

test('poll only while authenticated, show only new arrivals and stop on logout', async () => {
  vi.useFakeTimers()
  api.get.mockResolvedValueOnce({ items: [older], unread: 1 })
    .mockResolvedValue({ items: [newer, older], unread: 2 })
  const { result, rerender } = renderHook(user => useInbox(user, null))
  expect(api.get).not.toHaveBeenCalled()
  await act(async () => rerender('account'))
  expect(result.current.latest.unread).toBe(1)
  expect(result.current.popup).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(29999))
  expect(api.get).toHaveBeenCalledTimes(1)
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(result.current.popup).toEqual(newer)
  expect(result.current.latest.unread).toBe(2)
  await act(() => vi.advanceTimersByTimeAsync(30000))
  expect(result.current.popup).toBeNull()
  rerender(null)
  expect(result.current.latest).toBeUndefined()
  await act(() => vi.advanceTimersByTimeAsync(30000))
  expect(api.get).toHaveBeenCalledTimes(3)
})

test('a slow response cannot reveal another account’s inbox', async () => {
  const pending = Promise.withResolvers()
  api.get.mockReturnValueOnce(pending.promise).mockResolvedValue({ items: [], unread: 0 })
  const { result, rerender } = renderHook(user => useInbox(user, null), { initialProps: 'first' })
  await act(async () => rerender('second'))
  await act(async () => pending.resolve({ items: [older], unread: 1 }))
  expect(result.current.latest.items).toEqual([])
  expect(result.current.popup).toBeNull()
})
