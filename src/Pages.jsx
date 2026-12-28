import { icon } from './icon'
import { useState, useEffect, useRef } from 'react'

import {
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
import { Avatar, Find, Tabs, Empty, SiteLink } from './ui'
import { useApp, current, img } from './context'

import { sections, items, meta } from './navigation'
const slides = [
  [
    'საქართველო —',
    'ვაზის სამშობლო',
    'აღმოაჩინე ქართული ვაზის ჯიშები, გაეცანი მოვლის რჩევებს და გაუზიარე გამოცდილება სხვა მევენახეებს.',
    'hero',
    'გზამკვლევის ნახვა',
    'explore',
    BookOpen,
  ],
  [
    'ვენახის მოვლა',
    'ოთხივე სეზონზე',
    'დაგეგმე ვენახის სამუშაოები თვეების მიხედვით და მონიშნე შესრულებული საქმეები.',
    'summer',
    'კალენდრის ნახვა',
    'calendar',
    CalendarDays,
  ],
  [
    'ქართული ვაზის',
    'მრავალფეროვნება',
    'გაიცანი საქართველოს რეგიონებში გავრცელებული ვაზის ჯიშები და მათი თავისებურებები.',
    'purple',
    'ჯიშების ნახვა',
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
    function out(e) {
      if (
        !e.composedPath().includes(ref.current) ||
        e.key === 'Escape' ||
        e.target.closest('a')
      )
        set('')
    }
    document.addEventListener('click', out)
    document.addEventListener('keydown', out)
    return () => {
      document.removeEventListener('click', out)
      document.removeEventListener('keydown', out)
    }
  }, [])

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
      <div className="wrap head">
        <Logo />
        <nav>
          {items.map((id) =>
            id === 'guide' ? (
              <div className="navdrop" key={id}>
                <button
                  className={
                    ['grapes', 'care', 'vine'].includes(page) ? 'active' : ''
                  }
                  aria-expanded={menu === 'guide'}
                  onClick={() => set(menu ? '' : 'guide')}
                >
                  {meta[id]}
                  <ChevronDown size={15} />
                </button>
                {menu === 'guide' && (
                  <div className="drop">
                    {sections
                      .filter((_, i) => [0, 1, 5, 6].includes(i))
                      .map(([k, t, I]) => (
                        <SiteLink page={k} key={k}>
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
          {icon(
            menu === 'mobile' ? X : Menu,
            'მენიუ',
            () => set(menu ? '' : 'mobile'),
            'mobile',
          )}
        </div>
      </div>
      {menu === 'mobile' && (
        <div className="drop mobnav">
          <SiteLink page="home">მთავარი</SiteLink>
          {sections.slice(0, -1).map(([k, t, I]) => (
            <SiteLink page={k} key={k}>
              <I size={19} />
              {t}
            </SiteLink>
          ))}
          <div className="actions">{auth}</div>
        </div>
      )}
    </header>
  )
}
export function Home() {
  const { guide, tasks } = useApp()
  const { go, modal, questions, busy, error } = useApp(),
    [slide, show] = useState(0)
  const [line, line2, desc, photo, cta, target, I] = slides[slide],
    swipe = useRef(0)
  return (
    <>
      <section
        className="hero"
        onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          let d = swipe.current - e.changedTouches[0].clientX
          if (Math.abs(d) > 65) show((slide + Math.sign(d) + 3) % 3)
        }}
      >
        <img
          className={'heroimg photo' + slide}
          key={photo}
          src={img[photo]}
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
              <button
                className="btn ivory"
                onClick={() =>
                  target === 'explore'
                    ? document.getElementById('explore').scrollIntoView({
                        behavior: matchMedia('(prefers-reduced-motion:reduce)')
                          .matches
                          ? 'instant'
                          : 'smooth',
                      })
                    : go(target)
                }
              >
                <I size={21} />
                {cta}
              </button>
              <button className="btn glass" onClick={() => go('vine')}>
                <Sprout size={22} />
                ჩემი ვენახი
              </button>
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
      <div className="wrap below" id="explore">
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
                </div>
                <h3>{guide ? tasks[current][0] : 'კალენდრის ნახვა'}</h3>
                {guide && <p>{tasks[current].slice(1).join(' • ')}</p>}
              </div>
            </SiteLink>
          </section>
          <section data-nosnippet="">
            <div className="spread">
              <h2>ფორუმი</h2>
              <SiteLink page="forum" className="accent">
                ყველა კითხვა
              </SiteLink>
            </div>
            {!questions.length && (
              <Empty>
                {busy
                  ? 'იტვირთება…'
                  : error || <SiteLink page="forum">დასვი პირველი კითხვა</SiteLink>}
              </Empty>
            )}
            {questions.slice(0, 3).map((q) => (
              <button
                key={q.id}
                className="mini"
                onClick={() => go('forum/' + q.id)}
              >
                <Avatar text={q.user} />
                <div>
                  <b>{q.title}</b>
                  <small>
                    {q.user} · {q.replies.length} პასუხი
                  </small>
                </div>
              </button>
            ))}
          </section>
        </div>
        <div className="promo">
          <div>
            <h2>რა სჭირს ვაზს?</h2>
            <p>აჩვენე ფოთლის ფოტო AI ასისტენტს.</p>
            <button className="btn" onClick={() => modal({ type: 'photo' })}>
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
  const { articles, grapes } = useApp()
  const { page, modal, saved, toggle, needUser } = useApp()
  const care = page === 'care' || savedOnly,
    data = care ? articles : grapes
  const [tab, filter] = useState('ყველა'),
    [query, setQ] = useState('')
  let list = data.filter(
    (a) =>
      (!savedOnly || saved.includes(a[0])) &&
      (tab === 'ყველა' || a[care ? 1 : 2] === tab) &&
      a.slice(0, 3).join(' ').includes(query.trim()),
  )
  return (
    <>
      {!savedOnly && (
        <div className="toolbar">
          <Tabs
            list={['ყველა', ...new Set(data.map((a) => a[care ? 1 : 2]))]}
            value={tab}
            change={filter}
          />
          <Find
            hint={care ? 'მოძებნე სტატია' : 'ჯიში ან რეგიონი'}
            text={query}
            update={setQ}
          />
        </div>
      )}
      {list.length ? (
        <div className="grid">
          {list.map((a, i) => (
            <div key={i} className="card panel">
              <button onClick={() => modal({ type: 'detail', a, care })}>
                <img src={img[a[care ? 2 : 3]]} alt="" />
                <div className="pad">
                  <small>{care ? a[1] : a[1] + ' · ' + a[2]}</small>
                  {savedOnly ? <h3>{a[0]}</h3> : <h2 className="cardTitle">{a[0]}</h2>}
                  {<p>{care ? a[3] : a[4]}</p>}
                </div>
              </button>
              {care && (
                <button
                  className="icon save"
                  aria-label={
                    saved.includes(a[0]) ? 'შენახულებიდან ამოღება' : 'შენახვა'
                  }
                  onClick={() => needUser(() => toggle(a[0]))}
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
      ) : (
        <Empty>
          {savedOnly
            ? 'სტატიის შესანახად დააჭირე სანიშნეს ვაზის მოვლის გვერდზე.'
            : null}
        </Empty>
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
    { done, setDone, vine, tasks } = useApp()
  const [title, ...list] = tasks[m]
  return (
    <div className="calendar">
      {!compact && (
        <div className="months">
          {months.map((month, i) => (
            <button
              key={i}
              className={m === i ? 'chosen' : ''}
              onClick={() => choose(i)}
            >
              {month}
            </button>
          ))}
        </div>
      )}
      <div className="panel agenda">
        <img src={img[seasonPhoto(m)]} alt="" />
        <div className="pad">
          <div className="row accent">
            <CalendarCheck size={19} />
            {months[m]}
          </div>
          <h2>{title}</h2>
          {compact && vine && (
            <p>
              {vine.variety} · {vine.region} · {vine.area} ჰა
            </p>
          )}
          {list.map((t) => (
            <label className="task" key={t}>
              <input
                type="checkbox"
                checked={done.includes(t)}
                onChange={() =>
                  setDone(
                    done.includes(t)
                      ? done.filter((v) => v !== t)
                      : done.concat(t),
                  )
                }
              />
              <span>{t}</span>
            </label>
          ))}
          <small>
            შესრულებულია {list.filter((t) => done.includes(t)).length} /{' '}
            {list.length}
          </small>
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
            <p>
              {vine.variety} · {grapes.find((g) => g[0] === vine.variety)?.[4]}{' '}
              {tasks[current][1]} და შედეგი სხვა რიგებს შეადარე.
            </p>
            <div className="row">
              <Weather />
            </div>
          </div>
        </>
      ) : (
        <div className="agenda panel">
          <img src={img.summer} alt="" />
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
  const { user, logout, questions, modal } = useApp()
  return (
    <div className="stack">
      <div className="panel pad spread">
        <div className="row">
          <Avatar text={user.name} />
          <h2 className="cardTitle">{user.name}</h2>
        </div>
        <button className="btn soft" onClick={logout}>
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
      {questions.some((t) => t.owner === user.id) ? (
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
      <Catalog savedOnly />
    </div>
  )
}
export function Inside() {
  const { page, modal, needUser, user, thread, busy, error } = useApp()
  return (
    <div className="wrap inside">
      <div className="crumb">
        <SiteLink page="home">მთავარი</SiteLink> / {meta[page]}
      </div>
      <div className="spread pageTitle">
        <h1>
          {page === 'forum' ? 'მევენახეთა ფორუმი' : meta[page]} <Vine />
        </h1>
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
        <Empty>{busy ? 'იტვირთება…' : error}</Empty>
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
          <img src={img.people} alt="მევენახეები" />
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
