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
  ['05-vendor-panel', '#p1/vendors/o5'], ['06-requests', '#p1/requests'], ['07-request-overview', '#p1/requests/r1'], ['08-request-section', '#p1/requests/r1/sb'],
  ['09-request-edit', '#p1/requests/edit:r1'], ['10-request-duplicate', '#p1/requests/dup:r1'], ['11-responses', '#p1/responses'], ['12-response', '#p1/responses/o1'],
  ['13-response-in-progress', '#p1/responses/o5'], ['14-response-declined', '#p1/responses/o7'], ['15-assessment', '#p1/assessment'], ['16-custom-views', '#p1/assessment/views'],
  ['17-awarded', '#p2/overview'], ['18-empty-scope', '#p3/scope'], ['19-settings-team', '#settings/Team'],
  ['20-vendor-signin', '#supplier/signin'], ['21-vendor-overview', '#supplier/respond/overview'], ['22-vendor-section', '#supplier/respond/sb'], ['23-vendor-questions', '#supplier/respond/questions'],
]
const drawers = [['24-drawer-scope', 'scopeDrawer()'], ['25-drawer-send', 'sendDrawer("r1")'], ['26-drawer-remind', 'messageDrawer("remind","r1","o5")'], ['27-drawer-deactivate', 'messageDrawer("deactivate","r1","o5")'], ['28-drawer-resend', 'messageDrawer("resend","r1","o7")'], ['29-drawer-new-request', 'newRequestDrawer()'], ['30-drawer-award', 'awardDrawer()']]
for (const [name, hash] of screens) {
  await page.goto(url + hash); await page.waitForTimeout(150)
  await page.screenshot({path: out + '/' + name + '.png', fullPage: process.argv.includes('--full')})
}
await page.goto(url + '#p1/assessment'); await page.waitForTimeout(100)
for (const [name, call] of drawers) { await page.evaluate('window.outsourcing.' + call); await page.waitForTimeout(250); await page.screenshot({path: out + '/' + name + '.png'}); await page.keyboard.press('Escape') }
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('errors:', errors.length ? errors : 'none', 'page overflow:', overflow)
await browser.close()
