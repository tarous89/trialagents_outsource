// The MCP endpoints end to end (Claude at /outsource/claude, ChatGPT at /outsource/chatgpt): HTTP, OAuth challenge, tool
// lists, workspace_context, panel instances and addresses, attachments, and each tool against the real store on PGlite.
import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {randomUUID, createHash} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import {hostDb} from './host-db.mjs'
import {outsource} from '../app/server/store.mjs'
import {index} from '../app/server/directory.mjs'
import {outsourceHttp, protectedResource, claudeResource, chatgptResource, claudeDomain} from '../mcp/http.mjs'
import {invoke, invokeWorkspaceRequest} from '../mcp/tools.mjs'
import {chatgptOperations} from '../mcp/chatgpt-operations.mjs'

const pg = new PGlite()
const db = hostDb(pg)
const fixture = {updated: '2026-10-09', fields: {services: ['Clinical monitoring', 'Data management'], country_codes: ['ES', 'FR'], therapeutic_areas: ['Solid Tumor Oncology', 'Neurology'], modalities: ['Small molecule'], phase: ['2', '3']},
  trials: [{country_codes: [0], therapeutic_areas: [0], modalities: [0], phase: [0]}, {country_codes: [1], therapeutic_areas: [0], modalities: [0], phase: [0]}],
  companies: [{name: 'Alpha CRO', slug: 'alpha', aliases: [], entries: [[0, [0]], [1, [0, 1]]]}, {name: 'Beta Research', slug: 'beta', aliases: [], entries: [[1, [0]]]}]}
const store = outsource(db, {directory: async () => index(fixture)})
const people = {member: {id: 'u:claude', email: 'sam@example.com', firstName: 'Sam', lastName: 'Example'}}
const serve = outsourceHttp({authorize: async (token, audience) => audience === claudeResource ? people[token] ?? null : null,
  run: store, readWidget: async () => '<!doctype html><title>Outsource</title>'})
const post = (method, params, token = 'member', url = claudeResource) => serve(new Request(url, {method: 'POST',
  headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json', accept: 'application/json, text/event-stream'},
  body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params})}))
async function rpc(method, params) {
  const res = await post(method, params), raw = await res.text()
  assert.equal(res.status, 200, raw)
  const json = JSON.parse(raw.startsWith('{') ? raw : raw.split('\n').find(l => l.startsWith('data: ')).slice(6))
  assert.ifError(json.error); return json.result
}
const call = (name, args) => rpc('tools/call', {name, arguments: args})
const result = r => r.structuredContent?.result
const audit = async () => (await pg.query('SELECT action,source FROM outsource.audit ORDER BY id')).rows

before(async () => { await pg.exec(await readFile(new URL('../app/server/schema.sql', import.meta.url), 'utf8')) })
after(() => pg.close())

test('endpoint: OAuth challenge, discovery and the tool list Claude sees', async () => {
  const unauth = await post('tools/list', {}, 'nobody')
  assert.equal(unauth.status, 401)
  assert.ok(unauth.headers.get('www-authenticate').includes('https://mcp.trialagents.com/.well-known/oauth-protected-resource/outsource/claude'))
  assert.equal((await post('tools/list', {}, 'member', 'https://mcp.trialagents.com/outsource/other')).status, 404)
  const discovery = await protectedResource(undefined, claudeResource).json()
  assert.equal(discovery.resource, claudeResource); assert.deepEqual(discovery.scopes_supported, ['mcp:tools'])

  const {tools} = await rpc('tools/list', {})
  assert.ok(tools.every(t => t.title && t.annotations && t.securitySchemes))
  const model = tools.filter(t => !t._meta?.ui?.visibility?.includes('app'))
  // Four tools for few permissions: open and read, one edit tool and one email tool; the panel's own tool is hidden from the model.
  assert.deepEqual(model.map(t => t.name), ['open_outsource', 'read_outsource', 'edit_outsource_project', 'send_outsource_email'])
  assert.deepEqual(model.filter(t => !t.annotations.readOnlyHint).map(t => t.name).sort(), ['edit_outsource_project', 'send_outsource_email'])
  assert.ok(model.filter(t => t.annotations.readOnlyHint).every(t => !t.annotations.destructiveHint && !t.annotations.openWorldHint))
  assert.equal(tools.find(t => t.name === 'send_outsource_email').annotations.openWorldHint, true)
  assert.deepEqual(tools.filter(t => !model.includes(t)).map(t => t.name), ['outsource_workspace_request'])
  assert.deepEqual(tools.filter(t => t._meta?.ui?.resourceUri).map(t => t.name).sort(), ['open_outsource'])

  const {resources} = await rpc('resources/list', {})
  assert.equal(resources[0].mimeType, 'text/html;profile=mcp-app')
  assert.equal(resources[0]._meta.ui.domain, claudeDomain(claudeResource)); assert.match(resources[0]._meta.ui.domain, /^[0-9a-f]{32}\.claudemcpcontent\.com$/)
  const {contents} = await rpc('resources/read', {uri: resources[0].uri})
  assert.match(contents[0].text, /<title>Outsource/)
})

