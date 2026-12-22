// Each assistant's version names only that assistant (docs/CHATGPT.md, "Naming the host"): nothing a ChatGPT user or model sees
// says Claude, and nothing a Claude user or model sees says ChatGPT or OpenAI. Checked on the panel each host loads, the
// tool list, instructions and resources each endpoint serves, the results of a session that uses every tool, the plugin
// package and the audit sources. The web app (dist/outsource.html) offers both and is not checked.
//
// Exceptions (the list below says where each is allowed and why). Also by design, not listed because no session here
// can produce it: records made through the other assistant keep its name (a vendor "suggested by", a rating "Drafted
// by", a log entry's source), because that is who made them. A workspace used from one assistant only never shows the
// other's name; each session below uses its own workspace and checks its records and audit sources.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile, readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {PGlite} from '@electric-sql/pglite'
import {hostDb} from './host-db.mjs'
import {outsource} from '../app/server/store.mjs'
import {index} from '../app/server/directory.mjs'
import {outsourceHttp, claudeResource, chatgptResource} from '../mcp/http.mjs'
import {chatgptOperations} from '../mcp/chatgpt-operations.mjs'

const root = new URL('../', import.meta.url)
const hosts = {
  ChatGPT: {resource: chatgptResource, panel: 'dist/outsource-chatgpt.html', plugin: 'plugins/chatgpt', other: /claude|anthropic/i},
  Claude: {resource: claudeResource, panel: 'dist/outsource-claude.html', plugin: 'plugins/claude', other: /chatgpt|openai|oaiusercontent|oaistatic/i},
}
// Where the other name may appear: [host, places, the exact text (escaping aside), the reason]. Each is removed once
// from that place before the check, so a second occurrence still fails.
const exceptions = [
  ['ChatGPT', ['panel', 'resources/read'], /Hash-based subdomains \(e\.g\., \\*`\{hash\}\.claudemcpcontent\.com\\*`\)/,
    'The MCP Apps library (@modelcontextprotocol/ext-apps) bundled into the panel documents the ui.domain field of its ' +
    'schema with example sandbox domains of both hosts. It is a schema description inside library code: never shown ' +
    'on screen, never sent to the host or the model.'],
  ['Claude', ['panel', 'resources/read'], /URL-derived subdomains \(e\.g\., \\*`www-example-com\.oaiusercontent\.com\\*`\)/,
    'The same MCP Apps library description, naming the other host\'s sandbox domain.'],
]
const found = (host, place, text) => {
  const rest = exceptions.filter(([h, places]) => h === host && places.includes(place)).reduce((t, [, , exact]) => t.replace(exact, ''), text)
  const m = rest.match(new RegExp('.{0,60}(?:' + hosts[host].other.source + ').{0,60}', 'gis')) ?? []
  return m.map(x => place + ': …' + x + '…')
}

execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build.mjs', root))])

