import {
  UserRound,
  CalendarDays,
  Sprout,
  Grape,
  Leaf,
  MessagesSquare,
  ShoppingBasket,
  Info,
} from 'lucide-react'

export const sections = [
  ['grapes', 'ვაზის ჯიშები', Grape, 'grapes'],
  ['care', 'ვაზის მოვლა', Leaf, 'care'],
  ['calendar', 'კალენდარი', CalendarDays, 'book'],
  ['forum', 'ფორუმი', MessagesSquare, 'people'],
  ['market', 'პროდუქცია', ShoppingBasket, 'box'],
  ['vine', 'ჩემი ვენახი', Sprout, 'summer'],
  ['about', 'ჩვენ შესახებ', Info, 'hero'],
  ['profile', 'ჩემი პროფილი', UserRound],
]
export const labels = Object.fromEntries(
  sections.map(([id, title]) => [id, title]),
)
export const items = ['home', 'guide', 'calendar', 'forum', 'market']
export const meta = { ...labels, home: 'მთავარი', guide: 'გზამკვლევი' }
