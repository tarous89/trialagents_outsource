// The Claude panel: dist/outsource-claude.html in Chromium under Claude's sandbox CSP, connected to a simulated host
// (ext-apps AppBridge) that forwards tool calls to the real MCP endpoint and store on PGlite.
// Skipped when Playwright is not installed.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {PGlite} from '@electric-sql/pglite'
import {hostDb} from './host-db.mjs'
import {outsource} from '../app/server/store.mjs'
import {outsourceHttp, claudeResource} from '../mcp/http.mjs'
import {claudeWidgetUri} from '../mcp/tools.mjs'

let chromium = null
try { chromium = createRequire(import.meta.url)('playwright').chromium } catch {
  try { chromium = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright').chromium } catch {}
}

test('Claude shows the workspace in its own view: Open app, Ask Claude, drafts in the send drawer, the screen and chat changes', {skip: !chromium && 'Playwright is not installed'}, async t => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/build.mjs', import.meta.url))])
  const widget = await readFile(new URL('../dist/outsource-claude.html', import.meta.url), 'utf8')
  // One self-contained document: no script or stylesheet loads from the app (the sandbox CSP below also blocks requests).
  assert.ok(!/<script[^>]+src=|<link[^>]+stylesheet/i.test(widget))

  const pg = new PGlite(); t.after(() => pg.close())
  await pg.exec(await readFile(new URL('../app/server/schema.sql', import.meta.url), 'utf8'))
  // The host's account records: Personal and Support work inside the panel.
  const profile = {email: 'sam@example.com', firstName: 'Sam', lastName: 'Example', organization: ''}, supportMessages = []
  const account = {read: async () => profile, save: async (u, x) => Object.assign(profile, x), support: async (u, message) => { supportMessages.push(message) }}
  const store = outsource(hostDb(pg), {account})
  const user = {id: 'u:panel', email: 'sam@example.com', firstName: 'Sam', lastName: 'Example'}
  const sources = []
  const serve = outsourceHttp({authorize: async () => user, run: (u, r, source) => { sources.push(source); return store(u, r, source) }, readWidget: async () => widget})
  async function mcp(method, params) {
    const res = await serve(new Request(claudeResource, {method: 'POST', headers: {authorization: 'Bearer x', 'content-type': 'application/json', accept: 'application/json, text/event-stream'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params})}))
    const raw = await res.text(), json = JSON.parse(raw.startsWith('{') ? raw : raw.split('\n').find(l => l.startsWith('data: ')).slice(6))
    assert.ifError(json.error); return json.result
  }
  const claude = (name, args) => mcp('tools/call', {name, arguments: args})
  // The panel's address names its content, so Claude fetches a changed panel instead of the copy it kept;
  // earlier addresses still open older conversations, with the current panel.
  const {createHash} = await import('node:crypto')
  const uri = 'ui://trialagents-outsource/claude-workspace-' + createHash('sha256').update(widget).digest('hex').slice(0, 12) + '.html'
  const listed = (await mcp('tools/list', {})).tools.find(x => x.name === 'open_outsource')
  assert.equal(listed._meta.ui.resourceUri, uri)
  assert.deepEqual((await mcp('resources/list', {})).resources.map(r => r.uri), [uri])
  assert.ok(!(await mcp('tools/list', {})).tools.some(x => x._meta?.ui?.resourceUri === claudeWidgetUri))
  const {contents: [resource]} = await mcp('resources/read', {uri})
  assert.equal(resource.text, widget)
  // Claude opens it in the side panel by itself: the preference is on the resources/read item.
  assert.equal(resource._meta.ui.preferredDisplayMode, 'fullscreen')
  for (const old of ['v1', 'v2', 'v3', '0123456789ab']) assert.equal((await mcp('resources/read', {uri: 'ui://trialagents-outsource/claude-workspace-' + old + '.html'})).contents[0].text, widget)

  // Claude opens the example project's vendors.
  const first = await claude('open_outsource', {})
  const {workspace, workspace_context, projects} = first.structuredContent.result
  const ex = projects[0].id
  const opened = await claude('open_outsource', {project: ex, screen: 'vendors'})
  const instance = opened.structuredContent.result.panel_instance

  const host = await build({stdin: {resolveDir: process.cwd(), contents: `
    import {AppBridge, PostMessageTransport} from '@modelcontextprotocol/ext-apps/app-bridge';
    const iframe = document.querySelector('iframe'), modes = ['inline', 'fullscreen'];
    const bridge = new AppBridge(null, {name: 'test', version: '1'}, {serverTools: {}, openLinks: {}, message: {text: {}}}, {hostContext: {displayMode: 'inline', availableDisplayModes: modes}});
    bridge.onrequestdisplaymode = async ({mode}) => { await window.modeRequested(mode); bridge.setHostContext({displayMode: mode, availableDisplayModes: modes}); return {mode} };
    bridge.oncalltool = p => window.dispatch(p);
    bridge.onopenlink = p => window.opened(p.url).then(() => ({}));
    bridge.onmessage = p => window.sent(p).then(() => ({}));
    window.sendResult = r => bridge.sendToolResult(r);
    bridge.oninitialized = () => bridge.sendToolResult(${JSON.stringify({content: opened.content, structuredContent: opened.structuredContent, _meta: opened._meta})});
    bridge.connect(new PostMessageTransport(iframe.contentWindow, iframe.contentWindow)).then(() => iframe.src = '/widget');`}, bundle: true, write: false, format: 'iife'})
  const browser = await chromium.launch(); t.after(() => browser.close())
  const page = await browser.newPage({viewport: {width: 1300, height: 900}, deviceScaleFactor: process.env.SHOTS ? 2 : 1}), links = [], messages = [], calls = [], errors = [], modes = []
  page.on('pageerror', e => errors.push(e.message))
  await page.exposeFunction('sent', p => { messages.push(p) })
  await page.exposeFunction('opened', u => { links.push(u) })
  await page.exposeFunction('modeRequested', m => { modes.push(m) })
  await page.exposeFunction('dispatch', async p => { calls.push(p.arguments?.request?.op ?? p.name); return claude(p.name, p.arguments) })
  // Claude's sandbox: no external origins.
  const csp = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src data:; connect-src 'none'; frame-src blob: data:"
  await page.route('https://host.example/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/widget') return route.fulfill({contentType: 'text/html', headers: {'Content-Security-Policy': csp}, body: resource.text})
    if (path === '/host.js') return route.fulfill({contentType: 'application/javascript', body: host.outputFiles[0].text})
    return route.fulfill({contentType: 'text/html', body: '<style>*{margin:0}iframe{width:100vw;height:100vh;border:none}</style><iframe></iframe><script src="/host.js"></script>'})
  })
  await page.goto('https://host.example/')
  const frame = page.frameLocator('iframe'), inFrame = () => page.frames().find(f => f.url().endsWith('/widget'))
  await frame.locator('h1', {hasText: 'Vendors'}).waitFor({timeout: 10000}).catch(e => { throw new Error(JSON.stringify({errors, calls}), {cause: e}) })
  assert.deepEqual(calls.slice(0, 2), ['activity.latest', 'bootstrap'])
  assert.ok(calls.every(c => c === 'bootstrap' || c === 'project.read' || c === 'screen.save' || c === 'activity.latest'), calls.join())
  assert.ok(await frame.getByText('PSI CRO').first().isVisible())
  const shot = async name => { if (process.env.SHOTS) await new Promise(r => setTimeout(r, 600)), await page.screenshot({path: process.env.SHOTS + '/' + name + '.png'}) }
  await shot('claude-vendors')
  // For comparison with the ChatGPT panel's shots: the same screen at the side panel's widths.
  if (process.env.SHOTS) { for (const width of [420, 760]) { await page.setViewportSize({width, height: 900}); await shot('claude-vendors-' + width) } await page.setViewportSize({width: 1300, height: 900}) }
  await inFrame().evaluate(() => window.outsourcing.navigate({hash: 'settings/App'}))
  await shot('claude-settings')
  // Personal and Support open in the panel itself, not on the website.
  await inFrame().evaluate(() => window.outsourcing.navigate({hash: 'settings/Personal'}))
  await frame.locator('[data-save-account] [name=organization]').fill('Example Bio')
  await frame.locator('[data-save-account] button[type=submit]').click()
  await frame.locator('#notice', {hasText: 'Details saved'}).waitFor()
  assert.equal(profile.organization, 'Example Bio')
  await inFrame().evaluate(() => window.outsourcing.navigate({hash: 'settings/Support'}))
  await frame.locator('[data-support] textarea').fill('How do I add a second workspace?')
  await frame.locator('[data-support] button[type=submit]').click()
  await frame.getByText('Message received.').waitFor()
  assert.deepEqual(supportMessages, ['How do I add a second workspace?'])
  // Billing states the plan; no plans, prices, badges or plan buttons in the panel.
  await inFrame().evaluate(() => window.outsourcing.navigate({hash: 'settings/Billing'}))
  await frame.getByText(/This workspace is on \w+\./).waitFor()
  assert.doesNotMatch(await inFrame().evaluate(() => document.body.innerText), /€|Most popular|Choose|Upgrade|See plans|Compare plans|per month/)
  assert.equal(await frame.locator('.pkg, [data-plan], [data-billing-portal], [data-settings-go="Billing"]').count(), 0)
  await inFrame().evaluate(hash => window.outsourcing.navigate({hash}), ex + '/vendors')

  // Header: Open app only, at the same screen.
  const header = frame.locator('#pipeline-header .assistant-link')
  assert.deepEqual(await header.allInnerTexts(), ['Open app'])
  await header.click()
  await page.waitForFunction(() => true)
  for (let i = 0; i < 20 && !links.length; i++) await new Promise(r => setTimeout(r, 100))
  assert.equal(links[0], 'https://outsource.trialagents.com/?workspace=' + workspace + '#' + ex + '/vendors')

  // Ask Claude (here on the empty Custom views tab) sends the prepared request into the chat with where the user is.
  await inFrame().evaluate(hash => window.outsourcing.navigate({hash}), ex + '/assessment/views')
  await frame.locator('[data-handoff="Claude"]').first().click()
  for (let i = 0; i < 20 && !messages.length; i++) await new Promise(r => setTimeout(r, 100))
  const said = messages[0].content[0].text
  assert.match(said, /^Create a custom view for “Phase 2 CRO for EX-204 in NSCLC”/)
  assert.ok(said.includes('panel_instance ' + instance) && said.includes('screen assessment'), said)
  assert.equal(await frame.locator('[data-handoff="Claude"]').first().innerText(), 'Ask Claude')
  assert.equal(await frame.locator('[data-handoff="ChatGPT"]').count(), 0)

  // The screen reaches Claude, with the vendor open.
  await inFrame().evaluate(hash => window.outsourcing.navigate({hash}), ex + '/vendors')
  await frame.getByText('PSI CRO').first().click()
  const screenNow = async (panel_instance = instance) => (await claude('read_outsource', {what: 'screen', workspace, workspace_context, panel_instance})).structuredContent?.result
  let sc
  for (let i = 0; i < 30; i++) { sc = await screenNow(); if (sc?.open_vendor) break; await new Promise(r => setTimeout(r, 200)) }
  assert.equal(sc.screen, 'vendors'); assert.equal(sc.project.name, 'Phase 2 CRO for EX-204 in NSCLC'); assert.ok(sc.open_vendor)
  await inFrame().evaluate(() => document.getElementById('drawer').close())

  // A change made in the chat appears without reloading.
  await claude('edit_outsource_project', {workspace, workspace_context, project: ex, request_id: randomUUID(), action: 'save_vendor', details: {name: 'Novotech', sources: ['You']}})
  assert.equal(await frame.getByText('Novotech').count(), 0)
  await frame.getByText('Novotech').first().waitFor({timeout: 12000})

  // open_outsource with email opens the send drawer with Claude's draft; the user's edit reaches Claude.
  const psi = (await claude('read_outsource', {workspace, workspace_context, what: 'project', project: ex})).structuredContent.result.vendors.find(v => v.name === 'PSI CRO').id
  const prepared = await claude('open_outsource', {workspace, project: ex, email: {action: 'remind', vendor: psi, message: 'Dear Elena, a short reminder from Claude.'}})
  assert.ok(!prepared.isError, prepared.content[0].text)
  await page.evaluate(r => window.sendResult(r), {content: prepared.content, structuredContent: prepared.structuredContent, _meta: prepared._meta})
  const body = frame.locator('#msg-body')
  await body.waitFor({timeout: 8000})
  assert.equal(await body.inputValue(), 'Dear Elena, a short reminder from Claude.')
  await body.fill('Dear Elena, edited by me.')
  await shot('claude-draft')
  // Each result that shows the panel names a new panel instance; the panel reports under the latest one.
  const latestPanel = prepared.structuredContent.result.panel_instance
  for (let i = 0; i < 30; i++) { sc = await screenNow(latestPanel); if (sc?.text?.['msg-body'] === 'Dear Elena, edited by me.') break; await new Promise(r => setTimeout(r, 200)) }
  assert.equal(sc.text['msg-body'], 'Dear Elena, edited by me.'); assert.match(sc.drawer.title, /Send reminder/)
  // Sending from the example project is refused before anything is emailed.
  await frame.locator('[data-send-message]').click()
  await frame.getByText('Emails are off in the example project').waitFor()

  assert.deepEqual(errors, [])
  // Claude refuses a mode request without a click, so the view makes none; the resource's preference does it.
  assert.deepEqual(modes, [])
  assert.ok(sources.includes('Claude workspace') && sources.includes('Claude'))
  assert.equal((await pg.query('SELECT count(*)::int AS n FROM outsource.mail')).rows[0].n, 0)
})
