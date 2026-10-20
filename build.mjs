// Builds store-ready packages into extension/dist/:
//   tlders-chromium-<v>.zip  Chrome, Edge, Brave, Opera, Vivaldi (one zip, each store takes it)
//   tlders-firefox-<v>.zip   Firefox desktop + Android (MV3 with background.scripts + gecko id)
//   safari/                  Xcode project (macOS only, needs Xcode) via safari-web-extension-converter
// Usage: node build.mjs [--safari]
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const root = import.meta.dirname
const dist = join(root, 'dist')
const files = ['manifest.json', 'background.js', 'content.js', 'content.css', 'popup.html', 'popup.js', 'popup.css', 'icons']
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))
const v = manifest.version

rmSync(dist, { recursive: true, force: true })

function stage(name, transform) {
  const dir = join(dist, name)
  mkdirSync(dir, { recursive: true })
  for (const f of files) cpSync(join(root, f), join(dir, f), { recursive: true })
  if (transform) {
    const m = structuredClone(manifest)
    transform(m)
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(m, null, 2) + '\n')
  }
  return dir
}

function zip(dir, out) {
  execFileSync('zip', ['-qr', join(dist, out), '.', '-x', '.DS_Store'], { cwd: dir })
  console.log('built', `dist/${out}`)
}

zip(stage('chromium'), `tlders-chromium-${v}.zip`)

zip(
  stage('firefox', (m) => {
    // Firefox MV3 has no service workers; it uses event pages.
    m.background = { scripts: ['background.js'] }
    m.browser_specific_settings = {
      gecko: {
        id: 'extension@tlders.com',
        strict_min_version: '140.0',
        // Required by AMO. The TLD/domain the user looks up is sent to tlders.com; an API key too if the user signs in.
        data_collection_permissions: { required: ['searchTerms'], optional: ['authenticationInfo'] },
      },
      gecko_android: { strict_min_version: '142.0' },
    }
  }),
  `tlders-firefox-${v}.zip`,
)

if (process.argv.includes('--safari')) {
  execFileSync(
    'xcrun',
    ['safari-web-extension-converter', join(dist, 'chromium'), '--project-location', join(dist, 'safari'),
      '--app-name', 'TLDers', '--bundle-identifier', 'com.tlders.extension', '--no-open', '--no-prompt', '--copy-resources'],
    { stdio: 'inherit' },
  )
}
