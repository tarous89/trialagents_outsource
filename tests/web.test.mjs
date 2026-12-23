// Browser test of the production web app against the real server code (scripts/dev-server.mjs):
// a sponsor plans a project on Free, upgrades, sends a request; the vendor opens the emailed link,
// asks a question, answers and submits; the sponsor answers, rates and records the award.
// Skipped when Playwright is not installed.
import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {startDevServer} from '../scripts/dev-server.mjs'

let chromium = null
try { chromium = createRequire(import.meta.url)('playwright').chromium } catch {
  try { chromium = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright').chromium } catch {}
}
let server, browser
const errors = []
before(async () => {
  if (!chromium) return
  execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/build.mjs', import.meta.url))])
  server = await startDevServer(4391)
  browser = await chromium.launch()
})
after(async () => { await browser?.close(); await server?.close() })

async function as(email) {
  const ctx = await browser.newContext({viewport: {width: 1440, height: 1000}})
  await ctx.addCookies([{name: 'dev_user', value: encodeURIComponent(email), url: server.origin}])
  const page = await ctx.newPage()
  page.on('pageerror', e => errors.push(email + ': ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(email + ': ' + m.text()) })
  page.on('dialog', d => d.accept())
  return page
}
const notice = (page, text) => page.waitForFunction(t => document.querySelector('#notice').textContent.includes(t), text, {timeout: 8000})
const idle = page => page.waitForFunction(() => !window.outsourcing.S.busy)
const mail = async () => (await fetch(server.origin + '/dev/mail')).json()
const until = async (fn, tries = 40) => { for (let i = 0; i < tries; i++) { const v = await fn(); if (v) return v; await new Promise(r => setTimeout(r, 250)) } }

test('sponsor and vendor complete a selection in the browser', {skip: !chromium && 'Playwright is not installed'}, async () => {
  const alex = await as('alex@example.com')
  await alex.goto(server.origin + '/')
  // A new workspace opens on the example project; deleting it leads to the first real project.
  await alex.locator('.example-label').first().waitFor()
  await alex.click('[data-nav="vendors"]')
  await alex.getByText('PSI CRO').first().waitFor()
  const country = alex.locator('[data-vf="country"]')
  await country.selectOption({label:'Switzerland'})
  const table = alex.locator('.vendor-table')
  assert.equal(await table.getByText('PSI CRO',{exact:true}).count(),1)
  assert.equal(await table.getByText('ICON',{exact:true}).count(),0)
  assert.equal(await table.locator('.vendor-location').first().innerText(),'Switzerland')
  await alex.click('[data-vf-reset]')
  assert.equal(await country.inputValue(),'')
  assert.equal(await table.getByText('ICON',{exact:true}).count(),1)
  await alex.click('[data-nav="overview"]')
  await alex.click('.title-actions [data-delete-example]')
  await alex.click('#confirm-dialog button[value="yes"]')
  await notice(alex, 'Example project deleted')
  await alex.getByText('Start your first project').waitFor()
  await alex.evaluate(() => { window.originalOpen = window.open; window.open = url => { window.openedListing = url } })
  await alex.locator('#pipeline-header [data-handoff="ChatGPT"]').click()
  assert.equal(await alex.evaluate(() => window.openedListing), 'https://chatgpt.com/plugins/plugin_asdk_app_6b16c69c3fac8191a12220dd44fd359f')
  await alex.evaluate(() => { window.open = window.originalOpen; delete window.originalOpen; delete window.openedListing })
  await alex.click('.title-actions [data-new-project]')
  await alex.fill('#np-name', 'Phase I CRO for EX-101')
  await alex.click('[data-create-project]')
  await notice(alex, 'Project created')
  await alex.getByRole('heading', {name: 'Scope', exact: true}).waitFor()
  assert.equal(await alex.locator('[name=tpl]').count(), 0)
  assert.deepEqual(await alex.locator('.start-row button').allInnerTexts(), ['Draft in ChatGPT', 'Draft in Claude', 'Add scope'])

  await alex.click('[data-edit-scope]')
  await alex.fill('#s-summary', 'Phase I')
  assert.equal(await alex.locator('[data-save-scope]').count(), 1)
  await alex.click('[data-save-scope]')
  await alex.getByRole('heading', {name: 'Vendors', exact: true}).waitFor()
  assert.equal(await alex.locator('[data-find-vendors]').count(), 0)

  // A vendor and a draft request on Free; sending asks for a plan.
  await alex.click('.title-actions [data-add-vendor]')
  await alex.fill('#av-name', 'Northbridge Clinical Research')
  await alex.fill('#av-contacts [data-c="firstName"]', 'Dana')
  await alex.fill('#av-contacts [data-c="lastName"]', 'Whitfield')
  await alex.fill('#av-contacts [data-c="email"]', 'dana@northbridge.example')
  await alex.click('[data-create-vendor]')
  await notice(alex, 'added to the longlist')
  assert.equal(await alex.locator('.vendor-table .actions button').last().innerText(), 'Add request')
  await alex.click('[data-nav="requests"]')
  await alex.click('.title-actions [data-new-request]')
  assert.ok(await alex.locator('#drawer.modal').isVisible())
  await alex.click('[data-start="new"]')
  assert.equal(await alex.locator('[data-qc="0:0"][data-k="type"]').inputValue(), 'long_text')
  // Leaving with changes asks first; Cancel keeps the request being built.
  await alex.fill('[data-qc="0:0"][data-k="text"]', 'Unsaved question')
  await alex.dispatchEvent('[data-qc="0:0"][data-k="text"]', 'change')
  await alex.click('#rail [data-nav="overview"]')
  await alex.click('#confirm-dialog button[value="no"]')
  await alex.fill('[data-qc="0:0"][data-k="text"]', '')
  await alex.dispatchEvent('[data-qc="0:0"][data-k="text"]', 'change')
  await alex.fill('[data-d="title"]', 'Proposal request')
  await alex.dispatchEvent('[data-d="title"]', 'change')
  await alex.click('[data-qadd="0"]')
  await alex.fill('[data-qc="0:1"][data-k="text"]', 'Describe your Phase I unit.')
  await alex.dispatchEvent('[data-qc="0:1"][data-k="text"]', 'change')
  await alex.click('[data-save-draft]')
  await notice(alex, 'Draft saved')
  await alex.click('[data-send]')
  await alex.getByRole('heading', {name: 'Sending needs a paid plan'}).waitFor()

  // Premium: send.
  await alex.goto(server.origin + '/dev/plan?plan=premium')
  await alex.goto(server.origin + '/')
  await alex.click('[data-nav="requests"]')
  await alex.click('[data-send]')
  // The send panel says that automatic reminders go without review (on by default, 2 days before closing).
  assert.match(await alex.textContent('[data-auto-reminder]'), /Automatic reminders are on: .* 2 days before the request closes, without showing you that email first/)
  await alex.check('[data-send-v]')
  await alex.click('[data-confirm-send]')
  await notice(alex, 'Sent to 1 vendor')

  // The vendor opens the emailed link, asks a question, answers and submits.
  const link = await until(async () => (await mail()).find(m => m.to === 'dana@northbridge.example')?.link)
  assert.ok(link, 'invitation delivered with a link')
  const dana = await as('dana@northbridge.example')
  await dana.goto(link)
  await dana.getByText('Responding as Northbridge Clinical Research').waitFor()
  await dana.click('[data-sup-tab="questions"]')
  await dana.fill('#ask-text', 'Can the report come in two parts?')
  await dana.click('[data-sup-ask]')
  await notice(dana, 'Question sent')
  await dana.click('[data-sup-tab="s1"]')
  for (const input of await dana.$$('[data-price]')) await input.fill('120000')
  await dana.fill('textarea[data-ans]', 'A 48-bed unit in Berlin.')
  await dana.click('[data-sup-submit]')
  await notice(dana, 'Response submitted')
  await dana.getByText('can now see your answers').waitFor()

  // The sponsor answers the question, rates, and records the award with a notice.
  await alex.goto(server.origin + '/')
  await alex.getByText('Vendor question', {exact: false}).first().waitFor()
  await alex.click('[data-nav="vendors"]')
  await alex.click('.vendor-table [data-open-resp]')
  await alex.fill('[id^="ans-"]', 'Yes, describe both parts in your timeline.')
  await alex.click('[data-answer]')
  await notice(alex, 'Answer sent')
  const n = (await alex.$$('[data-rate]')).length
  for (let i = 0; i < n; i++) { await alex.locator('[data-rate]').nth(i).selectOption('Strong'); await idle(alex) }
  await alex.selectOption('[data-verdict]', 'Strong')
  await idle(alex)
  await alex.click('[data-nav="assessment"]')
  await alex.click('.title-actions [data-award]')
  await alex.fill('#award-why', 'Best approach and price.')
  await alex.fill('#award-approver', 'Head of Clinical Operations')
  await alex.check('[data-notice-send]')
  await alex.click('[data-confirm-award]')
  await notice(alex, 'Award recorded')
  await alex.getByText('Awarded to Northbridge Clinical Research').first().waitFor()
  await alex.click('[data-nav="settings"]')
  await alex.click('[data-settings-section="Logs"]')
  await alex.getByText('award.save').first().waitFor()

  const subjects = await until(async () => { const l = (await mail()).map(m => m.to + ': ' + m.subject); return l.some(s => /^dana@northbridge\.example: .*selected/i.test(s)) && l })
  assert.ok(subjects, 'award notice delivered')
  const dana2 = (await mail()).filter(m => m.to === 'dana@northbridge.example').map(m => m.subject)
  assert.ok(dana2.length >= 4, dana2.join('\n'))
  assert.deepEqual(errors, [])
})

test('a change made elsewhere (Claude, a teammate) shows in an open tab without reloading', {skip: !chromium && 'Playwright is not installed'}, async () => {
  const kim = await as('kim@example.com')
  await kim.goto(server.origin + '/')
  await kim.locator('.example-label').first().waitFor()
  await kim.click('#rail [data-nav="projects"]')
  const workspace = await kim.evaluate(() => window.outsourcing.D.workspace)
  // The same person, through another client: the server's own write path, as the Claude panel uses.
  const res = await fetch(server.origin + '/api/outsource', {method: 'POST', headers: {'content-type': 'application/json', cookie: 'dev_user=' + encodeURIComponent('kim@example.com')},
    body: JSON.stringify({op: 'project.create', workspace, input: {name: 'Made in Claude'}, requestId: crypto.randomUUID()})})
  assert.equal(res.status, 200, await res.clone().text())
  const t0 = Date.now()
  await kim.getByText('Made in Claude').first().waitFor({timeout: 4000})
  assert.ok(Date.now() - t0 < 4000)
  assert.deepEqual(errors, [])
})

test('archiving asks before closing open requests, lists the project under Archived, and restores it', {skip: !chromium && 'Playwright is not installed'}, async () => {
  const lee = await as('lee@example.com')
  await lee.goto(server.origin + '/')
  await lee.locator('.example-label').first().waitFor()
  assert.equal(await lee.locator('.banner.info').count(), 0, 'no info banner on the overview')
  assert.equal(await lee.locator('[data-archive-project]').count(), 0)
  await lee.click('#rail [data-nav="projects"]')
  const card = lee.locator('.project-card').first()
  await card.locator('.cell').nth(2).click()
  await lee.locator('.example-label').first().waitFor()
  await lee.click('#rail [data-nav="projects"]')
  await card.hover()
  await card.locator('[data-archive-project]').click()
  const dialog = lee.locator('#confirm-dialog')
  await dialog.getByText('It has 2 open requests').waitFor()
  assert.equal(await dialog.locator('button[value="yes"]').textContent(), 'Close 2 open requests and archive')
  await dialog.locator('button[value="no"]').click()
  assert.equal(await lee.evaluate(() => window.outsourcing.D.projects[0].archived), '', 'cancel leaves it active')
  await card.hover()
  await card.locator('[data-archive-project]').click()
  await dialog.locator('button[value="yes"]').click()
  await notice(lee, 'Project archived; 2 open requests closed')
  await lee.getByRole('heading', {name: 'Start your first project'}).waitFor()
  await lee.click('[data-show-archived="1"]')
  await lee.getByRole('heading', {name: 'Archived projects'}).waitFor()
  await lee.click('[data-open-project]')
  await lee.locator('.archived-label').first().waitFor()
  assert.equal(await lee.locator('.title-actions [data-new-request]').count(), 0)
  await lee.getByText('Archived. Restore the project to act on it.').waitFor()
  await lee.click('[data-nav="requests"]')
  assert.equal(await lee.locator('.banner.info').count(), 0, 'no plan banner on Requests')
  await lee.click('[data-nav="overview"]')
  await lee.click('.title-actions [data-restore-project]')
  await notice(lee, 'Project restored')
  assert.equal(await lee.locator('.archived-label').count(), 0)
  assert.deepEqual(errors, [])
})
