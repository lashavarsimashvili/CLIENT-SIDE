import { icon } from './icon'
import { useState, useEffect, useRef } from 'react'

import {
  X,
  CalendarDays,
  Bookmark,
  Camera,
  Send,
  Sparkles,
  ImagePlus,
  Eye,
  EyeOff,
} from 'lucide-react'
import { months, regions } from './data.js'

import { Weather } from './Weather'

import { Avatar, Select, SiteLink } from './ui'
import { useApp, current, img } from './context'
import { api, fileData } from './api'

function PhotoInput({ photo, set, required = false, busy, reading, setReading }) {
  const [error, warn] = useState('')
  return (
    <label className="upload">
      {photo ? <img src={photo} alt="არჩეული ფოტო" /> : <ImagePlus />}
      {photo ? 'ფოტოს შეცვლა' : 'ფოტოს არჩევა'}
      <input
        type="file"
        disabled={busy || reading}
        aria-label={photo ? 'ფოტოს შეცვლა' : 'ფოტოს არჩევა'}
        aria-describedby="photo-help"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files[0]
          if (!f) return
          e.target.value = ''
          if (required) set('')
          if (
            f.size > 3145728 ||
            !['image/png', 'image/jpeg', 'image/webp'].includes(f.type)
          ) {
            warn('აირჩიე JPG, PNG ან WebP, მაქსიმუმ 3 მბ.')
            return
          }
          warn('')
          setReading(true)
          fileData(f)
            .then(set)
            .catch((e) => warn(e.message))
            .finally(() => setReading(false))
        }}
      />
      <small id="photo-help" role="status" className={error ? 'err' : ''}>
        {error
          ? error + (photo ? ' წინა ფოტო დარჩა არჩეული.' : '')
          : reading
            ? 'ფოტო იტვირთება…'
            : (required ? '' : 'არასავალდებულო · ') + 'JPG, PNG, WebP · 3 მბ-მდე'}
      </small>
    </label>
  )
}
function Login({ register }) {
  const { modal, dialog, notify, setUser, setCity } = useApp(),
    [shown, see] = useState(false),
    [err, warn] = useState(''),
    [busy, pending] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (register && !f.name.trim()) return warn('მიუთითე სახელი.')
    if (
      f.password.length < 8 ||
      new TextEncoder().encode(f.password).length > 72
    )
      return warn(
        'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს და მაქსიმუმ 72 ბაიტს.',
      )
    warn('')
    pending(true)
    try {
      const { user, token } = await api.post(
        register ? '/register' : '/login',
        f,
      )
      sessionStorage.setItem('token', token)
      setUser(user)
      if (user.vine) setCity(regions.indexOf(user.vine.region))
      modal(null)
      notify('მოგესალმებით, ' + user.name)
      if (dialog.next) dialog.next(user)
    } catch (error) {
      warn(error.message)
    } finally {
      pending(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit} aria-busy={busy}>
      {register && (
        <label>
          სახელი და გვარი
          <input name="name" required maxLength={42} autoComplete="name" />
        </label>
      )}
      <label>
        ელფოსტა
        <input type="email" name="email" required autoComplete="email" />
      </label>
      <div className="passwordField">
        <label htmlFor="account-password">პაროლი</label>
        <div className="pwd">
          <input
            id="account-password"
            type={shown ? 'text' : 'password'}
            required
            autoComplete={register ? 'new-password' : 'current-password'}
            name="password"
            placeholder="მინიმუმ 8 სიმბოლო"
          />
          {icon(
            shown ? EyeOff : Eye,
            shown ? 'პაროლის დამალვა' : 'პაროლის ჩვენება',
            () => see(!shown),
          )}
        </div>
      </div>
      {err && (
        <div className="err" role="alert">
          {err}
        </div>
      )}
      <button disabled={busy} className="btn">
        {busy ? 'იტვირთება…' : register ? 'რეგისტრაცია' : 'შესვლა'}
      </button>
      <button
        type="button"
        className="accent"
        disabled={busy}
        onClick={() =>
          modal({ ...dialog, type: register ? 'login' : 'register' })
        }
      >
        {register
          ? 'უკვე გაქვს ანგარიში? შედი'
          : 'არ გაქვს ანგარიში? დარეგისტრირდი'}
      </button>
    </form>
  )
}
function Editor({ type, t }) {
  const { grapes } = useApp()
  const { modal, vine, saveProfile, notify, setCity, go, refresh } = useApp()
  const plot = type === 'plot',
    question = type === 'question',
    [photo, set] = useState(t?.photo || ''),
    [reading, setReading] = useState(false),
    [region, choose] = useState(t?.region || vine?.region || regions[0]),
    [variety, select] = useState(vine?.variety || grapes[0]?.[0] || ''),
    [cat, setCat] = useState(t?.category || (question ? 'მოვლა' : 'ყურძენი')),
    [err, warn] = useState(''),
    [busy, pending] = useState(false)
  async function send(e) {
    e.preventDefault()
    if (busy || reading) return
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (!f.title.trim() || (!plot && !f.body.trim()))
      return warn('შეავსე ყველა აუცილებელი ველი.')
    warn('')
    pending(true)
    try {
      if (plot) {
        await saveProfile({
          vine: {
            name: f.title.trim(),
            region,
            variety,
            area: Number(f.amount),
          },
        })
        setCity(regions.indexOf(region))
        notify('ვენახი შენახულია')
      } else {
        const path = question ? '/questions' : '/listings'
        const data = {
          title: f.title,
          body: f.body,
          region,
          category: cat,
          photo: photo.startsWith('data:') ? photo : photo ? undefined : null,
          ...(question ? {} : { price: Number(f.amount), contact: f.contact }),
        }
        if (t) await api.put(path + '/' + t.id, data)
        else await api.post(path, data)
        refresh()
        go(question ? 'forum' : 'market')
        notify(t ? 'ცვლილებები შენახულია' : 'გამოქვეყნდა')
      }
      modal(null)
    } catch (error) {
      warn(error.message)
    } finally {
      pending(false)
    }
  }
  return (
    <form className="stack" onSubmit={send} aria-busy={busy}>
      <label>
        {plot ? 'ვენახის სახელი' : question ? 'შეკითხვა' : 'პროდუქტის სახელი'}
        <input
          required
          maxLength={plot ? 80 : 105}
          defaultValue={plot ? vine?.name : t?.title}
          name="title"
        />
      </label>
      {plot ? (
        <Select
          label="ვაზის ჯიში"
          value={variety}
          change={select}
          options={grapes.map((g) => g[0])}
        />
      ) : (
        <Select
          label="კატეგორია"
          value={cat}
          change={setCat}
          options={
            question
              ? ['მოვლა', 'რთველი', 'ჯიშები', 'სხვა']
              : ['ყურძენი', 'ღვინო']
          }
        />
      )}
      <Select
        label="რეგიონი"
        options={regions}
        value={region}
        change={choose}
      />
      {!question && (
        <label>
          {plot
            ? 'ფართობი (ჰა)'
            : 'ფასი (₾ / ' + (cat === 'ღვინო' ? 'ბოთლი' : 'კგ') + ')'}
          <input
            required
            name="amount"
            min="0.01"
            step="0.01"
            type="number"
            inputMode="decimal"
            defaultValue={plot ? vine?.area : t?.price}
          />
        </label>
      )}
      {!question && !plot && (
        <label>
          ტელეფონი ან ელფოსტა
          <input
            required
            name="contact"
            maxLength={120}
            defaultValue={t?.contact}
          />
          <small>საკონტაქტო ინფორმაცია საჯაროდ გამოჩნდება.</small>
        </label>
      )}
      {!plot && (
        <>
          <label>
            აღწერა
            <textarea
              name="body"
              required
              maxLength="1600"
              defaultValue={t?.body}
            />
          </label>
          <PhotoInput
            photo={photo}
            set={set}
            busy={busy}
            reading={reading}
            setReading={setReading}
          />
          {photo && (
            <button type="button" disabled={busy || reading} onClick={() => set('')}>
              ფოტოს ამოღება
            </button>
          )}
        </>
      )}
      {err && <div role="alert" className="err">{err}</div>}
      <button className="btn" disabled={busy || reading}>
        {busy ? 'ინახება…' : plot || t ? 'შენახვა' : 'გამოქვეყნება'}
      </button>
    </form>
  )
}
function Product({ t }) {
  return (
    <div className="stack">
      {t.photo && <img className="detailImg" src={t.photo} alt="" />}
      <small>
        {t.region} · {t.category}
      </small>
      <h3>
        {t.price} ₾ / {t.category === 'ღვინო' ? 'ბოთლი' : 'კგ'}
      </h3>
      <p>{t.body}</p>
      <div className="row">
        <Avatar text={t.user} />
        {t.user}
      </div>
      <a
        className="btn soft"
        href={(t.contact.includes('@') ? 'mailto:' : 'tel:') + t.contact}
      >
        {t.contact}
      </a>
    </div>
  )
}
function Rename() {
  const { user, modal, saveProfile } = useApp(),
    [busy, pending] = useState(false),
    [err, warn] = useState('')
  return (
    <form
      className="stack"
      aria-busy={busy}
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const name = new FormData(e.currentTarget).get('name').trim()
        if (!name) return warn('მიუთითე სახელი.')
        warn('')
        pending(true)
        try {
          await saveProfile({ name })
          modal(null)
        } catch (error) {
          warn(error.message)
        } finally {
          pending(false)
        }
      }}
    >
      <label>
        სახელი და გვარი
        <input required name="name" maxLength={42} defaultValue={user.name} />
      </label>
      {err && <div role="alert" className="err">{err}</div>}
      <button className="btn" disabled={busy}>
        {busy ? 'ინახება…' : 'შენახვა'}
      </button>
    </form>
  )
}
function Chat({ upload = false }) {
  const { messages, setMessages, modal, user, needUser } = useApp(),
    [typing, wait] = useState(false),
    [usage, setUsage] = useState(null),
    [text, change] = useState(''),
    [photo, set] = useState(''),
    [reading, setReading] = useState(false),
    [err, warn] = useState(''),
    box = useRef()
  const userId = user?.id
  const exhausted = usage?.remaining === 0
  const photosExhausted = usage?.photosRemaining === 0
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    api.get('/assistant/usage', { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted && data) setUsage(current => current ?? data)
      })
      .catch(() => {}) // The server still checks the budget on every submission.
    return () => controller.abort()
  }, [userId])
  useEffect(() => {
    if (!usage?.resetAt) return
    const timer = setTimeout(() => {
      setUsage(null)
      warn('')
    }, Math.max(0, usage.resetAt - Date.now()))
    return () => clearTimeout(timer)
  }, [usage?.resetAt])
  const counter = usage && (
    <small aria-live="polite">
      {exhausted
        ? (usage.siteFull ? 'საიტის დღიური ლიმიტი ამოიწურა.' : 'დღიური ლიმიტი ამოწურე.') +
          ' სცადე თბილისის დროით 00:00-ის შემდეგ.'
        : photosExhausted
          ? `დღეს დაგრჩა ${usage.remaining} ტექსტური კითხვა. ფოტოების ლიმიტი ამოწურე.`
          : `დღეს დაგრჩა ${usage.remaining} კითხვა, მათგან ${usage.photosRemaining} შეგიძლია ფოტოთი დასვა.`}
    </small>
  )
  async function send(q) {
    if (!user) {
      modal({
        type: 'login',
        next: () => modal({ type: upload ? 'photo' : 'chat' }),
      })
      return
    }
    if (!q.trim() || typing || exhausted || (upload && photosExhausted)) return
    wait(true)
    warn('')
    try {
      const result = await api.post('/assistant', {
        message: q,
        photo: photo || undefined,
        history: messages
          .slice(-6)
          .map((m) => ({ mine: m.mine === true, text: m.text.slice(0, 3000) })),
      })
      if (result.usage) setUsage(result.usage)
      setMessages((m) => [...m, { mine: true, text: q }, { mine: false, text: result.text }])
      change('')
      set('')
      if (upload) modal({ type: 'chat' })
    } catch (error) {
      if (error.usage) setUsage(error.usage)
      const dailyLimit = error.usage?.remaining === 0 || (upload && error.usage?.photosRemaining === 0)
      if (!error.rateLimited || !dailyLimit) warn(error.message)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [messages, typing, err, usage])
  const error = err && (
    <p role="alert" className="err">
      {err}
    </p>
  )
  if (upload)
    return (
      <div className="stack">
        <small>
          ფოტო ანალიზისთვის გადაეცემა Google Gemini-ს. ნუ ატვირთავ პირად
          მონაცემებს. სავარაუდო დიაგნოზი გადაამოწმე აგრონომთან.
        </small>
        {counter}
        <PhotoInput
          photo={photo}
          set={set}
          busy={typing || photosExhausted}
          reading={reading}
          setReading={setReading}
          required
        />
        {error}
        <button
          className="btn"
          disabled={!photo || typing || reading || photosExhausted}
          onClick={() =>
            send('რა ნიშნები ჩანს ვაზის ამ ფოტოზე და რა გადავამოწმო?')
          }
        >
          {typing ? 'მიმდინარეობს ანალიზი…' : 'ფოტოს ანალიზი'}
        </button>
      </div>
    )
  return (
    <>
      <div ref={box} className="conversation">
        <small>
          შეტყობინებები გადაეცემა Gemini-ს. რჩევები გადაამოწმე სპეციალისტთან.
        </small>
        <p>
          გამარჯობა! მე ვაზი ვარ, შენი AI ასისტენტი. რა გაინტერესებს ვენახის
          მოვლაზე?
        </p>
        {messages.map((m, i) => (
          <p key={i} className={m.mine ? 'mine' : ''}>
            {m.text}
          </p>
        ))}
        {typing && <p role="status">ვაზი პასუხს ამზადებს…</p>}
        {error}
        {counter}
        <div className="suggest">
          {!user ? (
            <button onClick={() => send('')}>შესვლა ჩატის დასაწყებად</button>
          ) : (
            <button
              disabled={typing || exhausted}
              onClick={() =>
                send('რა სამუშაოებია ვენახში ამ თვეში? თვეა ' + months[current])
              }
            >
              ამ თვის სამუშაოები
            </button>
          )}
          <button
            disabled={typing || photosExhausted}
            onClick={() => needUser(() => modal({ type: 'photo' }))}
          >
            <Camera size={16} />
            ფოთლის შემოწმება
          </button>
        </div>
      </div>
      <form
        className="chatBox"
        onSubmit={(e) => {
          e.preventDefault()
          send(text)
        }}
      >
        <input
          aria-label="შეკითხვა"
          placeholder="დასვი კითხვა…"
          disabled={!user || exhausted}
          readOnly={typing}
          maxLength={1500}
          value={text}
          onChange={(e) => change(e.target.value)}
        />
        <button
          className="icon"
          aria-label="გაგზავნა"
          disabled={typing || exhausted || !text.trim()}
        >
          <Send size={19} />
        </button>
      </form>
    </>
  )
}

