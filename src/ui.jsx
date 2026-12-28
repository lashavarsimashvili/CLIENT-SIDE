import { useRef } from 'react'
import { ChevronDown, Leaf, Search, X, RotateCcw, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { hrefFor } from './seo'

export function SiteLink({ page, ...props }) {
  return <Link to={hrefFor(page)} {...props} />
}

export function Avatar({ text }) {
  return (
    <span className="avatar">
      {text
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')}
    </span>
  )
}
export function Select({ label, options, value, change, name }) {
  return (
    <label>
      {label}
      <div className="select">
        <select
          name={name}
          value={value}
          onChange={change ? (e) => change(e.target.value) : undefined}
        >
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <ChevronDown size={17} />
      </div>
    </label>
  )
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Leaf />
      {children || 'შედეგები ვერ მოიძებნა. სცადე სხვა სიტყვა ან ფილტრი.'}
    </div>
  )
}
export function LoadStatus({ error, retry }) {
  return error ? (
    <div className="loadNotice" role="alert">
      <p>{error}</p>
      <button className="btn soft" onClick={retry}>
        <RotateCcw size={17} /> ხელახლა ცდა
      </button>
    </div>
  ) : (
    <div role="status" className="loadNotice">
      <LoaderCircle className="spin" size={20} /> იტვირთება…
    </div>
  )
}

export function NoMatches({ change, update }) {
  return (
    <Empty>
      <span role="status">შედეგი ვერ მოიძებნა. სცადე სხვა სიტყვა ან კატეგორია.</span>
      <button
        className="btn"
        onClick={() => {
          change('ყველა')
          update('')
        }}
      >
        <RotateCcw size={17} /> ყველას ჩვენება
      </button>
    </Empty>
  )
}

export function Filters({ list, value, change, text, update, hint, count }) {
  const input = useRef(null)
  const filtered = value !== 'ყველა' || text.trim()
  return (
    <div className="filters">
      <div className="toolbar">
        <div className="find">
          <Search size={19} />
          <input
            ref={input}
            type="search"
            placeholder={hint}
            aria-label={hint}
            value={text}
            onChange={(e) => update(e.target.value)}
          />
          {text && (
            <button
              className="icon"
              aria-label="ძიების გასუფთავება"
              onClick={() => {
                update('')
                input.current.focus()
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>
        <div className="tabs" role="group" aria-label="კატეგორია">
          {list.map((t) => (
            <button
              key={t}
              className={value === t ? 'chosen' : ''}
              aria-pressed={value === t}
              onClick={() => change(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <small role="status">{filtered && count > 0 ? count + ' შედეგი' : ''}</small>
    </div>
  )
}
