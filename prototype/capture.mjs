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
  ['09-request-new', '#p1/requests/new'], ['10-response', '#p1/responses/o1'], ['11-response-in-progress', '#p1/responses/o5'],
  ['12-assessment', '#p1/assessment'], ['13-custom-views', '#p1/assessment/views'], ['14-awarded', '#p2/overview'], ['15-empty-vendors', '#p3/vendors'],
  ['16-settings-personal', '#settings/Personal'], ['17-settings-app', '#settings/App'], ['18-settings-team', '#settings/Team'], ['19-settings-logs', '#settings/Logs'],
  ['20-settings-billing', '#settings/Billing'], ['21-settings-notifications', '#settings/Notifications'], ['22-settings-support', '#settings/Support'],
  ['23-vendor-signin', '#supplier/signin'], ['24-vendor-overview', '#supplier/respond/overview'], ['25-vendor-section', '#supplier/respond/sd'],
]
const drawers = [['30-drawer-scope', 'scopeDrawer()'], ['31-drawer-send', 'sendDrawer("r1")'], ['32-drawer-remind', 'messageDrawer("remind","r1","o5")'], ['33-drawer-award', 'awardDrawer()'], ['34-drawer-plan-gate', 'planGate("Requests are sent from Premium or Business.")'], ['35-drawer-send-to-vendor', 'sendDrawer(null,["o8"],"o8")'],
  ['36-email-invite', 'emailPreview("vendorInvite","o5","r1")'], ['37-email-reminder', 'emailPreview("vendorReminder","o5","r1")'], ['38-email-team-invite', 'emailPreview("teamInvite")'], ['39-email-response-received', 'emailPreview("teamResponse","o2","r1")']]
for (const [name, hash] of screens) {
  await page.goto(url + hash); await page.waitForTimeout(150)
  await page.screenshot({path: out + '/' + name + '.png', fullPage: process.argv.includes('--full')})
}
await page.goto(url + '#p1/vendors'); await page.waitForTimeout(100)
for (const [name, call] of drawers) { await page.evaluate('window.outsourcing.' + call); await page.waitForTimeout(250); await page.screenshot({path: out + '/' + name + '.png'}); await page.keyboard.press('Escape'); await page.waitForTimeout(50) }
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('errors:', errors.length ? errors : 'none', 'page overflow:', overflow)
await browser.close()
