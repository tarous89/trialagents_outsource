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
  ['01-overview', '#p1/overview'], ['02-scope', '#p1/scope'], ['03-vendors', '#p1/vendors'], ['04-vendor-assessment', '#p1/vendors/o1:assess'],
  ['05-vendor-suggested', '#p1/vendors/o8:assess'], ['06-vendor-contacts', '#p1/vendors/o2:contacts'], ['07-requests', '#p1/requests'], ['08-request-set', '#p1/requests/rfp'],
  ['09-request-editor', '#p1/requests/edit'], ['10-responses-list', '#p1/responses/List'], ['11-response-answers', '#p1/responses/List/rs7:answers'], ['12-response-questions', '#p1/responses/List/rs9:qa'],
  ['13-responses-table', '#p1/responses/Table'], ['14-custom-views', '#p1/responses/Custom views'], ['15-custom-view-chart', '#p1/responses/Custom views/v1'], ['16-awarded-overview', '#p2/overview'],
  ['17-empty-scope', '#p3/scope'], ['18-all-projects', '#projects'], ['19-settings', '#settings'],
  ['20-vendor-signin', '#supplier/signin'], ['21-vendor-response', '#supplier/respond/Your response'], ['22-vendor-copy', '#supplier/respond/Your response/copy'], ['23-vendor-questions', '#supplier/respond/Questions'],
]
const drawers = [['24-drawer-send', 'sendDrawer("rfp")'], ['25-drawer-request', 'requestDrawer("rq11")'], ['26-drawer-followup', 'followupDrawer("followup","rs8|k1")'], ['27-drawer-revision', 'followupDrawer("revision")'], ['28-drawer-award', 'awardDrawer()'], ['29-drawer-new-request', 'newRequestDrawer()'], ['30-drawer-scope', 'scopeDrawer()'], ['31-drawer-assistant', 'handoff("Claude","vendors")']]
for (const [name, hash] of screens) {
  await page.goto(url + hash); await page.waitForTimeout(150)
  await page.screenshot({path: out + '/' + name + '.png', fullPage: process.argv.includes('--full')})
}
await page.goto(url + '#p1/responses/Table'); await page.waitForTimeout(100)
for (const [name, call] of drawers) { await page.evaluate('window.outsourcing.' + call); await page.waitForTimeout(250); await page.screenshot({path: out + '/' + name + '.png'}); await page.keyboard.press('Escape') }
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('errors:', errors.length ? errors : 'none', 'page overflow:', overflow)
await browser.close()
