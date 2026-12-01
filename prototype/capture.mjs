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
  ['01-projects', '#projects'], ['02-brief', '#project/p1/Brief'], ['03-vendors', '#project/p1/Vendors'], ['04-vendor-assessment', '#project/p1/Vendors/o1:assess'],
  ['05-vendor-suggested', '#project/p1/Vendors/o7:assess'], ['06-vendor-contacts', '#project/p1/Vendors/o2:contacts'], ['07-requests', '#project/p1/Requests'], ['08-request-detail', '#project/p1/Requests/r2'],
  ['09-request-editor', '#project/p1/Requests/edit'], ['10-compare-table', '#project/p1/Compare/table'], ['11-compare-cards', '#project/p1/Compare/cards'], ['12-awarded', '#project/p2/Compare'],
  ['13-custom-views', '#project/p1/Custom views'], ['14-custom-view-chart', '#project/p1/Custom views/v1'], ['15-organizations', '#orgs'], ['16-templates', '#templates'], ['17-activity', '#activity'], ['18-settings', '#settings'],
  ['19-supplier-signin', '#supplier/signin'], ['20-supplier-response', '#supplier/respond/Your response'], ['21-supplier-copy', '#supplier/respond/Your response/copy'], ['22-supplier-followups', '#supplier/respond/Follow-ups'],
]
const drawers = [['23-drawer-send', 'sendDrawer("r2")'], ['24-drawer-followup', 'followupDrawer("followup","o2|k1")'], ['25-drawer-revision', 'followupDrawer("revision")'], ['26-drawer-award', 'awardDrawer()'], ['27-drawer-new-request', 'newRequestDrawer()'], ['28-drawer-assistant', 'handoff("Claude","vendors")']]
for (const [name, hash] of screens) {
  await page.goto(url + hash); await page.waitForTimeout(150)
  await page.screenshot({path: out + '/' + name + '.png', fullPage: process.argv.includes('--full')})
}
await page.goto(url + '#project/p1/Compare'); await page.waitForTimeout(100)
for (const [name, call] of drawers) { await page.evaluate('window.outsourcing.' + call); await page.waitForTimeout(250); await page.screenshot({path: out + '/' + name + '.png'}); await page.keyboard.press('Escape') }
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('errors:', errors.length ? errors : 'none', 'page overflow:', overflow)
await browser.close()