test('the workspace comes first; reads, vendor search, edits, views and emails run as the person, recorded as Claude', async () => {
  // Without workspace_context nothing but open/read runs.
  const early = await call('read_outsource', {what: 'projects'})
  assert.equal(early.isError, true); assert.match(early.content[0].text, /with open_outsource now/)

  const opened = await call('open_outsource', {})
  const {workspace, workspace_context, panel_instance, projects} = result(opened)
  assert.ok(workspace_context && panel_instance && workspace)
  assert.equal(opened._meta.outsource.screen, 'projects'); assert.equal(opened._meta.outsource.panel_instance, panel_instance)
  assert.equal(projects.length, 1); assert.equal(projects[0].example, true)
  assert.deepEqual(JSON.parse(opened.content[0].text), opened.structuredContent)
  const ex = projects[0].id, ctx = {workspace, workspace_context}
  const ok = async (name, args) => { const r = await call(name, {...ctx, ...args}); assert.ok(!r.isError, name + ': ' + r.content?.[0]?.text); return result(r) }
  const err = async (name, args) => { const r = await call(name, {...ctx, ...args}); assert.equal(r.isError, true, name); return r.content[0].text }

  const exRead = await ok('read_outsource', {what: 'project', project: ex})
  assert.equal(exRead.project.example, true)
  assert.deepEqual(exRead.vendors.slice(0, 2).map(v => [v.name, v.request?.state]), [['ICON', 'submitted'], ['Medpace', 'submitted']])
  const icon = exRead.vendors[0].id
  const detail = await ok('read_outsource', {what: 'vendor', project: ex, vendor: icon})
  assert.ok(detail.answers.length > 0 && detail.prices.length > 0 && detail.ratings.length === 6)
  assert.ok((await ok('read_outsource', {what: 'responses', project: ex})).submitted.includes('Medpace'))

  // Vendor search: the directory, with its coverage and a hint when a filter matches nothing.
  const found = await ok('read_outsource', {what: 'directory', services: ['monitoring'], therapeutic_areas: ['oncology'], phases: ['2']})
  assert.deepEqual(found.results.map(r => [r.name, r.matching_trials]), [['Alpha CRO', 2], ['Beta Research', 1]])
  assert.match(found.coverage, /does not cover/); assert.match(found.next_hint, /other sources/)
  assert.match((await ok('read_outsource', {what: 'directory', therapeutic_areas: ['cardiology']})).next_hint, /match no directory tag/)

  // A project of their own, its scope, a suggested vendor with sources, and a qualification check.
  const created = await ok('edit_outsource_project', {action: 'create_project', request_id: randomUUID(), name: 'CRO for EX-310', description: 'Phase 2 in NSCLC'})
  const project = created.project
  const scope = {summary: 'Phase 2', geography: 'ES, FR', deliverables: [{id: 'd1', text: 'Monitoring', level: 'Required'}],
    qualifications: [{id: 'q1', text: 'Oncology Phase 2 experience', level: 'Required'}, {id: 'q2', text: 'GCP audit in 3 years', level: 'Preferred'}], criteria: [{id: 'c1', text: 'Approach'}]}
  const stale = await err('edit_outsource_project', {action: 'update_project', request_id: randomUUID(), project, revision: 5, scope})
  assert.match(stale, /changed/)
  assert.equal((await ok('edit_outsource_project', {action: 'update_project', request_id: randomUUID(), project, revision: created.revision, scope})).revision, 1)
  const save = {action: 'save_vendor', request_id: randomUUID(), project, details: {name: 'Alpha CRO', country: 'DE', sources: ['TrialAgents CRO directory: 2 matching trials']}}
  const alpha = (await ok('edit_outsource_project', save)).vendor
  assert.equal((await ok('edit_outsource_project', save)).vendor, alpha) // the same request_id is a safe retry
  await ok('edit_outsource_project', {action: 'check_qualifications', request_id: randomUUID(), project, vendor: alpha, fit: {q1: {result: 'Meets', note: 'Directory: 2 Phase 2 oncology trials'}}})
  await ok('edit_outsource_project', {action: 'check_qualifications', request_id: randomUUID(), project, vendor: alpha, fit: {q2: {result: 'Unknown'}}})
  let mine = await ok('read_outsource', {what: 'project', project})
  assert.equal(mine.vendors.length, 1)
  assert.deepEqual(mine.vendors[0].suggested.sources, ['TrialAgents CRO directory: 2 matching trials']); assert.equal(mine.vendors[0].suggested.by, 'Claude')
  assert.deepEqual(mine.vendors[0].fit, {q1: ['Meets', 'Directory: 2 Phase 2 oncology trials'], q2: ['Unknown', '']})
  // Updating keeps what is not given, and adds contact IDs.
  await ok('edit_outsource_project', {action: 'save_vendor', request_id: randomUUID(), project, vendor: alpha, details: {contacts: [{firstName: 'Rosa', lastName: 'Diaz', email: 'rosa@alpha.example'}]}})
  mine = await ok('read_outsource', {what: 'project', project})
  assert.equal(mine.vendors[0].country, 'DE'); assert.match(mine.vendors[0].contacts[0].id, /^c\w+$/); assert.ok(mine.vendors[0].fit.q1)
  // First and last names are kept apart; name is the two joined, for emails and lists.
  assert.deepEqual([mine.vendors[0].contacts[0].firstName, mine.vendors[0].contacts[0].lastName, mine.vendors[0].contacts[0].name], ['Rosa', 'Diaz', 'Rosa Diaz'])

  const draft = {title: 'Phase 2 proposal', weeks: 3, sections: [{id: 's1', name: 'Approach', questions: [{id: 'k1', type: 'long_text', text: 'Your monitoring approach?'},
    {id: 'k2', type: 'pricing', text: 'Price', per: 'deliverable', deliverables: ['d1']}]}]}
  const rq = await ok('edit_outsource_project', {action: 'save_request', request_id: randomUUID(), project, request_body: draft})
  assert.match(await err('edit_outsource_project', {action: 'save_request', request_id: randomUUID(), project, request: rq.request, request_body: draft}), /needs revision/)
  assert.match(await err('edit_outsource_project', {action: 'rate', request_id: randomUUID(), project, vendor: alpha, criterion: 'c1', rating: 'Strong'}), /has no request/)

  // Custom views: a live view saved, verified and shown; markup and stale versions refused.
  const prep = await ok('read_outsource', {what: 'view_guide', project: ex})
  assert.equal(prep.datasets.vendors.rows, 9); assert.match(prep.procedure, /live/)
  const view = await ok('edit_outsource_project', {project: ex, request_id: randomUUID(), action: 'create_view', title: 'Finalist prices', summary: 'Totals', view_kind: 'Chart', renderer: 'live',
    query: {dataset: 'prices', group: 'vendor', sum: 'amount'}})
  assert.equal(view.verified, true); assert.equal(view.version, 1); assert.equal(view.rows, 2)
  assert.match(await err('edit_outsource_project', {project: ex, request_id: randomUUID(), action: 'create_view', title: 'Bad', renderer: 'static', presentation: '<script>alert(1)</script>'}), /cannot contain scripts/)
  assert.match(await err('edit_outsource_project', {project: ex, request_id: randomUUID(), action: 'update_view', view: view.view, version: 7, title: 'X', renderer: 'live', query: {dataset: 'vendors'}}), /changed since you read it/)
  assert.deepEqual((await ok('read_outsource', {what: 'views', project: ex})).views.map(v => [v.title, v.by]), [['Finalist prices', 'Claude']])
  assert.equal((await ok('read_outsource', {what: 'view', project: ex, view: view.view})).data.groups.length, 2)

  // Emails: never from the example project, a paid plan otherwise, and only to vendors with contacts.
  assert.match(await err('send_outsource_email', {project: ex, request_id: randomUUID(), action: 'remind', vendor: exRead.vendors[2].id, message: 'Hi'}), /example project never emails/)
  assert.match(await err('send_outsource_email', {project, request_id: randomUUID(), action: 'send_request', request: rq.request, vendors: [{vendor: alpha}], message: 'Please respond'}), /not included in this workspace’s plan/)
  await pg.query("UPDATE outsource.workspace SET plan='premium',paid_until=now()+interval '1 month' WHERE id=$1", [workspace])
  const beta = (await ok('edit_outsource_project', {action: 'save_vendor', request_id: randomUUID(), project, details: {name: 'Beta Research'}})).vendor
  assert.match(await err('send_outsource_email', {project, request_id: randomUUID(), action: 'send_request', request: rq.request, vendors: [{vendor: beta}]}), /has no contacts/)
  // Prepare opens the drawer with the draft and sends nothing.
  const prepared = await call('open_outsource', {workspace, project, email: {action: 'send_request', request: rq.request, vendors: [alpha], message: 'Draft text'}})
  assert.deepEqual(prepared._meta.outsource.drawer, {kind: 'send_request', request: rq.request, vendors: [alpha], message: 'Draft text'})
  assert.equal(prepared._meta.outsource.screen, 'requests')
  assert.equal((await pg.query("SELECT count(*)::int AS n FROM outsource.mail WHERE template='vendorInvite'")).rows[0].n, 0)
  const sent = await ok('send_outsource_email', {project, request_id: randomUUID(), action: 'send_request', request: rq.request, vendors: [{vendor: alpha}], message: 'Please respond by the date shown.'})
  assert.equal(sent.sent, 1)
  const invite = (await pg.query("SELECT recipient,context FROM outsource.mail WHERE template='vendorInvite'")).rows
  assert.deepEqual(invite.map(m => [m.recipient, m.context.message]), [['rosa@alpha.example', 'Please respond by the date shown.']])

  // A directory add never emails vendors, including on repeat searches.
  const batch = await ok('edit_outsource_project', {action: 'create_project', request_id: randomUUID(), name: 'Directory batch'})
  const bulk = {action: 'add_directory_vendors', project: batch.project, filters: {services: ['monitoring'], therapeutic_areas: ['oncology'], phases: ['2']}, match_id: found.match_id, all: true}
  assert.equal((await ok('edit_outsource_project', {...bulk, request_id: randomUUID()})).added, 2)
  assert.equal((await ok('edit_outsource_project', {...bulk, request_id: randomUUID()})).skipped, 2)

  // Everything here was Claude's, apart from seeding the example project.
  assert.deepEqual([...new Set((await audit()).map(a => a.source))].sort(), ['Claude', 'system'])
})

