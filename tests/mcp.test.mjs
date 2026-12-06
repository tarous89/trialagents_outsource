// The Claude MCP endpoint end to end: HTTP, OAuth challenge, tool list, workspace_context, panel instances, and each
// tool against the real store on PGlite.
import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import {outsource} from '../app/server/store.mjs'
import {index} from '../app/server/directory.mjs'
import {outsourceHttp, protectedResource, claudeResource, claudeDomain} from '../mcp/http.mjs'

const pg = new PGlite()
const db = {transaction: fn => pg.transaction(tx => fn(async (sql, p) => (await tx.query(sql, p)).rows))}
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
  assert.match(await err('send_outsource_email', {project, request_id: randomUUID(), action: 'send_request', request: rq.request, vendors: [{vendor: alpha}], message: 'Please respond'}), /Premium or Team/)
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
