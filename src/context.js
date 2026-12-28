import { createContext, useContext } from 'react'
export const ctx = createContext(null)
export const useApp = () => useContext(ctx)
export const current = new Date().getMonth()
// The catalog uses legacy keys shared with the carousel. Keep the slide
// artwork separate so replacing a catalog photo never changes a slide.
export const img = {
  ...Object.fromEntries(
    'cut book people white box winter leaf redwine amber pink grapes care vineyard harvest'
      .split(' ')
      .map((name) => [name, '/' + name + '.webp']),
  ),
  purple: '/fruit.webp',
  summer: '/field.webp',
  hero: '/vineyard.webp',
  tbc: '/tbc.svg',
}
