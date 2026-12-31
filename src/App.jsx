import { useCallback, useState, useEffect, useRef } from 'react'

import { Sparkles } from 'lucide-react'
import { regions } from './data.js'

import { Admin } from './Community'
import { Empty, LoadStatus, SiteLink } from './ui'
import { ctx, img } from './context'
import { api, feed } from './api'
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { sections } from './navigation'
import { hrefFor, legacyTarget, pageKey, updateHead } from './seo'
import { Header, Logo, Home, Inside } from './Pages'
import { Dialog } from './Dialogs'
import { useInbox } from './useInbox'
import { NotificationPage, NotificationPopup } from './Notifications'
export default function App() {
  const { hash } = useLocation()
  const target = legacyTarget(hash)
  return target ? <Navigate replace to={target} /> : <Site />
}

function Site() {
  const location = useLocation(),
    navigate = useNavigate()
  const route = pageKey(location.pathname)
  const page = route === 'thread' ? 'forum' : route
  const thread = route === 'thread'
    ? new URLSearchParams(location.search).get('id') || 'missing'
    : undefined
  const [dark, setDark] = useState(localStorage.getItem('dark') === 'true'),
    [user, setUser] = useState(null),
    [dialog, modal] = useState(null),
    [city, setCity] = useState(0),
    [result, setResult] = useState(null),
    [messages, setMessages] = useState([]),
    [saving, setSaving] = useState(''),
    [toast, tell] = useState(''),
    [tick, setTick] = useState(0),
    [ready, start] = useState(!sessionStorage.getItem('token'))
  const profile = page === 'profile' && !!user
  const before = page === 'notifications' ? new URLSearchParams(location.search).get('before') : null
  const inbox = useInbox(user?.id, before)
  const needsGuide =
    ['home', 'grapes', 'calendar', 'care', 'vine'].includes(page) ||
    profile ||
    (page === 'admin' && user?.role === 'admin')
  const [guide, setGuide] = useState(null)
  const [guideError, report] = useState('')
  const [attempt, retry] = useState(0)
  function retryGuide() {
    report('')
    retry((value) => value + 1)
  }
  const loadGuide = useCallback(async (signal) => {
    if (signal?.aborted) return
    const data = await api.get('/catalog', { signal })
    if (signal?.aborted) return
    if (
      !Array.isArray(data?.grapes) || !data.grapes.length ||
      !Array.isArray(data.articles) || !Array.isArray(data.diseases) ||
      !Array.isArray(data.tasks) || data.tasks.length !== 12
    )
      throw Error('კატალოგი არასრულია.')
    setGuide(data)
    report('')
  }, [])
  useEffect(() => {
    if (!needsGuide || guide) return
    const controller = new AbortController()
    Promise.resolve()
      .then(() => loadGuide(controller.signal))
      .catch((e) => {
        if (!controller.signal.aborted) report(e.message)
      })
    return () => controller.abort()
  }, [loadGuide, needsGuide, guide, attempt])
  const grapes =
    guide?.grapes.map((d) => [
      d.title,
      d.region,
      d.color,
      d.image,
      d.description,
    ]) || []
  const articles = guide
    ? [
        ...guide.articles.map((d) => [
          d.title,
          d.category,
          d.image,
          d.summary,
          d.description,
        ]),
        ...guide.diseases.map((d) => [
          d.title,
          'დაავადებები',
          d.image,
          d.summary,
          d.description,
          d.source,
        ]),
      ]
    : []
  const tasks = Array.from({ length: 12 }, (_, i) => {
    const d = guide?.tasks.find((t) => t.month === i + 1)
    return d ? [d.title, ...d.items] : ['სამუშაოები მიუწვდომელია']
  })
  const clock = useRef(),
    refresh = () => setTick((v) => v + 1)
  function notify(text) {
    tell(text)
    clearTimeout(clock.current)
    clock.current = setTimeout(() => tell(''), 3500)
  }
  function go(p) {
    navigate(hrefFor(p))
    window.scrollTo(0, 0)
  }
  function needUser(next) {
    user ? next(user) : modal({ type: 'login', next })
  }
  function clear() {
    sessionStorage.removeItem('token')
    setUser(null)
    setMessages([])
    modal(null)
    setCity(0)
  }
  async function logout() {
    try {
      await api.post('/logout')
    } catch {
      notify('სესია დაიხურა ამ ჩანართში.')
    }
    clear()
    go('home')
  }
  async function saveProfile(data) {
    setUser(await api.patch('/me', data))
  }
  async function mutate(action, msg) {
    try {
      await action()
      refresh()
      if (msg) notify(msg)
      return true
    } catch (e) {
      notify(e.message)
      return false
    }
  }
  // Login can complete after a guest's click. Apply the intended change to
  // the returned account, never to the guest's empty list.
  function changeSelection(field, item, checked) {
    if (saving) return
    needUser(async (account) => {
      const previous = account[field] || []
      if (previous.includes(item) === checked) return
      setSaving(field)
      try {
        const items = checked ? previous.concat(item) : previous.filter((v) => v !== item)
        await saveProfile({ [field]: items })
        if (field === 'saved')
          notify(checked ? 'სტატია შენახულია' : 'სანიშნე წაიშალა')
      } catch (e) {
        notify(e.message)
      } finally {
        setSaving('')
      }
    })
  }
  useEffect(() => {
    function expired() {
      clear()
      notify('სესია დასრულდა. ხელახლა შედი.')
    }
    function close() {
      modal(null)
    }
    window.addEventListener('popstate', close)
    window.addEventListener('expired', expired)
    if (sessionStorage.getItem('token'))
      api
        .get('/me')
        .then((u) => {
          setUser(u)
          if (u.vine) setCity(regions.indexOf(u.vine.region))
        })
        .catch((e) => notify(e.message))
        .finally(() => start(true))

    return () => {
      window.removeEventListener('expired', expired)
      window.removeEventListener('popstate', close)
    }
  }, [])
  // Only the active page's feed can affect its loading or error state.
  const source =
    page === 'market'
      ? 'listings'
      : page === 'forum' || page === 'home' || profile
        ? 'questions'
        : null
  const key = location.pathname + location.search + (thread ? location.hash : '')
  const current =
    source && result?.source === source && result.key === key ? result : null
  const error = current?.tick === tick ? current.error || '' : ''
  const busy = !!source && !current?.items && !error
  const questions = source === 'questions' ? current?.items || [] : []
  const goods = source === 'listings' ? current?.items || [] : []
  const threadViewer = thread && user?.id
  useEffect(() => {
    if (!source) return
    let active = true
    const request = thread ? feed(source, thread) : feed(source)
    request.then(
      (items) => {
        if (active) setResult({ source, key, tick, items })
      },
      (e) => {
        if (active) setResult({ source, key, tick, error: e.message })
      },
    )
    return () => {
      active = false
    }
  }, [tick, source, key, thread, threadViewer])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('dark', dark)
  }, [dark])
  useEffect(() => {
    window.scrollTo(0, 0)
    updateHead(route)
  }, [route, thread, before])
  const done = user?.done || [],
    saved = user?.saved || [],
    vine = user?.vine
  const setDone = (task, checked) => changeSelection('done', task, checked)
  const toggle = (title) => changeSelection('saved', title, !saved.includes(title))
  const guarded = (child) =>
    !ready ? (
      <Empty>იტვირთება…</Empty>
    ) : !user ? (
      <div className="wrap inside">
        <button className="btn" onClick={() => modal({ type: 'login' })}>
          შესვლა
        </button>
      </div>
    ) : (
      child
    )
  return (
    <ctx.Provider
      value={{
        guide,
        guideError,
        retryGuide,
        loadGuide,
        grapes,
        articles,
        tasks,
        page,
        thread,
        inbox,
        go,
        dark,
        setDark,
        user,
        setUser,
        needUser,
        dialog,
        modal,
        city,
        setCity,
        questions,
        goods,
        saved,
        saving,
        toggle,
        vine,
        done,
        setDone,
        messages,
        setMessages,
        notify,
        logout,
        mutate,
        refresh,
        saveProfile,
        busy,
        error,
      }}
    >
      <Header key={page} />
      <main id="content" tabIndex={-1} key={key}>
        {!guide && ['grapes', 'calendar', 'care', 'vine'].includes(page) ? (
          guideError ? (
            <div className="wrap panel pad stack" role="alert">
              {guideError}
              <button className="btn" onClick={retryGuide}>
                კატალოგის ხელახლა ჩატვირთვა
              </button>
            </div>
          ) : (
            <LoadStatus />
          )
        ) : (
          <Routes location={{ ...location, pathname: '/' + page }}>
            <Route path="home" element={<Home />} />
            <Route path="profile" element={guarded(<Inside />)} />
            <Route path="notifications" element={guarded(<NotificationPage />)} />
            <Route
              path="admin"
              element={guarded(
                user?.role === 'admin' ? (
                  <div className="wrap inside">
                    <h1>მართვის პანელი</h1>
                    <Admin />
                  </div>
                ) : (
                  <Empty>წვდომა შეზღუდულია.</Empty>
                ),
              )}
            />
            {sections.slice(0, -1).map(([k]) => (
              <Route key={k} path={k} element={<Inside />} />
            ))}
            <Route path="*" element={<Empty>გვერდი ვერ მოიძებნა.</Empty>} />
          </Routes>
        )}
      </main>
      <footer>
        <div className="wrap foot">
          <Logo />
          <SiteLink page="about">ჩვენ შესახებ</SiteLink>
          <SiteLink page="vine">ჩემი ვენახი</SiteLink>
          <SiteLink page="forum">ფორუმი</SiteLink>
          <a
            href="https://www.tbceducation.ge/"
            target="_blank"
            rel="noreferrer"
            className="tbc"
          >
            <img src={img.tbc} alt="თიბისი" />
            თიბისი განათლება
          </a>
        </div>
        <div className="wrap note spread">
          <span>© მევენახის გზამკვლევი</span>
          {(page === 'home' || (page === 'vine' && vine)) && (
            <span>
              ამინდის წყაროები ·{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
              {' · '}
              <a href="https://www.met.no/" target="_blank" rel="noreferrer">MET Norway</a>
            </span>
          )}
        </div>
      </footer>
      <button
        className="assistant"
        aria-label="ვაზი AI ასისტენტი"
        onClick={() => modal({ type: 'chat' })}
      >
        <Sparkles size={24} />
        <span>ვაზი AI</span>
      </button>
      {dialog && <Dialog key={dialog.type} />}
      {user && <NotificationPopup />}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </ctx.Provider>
  )
}

