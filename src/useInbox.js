import { useEffect, useRef, useState } from 'react'
import { api } from './api'

export function useInbox(userId, before) {
  const [data, setData] = useState(null)
  const [popup, show] = useState(null)
  const [revision, setRevision] = useState(0)
  const newest = useRef(null)
  const reload = () => setRevision(n => n + 1)

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    const { signal } = controller
    let loading = false
    async function load() {
      if (loading || document.hidden) return
      loading = true
      try {
        const [latest, older] = await Promise.all([
          api.get('/notifications', { signal }),
          before && api.get('/notifications', { signal, params: { before } }),
        ])
        if (signal.aborted || !Array.isArray(latest?.items)) return
        const previous = newest.current
        const first = latest.items[0]?.id
        if (previous?.userId === userId && first && first > previous.id) {
          const fresh = latest.items.filter(n => !n.read && n.id > previous.id)
          const item = fresh.find(n => n.kind !== 'best') || fresh[0]
          if (item) show({ userId, item })
        }
        if (previous?.userId !== userId || first > previous.id)
          newest.current = { userId, id: first || '' }
        setData({ userId, before, latest, page: older || latest })
      } catch (e) {
        if (!signal.aborted) setData(old => ({
          ...(old?.userId === userId && old.before === before ? old : {}),
          userId, before, error: e.message,
        }))
      } finally {
        loading = false
      }
    }
    load()
    const timer = setInterval(load, 30000)
    document.addEventListener('visibilitychange', load)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [userId, before, revision])

  useEffect(() => {
    if (!popup) return
    const timer = setTimeout(() => show(null), 5500)
    return () => clearTimeout(timer)
  }, [popup])

  async function mark(item) {
    show(null)
    if (item?.read) return
    try {
      await api.patch(item ? '/notifications/' + item.id + '/read' : '/notifications/read')
      reload()
    } catch (e) {
      if (e.status === 404) reload()
      else setData(old => old?.userId === userId ? { ...old, error: e.message } : old)
    }
  }
  const current = data?.userId === userId ? data : null
  return {
    latest: current?.latest,
    page: current?.before === before ? current?.page : null,
    error: current?.error,
    popup: userId && popup?.userId === userId ? popup.item : null,
    dismiss: () => show(null),
    reload, mark, before,
  }
}