function Detail({ a, care }) {
  const { saved, saving, toggle, modal } = useApp()
  return (
    <div className="stack">
      <img className="detailImg" src={img[a[care ? 2 : 3]]} alt="" />
      <small>{care ? a[1] : a[1] + ' · ' + a[2]}</small>
      {care ? (
        <>
          <h3>{a[3]}</h3>
          <p>{a[4]}</p>
          {a[5] && (
            <a className="accent" href={a[5]} target="_blank" rel="noreferrer">
              წყარო · {new URL(a[5]).hostname}
            </a>
          )}
          <button
            className="btn soft"
            disabled={!!saving}
            onClick={() => toggle(a[0])}
          >
            <Bookmark size={18} />
            {saving === 'saved'
              ? 'ინახება…'
              : saved.includes(a[0]) ? 'შენახულებიდან ამოღება' : 'სტატიის შენახვა'}
          </button>
        </>
      ) : (
        <>
          <p>{a[4]}</p>
          <SiteLink page="calendar" onClick={() => modal(null)} className="btn soft">
            <CalendarDays size={18} />
            სამუშაოების კალენდარი
          </SiteLink>
        </>
      )}
    </div>
  )
}
export function Dialog() {
  const { dialog, modal, mutate, go } = useApp(),
    ref = useRef(),
    { type, t } = dialog
  const titles = {
    product: t?.title,
    rename: 'პროფილის შეცვლა',
    login: 'შესვლა',
    register: 'რეგისტრაცია',
    weather: 'ამინდის პროგნოზი',
    question: t ? 'შეცვალე კითხვა' : 'დასვი კითხვა',
    delete: 'წავშალო ჩანაწერი?',
    detail: dialog.a?.[0],
    plot: 'ჩემი ვენახი',
    listing: t ? 'პროდუქტის შეცვლა' : 'პროდუქტის დამატება',
    photo: 'ვაზის დაავადებების ამოცნობა',
    chat: 'ვაზი AI',
  }
  useEffect(() => {
    const n = ref.current
    n.showModal()
    return () => n.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className={type === 'chat' ? 'chat' : ''}
      onCancel={() => modal(null)}
      onClick={(e) => {
        if (e.target === ref.current) modal(null)
      }}
    >
      <div className="dialogBody">
        <div className="spread">
          <h2 id="dialog-title">
            {type === 'chat' && <Sparkles />}
            {titles[type]}
          </h2>
          {icon(X, 'დახურვა', () => modal(null))}
        </div>
        {type === 'chat' ? (
          <Chat />
        ) : type === 'weather' ? (
          <Weather large />
        ) : type === 'detail' ? (
          <Detail {...dialog} />
        ) : type === 'photo' ? (
          <Chat upload />
        ) : type === 'product' ? (
          <Product t={t} />
        ) : type === 'rename' ? (
          <Rename />
        ) : type === 'login' || type === 'register' ? (
          <Login register={type === 'register'} />
        ) : type === 'delete' ? (
          <div className="stack">
            <p>{t.title}</p>
            <button
              className="btn red"
              onClick={async () => {
                modal(null)
                if (
                  (await mutate(() => api.delete(dialog.url), 'წაიშალა')) &&
                  dialog.redirect
                )
                  go(dialog.redirect)
              }}
            >
              წაშლა
            </button>
            <button onClick={() => modal(null)}>გაუქმება</button>
          </div>
        ) : (
          <Editor type={type} t={t} />
        )}
      </div>
    </dialog>
  )
}
