// Best-effort domain detection per registrar. These query-param names come
// straight from the live Registrar.deepLinkTemplate value for each site (the
// template TLDers itself uses to deep-link *into* that site's search
// results) — not guessed. Of the registrars TLDers tracks, these are the
// ones with an actual {domain}-carrying template on file; registrars with no
// deep-link template configured, or one that just points at a dashboard
// (e.g. Cloudflare), aren't in this list because there'd be nothing real to
// match against — adding them would mean guessing their URL structure.
//
// Name.com puts the domain in the URL path instead of a query param, so it
// gets its own rule. Anything else falls back to generic common param names
// (domain, q, query) — if none of those match either, this script simply
// does nothing. No DOM scraping of any site's page content, on purpose:
// that's what breaks the moment a registrar redesigns their page.
function detectSearchedDomain() {
  const host = location.hostname
  const params = new URLSearchParams(location.search)

  const byHost = [
    { test: /namecheap\.com$/, param: 'domain' },
    { test: /godaddy\.com$/, param: 'domain' },
    { test: /^porkbun\.com$/, param: 'q' },
    { test: /dynadot\.com$/, param: 'domain' },
    { test: /namesilo\.com$/, param: 'q' },
    { test: /hover\.com$/, param: 'q' },
    { test: /squarespace\.com$/, param: 'q' },
  ]

  for (const rule of byHost) {
    if (rule.test.test(host)) {
      const value = params.get(rule.param)
      if (value) return value
    }
  }

  if (/name\.com$/.test(host)) {
    const match = location.pathname.match(/\/domain\/search\/([^/?#]+)/)
    if (match) return decodeURIComponent(match[1])
  }

  for (const key of ['domain', 'q', 'query', 'searchTerm']) {
    const value = params.get(key)
    if (value && /\./.test(value)) return value
  }

  return null
}

// Which registrar this page is, as TLDers' own slug — sent with the lookup so
// a registrar whose search URL changes (badge silently stops) shows up.
function siteSlug() {
  const host = location.hostname
  const known = [
    [/namecheap\.com$/, 'namecheap'],
    [/godaddy\.com$/, 'godaddy'],
    [/porkbun\.com$/, 'porkbun'],
    [/dynadot\.com$/, 'dynadot'],
    [/namesilo\.com$/, 'namesilo'],
    [/name\.com$/, 'name-com'],
    [/hover\.com$/, 'hover'],
    [/squarespace\.com$/, 'squarespace'],
  ]
  const match = known.find(([re]) => re.test(host))
  return match ? match[1] : ''
}

function isLikelyDomain(value) {
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9-]{1,63})+$/i.test(value.trim())
}

function buildBadge(domain, result) {
  const existing = document.getElementById('tlders-price-badge')
  if (existing) existing.remove()

  const badge = document.createElement('div')
  badge.id = 'tlders-price-badge'

  if (result.error) {
    // Quiet failure — a rate-limit or unrecognized TLD isn't worth
    // interrupting someone's checkout flow over.
    return
  }

  const { tld, cheapestRegister, tldUrl } = result.data
  if (!cheapestRegister) return

  // Only allow http(s) through, so a javascript: URL can never reach the href.
  const safeUrl = /^https?:\/\//i.test(tldUrl) ? tldUrl : 'https://tlders.com'

  const el = (tag, className, ...children) => {
    const node = document.createElement(tag)
    node.className = className
    node.append(...children)
    return node
  }
  const strong = document.createElement('strong')
  strong.textContent = `.${tld}`
  const link = el('a', 'tlders-badge-link', 'Compare all registrars →')
  link.href = safeUrl
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  const closeBtn = el('button', 'tlders-badge-close', '\u00d7')
  closeBtn.setAttribute('aria-label', 'Dismiss')

  badge.append(
    el('div', 'tlders-badge-header', el('span', 'tlders-badge-title', 'TLDers'), closeBtn),
    el(
      'div',
      'tlders-badge-body',
      'Cheapest ',
      strong,
      " we've found:",
      el('div', 'tlders-badge-price', `$${Number(cheapestRegister.price).toFixed(2)} `, el('span', '', `at ${cheapestRegister.registrar.name}`)),
    ),
    link,
  )

  document.body.appendChild(badge)
  closeBtn.addEventListener('click', () => {
    badge.remove()
    sessionStorage.setItem('tlders-badge-dismissed:' + domain, '1')
  })
}

function run() {
  const domain = detectSearchedDomain()
  if (!domain || !isLikelyDomain(domain)) return
  if (sessionStorage.getItem('tlders-badge-dismissed:' + domain)) return

  chrome.runtime.sendMessage({ type: 'tlders:lookup', tld: domain, site: siteSlug() }, (result) => {
    if (chrome.runtime.lastError || !result) return
    buildBadge(domain, result)
  })
}

run()

// Registrar search pages are frequently SPAs that update the URL without a
// full reload — re-run detection when that happens instead of only on
// initial document load.
let lastHref = location.href
new MutationObserver(() => {
  if (location.href !== lastHref) {
    lastHref = location.href
    run()
  }
}).observe(document.body, { childList: true, subtree: true })
