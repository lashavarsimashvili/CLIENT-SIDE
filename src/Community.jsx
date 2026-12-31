import { GuideAdmin } from './GuideAdmin'
import { icon } from './icon'
import { useState, useEffect, useRef, useId } from 'react'
import { Heart, MessageCircle, Trash2, Pencil, ArrowLeft, Reply, Award } from 'lucide-react'
import { api } from './api'
import { useApp } from './context'
import { Avatar, Empty, Filters, NoMatches, SiteLink } from './ui'
import { matchesSearch } from './search'

function QuestionBody({ item }) {
  return (
    <>
      <h2 className="cardTitle">{item.title}</h2>
      <p>{item.body}</p>
    </>
  )
}

function ReplyBox({ question, inline = false }) {
  const { needUser, mutate, user } = useApp()
  const [open, setOpen] = useState(!inline)
  const [answer, reply] = useState('')
  const [sending, setSending] = useState(false)
  const trigger = useRef(null)
  const input = useRef(null)
  const id = useId()
  useEffect(() => {
    if (inline && open) input.current?.focus()
  }, [inline, open])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  function send(e) {
    e.preventDefault()
    const text = answer.trim()
    if (sending || !text) return
    needUser(async () => {
      setSending(true)
      try {
        const posted = await mutate(
          () => api.post('/questions/' + question.id + '/replies', { text }),
          'პასუხი დაემატა',
        )
        if (posted) {
          reply('')
          if (inline) close()
        }
      } finally {
        setSending(false)
      }
    })
  }
  return (
    <>
      {inline && (
        <button
          ref={trigger}
          type="button"
          className="end accent replyTrigger"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          disabled={sending}
          onClick={() => open ? close() : setOpen(true)}
        >
          <Reply size={18} />
          {open ? 'დაკეცვა' : 'უპასუხე'}
        </button>
      )}
      {open && (
        <form id={id} className="replyBox" aria-busy={sending} onSubmit={send}>
          <label htmlFor={id + '-text'}>შენი პასუხი</label>
          <textarea
            id={id + '-text'}
            ref={input}
            readOnly={sending}
            required
            maxLength={1600}
            placeholder="დაწერე პასუხი…"
            value={answer}
            onChange={(e) => reply(e.target.value)}
            onKeyDown={(e) => {
              if (inline && e.key === 'Escape' && !sending) close()
            }}
          />
          <div className="spread">
            <small>{answer.length} / 1600</small>
            <button className="btn" disabled={sending || !answer.trim()}>
              {sending ? 'იგზავნება…' : user ? 'პასუხის დამატება' : 'შესვლა და პასუხის დამატება'}
            </button>
          </div>
        </form>
      )}
    </>
  )
}

function ForumReply({ questionId, reply, best }) {
  const { needUser, user, mutate, modal } = useApp()
  const [saving, setSaving] = useState(false)
  const path = '/questions/' + questionId + '/replies/' + reply.id
  const liked = !!user && !!reply.liked
  const canDelete = user && (reply.owner === user.id || user.role === 'admin')
  function vote() {
    if (saving) return
    needUser(async () => {
      setSaving(true)
      try {
        await mutate(() => api.put(path + '/like', { liked: !liked }))
      } finally {
        setSaving(false)
      }
    })
  }
  return (
    <article className={'row reply' + (best ? ' bestReply' : '')}>
      <Avatar text={reply.user} />
      <div>
        <div className="row replyAuthor">
          <b>{reply.user}</b>
          {best && (
            <span className="bestLabel">
              <Award size={17} aria-hidden="true" />
              საუკეთესო პასუხი
            </span>
          )}
        </div>
        <p>{reply.text}</p>
        <div className="row replyActions">
          <button
            type="button"
            className="replyLike"
            aria-label="პასუხის მოწონება"
            aria-pressed={liked}
            aria-describedby={'votes-' + reply.id}
            title={liked ? 'მოწონების გაუქმება' : 'პასუხის მოწონება'}
            disabled={saving}
            onClick={vote}
          >
            <Heart size={18} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
            <span id={'votes-' + reply.id}>{reply.likes ?? 0}</span>
          </button>
          {canDelete && icon(Trash2, 'პასუხის წაშლა', () => modal({
            type: 'delete', url: path, t: { title: reply.text },
          }), 'end')}
        </div>
      </div>
    </article>
  )
}

export function Forum() {
  const { questions, thread, needUser, mutate } = useApp()
  const [tab, set] = useState('ყველა'),
    [query, search] = useState('')
  const q = questions.find((t) => t.id === thread)
  const hits = questions.filter(
    (t) =>
      (tab === 'ყველა' || t.category === tab) &&
      matchesSearch(query, t.title, t.body, t.region, t.category),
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
      {thread ? (
        <QuestionBody item={t} />
      ) : (
        <SiteLink page={'forum/' + t.id}>
          <QuestionBody item={t} />
        </SiteLink>
      )}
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
        {!thread && t.replies.length > 0 && (
          <SiteLink page={'forum/' + t.id}>
            <MessageCircle size={18} />
            {t.replies.length} პასუხი
          </SiteLink>
        )}
        {!thread && <ReplyBox question={t} inline />}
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
        <SiteLink page="forum" className="accent row">
          <ArrowLeft size={18} /> ყველა კითხვა
        </SiteLink>
        {card(q)}
        {q.replies.length > 0 && (
          <h2 className="cardTitle">პასუხები ({q.replies.length})</h2>
        )}
        {q.replies.map((reply, index) => (
          <ForumReply
            key={reply.id}
            questionId={q.id}
            reply={reply}
            best={index === 0 && reply.likes > 0}
          />
        ))}
        <ReplyBox question={q} />
      </div>
    )
  return (
    <>
      <Filters
        list={['ყველა', 'მოვლა', 'რთველი', 'ჯიშები', 'სხვა']}
        value={tab}
        change={set}
        text={query}
        update={search}
        hint="კითხვა ან რეგიონი"
        count={hits.length}
      />
      <div className="stack narrow" data-nosnippet="">
        {hits.length ? (
          hits.map(card)
        ) : questions.length ? (
          <NoMatches change={set} update={search} />
        ) : (
          <Empty>ჯერ არავის დაუსვამს კითხვა. დასვი პირველი კითხვა.</Empty>
        )}
      </div>
    </>
  )
}
function Actions({ item, path }) {
  const { user, modal } = useApp()
  if (!user || (user.id !== item.owner && user.role !== 'admin')) return null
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
      matchesSearch(query, t.title, t.region, t.body, t.category),
  )
  return (
    <>
      <Filters
        list={['ყველა', 'ყურძენი', 'ღვინო']}
        value={tab}
        change={set}
        text={query}
        update={search}
        hint="პროდუქტი ან რეგიონი"
        count={list.length}
      />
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
      ) : goods.length ? (
        <NoMatches change={set} update={search} />
      ) : (
        <Empty>ჯერ არ არის განცხადებები. განათავსე შენი პროდუქტი.</Empty>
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
