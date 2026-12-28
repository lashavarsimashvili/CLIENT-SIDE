import { headFor, hrefFor, origin, pages, routes } from './src/seo.js'

const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function renderHead(key) {
  const { title, tags } = headFor(key)
  return ['<title>' + escape(title) + '</title>', ...tags.map(([tag, attrs, body]) => {
    const fields = Object.entries(attrs)
      .map(([name, value]) => name + '="' + escape(value) + '"').join(' ')
    return '<' + tag + ' data-seo ' + fields + '>' + (body ? body + '</script>' : '')
  })].join('\n    ')
}

const publicKeys = Object.keys(pages)
const links = publicKeys.map((key) =>
  '<a href="' + hrefFor(key) + '">' + escape(pages[key].label) + '</a>').join(' · ')
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  publicKeys.map((key) => '  <url><loc>' + origin + hrefFor(key) + '</loc></url>').join('\n') +
  '\n</urlset>\n'
const robots = 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n'

function renderPage(template, key) {
  const page = pages[key]
  const intro = page
    ? '<h1>' + escape(key === 'home' ? page.title : page.label) + '</h1><p>' + escape(page.description) + '</p>'
    : ''
  const fallback = '<noscript><main lang="ka">' + intro +
    '<p>გვერდის სრულად სანახავად ჩართე JavaScript.</p><nav>' + links + '</nav></main></noscript>'
  return template.replace('<!--page-head-->', renderHead(key))
    .replace('<!--page-fallback-->', fallback)
}

export function staticPages() {
  return {
    name: 'georgian-static-pages',
    enforce: 'post',
    // Dev serves the same finite URL set as the production build.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0]
        if (path === '/robots.txt' || path === '/sitemap.xml') {
          const xml = path.endsWith('.xml')
          res.setHeader('Content-Type', (xml ? 'application/xml' : 'text/plain') + '; charset=utf-8')
          res.end(xml ? sitemap : robots)
          return
        }
        if (routes.some((key) => hrefFor(key) === path)) req.url = '/index.html'
        next()
      })
    },
    transformIndexHtml(html, ctx) {
      if (!ctx.server) return
      const path = (ctx.originalUrl || ctx.path).split('?')[0]
      return renderPage(html, routes.find((key) => hrefFor(key) === path) || 'home')
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = bundle['index.html']
        const template = entry?.source
        if (!template?.includes('<!--page-head-->') || !template.includes('<!--page-fallback-->'))
          throw Error('Missing HTML template markers')
        const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
        for (const key of routes) {
          const html = renderPage(template, key)
          if (key === 'home') entry.source = html
          else emit(hrefFor(key).slice(1), html)
        }
        emit('sitemap.xml', sitemap)
        emit('robots.txt', robots)
      },
    },
  }
}
