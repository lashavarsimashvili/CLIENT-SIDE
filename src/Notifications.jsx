import { Link } from 'react-router-dom'
import { Award, Bell, CheckCheck, Heart, MessageCircle, X } from 'lucide-react'
import { useApp } from './context'
import { hrefFor } from './seo'
import { Avatar, SiteLink } from './ui'
import './notifications.css'

const actions = {
  reply: 'უპასუხა შენს კითხვას',
  questionLike: 'მოიწონა შენი კითხვა',
  replyLike: 'მოიწონა შენი პასუხი',
  best: 'შენი პასუხი საუკეთესო გახდა',
}
function timeAgo(date) {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000)
  if (minutes < 1) return 'ახლახან'
  if (minutes < 60) return minutes + ' წუთის წინ'
  if (minutes < 1440) return Math.floor(minutes / 60) + ' საათის წინ'
  return new Date(date).toLocaleDateString('ka-GE', { day: 'numeric', month: 'short', year: 'numeric' })
}

function Notice({ item }) {
  const { inbox, refresh, thread } = useApp()
  const target = hrefFor('forum/' + item.question) + (item.reply ? '#reply-' + item.reply : '')
  const Icon = item.kind === 'reply' ? MessageCircle : item.kind === 'best' ? Award : Heart
  return (
    <Link
      className="noticeRow"
      to={target}
      data-unread={!item.read || undefined}
      onClick={() => {
        inbox.mark(item)
        if (thread === item.question) refresh()
      }}
    >
      <span className="noticeAvatar">
        {item.kind === 'best' ? <Award size={24} /> : (
          <>
            <Avatar text={item.actor || 'მომხმარებელი'} />
            <span><Icon size={13} /></span>
          </>
        )}
      </span>
      <span className="noticeCopy">
        <span className="noticeName">
          <b>{item.kind === 'best' ? 'საუკეთესო პასუხი' : item.actor || 'მომხმარებელი'}</b>
          {!item.read && <span className="unreadDot" aria-label="წაუკითხავი" />}
        </span>
        <span>{actions[item.kind]}</span>
        <span className="noticeExcerpt">{item.excerpt || item.title}</span>
        <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
      </span>
    </Link>
  )
}

function MarkAll() {
  const { inbox } = useApp()
  if (!inbox.latest?.unread) return null
  return (
    <button className="readAll" onClick={() => inbox.mark()}>
      <CheckCheck size={17} /> ყველას წაკითხვა
    </button>
  )
}

function NoticeList({ compact = false }) {
  const { inbox } = useApp()
  const data = compact ? inbox.latest : inbox.page
  const items = compact ? data?.items.slice(0, 5) : data?.items
  return (
    <>
      {inbox.error && (
        <div className="noticeEmpty" role="alert">
          შეტყობინებები ვერ განახლდა. <button className="accent" onClick={inbox.reload}>ხელახლა ცდა</button>
        </div>
      )}
      {!data && !inbox.error && <div className="noticeEmpty" role="status">იტვირთება…</div>}
      {items?.length === 0 && (
        <div className="noticeEmpty">
          <Bell size={24} />
          <b>ჯერ შეტყობინებები არ გაქვს</b>
          <small>აქ ნახავ, ვინ უპასუხა შენს კითხვას ან მოიწონა შენი კითხვა თუ პასუხი.</small>
        </div>
      )}
      {items?.map(item => <Notice key={item.id} item={item} />)}
    </>
  )
}

export function NotificationBell({ open, toggle }) {
  const { inbox } = useApp()
  const count = inbox.latest?.unread || 0
  return (
    <>
      <button
        className="icon noticeBell"
        aria-label={count ? 'შეტყობინებები, ' + count + ' წაუკითხავი' : 'შეტყობინებები'}
        aria-expanded={open}
        aria-controls={open ? 'inbox-menu' : undefined}
        onClick={() => {
          if (!open) {
            inbox.dismiss()
            inbox.reload()
          }
          toggle()
        }}
      >
        <Bell size={21} />
        {count > 0 && <span>{count > 99 ? '99+' : count}</span>}
      </button>
      {open && (
        <section className="drop inboxMenu" id="inbox-menu" aria-label="შეტყობინებები">
          <div className="inboxHead"><b>შეტყობინებები</b><MarkAll /></div>
          <div className="inboxList"><NoticeList compact /></div>
          <SiteLink className="inboxMore" page="notifications">ყველა შეტყობინების ნახვა</SiteLink>
        </section>
      )}
    </>
  )
}

export function NotificationPage() {
  const { inbox } = useApp()
  const here = hrefFor('notifications')
  return (
    <div className="wrap inside narrow">
      <div className="spread pageTitle">
        <h1>შეტყობინებები</h1>
        <MarkAll />
      </div>
      <section className="panel inboxPage">
        <NoticeList />
        {inbox.before && <Link className="inboxMore" to={here}>უახლესი შეტყობინებები</Link>}
        {inbox.page?.next && (
          <Link className="inboxMore" to={here + '?before=' + inbox.page.next}>უფრო ძველი შეტყობინებები</Link>
        )}
      </section>
    </div>
  )
}

export function NotificationPopup() {
  const { inbox, dialog, page } = useApp()
  if (!inbox.popup || dialog || page === 'notifications') return null
  return (
    <div className="noticePopup" role="status">
      <Notice item={inbox.popup} />
      <button className="icon" aria-label="შეტყობინების დახურვა" onClick={inbox.dismiss}><X size={18} /></button>
    </div>
  )
}
