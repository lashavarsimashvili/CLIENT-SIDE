import { useState } from 'react'
import { api } from './api'
import { useApp } from './context'
import { months } from './data'
import { LoadStatus } from './ui'
const groups = {
  grapes: 'ვაზის ჯიშები',
  articles: 'სტატიები',
  diseases: 'დაავადებები',
  tasks: 'კალენდარი',
}
const fields = {
  grapes: ['title', 'region', 'color', 'image', 'description'],
  articles: ['title', 'category', 'summary', 'image', 'description'],
  diseases: ['title', 'summary', 'source', 'image', 'description'],
  tasks: ['title', 'items'],
}
const labels = {
  title: 'სათაური',
  region: 'რეგიონი',
  color: 'ფერი',
  category: 'კატეგორია',
  description: 'აღწერა',
  summary: 'მოკლე აღწერა',
  items: 'სამუშაოები (თითო ხაზზე ერთი, 1–8)',
  source: 'წყაროს ბმული (https)',
}
const photos = {
  leaf: 'ფოთოლი',
  purple: 'მუქი ყურძენი',
  white: 'თეთრი ყურძენი',
  pink: 'ვარდისფერი ყურძენი',
  cut: 'გასხვლა',
  box: 'მოსავალი',
  people: 'მევენახეები',
  summer: 'ზაფხული',
  winter: 'ზამთარი',
  book: 'დღიური',
  hero: 'ვენახი',
}
export function GuideAdmin() {
  const { guide, loadGuide, notify, guideError, retryGuide } = useApp()
  const [kind, select] = useState('grapes'),
    [row, edit] = useState(null),
    [busy, pending] = useState(false),
    [error, warn] = useState('')
  const url = '/admin/catalog/' + kind
  function open(item) {
    warn('')
    edit(item)
  }
  async function update(action) {
    pending(true)
    warn('')
    try {
      await action()
      await loadGuide()
      open(null)
      notify('კატალოგი განახლდა')
    } catch (e) {
      warn(e.message)
    } finally {
      pending(false)
    }
  }
  function submit(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    if (kind === 'tasks') {
      body.month = row.month
      body.items = body.items
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    }
    update(() =>
      row._id ? api.put(url + '/' + row._id, body) : api.post(url, body),
    )
  }
  if (!guide) return <LoadStatus error={guideError} retry={retryGuide} />
  return (
    <section className="panel pad stack">
      <h2>გზამკვლევის მართვა</h2>
      <div className="tabs">
        {Object.entries(groups).map(([key, name]) => (
          <button
            key={key}
            disabled={busy}
              aria-pressed={kind === key}
            className={kind === key ? 'chosen' : ''}
            onClick={() => {
              select(key)
              open(null)
            }}
          >
            {name} ({guide[key].length})
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
      {row ? (
        <form className="stack" onSubmit={submit}>
          <h3>
            {row.month ? months[row.month - 1] : row.title || 'ახალი ჩანაწერი'}
          </h3>
          {fields[kind].map((k) => (
            <label key={k}>
              {k === 'image' ? 'ფოტო' : labels[k]}
              {k === 'image' ? (
                <select name={k} defaultValue={row.image || 'leaf'}>
                  {Object.entries(photos).map(([id, name]) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : k === 'description' || k === 'items' ? (
                <textarea
                  required
                  name={k}
                  maxLength={6000}
                  defaultValue={k === 'items' ? row.items.join('\n') : row[k]}
                />
              ) : (
                <input
                  required
                  name={k}
                  defaultValue={row[k]}
                  type={k === 'source' ? 'url' : 'text'}
                  maxLength={
                    {
                      title: kind === 'grapes' ? 60 : 100,
                      region: 60,
                      color: 35,
                      category: 45,
                      summary: 240,
                      source: 500,
                    }[k]
                  }
                />
              )}
            </label>
          ))}
          <div className="row">
            <button className="btn" disabled={busy}>
              {busy ? 'ინახება…' : 'შენახვა'}
            </button>
            <button type="button" disabled={busy} onClick={() => open(null)}>
              გაუქმება
            </button>
          </div>
        </form>
      ) : (
        <>
          {kind !== 'tasks' && (
            <div>
              <button className="btn" onClick={() => open({})} disabled={busy}>
                დამატება
              </button>
            </div>
          )}
          {guide[kind].map((d) => (
            <div className="spread" key={d._id ?? d.month ?? d.title}>
              <b>
                {d.month ? months[d.month - 1] + ' · ' : ''}
                {d.title}
              </b>
              <div className="row">
                <button
                  className="btn soft"
                  disabled={busy}
                  onClick={() => open(d)}
                >
                  შეცვლა
                </button>
                {kind !== 'tasks' && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm('წავშალო ჩანაწერი „' + d.title + '“?'))
                        update(() => api.delete(url + '/' + d._id))
                    }}
                  >
                    წაშლა
                  </button>
                )}
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