test('the panel reports its screen; Claude reads it only with an instance from this conversation', async () => {
  const opened = result(await call('open_outsource', {}))
  const {workspace, workspace_context, panel_instance} = opened
  // The panel's own requests run through the app-only tool, recorded as Claude workspace.
  const panel = request => call('outsource_workspace_request', {request: {workspace, ...request}})
  const saved = await panel({op: 'screen.save', input: {instance: panel_instance, state: {project: 'p1', screen: 'vendors', vendor: 'v1', drawer: {kind: 'remind', message: 'Edited by the user'}}}})
  assert.ok(!saved.isError, saved.content?.[0]?.text)
  const screen = result(await call('read_outsource', {what: 'screen', workspace, workspace_context, panel_instance}))
  assert.equal(screen.screen, 'vendors'); assert.equal(screen.drawer.message, 'Edited by the user')
  const forged = panel_instance.split('.')[0] + '.' + 'A'.repeat(22)
  assert.match((await call('read_outsource', {what: 'screen', workspace, workspace_context, panel_instance: forged})).content[0].text, /not from this conversation/)
  assert.equal((await panel({op: 'team.accept', input: {token: 'x'.repeat(43)}})).isError, true)
  const latest = result(await panel({op: 'activity.latest'})).latest
  assert.match(latest, /^\d+$/)
  const pid = result(await call('read_outsource', {workspace, workspace_context, what: 'projects'})).projects.find(p => !p.example).id
  await panel({op: 'project.note', requestId: randomUUID(), input: {project: pid, text: 'Added in the panel'}})
  assert.ok(BigInt(result(await panel({op: 'activity.latest'})).latest) > BigInt(latest))
  assert.equal((await audit()).at(-1).source, 'Claude workspace')
})

