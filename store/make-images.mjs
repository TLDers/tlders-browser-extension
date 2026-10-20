// Renders store screenshots/tiles from live API data using headless Chrome.
// Usage: node make-images.mjs   (fetches fresh data, writes screenshots/*.png)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = import.meta.dirname
const ext = join(dir, '..')
const out = join(dir, 'screenshots')
const tmp = join(dir, '.tmp')
mkdirSync(out, { recursive: true }); mkdirSync(tmp, { recursive: true })
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const popupCss = readFileSync(join(ext, 'popup.css'), 'utf8').replace(/body\s*\{[^}]*\}/, '')
const badgeCss = readFileSync(join(ext, 'content.css'), 'utf8')

async function lookup(t) { return (await (await fetch(`https://www.tlders.com/api/v1/lookup?tld=${t}`)).json()).data }

function popupHtml(d, query) {
  const rows = d.registrars.map((r) => `<div class="registrar-row"><span class="name">${r.name}</span><span class="price">$${r.priceRegister.toFixed(2)}</span><a>Go →</a></div>`).join('')
  return `<div class="popup"><header><span class="brand">TLDers</span><span class="tagline">Domain price checker</span></header>
  <div id="lookup-form"><input id="tld-input" value="${query}"/><button>Check price</button></div>
  <div id="result"><div class="registrar-row" style="border-bottom:none;padding-bottom:0"><span class="name">.${d.tld}</span></div>${rows}
  <div class="stats-line">Market avg: $${d.priceStats.average.register.toFixed(2)} · median: $${d.priceStats.median.register.toFixed(2)}</div>
  <a class="compare-link">Full comparison on TLDers →</a></div>
  <footer><a>tlders.com</a></footer></div>`
}

const base = `*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
${popupCss}
.popup{color:#18181b;width:300px;background:#fff;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.35);overflow:hidden;zoom:1.5}
.popup #lookup-form{display:flex}.popup button{white-space:nowrap}.popup input{min-width:0}.popup footer{padding:8px 16px 12px;font-size:11px;color:#71717a}
.bg{width:1280px;height:800px;background:linear-gradient(135deg,#18181b,#3f3f46);color:#fafafa;display:flex;align-items:center;justify-content:center;gap:70px;padding:0 80px}
.copy h1{font-size:54px;line-height:1.08;margin:0 0 18px;font-weight:800;letter-spacing:-.02em}
.copy p{font-size:23px;line-height:1.45;color:#d4d4d8;margin:0;max-width:560px}
.pill{display:inline-block;margin-top:26px;padding:8px 16px;border-radius:99px;background:#fafafa22;font-size:16px;font-weight:600}`

function page(body, w = 1280, h = 800) { return { html: `<!doctype html><meta charset=utf-8><style>${base}</style>${body}`, w, h } }
const pop = (d, q, h, p) => page(`<div class="bg"><div class="copy"><h1>${h}</h1><p>${p}</p></div>${popupHtml(d, q)}</div>`)

function mockSite(domain) {
  return `<style>${badgeCss}
  .site{width:1280px;height:800px;background:#f4f4f5;color:#18181b}
  .nav{height:64px;background:#fff;border-bottom:1px solid #e4e4e7;display:flex;align-items:center;padding:0 40px;gap:30px;font-weight:700;font-size:20px}
  .nav i{font-style:normal;font-weight:500;font-size:15px;color:#71717a}
  .hero{padding:70px 160px}.hero h2{font-size:38px;margin:0 0 24px}
  .search{display:flex;gap:10px}.search div{flex:1;background:#fff;border:2px solid #18181b;border-radius:8px;padding:16px 20px;font-size:20px}
  .search b{background:#18181b;color:#fff;padding:16px 28px;border-radius:8px;font-size:18px}
  .res{margin-top:28px;background:#fff;border-radius:10px;padding:22px 26px;display:flex;justify-content:space-between;font-size:20px;border:1px solid #e4e4e7}
  .res em{font-style:normal;color:#16a34a;font-weight:700}.res span{color:#71717a}
  #tlders-price-badge{animation:none;transform:scale(1.35);transform-origin:bottom right}</style>
  <div class="site"><div class="nav">Example Registrar <i>Domains</i><i>Hosting</i><i>Email</i></div>
  <div class="hero"><h2>Find your perfect domain</h2><div class="search"><div>${domain}</div><b>Search</b></div>
  <div class="res"><span><em>${domain}</em> is available</span><b>Add to cart</b></div></div>`
}
function badgeScene(d) {
  const c = d.cheapestRegister
  return page(`${mockSite('mybrand.' + d.tld)}<div id="tlders-price-badge"><div class="tlders-badge-header"><span class="tlders-badge-title">TLDers</span><button class="tlders-badge-close">×</button></div>
  <div class="tlders-badge-body">Cheapest <strong>.${d.tld}</strong> we've found:<div class="tlders-badge-price">$${c.price.toFixed(2)} <span>at ${c.registrar.name}</span></div></div>
  <a class="tlders-badge-link">Compare all registrars →</a></div></div>`)
}

function tile(w, h, big, d) {
  return page(`<div class="bg" style="width:${w}px;height:${h}px;gap:${big ? 60 : 0}px;padding:0 ${big ? 90 : 28}px;justify-content:${big ? 'space-between' : 'center'}">
  <div class="copy"><h1 style="font-size:${big ? 64 : 34}px">Never overpay<br>for a domain.</h1>${big ? '<p>Cheapest registrar for 1,100+ extensions, right where you shop.</p>' : ''}</div>${big ? `<div style="zoom:.95">${popupHtml(d, d.tld)}</div>` : ''}</div>`, w, h)
}

const io = await lookup('io'), com = await lookup('com'), ai = await lookup('ai')
const shots = {
  '1-popup-io': pop(io, 'io', 'Find the cheapest registrar in one click', 'Type any domain extension and see live register prices, ranked cheapest first.'),
  '2-onpage-badge': badgeScene(com),
  '3-popup-ai': pop(ai, 'ai', 'Compare 1,100+ extensions', 'Market average and median show you instantly whether a price is a deal.'),
  '4-privacy': page(`<div class="bg" style="flex-direction:column;text-align:center;gap:10px"><div class="copy"><h1>Private by design</h1><p style="margin:0 auto">Only the domain extension you look up is sent. No browsing history. No tracking. No account.</p><div class="pill">Free · No sign-up</div></div></div>`),
  'promo-small-440x280': tile(440, 280, false, io),
  'promo-marquee-1400x560': tile(1400, 560, true, io),
}
for (const [name, { html, w, h }] of Object.entries(shots)) {
  const f = join(tmp, name + '.html'); writeFileSync(f, html)
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${w},${h}`, `--screenshot=${join(out, name + '.png')}`, 'file://' + f], { stdio: 'ignore' })
  console.log('wrote', name)
}
