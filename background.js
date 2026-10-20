// Fetches on behalf of content scripts. A content script's fetch() is still
// subject to the host page's CSP (connect-src), which most registrar sites
// won't have tlders.com listed in — the service worker has no such
// restriction, so it does the actual network call and relays the result.
//
// Overridable so the extension can be pointed at a staging/local API without
// editing and repackaging it: set `apiBase` in chrome.storage.local from the
// service-worker console (chrome.storage.local.set({ apiBase: 'http://localhost:3000/api/v1/lookup' })).
const DEFAULT_API_BASE = 'https://www.tlders.com/api/v1/lookup'

async function getApiBase() {
  try {
    const stored = await chrome.storage.local.get('apiBase')
    return typeof stored?.apiBase === 'string' && stored.apiBase ? stored.apiBase : DEFAULT_API_BASE
  } catch {
    return DEFAULT_API_BASE
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'tlders:lookup' || !message.tld) return false

  getApiBase()
    .then(async (apiBase) => {
      // src/surface/site let TLDers count extension lookups per registrar page
      // (counters only — no page URL or domain is stored).
      const site = encodeURIComponent(message.site || '')
      // A signed-in (API key) user gets their plan's limits on the badge too.
      let headers = {}
      try {
        const { apiKey } = await chrome.storage.local.get('apiKey')
        if (typeof apiKey === 'string' && apiKey) headers = { Authorization: `Bearer ${apiKey}` }
      } catch {}
      const url = `${apiBase}?tld=${encodeURIComponent(message.tld)}&src=extension&surface=badge&site=${site}`
      const res = await fetch(url, { headers })
      // A revoked key shouldn't silence the badge — fall back to the free lookup.
      return res.status === 401 && headers.Authorization ? fetch(url) : res
    })
    .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
    .then(({ ok, body }) => sendResponse(ok ? { data: body.data } : { error: body.error || 'Lookup failed' }))
    .catch(() => sendResponse({ error: 'Network error reaching TLDers.' }))

  return true // keep the message channel open for the async sendResponse above
})
