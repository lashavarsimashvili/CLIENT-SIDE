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
    return Promise.reject(
      new Error(
        e.response?.data?.message ||
          'სერვერთან კავშირი ვერ დამყარდა. სცადე ხელახლა.',
      ),
    )
  },
)
export async function feed(path) {
  const all = []
  for (let page = 1; ; page++) {
    const { items, more } = await api.get('/' + path, { params: { page } })
    all.push(
      ...items.map((d) => ({
        ...d,
        photo: d.photo ? base + d.photo.slice(4) : '',
      })),
    )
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