test('Claude panels keep their addresses: named by content, earlier Claude addresses readable, ChatGPT ones not', async () => {
  const uri = 'ui://trialagents-outsource/claude-workspace-' + createHash('sha256').update('<!doctype html><title>Outsource</title>').digest('hex').slice(0, 12) + '.html'
  const {tools} = await rpc('tools/list', {})
  assert.equal(tools.find(t => t.name === 'open_outsource')._meta.ui.resourceUri, uri)
  assert.ok(tools.every(t => !Object.keys(t._meta ?? {}).some(k => k.startsWith('openai/'))))
  for (const old of [uri, 'ui://trialagents-outsource/claude-workspace.html', 'ui://trialagents-outsource/claude-workspace-v3.html'])
    assert.match((await rpc('resources/read', {uri: old})).contents[0].text, /<title>Outsource/)
  const res = await post('resources/read', {uri: 'ui://trialagents-outsource/chatgpt-workspace.html'}), raw = await res.text()
  assert.match(raw, /error/)
})

// ChatGPT: its own endpoint and OAuth audience on the same store, one tool per operation, its file attachments.
const chatgptPeople = {member: {id: 'u:chatgpt', email: 'kim@example.com', firstName: 'Kim', lastName: 'Example'}}
const requests = [], downloads = []
// ChatGPT's file store, simulated: a download_url on files.oaiusercontent.com that redirects to its blob storage.
const fetcher = async (url, init) => {
  downloads.push(url); assert.equal(init.redirect, 'manual')
  const u = new URL(url)
  if (u.hostname === 'files.oaiusercontent.com') return new Response(null, {status: 302, headers: {location: 'https://oaifiles.blob.core.windows.net/f/synopsis.pdf?sig=x'}})
  if (u.hostname === 'oaifiles.blob.core.windows.net') return new Response('%PDF-1.4 synopsis', {headers: {'content-type': 'application/pdf'}})
  return new Response('no', {status: 404})
}
const widget = '<!doctype html><title>Outsource for ChatGPT</title>'
const serveChatGPT = outsourceHttp({audience: chatgptResource, fetcher, readWidget: async () => widget,
  authorize: async (token, audience) => audience === chatgptResource ? chatgptPeople[token] ?? null : null,
  run: (u, r, source) => { requests.push({op: r.op, input: r.input, source}); return store(u, r, source) }})
