// Run after npm run build. Test files served over HTTP, with scripts disabled.
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { preview } from 'vite'

const site = 'https://mevenakhis-gzamkvlevi.onrender.com'
const paths = ['/', '/grapes.html', '/care.html', '/calendar.html',
  '/forum.html', '/market.html', '/about.html']
let server
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 4178, open: false } })
})
after(async () => { await server?.close() })

async function get(path, status = 200) {
  const response = await fetch(new URL(path, server.resolvedUrls.local[0]), {
    redirect: 'manual', headers: { Accept: 'text/html,*/*' },
  })
  assert.equal(response.status, status, path)
  if (status === 200) assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i)
  return response
}

async function readPage(path) {
  const response = await get(path)
  assert.match(response.headers.get('content-type'), /^text\/html/)
  const text = await response.text()
  assert.doesNotMatch(text, /<!--page-|localhost|127\.0\.0\.1|google-site-verification/)
  const doc = new JSDOM(text).window.document
  assert.equal(doc.documentElement.lang, 'ka')
  assert.equal(doc.querySelectorAll('title').length, 1)
  assert.ok(doc.title.includes('მევენახის გზამკვლევი'))
  for (const asset of ['script[type="module"]', 'link[rel="stylesheet"]']) {
    const el = doc.querySelector(asset)
    const url = el.getAttribute('src') || el.getAttribute('href')
    assert.match(url, /^\/assets\//)
    await (await get(url)).arrayBuffer()
  }
  return doc
}

test('robots permits crawling and sitemap contains exactly the seven canonicals', async () => {
  const robots = await get('/robots.txt')
  assert.match(robots.headers.get('content-type'), /text\/plain/)
  assert.equal(await robots.text(), 'User-agent: *\nAllow: /\n\nSitemap: ' + site + '/sitemap.xml\n')
  const map = await get('/sitemap.xml')
  assert.match(map.headers.get('content-type'), /xml/)
  const xml = new JSDOM(await map.text(), { contentType: 'application/xml' }).window.document
  assert.equal(xml.documentElement.namespaceURI, 'http://www.sitemaps.org/schemas/sitemap/0.9')
  assert.deepEqual(Array.from(xml.querySelectorAll('urlset > url > loc'), el => el.textContent).sort(),
    paths.map(path => site + path).sort())
})

test('unique public head, schema, internal links and social images exist before JS', async () => {
  const titles = new Set()
  const descriptions = new Set()
  for (const path of paths) {
    const doc = await readPage(path)
    const one = (selector) => {
      const nodes = doc.head.querySelectorAll(selector)
      assert.equal(nodes.length, 1, path + ' ' + selector)
      return nodes[0]
    }
    const meta = (name) => one('meta[name="' + name + '"]').content
    const og = (name) => one('meta[property="og:' + name + '"]').content
    const description = meta('description')
    assert.match(description, /[ა-ჰ]/)
    descriptions.add(description)
    titles.add(doc.title)
    assert.equal(one('link[rel="canonical"]').href, site + path)
    assert.match(meta('robots'), /^index, follow/)
    if (['/forum.html', '/market.html'].includes(path))
      assert.match(meta('robots'), /nosnippet, noimageindex/)
    assert.equal(og('url'), site + path)
    assert.equal(og('locale'), 'ka_GE')
    assert.equal(og('title'), doc.title)
    assert.equal(og('description'), description)
    assert.equal(meta('twitter:title'), doc.title)
    assert.equal(meta('twitter:description'), description)
    assert.equal(meta('twitter:card'), ['/', '/calendar.html'].includes(path) ? 'summary_large_image' : 'summary')
    assert.ok(og('image:alt'))
    assert.equal(meta('twitter:image:alt'), og('image:alt'))
    assert.equal(meta('twitter:image'), og('image'))
    const image = new URL(og('image'))
    assert.equal(image.origin, site)
    const res = await get(image.pathname)
    assert.match(res.headers.get('content-type'), /^image\//)
    assert.ok((await res.arrayBuffer()).byteLength > 0)
    const schema = JSON.parse(one('script[type="application/ld+json"]').textContent)
    assert.equal(schema['@context'], 'https://schema.org')
    const [website, page] = schema['@graph']
    assert.equal(website['@type'], 'WebSite')
    assert.equal(website.url, site + '/')
    assert.equal(page.isPartOf['@id'], website['@id'])
    assert.equal(page.url, site + path)
    assert.equal(page.inLanguage, 'ka')
    assert.equal(page.name, doc.title)
    assert.equal(page.description, description)
    assert.equal(doc.querySelectorAll('h1').length, 1)
    assert.deepEqual(Array.from(doc.querySelectorAll('nav a'), el => el.getAttribute('href')).sort(), [...paths].sort())
  }
  assert.equal(titles.size, paths.length)
  assert.equal(descriptions.size, paths.length)
  const copy = [...titles, ...descriptions].join(' ')
  for (const keyword of ['მევენახის გზამკვლევი', 'მევენახეობა საქართველოში', 'ვაზის მოვლა', 'ვაზის დაავადებები', 'ვენახის მოვლა'])
    assert.ok(copy.includes(keyword))
})

test('non-indexable documents have no public canonical, social or schema tags', async () => {
  for (const path of ['/admin.html', '/profile.html', '/vine.html', '/thread.html', '/thread.html?id=fixture']) {
    const doc = await readPage(path)
    assert.equal(doc.querySelector('meta[name="robots"]').content, 'noindex, nofollow')
    assert.equal(doc.querySelector('link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]'), null)
    assert.ok(!doc.documentElement.outerHTML.includes('fixture'))
  }
})

test('aliases and tracking parameters consolidate, fragments never reach HTTP, missing paths are 404', async () => {
  for (const path of ['/index.html', '/#/care', '/#/admin'])
    assert.equal((await readPage(path)).querySelector('link[rel="canonical"]').href, site + '/')
  const care = await readPage('/care.html?utm_source=fixture')
  assert.equal(care.querySelector('link[rel="canonical"]').href, site + '/care.html')
  for (const path of ['/not-a-page', '/not-a-page.html', '/login', '/register', '/forum/fixture', '/admin/unknown'])
    await (await get(path, 404)).text()
})
