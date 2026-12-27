import { createContext, useContext } from 'react'
export const ctx = createContext(null)
export const useApp = () => useContext(ctx)
export const current = new Date().getMonth()
export const img = Object.fromEntries(
  'purple cut book people white box winter leaf redwine amber pink summer hero tbc'
    .split(' ')
    .map((n) => [n, '/' + n + (n === 'tbc' ? '.svg' : '.webp')]),
)
