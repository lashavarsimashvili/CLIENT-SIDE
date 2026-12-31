import axios from 'axios'
export const base = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api'
).replace(/\/$/, '')
export const api = axios.create({ baseURL: base, timeout: 55000 })
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token')
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(
  (r) => r.data,
  (e) => {
    if (
      e.response?.status === 401 &&
      e.config?.headers?.Authorization &&
      e.config.url !== '/login'
    )
      window.dispatchEvent(new Event('expired'))
    const data = e.response?.data
    const error = new Error(
      data?.message || 'სერვერთან კავშირი ვერ დამყარდა. სცადე ხელახლა.',
    )
    error.status = e.response?.status
    if (data?.usage) {
      error.usage = data.usage
      error.rateLimited = e.response.status === 429
    }
    return Promise.reject(error)
  },
)
function withPhoto(item) {
  return { ...item, photo: item.photo ? base + item.photo.slice(4) : '' }
}
export async function feed(path, thread) {
  // A vote only needs to refresh its own discussion, not every forum page.
  if (thread) {
    if (!/^[a-f\d]{24}$/i.test(thread)) return []
    try {
      return [withPhoto(await api.get('/questions/' + thread))]
    } catch (error) {
      if (error.status === 404) return []
      throw error
    }
  }
  const all = []
  for (let page = 1; ; page++) {
    const { items, more } = await api.get('/' + path, { params: { page } })
    all.push(...items.map(withPhoto))
    if (!more) return all
  }
}
export function fileData(f) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(Error('ფოტო ვერ ჩაიტვირთა.'))
    r.readAsDataURL(f)
  })
}
