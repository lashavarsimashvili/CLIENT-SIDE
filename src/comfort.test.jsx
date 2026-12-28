// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import '@testing-library/jest-dom/vitest'
import { Header, Inside } from './Pages'
import { ctx, current } from './context'
import { months } from './data'

afterEach(cleanup)

function visit(page, data = {}) {
  render(
    <MemoryRouter initialEntries={['/' + page + '.html']}>
      <ctx.Provider value={{ page, ...data }}>
        <Header />
        <main id="content" tabIndex={-1}><Inside /></main>
      </ctx.Provider>
    </MemoryRouter>,
  )
}

const button = (name) => screen.getByRole('button', { name })

test('mobile navigation exposes the current link and closes after a selection', () => {
  visit('about')
  const opener = button('მენიუ')
  expect(opener).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(opener)
  const menu = screen.getByRole('navigation', { name: 'მობილური მენიუ' })
  expect(opener).toHaveAttribute('aria-expanded', 'true')
  expect(opener).toHaveAttribute('aria-controls', menu.id)
  expect(within(menu).getByRole('link', { current: 'page' })).toHaveTextContent('ჩვენ შესახებ')
  const calendar = within(menu).getByRole('link', { name: 'კალენდარი' })
  expect(calendar).toHaveAttribute('href', '/calendar.html')
  fireEvent.click(calendar)
  expect(opener).toHaveAttribute('aria-expanded', 'false')
  expect(menu).not.toBeInTheDocument()
})

test.each(['გზამკვლევი', 'მენიუ'])('%s keeps focusable links until Escape returns focus', (label) => {
  visit('about')
  const opener = button(label)
  fireEvent.click(opener)
  const panel = document.getElementById(opener.getAttribute('aria-controls'))
  const link = within(panel).getByRole('link', { name: 'ვაზის მოვლა' })
  link.focus()
  fireEvent.keyDown(link, { key: 'Tab' })
  expect(opener).toHaveAttribute('aria-expanded', 'true')
  fireEvent.keyDown(link, { key: 'Escape' })
  expect(opener).toHaveFocus()
  expect(panel).not.toBeInTheDocument()
})

test('skip link focuses the content and dismisses the open menu', () => {
  visit('about')
  fireEvent.click(button('მენიუ'))
  fireEvent.click(button('შინაარსზე გადასვლა'))
  expect(screen.getByRole('main')).toHaveFocus()
  expect(button('მენიუ')).toHaveAttribute('aria-expanded', 'false')
})

test('month controls stay in sync across December, January and the current month', () => {
  const tasks = months.map((name) => ['გეგმა ' + name, 'საქმე ' + name])
  visit('calendar', { tasks, done: [tasks[0][1]] })
  const picker = screen.getByRole('combobox', { name: 'აირჩიე თვე' })
  function expectMonth(i) {
    expect(picker).toHaveValue(String(i))
    expect(button(months[i])).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(tasks[i][0])
  }
  expectMonth(current)
  fireEvent.change(picker, { target: { value: '11' } })
  expectMonth(11)
  fireEvent.click(button('შემდეგი თვე'))
  expectMonth(0)
  expect(screen.getByRole('progressbar')).toHaveValue(1)
  fireEvent.click(button('წინა თვე'))
  expectMonth(11)
  expect(screen.getByRole('progressbar')).toHaveValue(0)
  const other = (current + 1) % 12
  fireEvent.click(button(months[other]))
  expectMonth(other)
  fireEvent.click(button('მიმდინარე თვე'))
  expectMonth(current)
  expect(screen.queryByRole('button', { name: 'მიმდინარე თვე' })).toBeNull()
})

const grapes = [
  ['საფერავი', 'კახეთი', 'წითელი', 'purple', 'შავი ყურძენი'],
  ['რქაწითელი', 'კახეთი', 'თეთრი', 'white', 'თეთრი ყურძენი'],
  ['ცოლიკოური', 'იმერეთი', 'თეთრი', 'white', 'საღვინე ჯიში'],
]

test('Georgian uppercase search matches multiple fields and clear retains the category', () => {
  visit('grapes', { grapes })
  const query = screen.getByRole('searchbox')
  fireEvent.click(button('თეთრი'))
  fireEvent.change(query, { target: { value: '  ᲙᲐᲮᲔᲗᲘ   ᲠᲥᲐ  ' } })
  expect(screen.getByText('1 შედეგი')).toBeVisible()
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('რქაწითელი')
  fireEvent.click(button('ძიების გასუფთავება'))
  expect(query).toHaveFocus()
  expect(query).toHaveValue('')
  expect(button('თეთრი')).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2)
})

test('no-results action clears both the query and the category', () => {
  visit('grapes', { grapes })
  const query = screen.getByRole('searchbox')
  fireEvent.click(button('წითელი'))
  fireEvent.change(query, { target: { value: 'იმერეთი' } })
  expect(screen.getByText(/შედეგი ვერ მოიძებნა/)).toBeVisible()
  fireEvent.click(button('ყველას ჩვენება'))
  expect(button('ყველა')).toHaveAttribute('aria-pressed', 'true')
  expect(query).toHaveValue('')
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(grapes.length)
})