for (const [host, h] of Object.entries(hosts)) test(host + ' panel, tools, instructions and results name only ' + host, async () => {
  const pg = new PGlite()
  await pg.exec(await readFile(new URL('app/server/schema.sql', root), 'utf8'))
  const fixture = {updated: '2026-10-09', fields: {services: ['Clinical monitoring'], country_codes: ['ES'], therapeutic_areas: ['Oncology'], modalities: ['Small molecule'], phase: ['2']},
    trials: [{country_codes: [0], therapeutic_areas: [0], modalities: [0], phase: [0]}], companies: [{name: 'Alpha CRO', slug: 'alpha', aliases: [], entries: [[0, [0]]]}]}
  const db = hostDb(pg)
  const store = outsource(db, {directory: async () => index(fixture), account: {read: async () => ({email: 'kim@example.com', firstName: 'Kim', lastName: 'Example', organization: ''}), save: async () => ({}), support: async () => {}}})
  const widget = await readFile(new URL(h.panel, root), 'utf8')
  const user = {id: 'u:naming-' + host, email: 'kim@example.com', firstName: 'Kim', lastName: 'Example'}
  const fetcher = async () => new Response('a synopsis', {headers: {'content-type': 'text/plain'}})
  const serve = outsourceHttp({audience: h.resource, authorize: async () => user, run: store, readWidget: async () => widget, fetcher})
  const seen = []
  async function rpc(method, params) {
    const res = await serve(new Request(h.resource, {method: 'POST', headers: {authorization: 'Bearer x', 'content-type': 'application/json', accept: 'application/json, text/event-stream'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params})}))
    const raw = await res.text(), json = JSON.parse(raw.startsWith('{') ? raw : raw.split('\n').find(l => l.startsWith('data: ')).slice(6))
    seen.push([method + (params?.name ? ' ' + params.name : ''), JSON.stringify(json)])
    return json.result
  }
  const problems = [...found(host, 'panel', widget)]

  const init = await rpc('initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'naming', version: '1'}})
  assert.ok(init.instructions.length > 500)
  const {tools} = await rpc('tools/list', {})
  const {resources} = await rpc('resources/list', {})
  await rpc('resources/read', {uri: resources[0].uri})

  // A session that touches every tool, including refusals and hints.
  const call = (name, args) => rpc('tools/call', {name, arguments: args})
  await call(host === 'ChatGPT' ? 'list_outsource_projects' : 'read_outsource', host === 'ChatGPT' ? {} : {what: 'projects'}) // refused: open first
  const opened = (await call('open_outsource', {read: 'projects'})).structuredContent.result
  const {workspace, workspace_context, panel_instance} = opened, ex = opened.projects[0].id
  const ctx = {workspace, workspace_context}
  const exProject = (await call(host === 'ChatGPT' ? 'read_outsource_project' : 'read_outsource', {...ctx, project: ex, ...(host === 'ChatGPT' ? {} : {what: 'project'})})).structuredContent.result
  const vendor = exProject.vendors[0].id, criterion = 'overall'
  const fresh = {request_id: randomUUID()}
  if (host === 'ChatGPT') {
    const project = (await call('create_outsource_project', {...ctx, ...fresh, name: 'Naming check'})).structuredContent.result.project
    const args = {
      list_outsource_projects: {}, read_outsource_project: {project: ex}, read_outsource_vendor: {project: ex, vendor}, read_outsource_responses: {project: ex}, read_outsource_logs: {},
      read_outsource_screen: {panel_instance}, search_outsource_directory: {services: ['monitoring'], therapeutic_areas: ['cardiology']}, list_outsource_views: {project: ex},
      read_outsource_view: {project: ex, view: 'nope'}, read_outsource_view_guide: {project: ex},
      create_outsource_project: {name: 'Second'}, update_outsource_project: {project, revision: 0, description: 'Checked'}, add_outsource_note: {project, text: 'Note'},
      add_outsource_vendors: {project, filters: {services: ['monitoring']}, match_id: '0'.repeat(64), all: true},
      add_outsource_vendor: {project, details: {name: 'Alpha CRO', sources: ['Directory']}}, update_outsource_vendor: {project: ex, vendor, details: {country: 'IE'}},
      move_outsource_vendor: {project: ex, vendor, segment: 'Finalist'}, comment_outsource_vendor: {project: ex, vendor, text: 'Good'},
      log_outsource_vendor_activity: {project: ex, vendor, kind: 'Call', text: 'Call', date: '2026-12-01'}, check_outsource_qualifications: {project: ex, vendor, fit: {}},
      save_outsource_request: {project, request_body: {title: 'Request', weeks: 3, sections: []}, file: {download_url: 'https://files.oaiusercontent.com/x', file_name: 'Synopsis.txt'}},
      delete_outsource_request: {project, request: 'nope'}, rate_outsource_response: {project: ex, vendor, criterion, rating: 'Strong', comment: 'Clear plan'},
      record_outsource_award: {project, vendor: 'nope'}, update_outsource_onboarding: {project, items: []}, save_outsource_settings: {},
      create_outsource_view: {project: ex, title: 'Prices', summary: 'Totals', view_kind: 'Chart', renderer: 'live', query: {dataset: 'prices', group: 'vendor', sum: 'amount'}},
      update_outsource_view: {project: ex, view: 'nope', version: 1, title: 'X', renderer: 'live'}, save_outsource_view_values: {project: ex, view: 'nope', version: 1, values: {}},
      delete_outsource_view: {project: ex, view: 'nope'}, remove_outsource_vendor: {project: ex, vendor: 'nope'},
      archive_outsource_project: {project}, restore_outsource_project: {project}, delete_outsource_project: {project},
    }
    assert.deepEqual(Object.keys(args).sort(), [...chatgptOperations.keys()].sort())
    for (const [name, a] of Object.entries(args)) await call(name, {...ctx, ...(chatgptOperations.get(name).required.includes('request_id') ? {request_id: randomUUID()} : {}), ...a})
  } else {
    for (const what of ['projects', 'logs', 'responses', 'views', 'view_guide', 'directory']) await call('read_outsource', {...ctx, what, project: ex, services: ['monitoring']})
    await call('read_outsource', {...ctx, what: 'vendor', project: ex, vendor})
    await call('read_outsource', {...ctx, what: 'screen', panel_instance})
    for (const [action, a] of [['save_vendor', {project: ex, details: {name: 'Alpha CRO', sources: ['Directory']}}], ['rate', {project: ex, vendor, criterion, rating: 'Strong'}],
      ['record_award', {project: ex, vendor: 'nope'}], ['archive_project', {project: ex}], ['create_view', {project: ex, title: 'Prices', summary: 'Totals', view_kind: 'Chart', renderer: 'live', query: {dataset: 'prices', group: 'vendor', sum: 'amount'}}]])
      await call('edit_outsource_project', {...ctx, request_id: randomUUID(), action, ...a})
  }
  for (const action of ['remind', 'award_notice', 'send_followup']) await call('send_outsource_email', {...ctx, request_id: randomUUID(), project: ex, action, vendor, message: 'Hello', text: 'Hello'})
  await call('open_outsource', {workspace, project: ex, email: {action: 'remind', vendor, message: 'Hello'}})
  await call('outsource_workspace_request', {request: {op: 'bootstrap', workspace}})
  await call('outsource_workspace_request', {request: {op: 'project.read', workspace, input: {project: ex}}})
  await call('outsource_workspace_request', {request: {op: 'project.note', workspace, requestId: randomUUID(), input: {project: ex, text: 'From the panel'}}})

  for (const [where, text] of seen) problems.push(...found(host, where, text))
  // Audit sources and records in this workspace.
  const sources = (await pg.query('SELECT DISTINCT source FROM outsource.audit')).rows.map(r => r.source)
  problems.push(...found(host, 'audit', sources.join(' ')))
  assert.ok(sources.includes(host) && sources.includes(host + ' workspace'), sources.join())
  const records = (await pg.query("SELECT body::text AS t FROM outsource.vendor UNION ALL SELECT coalesce(draft_by,'') FROM outsource.rating UNION ALL SELECT row_to_json(v)::text FROM outsource.view v")).rows.map(r => r.t).join(' ')
  problems.push(...found(host, 'records', records))
  await pg.close()

  // The plugin package for this host.
  async function files(dir) {
    const out = []
    for (const e of await readdir(new URL(dir + '/', root), {withFileTypes: true})) {
      const path = dir + '/' + e.name
      if (e.isDirectory()) out.push(...await files(path))
      else if (!/\.png$/.test(e.name)) out.push(path)
    }
    return out
  }
  for (const path of await files(h.plugin)) problems.push(...found(host, path, await readFile(new URL(path, root), 'utf8')))
  assert.deepEqual(problems, [])
  // Where this host's own name must appear: it is what the user sees.
  assert.match(init.instructions, new RegExp('Drafted by ' + host))
  assert.ok(widget.includes('OUTSOURCE_ASSISTANTS=["' + host + '"]'), 'the panel names its own host only')
  assert.ok(tools.length >= 4)
})
