const API_ROOT = 'https://www.tlders.com/api/v1'
const API_BASE = `${API_ROOT}/lookup`

const form = document.getElementById('lookup-form')
const input = document.getElementById('tld-input')
const resultEl = document.getElementById('result')

// The user's TLDers API key, if they signed in. Kept only in this browser.
let apiKey = ''
let account = null // { pro, plan, monitors: { used, limit } } once the key is verified
let lastQuery = ''

function authHeaders(extra = {}) {
  return apiKey ? { ...extra, Authorization: `Bearer ${apiKey}` } : extra
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  Object.assign(node, props)
  node.append(...children)
  return node
}

// Only http(s) URLs may reach an href, so a javascript: URL can never be set.
function safeUrl(url) {
  return /^https?:\/\//i.test(url) ? url : 'https://www.tlders.com'
}

function extLink(className, href, text) {
  return el('a', { className, href: safeUrl(href), target: '_blank', rel: 'noopener noreferrer' }, text)
}

function render(...nodes) {
  resultEl.replaceChildren(...nodes)
}

function renderError(message) {
  render(el('p', { className: 'error' }, message))
}

function renderResult(data) {
  const header = el('div', { className: 'registrar-row' }, el('span', { className: 'name' }, `.${data.tld}`))
  header.style.cssText = 'border-bottom:none;padding-bottom:0;'

  const rows = data.registrars.map((r) =>
    el(
      'div',
      { className: 'registrar-row' },
      el('span', { className: 'name' }, r.name),
      el('span', { className: 'price' }, `$${r.priceRegister.toFixed(2)}`),
      ...(data.pro ? [el('span', { className: 'renew' }, `renews $${r.priceRenew.toFixed(2)}`)] : []),
      extLink('', r.buyUrl, 'Go →'),
    ),
  )

  const stats = data.priceStats
    ? el(
        'div',
        { className: 'stats-line' },
        `Market avg: $${data.priceStats.average.register.toFixed(2)} · median: $${data.priceStats.median.register.toFixed(2)}`,
      )
    : []

  render(header, ...rows, ...[].concat(stats), accountActions(data.tld), extLink('compare-link', data.tldUrl, 'Full comparison on TLDers →'))
}

async function lookup(query) {
  render(el('p', { className: 'status' }, 'Checking…'))
  try {
    lastQuery = query
    const res = await fetch(`${API_BASE}?tld=${encodeURIComponent(query)}&src=extension&surface=popup`, { headers: authHeaders() })
    const body = await res.json()
    if (!res.ok) {
      renderError(res.status === 401 ? 'Your API key is no longer valid. Open Account to replace it.' : body.error || 'Lookup failed.')
      return
    }
    renderResult(body.data)
    chrome.storage.local.set({ lastQuery: query })
  } catch {
    renderError('Could not reach TLDers. Check your connection.')
  }
}

// ── Account (optional API key) ─────────────────────────────────────────────
const accountEl = document.getElementById('account')
const accountStatus = document.getElementById('account-status')
const keyForm = document.getElementById('key-form')
const keyInput = document.getElementById('key-input')
const keyRemove = document.getElementById('key-remove')

async function api(path, options = {}) {
  const res = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers: authHeaders(options.body ? { 'Content-Type': 'application/json' } : {}),
  })
  const body = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, body }
}

function showAccount() {
  keyForm.hidden = !!account
  keyRemove.hidden = !apiKey
  if (account) {
    accountStatus.className = 'ok'
    accountStatus.textContent = `Signed in · ${account.pro ? 'Pro' : 'Free'} account · ${account.monitors.used}/${account.monitors.limit} domain monitors used`
  } else if (apiKey) {
    accountStatus.className = 'bad'
    accountStatus.textContent = 'That API key was not accepted.'
  } else {
    accountStatus.className = ''
    accountStatus.textContent = 'Not signed in.'
  }
}

async function loadAccount() {
  account = null
  if (apiKey) {
    try {
      const { ok, body } = await api('/extension/account')
      if (ok) account = body.data
    } catch {}
  }
  showAccount()
}

// Watch / monitor buttons, shown under a result when signed in.
function accountActions(tld) {
  if (!account) return []
  const note = el('p', { className: 'note' })
  const run = async (btn, label, path, options, done) => {
    btn.disabled = true
    note.textContent = ''
    try {
      const { ok, body } = await api(path, options)
      note.textContent = ok ? done : body.error || `${label} failed.`
      if (ok && path.endsWith('/monitors')) loadAccount()
    } catch {
      note.textContent = 'Could not reach TLDers.'
    }
    btn.disabled = false
  }
  const watch = el('button', { type: 'button' }, `Watch .${tld} price`)
  watch.addEventListener('click', () => run(watch, 'Watch', '/extension/watchlist', { method: 'POST', body: JSON.stringify({ tld }) }, `Watching .${tld}. You'll get price alerts.`))
  const buttons = [watch]
  // A full domain typed in the box (example.com) can be put on expiry monitoring.
  const typed = lastQuery.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(typed) && typed.includes('.')) {
    const mon = el('button', { type: 'button' }, `Monitor ${typed}`)
    mon.addEventListener('click', () => run(mon, 'Monitor', '/extension/monitors', { method: 'POST', body: JSON.stringify({ host: typed }) }, `Monitoring ${typed}. You'll be emailed before it expires.`))
    buttons.push(mon)
  }
  return el('div', {}, el('div', { className: 'actions' }, ...buttons), note)
}

document.getElementById('account-toggle').addEventListener('click', () => {
  accountEl.hidden = !accountEl.hidden
})

keyForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  const value = keyInput.value.trim()
  if (!value) return
  apiKey = value
  await loadAccount()
  if (account) {
    chrome.storage.local.set({ apiKey })
    keyInput.value = ''
  } else {
    apiKey = ''
    accountStatus.className = 'bad'
    accountStatus.textContent = 'That API key was not accepted.'
  }
})

keyRemove.addEventListener('click', async () => {
  apiKey = ''
  account = null
  chrome.storage.local.remove('apiKey')
  showAccount()
})

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const value = input.value.trim().replace(/^\./, '')
  if (!value) return
  lookup(value)
})

chrome.storage.local.get(['lastQuery', 'apiKey'], async (stored) => {
  apiKey = typeof stored.apiKey === 'string' ? stored.apiKey : ''
  if (apiKey) await loadAccount()
  else showAccount()
  if (stored.lastQuery) {
    input.value = stored.lastQuery
    lookup(stored.lastQuery)
  }
})
