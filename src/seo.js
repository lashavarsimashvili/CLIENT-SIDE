// Only static, editorial copy belongs here. Never use profile, thread or listing data.
export const origin = 'https://mevenakhis-gzamkvlevi.onrender.com'
const brand = 'მევენახის გზამკვლევი'
export const pages = {
  home: {
    label: 'მთავარი',
    title: brand + ' — მევენახეობა საქართველოში',
    description: 'გაეცანი ქართული ვაზის ჯიშებს, დაგეგმე ვენახის მოვლა თვეების მიხედვით და გაუზიარე გამოცდილება სხვა მევენახეებს ფორუმზე.',
    image: 'hero',
    alt: 'ვენახი',
  },
  grapes: {
    label: 'ვაზის ჯიშები',
    title: 'ქართული ვაზის ჯიშები რეგიონების მიხედვით',
    description: 'მოძებნე ვაზის ჯიში სახელით ან რეგიონით, შეარჩიე ყურძნის ფერი და გაეცანი ჯიშის თავისებურებებს.',
    image: 'grapes',
    alt: 'შავი ყურძნის მტევანი ვაზზე',
    type: 'CollectionPage',
  },
  care: {
    label: 'ვაზის მოვლა',
    title: 'ვაზის მოვლა და ვაზის დაავადებები',
    description: 'მოძებნე სტატიები ვაზის მოვლაზე, გაეცანი ვაზის დაავადებების ნიშნებს და წაიკითხე მოვლის რჩევები თემების მიხედვით.',
    image: 'care',
    alt: 'მევენახე ყურძნის მტევანს კრეფს',
    type: 'CollectionPage',
  },
  calendar: {
    label: 'კალენდარი',
    title: 'ვენახის მოვლა — სამუშაოების კალენდარი',
    description: 'აირჩიე თვე, ნახე ვენახში შესასრულებელი სეზონური სამუშაოები და შესვლის შემდეგ მონიშნე დასრულებული საქმეები.',
    image: 'vineyard',
    alt: 'მზით განათებული ვენახის რიგები',
  },
  forum: {
    label: 'მევენახეთა ფორუმი',
    title: 'მევენახეთა ფორუმი — კითხვები და პასუხები',
    description: 'წაიკითხე მევენახეების კითხვები და პასუხები ვაზის მოვლაზე, ჯიშებსა და რთველზე. შესვლის შემდეგ დასვი კითხვა ან უპასუხე სხვებს.',
    image: 'people',
    alt: 'მევენახეები რთველის დროს',
    community: true,
  },
  market: {
    label: 'პროდუქცია',
    title: 'ყურძნისა და ღვინის განცხადებები',
    description: 'ნახე ყურძნისა და ღვინის განცხადებები, მოძებნე პროდუქტი რეგიონის მიხედვით და გაეცანი შეთავაზებებსა და ფასებს.',
    image: 'box',
    alt: 'მოკრეფილი ყურძენი ყუთებში',
    community: true,
  },
  about: {
    label: 'ჩვენ შესახებ',
    title: 'ჩვენ შესახებ',
    description: 'გაიგე, როგორ აერთიანებს მევენახის გზამკვლევი ქართული ვაზის შესახებ ინფორმაციას, სეზონურ კალენდარსა და მევენახეთა ფორუმს.',
    image: 'harvest',
    alt: 'ხელისგულებზე დაწყობილი შავი ყურძენი',
    type: 'AboutPage',
  },
}
const excluded = {
  notifications: 'შეტყობინებები',
  admin: 'მართვის პანელი',
  profile: 'ჩემი პროფილი',
  vine: 'ჩემი ვენახი',
  thread: 'ფორუმის კითხვა',
}
export const routes = [...Object.keys(pages), ...Object.keys(excluded)]

// Literal filenames work on the static host without a wildcard rewrite.
export function hrefFor(name) {
  if (name === 'home') return '/'
  if (name.startsWith('forum/'))
    return '/thread.html?id=' + encodeURIComponent(name.slice(6))
  if (!routes.includes(name)) throw Error('Unknown page')
  return '/' + name + '.html'
}

export function pageKey(path) {
  if (path === '/' || path === '/index.html') return 'home'
  return routes.find((name) => hrefFor(name) === path || '/' + name === path)
}

export function legacyTarget(hash) {
  const name = hash.match(/^#\/([^?#]*?)(?:\/)?(?:[?#].*)?$/)?.[1]
  if (name === '') return '/'
  if (routes.includes(name) || /^forum\/[A-Za-z0-9_-]+$/.test(name))
    return hrefFor(name)
}

export function headFor(key) {
  if (!Object.hasOwn(pages, key)) {
    const label = Object.hasOwn(excluded, key) ? excluded[key] : 'გვერდი ვერ მოიძებნა'
    return {
      title: label + ' · ' + brand,
      tags: [['meta', { name: 'robots', content: 'noindex, nofollow' }]],
    }
  }
  const page = pages[key]
  const title = key === 'home' ? page.title : page.title + ' · ' + brand
  const { description, alt } = page
  const url = origin + hrefFor(key)
  const image = origin + '/' + page.image + '.webp'
  const site = {
    '@type': 'WebSite', '@id': origin + '/#website',
    name: brand, url: origin + '/', inLanguage: 'ka',
  }
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      site,
      {
        '@type': page.type || 'WebPage', '@id': url + '#page',
        name: title, url, description, inLanguage: 'ka',
        isPartOf: { '@id': site['@id'] },
      },
    ],
  }
  const robots = page.community
    ? 'index, follow, nosnippet, noimageindex'
    : 'index, follow'
  const og = { type: 'website', locale: 'ka_GE', site_name: brand,
    title, description, url, image, 'image:alt': alt }
  const twitter = {
    card: ['home', 'calendar'].includes(key) ? 'summary_large_image' : 'summary',
    title, description, image, 'image:alt': alt,
  }
  return {
    title,
    tags: [
      ['meta', { name: 'robots', content: robots }],
      ['meta', { name: 'description', content: description }],
      ['link', { rel: 'canonical', href: url }],
      ...Object.entries(og).map(([property, content]) =>
        ['meta', { property: 'og:' + property, content }]),
      ...Object.entries(twitter).map(([name, content]) =>
        ['meta', { name: 'twitter:' + name, content }]),
      ['script', { type: 'application/ld+json' }, JSON.stringify(schema).replaceAll('<', '\\u003c')],
    ],
  }
}

// The first response already has these tags. Keep them in sync on SPA navigation.
export function updateHead(key) {
  const { title, tags } = headFor(key)
  if (document.title === title && document.head.querySelector('meta[data-seo][name="robots"]')) return
  document.title = title
  document.head.querySelectorAll('[data-seo]').forEach((tag) => tag.remove())
  for (const [tag, attrs, body] of tags) {
    const node = document.createElement(tag)
    node.setAttribute('data-seo', '')
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value)
    if (body) node.textContent = body
    document.head.append(node)
  }
}
