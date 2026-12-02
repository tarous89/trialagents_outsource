// Screenshots every prototype screen with Playwright. Usage: node capture.mjs <outdir> [width] [scale]
import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const require = createRequire(import.meta.url)
let chromium; try { ({chromium} = require('playwright')) } catch { ({chromium} = require('/opt/node22/lib/node_modules/playwright')) }
const out = process.argv[2] || 'shots', width = +(process.argv[3] || 1440), scale = +(process.argv[4] || 1)
await mkdir(out, {recursive: true})
const url = pathToFileURL(new URL('dist/index.html', import.meta.url).pathname).href
const browser = await chromium.launch()
const page = await browser.newPage({viewport: {width, height: 900}, deviceScaleFactor: scale})
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()))
const screens = [
  ['01-projects', '#projects'], ['02-overview', '#p1/overview'], ['03-scope', '#p1/scope'], ['04-vendors', '#p1/vendors'],
  ['05-vendor-panel', '#p1/vendors/o2'], ['06-vendor-suggested', '#p1/vendors/o8'], ['07-requests', '#p1/requests'], ['08-request', '#p1/requests/r1'],
  ['09-request-edit', '#p1/requests/edit:r1'], ['10-request-duplicate', '#p1/requests/dup:r1'], ['11-response', '#p1/responses/o1'], ['12-response-in-progress', '#p1/responses/o5'],
  ['13-response-declined', '#p1/responses/o7'], ['14-assessment', '#p1/assessment'], ['15-custom-view', '#p1/assessment/views/v1'], ['16-awarded', '#p2/overview'],
  ['17-empty-scope', '#p3/scope'], ['18-settings-team', '#settings/Team'],
  ['19-vendor-signin', '#supplier/signin'], ['20-vendor-response', '#supplier/respond/Your response'], ['21-vendor-request', '#supplier/respond/Request'], ['22-vendor-questions', '#supplier/respond/Questions'],
]
const drawers = [['23-drawer-scope', 'scopeDrawer()'], ['24-drawer-send', 'sendDrawer("r1")'], ['25-drawer-new-request', 'newRequestDrawer()'], ['26-drawer-new-project', 'newProjectDrawer()'], ['27-drawer-award', 'awardDrawer()'], ['28-drawer-assistant', 'handoff("Claude","assess")']]
for (const [name, hash] of screens) {
  await page.goto(url + hash); await page.waitForTimeout(150)
  await page.screenshot({path: out + '/' + name + '.png', fullPage: process.argv.includes('--full')})
}
await page.goto(url + '#p1/assessment'); await page.waitForTimeout(100)
for (const [name, call] of drawers) { await page.evaluate('window.outsourcing.' + call); await page.waitForTimeout(250); await page.screenshot({path: out + '/' + name + '.png'}); await page.keyboard.press('Escape') }
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('errors:', errors.length ? errors : 'none', 'page overflow:', overflow)
await browser.close()