const chatgptPost = (method, params, token = 'member', url = chatgptResource) => serveChatGPT(new Request(url, {method: 'POST',
  headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json', accept: 'application/json, text/event-stream'},
  body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params})}))
async function chatgptRpc(method, params) {
  const res = await chatgptPost(method, params), raw = await res.text()
  assert.equal(res.status, 200, raw)
  const json = JSON.parse(raw.startsWith('{') ? raw : raw.split('\n').find(l => l.startsWith('data: ')).slice(6))
  assert.ifError(json.error); return json.result
}
const chatgpt = (name, args) => chatgptRpc('tools/call', {name, arguments: args})

test('ChatGPT endpoint: its own OAuth audience, one tool per operation, the panel by content address', async () => {
  const unauth = await chatgptPost('tools/list', {}, 'nobody')
  assert.equal(unauth.status, 401)
  assert.ok(unauth.headers.get('www-authenticate').includes('https://mcp.trialagents.com/.well-known/oauth-protected-resource/outsource/chatgpt'))
  // A Claude token is not a ChatGPT token, and the other way round.
  assert.equal((await post('tools/list', {}, 'member', chatgptResource)).status, 404)
  assert.equal((await serveChatGPT(new Request(claudeResource, {method: 'POST'}))).status, 404)
  assert.equal((await protectedResource(undefined, chatgptResource).json()).resource, chatgptResource)

  const {tools} = await chatgptRpc('tools/list', {})
  const model = tools.filter(t => !t._meta?.ui?.visibility?.includes('app'))
  assert.deepEqual(model.map(t => t.name), ['open_outsource', ...chatgptOperations.keys(), 'send_outsource_email'])
  assert.ok(model.every(t => t.name.length <= 64 && /^[a-z_]+$/.test(t.name) && t.title && t.description && t.annotations && t.securitySchemes && t.inputSchema.type === 'object'))
  // Annotations by what each does: reads are read-only and closed; adds are not destructive; the email tool reaches the world.
  for (const [name, op] of chatgptOperations) {
    const a = tools.find(t => t.name === name).annotations
    assert.equal(a.readOnlyHint, op.effect === 'read', name)
    assert.equal(a.destructiveHint, op.effect === 'change', name)
    assert.equal(a.openWorldHint, op.world, name)
    assert.deepEqual(tools.find(t => t.name === name).inputSchema.required.filter(k => k !== 'workspace_context').sort(), [...op.required].sort(), name)
  }
  assert.deepEqual(tools.find(t => t.name === 'send_outsource_email').annotations, {...tools.find(t => t.name === 'send_outsource_email').annotations, readOnlyHint: false, destructiveHint: true, openWorldHint: true})
  // Files: declared where a user's attachment is taken.
  assert.deepEqual(tools.filter(t => t._meta?.['openai/fileParams']).map(t => [t.name, t._meta['openai/fileParams']]), [['save_outsource_request', ['file']], ['send_outsource_email', ['file']]])
  // OpenAI's submission check: every openai/fileParams entry resolves to an object (or array of objects).
  for (const t of tools) for (const k of t._meta?.['openai/fileParams'] ?? []) {
    assert.equal(t.inputSchema.properties[k].type, 'object', t.name + '.' + k)
    assert.deepEqual(t.inputSchema.properties[k].required, ['download_url', 'file_id'])
  }
  // The panel's own tool: callable from the view, hidden from the model.
  const own = tools.find(t => t.name === 'outsource_workspace_request')
  assert.equal(own._meta['openai/widgetAccessible'], true); assert.equal(own._meta['openai/visibility'], 'private')
  // The panel: one tool shows it, at an address named by its content.
  const uri = 'ui://trialagents-outsource/chatgpt-workspace-' + createHash('sha256').update(widget).digest('hex').slice(0, 12) + '.html'
  const shows = tools.filter(t => t._meta?.ui?.resourceUri)
  assert.deepEqual(shows.map(t => [t.name, t._meta.ui.resourceUri, t._meta['openai/outputTemplate']]), [['open_outsource', uri, uri]])
  const {resources: [r]} = await chatgptRpc('resources/list', {})
  assert.equal(r.uri, uri); assert.equal(r.mimeType, 'text/html;profile=mcp-app')
  assert.equal(r._meta['openai/widgetDomain'], 'https://outsource.trialagents.com')
  assert.deepEqual(r._meta['openai/widgetCSP'].connect_domains, []); assert.deepEqual(r._meta['openai/widgetCSP'].resource_domains, [])
  assert.deepEqual(r._meta['openai/ui'], {preferredDisplayMode: 'fullscreen', availableDisplayModes: ['fullscreen']})
  for (const old of [uri, 'ui://trialagents-outsource/chatgpt-workspace.html', 'ui://trialagents-outsource/chatgpt-workspace-0123456789ab.html'])
    assert.equal((await chatgptRpc('resources/read', {uri: old})).contents[0].text, widget)
  assert.match(await (await chatgptPost('resources/read', {uri: 'ui://trialagents-outsource/claude-workspace.html'})).text(), /error/)
  const init = await chatgptRpc('initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'test', version: '1'}})
  assert.match(init.instructions, /read_outsource_screen/); assert.match(init.instructions, /Drafted by ChatGPT/)
})

test('ChatGPT: operations run the shared handlers as the person, recorded as ChatGPT; attachments come from its file store', async () => {
  const early = await chatgpt('list_outsource_projects', {})
  assert.equal(early.isError, true); assert.match(early.content[0].text, /open_outsource/)
  const opened = result(await chatgpt('open_outsource', {}))
  const {workspace, workspace_context, panel_instance, projects} = opened
  const ex = projects[0].id, ctx = {workspace, workspace_context}
  const ok = async (name, args) => { const r = await chatgpt(name, {...ctx, ...args}); assert.ok(!r.isError, name + ': ' + r.content?.[0]?.text); return result(r) }
  const err = async (name, args) => { const r = await chatgpt(name, {...ctx, ...args}); assert.equal(r.isError, true, name); return r.content[0].text }

  assert.equal((await ok('list_outsource_projects', {})).projects.length, 1)
  const exRead = await ok('read_outsource_project', {project: ex})
  assert.ok((await ok('read_outsource_vendor', {project: ex, vendor: exRead.vendors[0].id})).answers.length > 0)
  assert.match(await err('read_outsource_project', {}), /needs project/)
  assert.match(await err('read_outsource_project', {project: ex, what: 'vendor'}), /does not take what/)

  const created = await ok('create_outsource_project', {request_id: randomUUID(), name: 'CRO for EX-311'})
  const project = created.project
  const vendor = (await ok('add_outsource_vendor', {request_id: randomUUID(), project, details: {name: 'Alpha CRO', sources: ['Web search']}})).vendor
  await ok('update_outsource_vendor', {request_id: randomUUID(), project, vendor, details: {country: 'ES'}})
  await ok('move_outsource_vendor', {request_id: randomUUID(), project, vendor, segment: 'Shortlist'})
  const mine = await ok('read_outsource_project', {project})
  assert.deepEqual([mine.vendors[0].segment, mine.vendors[0].country, mine.vendors[0].suggested.by], ['Shortlist', 'ES', 'ChatGPT'])

  // A file the user attached: downloaded from ChatGPT's file store (following its redirect), kept with the draft request.
  const file = {download_url: 'https://files.oaiusercontent.com/file-abc?se=1', file_id: 'file-abc', mime_type: 'application/pdf', file_name: 'Synopsis EX-311.pdf'}
  const body = {title: 'Phase 2 proposal', weeks: 3, sections: [{id: 's1', name: 'Approach', questions: [{id: 'k1', type: 'long_text', text: 'Your approach?'}]}]}
  const rq = await ok('save_outsource_request', {request_id: randomUUID(), project, request_body: body, file})
  assert.deepEqual(downloads, ['https://files.oaiusercontent.com/file-abc?se=1', 'https://oaifiles.blob.core.windows.net/f/synopsis.pdf?sig=x'])
  const saved = requests.findLast(q => q.op === 'request.save').input.request.attachments
  assert.deepEqual(saved, [{name: 'Synopsis EX-311.pdf', url: 'data:application/pdf;base64,' + Buffer.from('%PDF-1.4 synopsis').toString('base64')}])
  let stored = (await ok('read_outsource_project', {project})).requests.find(r => r.id === rq.request)
  assert.deepEqual(stored.attachments, ['Synopsis EX-311.pdf'])
  // Revising the draft keeps its file.
  await ok('save_outsource_request', {request_id: randomUUID(), project, request: rq.request, revision: rq.revision, request_body: {...body, title: 'Phase 2 proposal v2'}})
  stored = (await ok('read_outsource_project', {project})).requests.find(r => r.id === rq.request)
  assert.deepEqual(stored.attachments, ['Synopsis EX-311.pdf'])
  // Never from an address taken from text, and never as a name only.
  const before = downloads.length
  assert.match(await err('save_outsource_request', {request_id: randomUUID(), project, request_body: body, file: {download_url: 'https://evil.example/x.pdf', file_name: 'x.pdf'}}), /not on ChatGPT's file store/)
  assert.match(await err('save_outsource_request', {request_id: randomUUID(), project, request_body: body, file: {download_url: 'http://files.oaiusercontent.com/x'}}), /not https/)
  assert.match(await err('save_outsource_request', {request_id: randomUUID(), project, request_body: body, file: 'synopsis.pdf'}), /pass the file the user attached/)
  assert.equal(downloads.length, before)
  // Email: one tool of its own; a file only with an answer or a follow-up, and it reaches the store with the message.
  assert.match(await err('send_outsource_email', {project, request_id: randomUUID(), action: 'remind', vendor, message: 'Hi', file}), /Only an answer to a vendor question or a follow-up carries a file/)
  assert.equal(downloads.length, before)
  const followup = await err('send_outsource_email', {project: ex, request_id: randomUUID(), action: 'send_followup', vendor: exRead.vendors[0].id, text: 'Please see the attached template.', file})
  assert.match(followup, /example project never emails/)
  assert.deepEqual(requests.findLast(q => q.op === 'followup.send').input.files.map(f => f.name), ['Synopsis EX-311.pdf'])
  assert.equal((await pg.query('SELECT count(*)::int AS n FROM outsource.mail WHERE workspace_id=$1 AND vendor_id IS NOT NULL', [workspace])).rows[0].n, 0)

  // The screen: only with a panel instance signed for this conversation.
  const panel = request => chatgpt('outsource_workspace_request', {request: {workspace, ...request}})
  assert.ok(!(await panel({op: 'screen.save', input: {instance: panel_instance, state: {project, screen: 'vendors'}}})).isError)
  assert.equal((await ok('read_outsource_screen', {panel_instance})).screen, 'vendors')
  assert.match(await err('read_outsource_screen', {panel_instance: panel_instance.split('.')[0] + '.' + 'A'.repeat(22)}), /not from this conversation/)
  await panel({op: 'project.note', requestId: randomUUID(), input: {project, text: 'From the panel'}})

  // Edits never show the panel again; open_outsource does.
  const note = await chatgpt('add_outsource_note', {...ctx, request_id: randomUUID(), project, text: 'Shortlist agreed'})
  assert.equal(note._meta?.outsource, undefined)
  assert.ok((await chatgpt('open_outsource', {workspace, project}))._meta.outsource.panel_instance)

  const batch = await ok('create_outsource_project', {request_id: randomUUID(), name: 'Directory batch', scope: {serviceIds: ['operations', 'monitoring']}})
  assert.equal(batch.vendorChanges.added, 2)
  assert.match(batch.url, /\/vendors$/)
  const clear = await ok('update_outsource_project', {request_id: randomUUID(), project: batch.project, revision: batch.revision, scope: {serviceIds: []}})
  assert.equal(clear.vendorChanges.removed, 2)
  const filters = {services: ['operations', 'monitoring']}
  const matches = await ok('search_outsource_directory', {...filters, limit: 1})
  assert.equal(matches.total, 2)
  const bulk = {project: batch.project, filters, match_id: matches.match_id}
  assert.equal((await ok('add_outsource_vendors', {...bulk, request_id: randomUUID(), positions: [matches.results[0].position]})).added, 1)
  const all = await ok('add_outsource_vendors', {...bulk, request_id: randomUUID(), all: true})
  assert.equal(all.added, 1)
  assert.equal(all.skipped, 1)

  // Everything here was ChatGPT's, and nothing named Claude.
  const mineAudit = (await pg.query('SELECT source FROM outsource.audit WHERE workspace_id=$1', [workspace])).rows.map(a => a.source)
  assert.deepEqual([...new Set(mineAudit)].sort(), ['ChatGPT', 'ChatGPT workspace', 'system'])
  assert.ok(requests.every(q => q.source === 'ChatGPT' || q.source === 'ChatGPT workspace'))
})

test('an unexpected failure is logged with a reference the result names, without personal data or row values', async () => {
  const lines = [], log = line => lines.push(line)
  // A database error as postgres.js raises it, from the first store request (bootstrap).
  const dbError = Object.assign(new Error('duplicate key value violates unique constraint "recipient_token_key"'), {name: 'PostgresError', code: '23505',
    constraint_name: 'recipient_token_key', table_name: 'recipient', detail: 'Key (token)=(secret-token) already exists.'})
  const ops = []
  const run = async request => { ops.push(request.op); throw dbError }
  const r = await invoke('open_outsource', {read: 'projects'}, run, {assistant: 'ChatGPT', log})
  assert.equal(r.isError, true); assert.equal(r.structuredContent.status, 500)
  const reference = /\(reference ([0-9a-f]{8})\)/.exec(r.content[0].text)?.[1]
  assert.ok(reference, r.content[0].text)
  assert.equal(lines.length, 1)
  const logged = JSON.parse(lines[0].replace(/^Outsource tool failed /, ''))
  assert.deepEqual({...logged, at: undefined, message: undefined}, {reference, assistant: 'ChatGPT', tool: 'open_outsource', op: 'bootstrap', error: 'PostgresError', code: '23505',
    constraint: 'recipient_token_key', table: 'recipient', at: undefined, message: undefined})
  assert.match(logged.message, /recipient_token_key/)
  assert.doesNotMatch(lines[0], /secret-token|sam@example|u:claude/)
  // Refusals (4xx) say what is wrong and are not logged.
  const refused = await invoke('open_outsource', {}, async () => { throw Object.assign(new Error('Workspace access unavailable'), {status: 403}) }, {log})
  assert.equal(refused.content[0].text, 'Workspace access unavailable'); assert.equal(lines.length, 1)
  // The panel's requests too.
  const panel = await invokeWorkspaceRequest({request: {op: 'project.read', workspace: randomUUID(), input: {}}}, run, {assistant: 'Claude', log})
  assert.match(panel.content[0].text, /^Outsource request failed \(reference [0-9a-f]{8}\)$/)
  assert.equal(JSON.parse(lines[1].replace(/^Outsource tool failed /, '')).op, 'project.read')
})

test('archiving from either assistant names the open requests and runs nothing until the user agrees; restoring reopens the project', async () => {
  for (const assistant of ['Claude', 'ChatGPT']) {
    const person = {id: 'u:archive-' + assistant, email: assistant.toLowerCase() + '-archive@example.com', firstName: 'Lee', lastName: 'Example'}
    const run = r => store(person, r, assistant)
    const call = (name, args) => invoke(name, {request_id: randomUUID(), ...args}, run, {assistant})
    const opened = (await invoke('open_outsource', {read: 'projects'}, run, {assistant})).structuredContent.result, ex = opened.projects[0].id
    const archive = assistant === 'ChatGPT' ? a => call('archive_outsource_project', a) : a => call('edit_outsource_project', {action: 'archive_project', ...a})
    const restore = assistant === 'ChatGPT' ? a => call('restore_outsource_project', a) : a => call('edit_outsource_project', {action: 'restore_project', ...a})
    const refused = await archive({project: ex})
    assert.equal(refused.isError, true); assert.equal(refused.structuredContent.status, 409)
    assert.match(refused.content[0].text, /2 open requests \(.*PSI.*\)|2 open requests \(.*Parexel.*\)/)
    assert.match(refused.content[0].text, /This call has not run/)
    const listed = async () => (await store(person, {op: 'bootstrap'})).projects.find(p => p.id === ex).archived_at
    assert.equal(await listed(), null, 'nothing archived before the user agrees')
    const done = (await archive({project: ex, close_open_requests: true})).structuredContent.result
    assert.deepEqual([done.archived, done.closed_requests], [true, 2])
    assert.ok(await listed())
    const seen = (await invoke('open_outsource', {read: 'projects'}, run, {assistant})).structuredContent.result.projects.find(p => p.id === ex)
    assert.equal(seen.archived, true, 'the assistant sees it is archived')
    const brief = (await invoke(assistant === 'ChatGPT' ? 'read_outsource_project' : 'read_outsource', {project: ex, ...(assistant === 'ChatGPT' ? {} : {what: 'project'})}, run, {assistant})).structuredContent.result
    assert.equal(brief.project.archived, true)
    const blocked = await call(assistant === 'ChatGPT' ? 'add_outsource_note' : 'edit_outsource_project', {project: ex, text: 'x', ...(assistant === 'ChatGPT' ? {} : {action: 'add_note'})})
    assert.match(blocked.content[0].text, /archived\. Restore it/)
    assert.equal((await restore({project: ex})).isError, undefined)
    assert.equal(await listed(), null)
    const sources = (await pg.query("SELECT source FROM outsource.audit WHERE action IN ('project.archive','project.restore') AND actor=$1", [person.id])).rows.map(r => r.source)
    assert.deepEqual(sources, [assistant, assistant])
  }
})
