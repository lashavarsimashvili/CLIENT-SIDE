import { ChevronDown, Leaf, Search } from 'lucide-react'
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
export function Tabs({ list, value, change }) {
  return (
    <div className="tabs">
      {list.map((t) => (
        <button
          key={t}
          className={value === t ? 'chosen' : ''}
          onClick={() => change(t)}
        >
          {t}
        </button>
      ))}
    </div>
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
export function Find({ text, update, hint }) {
  return (
    <div className="find">
      <Search size={20} />
      <input
        type="search"
        placeholder={hint}
        aria-label={hint}
        value={text}
        onChange={(e) => update(e.target.value)}
      />
    </div>
  )
}
