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
  ['05-vendor-panel', '#p1/vendors/o1'], ['06-requests', '#p1/requests'], ['07-request-overview', '#p1/requests/r1'], ['08-request-section', '#p1/requests/r1/sb'],
  ['09-request-new', '#p1/requests/new'], ['10-responses', '#p1/responses'], ['11-response', '#p1/responses/o1'], ['12-response-in-progress', '#p1/responses/o5'],
  ['13-assessment', '#p1/assessment'], ['14-custom-views', '#p1/assessment/views'], ['15-awarded', '#p2/overview'], ['16-empty-vendors', '#p3/vendors'],
  ['17-settings-team', '#settings/Team'], ['18-vendor-overview', '#supplier/respond/overview'], ['19-vendor-section', '#supplier/respond/sb'],
]
const drawers = [['20-drawer-scope', 'scopeDrawer()'], ['21-drawer-send', 'sendDrawer("r1")'], ['22-drawer-remind', 'messageDrawer("remind","r1","o5")'], ['23-drawer-award', 'awardDrawer()']]
for (const [name, hash] of screens) {
  await page.goto(url + hash); await page.waitForTimeout(150)
  await page.screenshot({path: out + '/' + name + '.png', fullPage: process.argv.includes('--full')})
}
await page.goto(url + '#p1/vendors'); await page.waitForTimeout(100)
for (const [name, call] of drawers) { await page.evaluate('window.outsourcing.' + call); await page.waitForTimeout(250); await page.screenshot({path: out + '/' + name + '.png'}); await page.keyboard.press('Escape') }
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('errors:', errors.length ? errors : 'none', 'page overflow:', overflow)
await browser.close()
