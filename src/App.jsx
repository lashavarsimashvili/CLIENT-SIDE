import { useCallback, useState, useEffect, useRef } from 'react'

import { Sparkles } from 'lucide-react'
import { regions } from './data.js'

import { Admin } from './Community'
import { Empty } from './ui'
import { ctx, img } from './context'
import { api, feed } from './api'
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { sections, labels, meta } from './navigation'
import { Header, Logo, Home, Inside } from './Pages'
import { Dialog } from './Dialogs'
export default function App() {
  const location = useLocation(),
    navigate = useNavigate()
  const [, id, thread] = location.pathname.split('/')
  const page = Object.hasOwn(labels, id) || id === 'admin' ? id : 'home'
  const [dark, setDark] = useState(localStorage.getItem('dark') === 'true'),
    [user, setUser] = useState(null),
    [dialog, modal] = useState(null),
    [city, setCity] = useState(0),
    [questions, setQuestions] = useState([]),
    [goods, setGoods] = useState([]),
    [messages, setMessages] = useState([]),
    [toast, tell] = useState(''),
    [tick, setTick] = useState(0),
    [busy, pending] = useState(true),
    [error, warn] = useState(''),
    [ready, start] = useState(!sessionStorage.getItem('token'))
  const [guide, setGuide] = useState(null)
  const [problem, report] = useState('')
  const loadGuide = useCallback(async (signal) => {
    try {
      const data = await api.get('/catalog', {signal})
      if (!data.grapes?.length || data.tasks?.length !== 12)
        throw Error('კატალოგი არასრულია.')
      setGuide(data)
      report('')
    } catch (e) {
      if (signal?.aborted) return
      report(e.message)
      throw e
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => loadGuide(controller.signal)).catch(() => {})
    return () => controller.abort()
  }, [loadGuide])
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
    navigate('/' + p)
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
  function toggle(title) {
    const saved = user?.saved || [],
      old = saved.includes(title)
    saveProfile({
      saved: old ? saved.filter((t) => t !== title) : saved.concat(title),
    })
      .then(() => notify(old ? 'სანიშნე წაიშალა' : 'სტატია შენახულია'))
      .catch((e) => notify(e.message))
  }
  useEffect(() => {
    function expired() {
      clear()
      notify('სესია დასრულდა. ხელახლა შედი.')
    }
    function close() {
      modal(null)
    }
    window.addEventListener('hashchange', close)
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
      window.removeEventListener('hashchange', close)
    }
  }, [])
  useEffect(() => {
    let active = true
    Promise.all([feed('questions'), feed('listings')])
      .then(([q, g]) => {
        if (active) {
          setQuestions(q)
          setGoods(g)
          warn('')
        }
      })
      .catch((e) => {
        if (active) warn(e.message)
      })
      .finally(() => {
        if (active) pending(false)
      })
    return () => {
      active = false
    }
  }, [tick, page, thread])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('dark', dark)
  }, [dark])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = (meta[page] || 'მართვა') + ' · მევენახის გზამკვლევი'
  }, [page, thread])
  const done = user?.done || [],
    saved = user?.saved || [],
    vine = user?.vine
  const setDone = (items) =>
    needUser(() => saveProfile({ done: items }).catch((e) => notify(e.message)))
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
        loadGuide,
        grapes,
        articles,
        tasks,
        page,
        thread,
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
      <main key={location.pathname}>
        {error && (
          <div role="alert" className="wrap panel pad">
            {error} <button onClick={refresh}>ხელახლა ცდა</button>
          </div>
        )}
        {problem && (
          <div className="wrap panel pad" role="alert">
            {problem}{' '}
            <button onClick={() => loadGuide().catch(() => {})}>
              კატალოგის ხელახლა ჩატვირთვა
            </button>
          </div>
        )}
        {!guide &&
        ['home', 'grapes', 'calendar', 'care', 'vine', 'profile'].includes(
          page,
        ) ? (
          <Empty>{problem || 'იტვირთება…'}</Empty>
        ) : (
          <Routes>
            <Route index element={<Home />} />
            <Route path="home" element={<Home />} />
            <Route path="profile" element={guarded(<Inside />)} />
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
            <Route path="forum/:thread" element={<Inside />} />
            {sections.slice(0, -1).map(([k]) => (
              <Route key={k} path={k} element={<Inside />} />
            ))}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        )}
      </main>
      <footer>
        <div className="wrap foot">
          <Logo />
          <a href="#/about">ჩვენ შესახებ</a>
          <a href="#/vine">ჩემი ვენახი</a>
          <a href="#/forum">ფორუმი</a>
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
        <div className="wrap note">
          © მევენახის გზამკვლევი · ამინდის წყარო{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>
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
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </ctx.Provider>
  )
}

