import { icon } from './icon'
import { useState, useEffect, useRef } from 'react'

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  House,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  UserRound,
  BookOpen,
  CalendarDays,
  Sprout,
  Grape,
  Bookmark,
  Plus,
  Camera,
  Pencil,
  LogOut,
  CalendarCheck,
} from 'lucide-react'
import { months } from './data.js'

import { Weather } from './Weather'
import { Market, Forum } from './Community'
import { Avatar, Filters, LoadStatus, NoMatches, Empty, SiteLink } from './ui'
import { matchesSearch } from './search'
import { useApp, current, img } from './context'

import { sections, items, meta } from './navigation'
import './catalog.css'
const slides = [
  [
    'საქართველო —',
    'ვაზის სამშობლო',
    'გაიცანი ქართული ვაზის ჯიშები და გაიგე, რა სჭირდება შენს ვენახს ამ სეზონზე.',
    'hero',
    'გზამკვლევი',
    'explore',
    BookOpen,
  ],
  [
    'ვენახის მოვლა',
    'ოთხივე სეზონზე',
    'დაგეგმე ვენახის სამუშაოები თვეების მიხედვით და მონიშნე შესრულებული საქმეები.',
    'summer',
    'კალენდარი',
    'calendar',
    CalendarDays,
  ],
  [
    'ქართული ვაზის',
    'მრავალფეროვნება',
    'გაიცანი საქართველოს რეგიონებში გავრცელებული ვაზის ჯიშები და მათი თავისებურებები.',
    'purple',
    'ვაზის ჯიშები',
    'grapes',
    Grape,
  ],
]
export function Logo() {
  return (
    <SiteLink
      page="home"
      className="logo"
      aria-label="მევენახის გზამკვლევი — მთავარი"
    >
      <svg
        width="49"
        height="53"
        viewBox="0 0 54 58"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M25 19Q8 21 3 4Q20 2 25 19M27 16Q30 1 49 3Q44 18 27 16" />
        <path
          d="M26 24Q26 14 22 10M29 20C44 9 55 16 50 23C46 28 40 22 45 20"
          stroke="currentColor"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {[
          [13, 26],
          [26, 26],
          [39, 26],
          [19.5, 37],
          [32.5, 37],
          [26, 48],
        ].map(([x, y]) => (
          <circle key={x + '-' + y} cx={x} cy={y} r="5.65" />
        ))}
      </svg>
      <span>
        მევენახის
        <br />
        გზამკვლევი
      </span>
    </SiteLink>
  )
}
function Vine() {
  return (
    <svg
      className="vine"
      width="86"
      height="31"
      viewBox="0 0 90 34"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M1 22Q19 12 40 18T72 15M25 16Q34 18 35 25C36 34 23 33 26 26Q27 24 30 25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
      />
      <path d="M23 16Q10 16 9 6Q19 7 23 16M38 17Q25 14 26 2Q37 6 38 17M42 18Q47 6 60 6Q54 17 42 18M46 20Q55 21 59 31Q50 31 46 20M68 17Q72 6 87 9Q80 17 68 17" />
    </svg>
  )
}
export function Header() {
  const { page, dark, setDark, modal, user, go } = useApp(),
    [menu, set] = useState(''),
    ref = useRef(null)
  useEffect(() => {
    if (!menu) return
    const trigger = ref.current.querySelector('[aria-expanded="true"]')
    function out(e) {
      if (e.type === 'keydown') {
        if (e.key === 'Escape') {
          set('')
          trigger?.focus()
        }
        return
      }
      const insideMenu = trigger?.contains(e.target) ||
        ref.current?.querySelector('.drop')?.contains(e.target)
      if (!insideMenu || (e.type === 'click' && e.target.closest('a'))) set('')
    }
    document.addEventListener('click', out)
    document.addEventListener('keydown', out)
    document.addEventListener('focusin', out)
    return () => {
      document.removeEventListener('click', out)
      document.removeEventListener('keydown', out)
      document.removeEventListener('focusin', out)
    }
  }, [menu])

  const auth = user ? (
    <button
      className="btn"
      onClick={() => {
        set('')
        go('profile')
      }}
    >
      <UserRound size={17} />
      პროფილი
    </button>
  ) : (
    <>
      <button
        className="login"
        onClick={() => {
          set('')
          modal({ type: 'login' })
        }}
      >
        შესვლა
      </button>
      <button
        className="btn"
        onClick={() => {
          set('')
          modal({ type: 'register' })
        }}
      >
        რეგისტრაცია
      </button>
    </>
  )
  return (
    <header ref={ref}>
      <button className="skipLink btn" onClick={() => document.getElementById('content').focus()}>
        შინაარსზე გადასვლა
      </button>
      <div className="wrap head">
        <Logo />
        <nav aria-label="მთავარი ნავიგაცია">
          {items.map((id) =>
            id === 'guide' ? (
              <div className="navdrop" key={id}>
                <button
                  className={
                    ['grapes', 'care', 'vine', 'about'].includes(page) ? 'active' : ''
                  }
                  aria-expanded={menu === 'guide'}
                  aria-controls={menu === 'guide' ? 'guide-links' : undefined}
                  onClick={() => set(menu ? '' : 'guide')}
                >
                  {meta[id]}
                  <ChevronDown size={15} />
                </button>
                {menu === 'guide' && (
                  <div className="drop" id="guide-links">
                    {sections
                      .filter(([key]) => ['grapes', 'care', 'vine', 'about'].includes(key))
                      .map(([k, t, I]) => (
                        <SiteLink page={k} key={k} aria-current={page === k ? 'page' : undefined}>
                          <I size={18} />
                          {t}
                        </SiteLink>
                      ))}
                  </div>
                )}
              </div>
            ) : (
              <SiteLink
                key={id}
                className={page === id ? 'active' : ''}
                aria-current={page === id ? 'page' : undefined}
                page={id}
              >
                {meta[id]}
              </SiteLink>
            ),
          )}
        </nav>
        <div className="actions">
          {icon(
            dark ? Sun : Moon,
            dark ? 'ღია თემა' : 'მუქი თემა',
            () => setDark(!dark),
            'mode',
          )}
          <div className="auth">{auth}</div>
          <button
            className="icon mobile"
            aria-label="მენიუ"
            aria-expanded={menu === 'mobile'}
            aria-controls={menu === 'mobile' ? 'mobile-links' : undefined}
            onClick={() => set(menu === 'mobile' ? '' : 'mobile')}
          >
            {menu === 'mobile' ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {menu === 'mobile' && (
        <nav className="drop mobnav" id="mobile-links" aria-label="მობილური მენიუ">
          <SiteLink page="home" aria-current={page === 'home' ? 'page' : undefined}>
            <House size={19} /> მთავარი
          </SiteLink>
          {sections.slice(0, -1).map(([k, t, I]) => (
            <SiteLink page={k} key={k} aria-current={page === k ? 'page' : undefined}>
              <I size={19} />
              {t}
            </SiteLink>
          ))}
          <div className="actions">{auth}</div>
        </nav>
      )}
    </header>
  )
}
export function Home() {
  const { guide, tasks, guideError, retryGuide, needUser, modal, questions, busy, error, refresh } = useApp()
  const [slide, show] = useState(0)
  const [line, line2, desc, photo, cta, target, I] = slides[slide],
    swipe = useRef(null)
  return (
    <>
      <section
        className="hero"
        aria-label="მევენახის გზამკვლევი"
        onTouchStart={(e) => {
          swipe.current = e.touches.length === 1 && !e.target.closest('button,a')
            ? e.touches[0] : null
        }}
        onTouchCancel={() => (swipe.current = null)}
        onTouchEnd={(e) => {
          const start = swipe.current
          swipe.current = null
          if (!start) return
          const end = e.changedTouches[0]
          const dx = start.clientX - end.clientX
          if (Math.abs(dx) > Math.max(60, Math.abs(start.clientY - end.clientY) * 1.4))
            show((slide + Math.sign(dx) + slides.length) % slides.length)
        }}
      >
        <img
          className={'heroimg photo' + slide}
          key={photo}
          src={'/' + photo + '.webp'}
          fetchPriority="high"
          alt=""
        />
        <div className="wrap heroIn">
          <div className="copy" key={slide}>
            <h1>
              {line}
              <br />
              {line2}
            </h1>
            <p>{desc}</p>
            <div className="row">
              {target === 'explore' ? (
                <button
                  className="btn ivory"
                  onClick={() => {
                    const section = document.getElementById('explore')
                    section.focus({ preventScroll: true })
                    section.scrollIntoView({
                      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
                    })
                  }}
                >
                  <I size={21} />
                  {cta}
                </button>
              ) : (
                <SiteLink className="btn ivory" page={target}>
                  <I size={21} />
                  {cta}
                </SiteLink>
              )}
              <SiteLink className="btn glass" page="vine">
                <Sprout size={22} />
                ჩემი ვენახი
              </SiteLink>
            </div>
          </div>
          <div className="heroFoot">
            <div className="dots">
              {slides.map(([l, r], i) => (
                <button
                  key={i}
                  className={slide === i ? 'on' : ''}
                  aria-label={l + ' ' + r}
                  aria-pressed={slide === i}
                  onClick={() => show(i)}
                >
                  <span />
                </button>
              ))}
            </div>
            <Weather />
          </div>
        </div>
      </section>
      <div className="wrap below" id="explore" tabIndex={-1}>
        <h2>
          აღმოაჩინე <Vine />
        </h2>
        <div className="features">
          {sections.slice(0, 4).map(([id, title, Icon, pic]) => (
            <SiteLink page={id} className="feature" key={id}>
              <img src={img[pic]} alt="" loading="lazy" />
              <span>
                <Icon />
              </span>
              <h3>{title}</h3>
            </SiteLink>
          ))}
        </div>
        <div className="split">
          <section>
            <h2>ამ თვის საქმეები</h2>
            <SiteLink page="calendar" className="panel seasonal">
              <img src={img[seasonPhoto(current)]} alt="" loading="lazy" />
              <div className="pad">
                <div className="row accent">
                  <CalendarDays size={18} />
                  {months[current]}
                  <ArrowRight className="end" size={18} />
                </div>
                <h3>{guide ? tasks[current][0] : 'კალენდრის ნახვა'}</h3>
                {guide && (
                  <ul>
                    {tasks[current].slice(1, 4).map((task) => <li key={task}>{task}</li>)}
                  </ul>
                )}
              </div>
            </SiteLink>
            {guideError && <LoadStatus error={guideError} retry={retryGuide} />}
          </section>
          <section data-nosnippet="">
            <div className="spread">
              <h2>ფორუმი</h2>
              <SiteLink page="forum" className="accent">
                ყველა კითხვა
              </SiteLink>
            </div>
            {busy || error ? (
              <LoadStatus error={error} retry={refresh} />
            ) : !questions.length && (
              <Empty><SiteLink className="accent" page="forum">დასვი პირველი კითხვა</SiteLink></Empty>
            )}
            {!error && !busy && questions.slice(0, 3).map((q) => (
              <SiteLink
                key={q.id}
                className="mini"
                page={'forum/' + q.id}
              >
                <Avatar text={q.user} />
                <div>
                  <b>{q.title}</b>
                  <small>
                    {q.user}{q.replies.length > 0 && ' · ' + q.replies.length + ' პასუხი'}
                  </small>
                </div>
                <ChevronRight size={18} className="end" />
              </SiteLink>
            ))}
          </section>
        </div>
        <div className="promo">
          <div>
            <h2>რა სჭირს ვაზს?</h2>
            <p>ატვირთე ფოთლის ფოტო და ვაზი AI დაგეხმარება ნიშნების ამოცნობაში.</p>
            <button className="btn" onClick={() => needUser(() => modal({ type: 'photo' }))}>
              <Camera size={19} />
              ფოტოს ატვირთვა
            </button>
          </div>
          <img src={img.leaf} alt="ვაზის ფოთოლი" loading="lazy" />
        </div>
      </div>
    </>
  )
}
function Catalog({ savedOnly = false }) {
  const { articles, grapes, page, modal, saved, saving, toggle } = useApp()
  const care = page === 'care' || savedOnly,
    data = care ? articles : grapes
  const [tab, filter] = useState('ყველა'),
    [query, setQ] = useState('')
  const list = data.filter(
    (a) =>
      (!savedOnly || saved.includes(a[0])) &&
      (tab === 'ყველა' || a[care ? 1 : 2] === tab) &&
      matchesSearch(query, a[0], a[1], care ? a[3] : a[2], a[4]),
  )
  return (
    <>
      {!savedOnly && (
        <Filters
          list={['ყველა', ...new Set(data.map((a) => a[care ? 1 : 2]))]}
          value={tab}
          change={filter}
          hint={care ? 'მოძებნე სტატია ან დაავადება' : 'ჯიში ან რეგიონი'}
          text={query}
          update={setQ}
          count={list.length}
        />
      )}
      {list.length ? (
        <div className="grid">
          {list.map((a, i) => (
            <div key={a[1] + ':' + a[0]} className="card panel">
              <button onClick={() => modal({ type: 'detail', a, care })}>
                <img src={img[a[care ? 2 : 3]]} loading={i < 3 ? 'eager' : 'lazy'} alt="" />
                <div className="pad">
                  <small>{care ? a[1] : a[1] + ' · ' + a[2]}</small>
                  {savedOnly ? <h3>{a[0]}</h3> : <h2 className="cardTitle">{a[0]}</h2>}
                  <p>{care ? a[3] : a[4]}</p>
                  {!savedOnly && (
                    <span className="readMore accent">ვრცლად <ArrowRight size={16} /></span>
                  )}
                </div>
              </button>
              {care && (
                <button
                  className="icon save"
                  aria-pressed={saved.includes(a[0])}
                  aria-label={
                    saved.includes(a[0]) ? 'შენახულებიდან ამოღება' : 'შენახვა'
                  }
                  disabled={!!saving}
                  onClick={() => toggle(a[0])}
                >
                  <Bookmark
                    fill={saved.includes(a[0]) ? 'currentColor' : 'none'}
                    size={19}
                  />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : savedOnly ? (
        <Empty>
          სტატიის შესანახად დააჭირე სანიშნეს ვაზის მოვლის გვერდზე.
          <SiteLink page="care" className="btn">სტატიების ნახვა</SiteLink>
        </Empty>
      ) : data.length ? (
        <NoMatches change={filter} update={setQ} />
      ) : (
        <Empty>ამ განყოფილებაში ჯერ არაფერია.</Empty>
      )}
    </>
  )
}
const seasonPhoto = (m) =>
  [
    'winter',
    'winter',
    'cut',
    'leaf',
    'leaf',
    'summer',
    'white',
    'pink',
    'box',
    'purple',
    'cut',
    'winter',
  ][m]
function Calendar({ compact = false }) {
  const [m, choose] = useState(current),
    { done, setDone, saving, vine, tasks } = useApp()
  const [title, ...list] = tasks[m]
  const completed = list.filter((task) => done.includes(task)).length
  return (
    <div className="calendar">
      {!compact && (
        <>
          <div className="monthPicker">
            {icon(ChevronLeft, 'წინა თვე', () => choose((m + 11) % 12))}
            <div className="select">
              <select aria-label="აირჩიე თვე" value={m} onChange={(e) => choose(Number(e.target.value))}>
                {months.map((month, i) => <option key={month} value={i}>{month}</option>)}
              </select>
              <ChevronDown size={18} />
            </div>
            {icon(ChevronRight, 'შემდეგი თვე', () => choose((m + 1) % 12))}
          </div>
          <div className="months" role="group" aria-label="აირჩიე თვე">
            {months.map((month, i) => (
              <button
                key={month}
                className={m === i ? 'chosen' : ''}
                aria-pressed={m === i}
                onClick={() => choose(i)}
              >
                {month}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="panel agenda">
        <img src={img[seasonPhoto(m)]} alt="" />
        <div className="pad">
          <div className="row accent monthName">
            <CalendarCheck size={19} />
            {months[m]}
            {m !== current && (
              <button className="end" onClick={() => choose(current)}>
                მიმდინარე თვე
              </button>
            )}
          </div>
          <h2 aria-live="polite">{title}</h2>
          {compact && vine && (
            <p>
              {vine.variety} · {vine.region} · {vine.area} ჰა
            </p>
          )}
          <div className="taskProgress">
            <progress aria-label="შესრულებული სამუშაოები" value={completed} max={list.length || 1} />
            <small role="status">
              {saving === 'done' ? 'ინახება…' : `შესრულებულია ${completed} / ${list.length}`}
            </small>
          </div>
          {list.map((t) => (
            <label className="task" key={t}>
              <input
                type="checkbox"
                checked={done.includes(t)}
                disabled={!!saving}
                onChange={(e) => setDone(t, e.target.checked)}
              />
              <span>{t}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
function Vineyard() {
  const { grapes, tasks } = useApp()
  const { vine, modal, user, needUser, saveProfile, notify } = useApp()
  return (
    <>
      {vine && user ? (
        <>
          <div className="spread">
            <h2>{vine.name}</h2>
            <button
              className="btn soft"
              onClick={() => modal({ type: 'plot' })}
            >
              <Pencil size={16} />
              შეცვლა
            </button>
            <button
              onClick={() => {
                if (confirm('წავშალო ვენახი?'))
                  saveProfile({ vine: null }).catch((e) => notify(e.message))
              }}
            >
              წაშლა
            </button>
          </div>
          <Calendar compact />
          <div className="panel pad stack advice">
            <h3>რჩევა შენი ვენახისთვის</h3>
            <p>{grapes.find((g) => g[0] === vine.variety)?.[4] || tasks[current][1]}</p>
            <div className="row">
              <Weather />
            </div>
          </div>
        </>
      ) : (
        <div className="agenda panel">
          <img src={img.vineyard} alt="" />
          <div className="pad stack">
            <h2>დაამატე შენი ვენახი</h2>
            <p>
              მიუთითე რეგიონი, ვაზის ჯიში და ფართობი, რომ ერთ სივრცეში ნახო
              ჯიშის აღწერა, ამინდი და თვის სამუშაოები.
            </p>
            <div>
              <button
                className="btn"
                onClick={() => needUser(() => modal({ type: 'plot' }))}
              >
                <Plus size={18} />
                ვენახის დამატება
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
function Profile() {
  const { user, logout, questions, modal, busy, error, refresh, guide, guideError, retryGuide, saving } = useApp()
  return (
    <div className="stack">
      <div className="panel pad spread">
        <div className="row">
          <Avatar text={user.name} />
          <h2 className="cardTitle">{user.name}</h2>
        </div>
        <button className="btn soft" disabled={!!saving} onClick={logout}>
          <LogOut size={18} />
          გასვლა
        </button>
      </div>
      <div className="row">
        <button className="btn soft" onClick={() => modal({ type: 'rename' })}>
          სახელის შეცვლა
        </button>
        {user.role === 'admin' && (
          <SiteLink className="btn" page="admin">
            მართვის პანელი
          </SiteLink>
        )}
      </div>
      <SiteLink page="vine" className="accent">
        ჩემი ვენახი
      </SiteLink>
      <h2>ჩემი კითხვები</h2>
      {busy || error ? (
        <LoadStatus error={error} retry={refresh} />
      ) : questions.some((t) => t.owner === user.id) ? (
        questions
          .filter((t) => t.owner === user.id)
          .map((t) => (
            <SiteLink key={t.id} className="panel pad" page={'forum/' + t.id}>
              {t.title}
            </SiteLink>
          ))
      ) : (
        <SiteLink page="forum">კითხვა ჯერ არ დაგისვამს. გახსენი ფორუმი.</SiteLink>
      )}
      <h2>შენახული სტატიები</h2>
      {guide ? <Catalog savedOnly /> : <LoadStatus error={guideError} retry={retryGuide} />}
    </div>
  )
}
const catalogIntro = {
  grapes: 'შეადარე ქართული ვაზის ჯიშები ფერისა და რეგიონის მიხედვით.',
  care: 'ვენახის სეზონური სამუშაოები, მოვლის მეთოდები და დაავადების ნიშნები.',
}

export function Inside() {
  const { page, modal, needUser, user, thread, busy, error, refresh } = useApp()
  return (
    <div className="wrap inside" data-catalog={catalogIntro[page] ? page : undefined}>
      <nav className="crumb" aria-label="გვერდის მდებარეობა">
        <SiteLink page="home">მთავარი</SiteLink>
        <ChevronRight size={15} />
        <span aria-current="page">{meta[page]}</span>
      </nav>
      <div className="spread pageTitle">
        <h1>
          {page === 'forum' ? 'მევენახეთა ფორუმი' : meta[page]} <Vine />
        </h1>
        {catalogIntro[page] && <p>{catalogIntro[page]}</p>}
        {(page === 'market' || (page === 'forum' && !thread)) && (
          <button
            className="btn"
            onClick={() =>
              needUser(() =>
                modal({ type: page === 'market' ? 'listing' : 'question' }),
              )
            }
          >
            <Plus size={19} />
            {page === 'market' ? 'პროდუქტის დამატება' : 'დასვი კითხვა'}
          </button>
        )}
      </div>
      {['market', 'forum'].includes(page) && (busy || error) ? (
        <LoadStatus error={error} retry={refresh} />
      ) : page === 'market' ? (
        <Market />
      ) : ['grapes', 'care'].includes(page) ? (
        <Catalog />
      ) : page === 'calendar' ? (
        <Calendar />
      ) : page === 'vine' ? (
        <Vineyard />
      ) : page === 'forum' ? (
        <Forum />
      ) : page === 'profile' ? (
        user ? (
          <Profile />
        ) : (
          <button className="btn" onClick={() => modal({ type: 'login' })}>
            შესვლა
          </button>
        )
      ) : (
        <div className="panel agenda">
          <img src={img.harvest} alt="ხელისგულებზე დაწყობილი შავი ყურძენი" />
          <div className="pad stack">
            <h2>საქართველო — ვაზის სამშობლო</h2>
            <p>
              „მევენახის გზამკვლევი“ აერთიანებს მათ, ვინც პირველ ვაზს რგავს და
              მათაც, ვინც უკვე წლებია ვენახს უვლის.
            </p>
            <p>
              აქ შეგიძლია დაგეგმო სეზონური საქმეები, მოძებნო ინფორმაცია ვაზის
              მოვლაზე, დასვა კითხვა და სხვებს საკუთარი მოსავალი გააცნო.
            </p>
            <SiteLink className="accent" page="forum">
              მევენახეთა ფორუმი
            </SiteLink>
          </div>
        </div>
      )}
    </div>
  )
}
