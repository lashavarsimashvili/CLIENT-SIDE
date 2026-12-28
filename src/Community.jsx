import { GuideAdmin } from './GuideAdmin'
import { icon } from './icon'
import { useState, useEffect } from 'react'
import { Heart, MessageCircle, Trash2, Pencil } from 'lucide-react'
import { api } from './api'
import { useApp } from './context'
import { Avatar, Empty, Find, Tabs, SiteLink } from './ui'
export function Forum() {
  const { questions, thread, modal, needUser, user, mutate } = useApp()
  const [tab, set] = useState('ყველა'),
    [query, search] = useState(''),
    [answer, reply] = useState('')
  const q = questions.find((t) => t.id === thread)
  const hits = questions.filter(
    (t) =>
      (tab === 'ყველა' ||
        (tab === 'უპასუხო' ? !t.replies.length : t.category === tab)) &&
      (t.title + t.body).toLowerCase().includes(query.trim().toLowerCase()),
  )
  const card = (t) => (
    <article className="panel pad post" key={t.id}>
      <div className="row">
        <Avatar text={t.user} />
        <div>
          <b>{t.user}</b>
          <small>
            {t.region} · {t.category} ·{' '}
            {new Date(t.createdAt).toLocaleDateString('ka-GE')}
          </small>
        </div>
        <Actions item={t} path="questions" />
      </div>
      <SiteLink page={'forum/' + t.id}>
        <h2 className="cardTitle">{t.title}</h2>
        <p>{t.body}</p>
      </SiteLink>
      {t.photo && (
        <img
          loading="lazy"
          className="attachment"
          src={t.photo}
          alt="კითხვის ფოტო"
        />
      )}
      <div className="row feedback">
        <button
          onClick={() =>
            needUser(() =>
              mutate(() => api.put('/questions/' + t.id + '/like')),
            )
          }
          aria-label="მოწონება"
        >
          <Heart size={18} />
          {t.likes}
        </button>
        <SiteLink page={'forum/' + t.id}>
          <MessageCircle size={18} />
          {t.replies.length} პასუხი
        </SiteLink>
        {!thread && (
          <SiteLink className="end accent" page={'forum/' + t.id}>
            უპასუხე
          </SiteLink>
        )}
      </div>
    </article>
  )
  if (thread && !q)
    return (
      <Empty>
        <SiteLink page="forum">კითხვა ვერ მოიძებნა. დაბრუნდი ფორუმზე.</SiteLink>
      </Empty>
    )
  if (q)
    return (
      <div className="narrow stack">
        <SiteLink page="forum" className="accent">
          ყველა კითხვა
        </SiteLink>
        {card(q)}
        <h2 className="cardTitle">პასუხები ({q.replies.length})</h2>
        {q.replies.map((r) => (
          <div key={r.id} className="row reply">
            <Avatar text={r.user} />
            <div>
              <b>{r.user}</b>
              <p>{r.text}</p>
            </div>
            {(r.owner === user?.id || user?.role === 'admin') &&
              icon(
                Trash2,
                'პასუხის წაშლა',
                () =>
                  modal({
                    type: 'delete',
                    url: '/questions/' + q.id + '/replies/' + r.id,
                    t: { title: r.text },
                  }),
                'end',
              )}
          </div>
        ))}
        {!q.replies.length && (
          <p>ჯერ არავის უპასუხია. გაუზიარე შენი გამოცდილება.</p>
        )}
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            needUser(async () => {
              if (
                await mutate(
                  () =>
                    api.post('/questions/' + q.id + '/replies', {
                      text: answer,
                    }),
                  'პასუხი დაემატა',
                )
              )
                reply('')
            })
          }}
        >
          <textarea
            required
            maxLength={1600}
            placeholder="დაწერე პასუხი…"
            value={answer}
            onChange={(e) => reply(e.target.value)}
          />
          <div>
            <button className="btn" disabled={!answer.trim()}>
              პასუხის დამატება
            </button>
          </div>
        </form>
      </div>
    )
  return (
    <>
      <div className="toolbar">
        <Tabs
          list={['ყველა', 'მოვლა', 'რთველი', 'ჯიშები', 'უპასუხო', 'სხვა']}
          value={tab}
          change={set}
        />
        <Find text={query} update={search} hint="მოძებნე კითხვა" />
      </div>
      <div className="stack narrow" data-nosnippet="">
        {hits.length ? (
          hits.map(card)
        ) : (
          <Empty>
            {!questions.length
              ? 'ჯერ არავის დაუსვამს კითხვა. დასვი პირველი კითხვა.'
              : null}
          </Empty>
        )}
      </div>
    </>
  )
}
function Actions({ item, path }) {
  const { user, modal } = useApp()
  if (user?.id !== item.owner && user?.role !== 'admin') return null
  return (
    <div className="row end">
      {icon(Pencil, 'რედაქტირება', () =>
        modal({ type: path === 'questions' ? 'question' : 'listing', t: item }),
      )}
      {icon(Trash2, 'წაშლა', () =>
        modal({
          type: 'delete',
          url: '/' + path + '/' + item.id,
          t: item,
          redirect: path === 'questions' ? 'forum' : 'market',
        }),
      )}
    </div>
  )
}
export function Market() {
  const { goods, modal } = useApp()
  const [tab, set] = useState('ყველა'),
    [query, search] = useState('')
  const list = goods.filter(
    (t) =>
      (tab === 'ყველა' || tab === t.category) &&
      (t.title + t.region + t.body)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  return (
    <>
      <div className="toolbar">
        <Tabs list={['ყველა', 'ყურძენი', 'ღვინო']} value={tab} change={set} />
        <Find text={query} update={search} hint="პროდუქტი ან რეგიონი" />
      </div>
      {list.length ? (
        <div className="grid" data-nosnippet="">
          {list.map((t) => (
            <div className="card panel" key={t.id}>
              <button onClick={() => modal({ type: 'product', t })}>
                <img
                  loading="lazy"
                  src={
                    t.photo ||
                    (t.category === 'ღვინო' ? '/redwine.webp' : '/box.webp')
                  }
                  alt=""
                />
                <div className="pad">
                  <small>
                    {t.region} · {t.category}
                  </small>
                  <h2 className="cardTitle">{t.title}</h2>
                  <b className="accent">
                    {t.price} ₾ / {t.category === 'ღვინო' ? 'ბოთლი' : 'კგ'}
                  </b>
                  <p>{t.user} · კონტაქტის ნახვა</p>
                </div>
              </button>
              <Actions item={t} path="listings" />
            </div>
          ))}
        </div>
      ) : (
        <Empty>
          {!goods.length
            ? 'ჯერ არ არის განცხადებები. განათავსე შენი პროდუქტი.'
            : null}
        </Empty>
      )}
    </>
  )
}
export function Admin() {
  const [users, set] = useState(null),
    [err, warn] = useState('')
  useEffect(() => {
    api
      .get('/admin/users')
      .then(set)
      .catch((e) => warn(e.message))
  }, [])
  async function change(u) {
    if (!confirm(u.blocked ? 'აღდგეს წვდომა?' : 'დაიბლოკოს მომხმარებელი?'))
      return
    try {
      await api.patch('/admin/users/' + u._id, { blocked: !u.blocked })
      set(users.map((v) => (v === u ? { ...u, blocked: !u.blocked } : v)))
      warn('')
    } catch (e) {
      warn(e.message)
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <SiteLink className="btn" page="forum">
          ფორუმის მართვა
        </SiteLink>
        <SiteLink className="btn" page="market">
          განცხადებების მართვა
        </SiteLink>
      </div>
      <GuideAdmin />
      <h2>ანგარიშები</h2>
      {err && <p role="alert">{err}</p>}
      {!users && !err
        ? 'იტვირთება…'
        : users?.map((u) => (
            <div key={u._id} className="spread panel pad">
              <div>
                <b>{u.name}</b>
                <small>{u.email}</small>
              </div>
              {u.role === 'admin' ? (
                'ადმინისტრატორი'
              ) : (
                <button className="btn soft" onClick={() => change(u)}>
                  {u.blocked ? 'განბლოკვა' : 'დაბლოკვა'}
                </button>
              )}
            </div>
          ))}
    </div>
  )
}
