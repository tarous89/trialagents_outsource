// TrialAgents Outsource store: every sponsor operation, from the web app, ChatGPT or Claude,
// goes through outsource(db).execute(user, request, source). The pattern follows Pipeline:
// one transaction per call, membership and role checks first, write requests carry a UUID
// requestId with a receipt for safe retries, edits to a scope or draft request carry the
// revision they were based on, every change writes an audit row, and email goes to the
// outbox in the same transaction (mail.mjs delivers it).
import {createHash, randomBytes, randomUUID} from 'node:crypto'
import * as R from './rules.mjs'
import {seedExample} from './example.mjs'
import {findVendors,directorySelection,vendorKey,scopeMatches,businessProfile} from './directory.mjs'
import '../shared/views.js'
const V = globalThis.OUTSOURCE_VIEWS
// Stable JSON (sorted keys): jsonb reorders keys, so hashes are taken over this form.
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x)
const viewHash = (renderer, query, presentation) => createHash('sha256').update(canon([renderer, query ?? null, presentation])).digest('hex')
const ASSISTANTS = ['ChatGPT', 'Claude']
const checked = fn => { try { return fn() } catch (e) { check(false, e.message) } }
const {check, uuid, key, title, text} = R

export const hash = value => createHash('sha256').update(value).digest('hex')
const json = JSON.stringify
export const person = u => [u.firstName, u.lastName].filter(Boolean).join(' ') || u.name || u.email
export const paidPlan = w => !w.suspended && w.plan && w.paid_until && new Date(w.paid_until) > new Date() ? w.plan : 'free'
const one = async (q, s, p) => (await q(s, p))[0]
export const day = d => new Date(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'})
const first = name => String(name || '').trim().split(/\s+/)[0] || ''
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')

// A recipient's state, most decisive first.
export function recipientState(r, resp) {
  if (!r) return 'none'
  if (r.deactivated_at) return 'deactivated'
  if (resp?.submitted_at) return 'submitted'
  if (r.declined_at) return 'declined'
  if (new Date(r.due_at) <= new Date()) return 'expired'
  return 'open'
}

export async function audit(q, w, project, u, source, action, target, details = {}) {
  await q('INSERT INTO outsource.audit(workspace_id,project_id,actor,actor_name,source,action,target,details) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
    [w, project ?? null, u.id, person(u), source, action, target ?? null, json(details)])
}
export async function queueMail(q, w, row) {
  await q(`INSERT INTO outsource.mail(id,workspace_id,template,recipient,context,dedupe,category,user_id,project_id,vendor_id,token,invitation_id,due_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,coalesce($13::timestamptz,now())) ON CONFLICT(dedupe) DO NOTHING`,
    [randomUUID(), w, row.template, row.to, json(row.context), row.dedupe ?? randomUUID(), row.category ?? null, row.userId ?? null,
      row.project ?? null, row.vendor ?? null, row.token ?? null, row.invitation ?? null, row.due ?? null])
}

// Files arrive as {name, url} (new) or {id} (already stored and allowed here).
async function storeFiles(q, w, project, vendor, side, u, files, allowed = []) {
  check(Array.isArray(files ?? []) && (files ?? []).length <= 20, 'Too many files')
  const out = []
  for (const f of files ?? []) {
    if (f && uuid(f.id) && !f.url) { const was = allowed.find(x => x.id === f.id); check(was, 'Unknown file'); out.push(was); continue }
    const {name, url, size} = R.upload(f), id = randomUUID()
    await q('INSERT INTO outsource.file(workspace_id,id,project_id,vendor_id,side,name,size,content,uploaded_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)', [w, id, project, vendor, side, name, size, url, u.id])
    out.push({id, name, size})
  }
  return out
}

const sqlMember = `SELECT w.*,m.role,m.preferences FROM outsource.workspace w JOIN outsource.member m ON m.workspace_id=w.id WHERE w.id=$1 AND m.user_id=$2`
async function membership(q, w, u, lock = false) {
  check(uuid(w), 'Invalid workspace')
  const m = await one(q, sqlMember + (lock ? ' FOR UPDATE OF w' : ''), [w, u.id])
  check(m && (m.role === 'owner' || paidPlan(m) === 'business'), 'Workspace access unavailable', 403)
  return m
}
async function ensureHome(q, u, source = 'web') {
  const inserted = await one(q, 'INSERT INTO outsource.workspace(id,owner_id,title) VALUES($1,$2,$3) ON CONFLICT(owner_id) DO NOTHING RETURNING id', [randomUUID(), u.id, person(u)])
  if (inserted) {
    await q("INSERT INTO outsource.member(workspace_id,user_id,email,display_name,role) VALUES($1,$2,$3,$4,'owner')", [inserted.id, u.id, u.email.toLowerCase(), person(u)])
    await audit(q, inserted.id, null, u, source, 'workspace.created', inserted.id)
    // New workspaces start with the example project; existing ones are never seeded again.
    const example = await seedExample(q, inserted.id, u, person(u))
    await audit(q, inserted.id, example, u, 'system', 'project.example', example)
  }
  return inserted?.id ?? (await one(q, 'SELECT id FROM outsource.workspace WHERE owner_id=$1', [u.id])).id
}

const readOps = new Set(['bootstrap', 'project.read', 'view.prepare', 'view.read', 'directory.search', 'activity.latest', 'screen.save', 'screen.read', 'logs', 'file.get', 'team.list', 'billing.checkout', 'billing.portal'])
const ownerOps = new Set(['settings.save', 'team.invite', 'team.revoke', 'team.member', 'team.list', 'billing.checkout', 'billing.portal'])
const anyMemberOps = new Set(['bootstrap', 'project.read', 'view.prepare', 'view.read', 'directory.search', 'activity.latest', 'screen.save', 'screen.read', 'logs', 'file.get', 'preferences.save'])
// Anything that emails a vendor needs Premium or Team at the time of the action.
export const ONBOARDING = ['Award and non-selection notices sent', 'Contract and work order executed', 'Quality agreement signed', 'Kick-off meeting', 'Vendor set up in finance system', 'Hand off to the study team in TrialAgents Pipeline']
const sendOps = new Set(['request.send', 'recipient.remind', 'recipient.deactivate', 'recipient.resend', 'question.answer', 'followup.send', 'award.notice'])

// account: the host's own account records ({read(user), save(user, input), support(user, message)}), so an assistant's
// panel, which cannot open the website's account pages, shows Personal and Support itself.
const loggedContact = v => v.notice || Boolean(v.log?.length)
const offerings = row => row.services.join(', ').slice(0,1000)

// Apply to old projects on read without mutating them or filling over a user
// contact. A stable ID binds the send screen to this exact vendor and mailbox.
function generalContact(id, profile) {
  const email = profile?.business_email
  if (!email || !profile.business_email_source || !R.email(email)) return []
  return R.contacts([{id:'general_'+hash(id+'|'+email).slice(0,32),name:'General',email,title:'Business enquiries'}])
}
function resolveContacts(id, body, profile) {
  return body.contacts?.length || body.directory?.skipContact ? (body.contacts ?? []) : generalContact(id,profile)
}
function projectVendor(v, example) {
  const {scopeMatch, directory, ...body} = v.body
  const profile = !example && businessProfile(body.name,directory?.website)
  const contacts = resolveContacts(v.id, v.body, profile)
  const info = profile ? {website:profile.website, contact_url:profile.contact_url, office_countries:profile.office_countries,
    business_email_source:contacts.some(c=>c.email === profile.business_email) ? profile.business_email_source : null} : {}
  return {id:v.id, ...body, ...info, contacts, segment:v.segment, comments:v.comments, log:v.log, qualified:v.qualified, notice:v.notice}
}

// The marker is server-owned. A manually added directory result is never
// managed by Scope, even if it is also a match on the next save.
function directoryVendor(row, source, automatic = false) {
  const sources = [row.url, row.example_trial && 'CTIS ' + row.example_trial].filter(v => v && v.length <= 300)
  const body = R.vendor({name: row.name, services: offerings(row),
    suggested: ASSISTANTS.includes(source) ? {by: source, date: new Date().toISOString().slice(0,10), sources} : null})
  const id = randomUUID()
  const profile = businessProfile(row.name,row.website)
  if (profile) {
    body.directory = {website:profile.website}
    body.contacts = generalContact(id,profile)
  }
  if (automatic) body.scopeMatch = body.services
  return {id, body, sources}
}
async function insertVendors(q, w, project, additions) {
  if (additions.length) await q(`INSERT INTO outsource.vendor(workspace_id,project_id,id,body,segment)
    SELECT $1,$2,x.id,x.body,'Longlist' FROM jsonb_to_recordset($3::jsonb) AS x(id uuid,body jsonb)`, [w,project,json(additions)])
}

// Runs in the same workspace write transaction and retry receipt as the scope.
// Keep existing IDs and reviewed details. Only remove automatic rows with no
// outreach, even if a request has expired or was deactivated.
async function syncScope(q, w, project, scope, directory, user, source) {
  const selected = scope.serviceIds?.length || scope.serviceId
  check(!selected || directory, 'Vendor search is unavailable. Try saving again shortly.', 503)
  const dir = selected ? await directory() : null
  const partial = dir?.updated === null
  const matches = scopeMatches(dir, scope)
  const missing = new Map(matches.map(row => [vendorKey(row.name), row]))
  const previous = await q(`SELECT id,body,log,notice FROM outsource.vendor
    WHERE workspace_id=$1 AND project_id=$2 FOR UPDATE`, [w,project])
  const obsolete = [], updates = []
  for (const v of previous) {
    const key = vendorKey(v.body.name), match = missing.get(key)
    missing.delete(key)
    if (v.body.scopeMatch === undefined) continue
    if (!match) {
      if (!partial && !loggedContact(v)) obsolete.push(v.id)
    } else if (v.body.services === v.body.scopeMatch && v.body.services !== offerings(match)) {
      updates.push({id:v.id, services:offerings(match)})
    }
  }
  const removed = obsolete.length ? await q(`DELETE FROM outsource.vendor v
    WHERE v.workspace_id=$1 AND v.project_id=$2 AND v.id IN (SELECT value::uuid FROM jsonb_array_elements_text($3::jsonb))
      AND v.body ? 'scopeMatch' AND v.notice IS NULL
      AND NOT EXISTS (SELECT 1 FROM outsource.recipient r WHERE r.workspace_id=$1 AND r.project_id=$2 AND r.vendor_id=v.id)
      AND NOT EXISTS (SELECT 1 FROM outsource.award a WHERE a.workspace_id=$1 AND a.project_id=$2 AND a.vendor_id=v.id)
    RETURNING v.id, v.body->>'name' AS name`, [w,project,json(obsolete)]) : []
  if (updates.length) await q(`UPDATE outsource.vendor v SET body=v.body || jsonb_build_object('services',x.services,'scopeMatch',x.services)
    FROM jsonb_to_recordset($3::jsonb) AS x(id uuid,services text)
    WHERE v.workspace_id=$1 AND v.project_id=$2 AND v.id=x.id`, [w,project,json(updates)])
  const additions = Array.from(missing.values(), row => directoryVendor(row, source, true))
  await insertVendors(q,w,project,additions)
  const changes = {added:additions.length, removed:removed.length, updated:updates.length, partial}
  if (additions.length || removed.length || updates.length) {
    await audit(q,w,project,user,source,'vendor.scope',project,{...changes, additions:additions.map(({id,body})=>({id,name:body.name})), removals:removed})
  }
  return changes
}

export function outsource(db, {origin = 'https://outsource.trialagents.com', billing, directory, account} = {}) {
  const vendorLink = token => origin + '/r/' + token
  const appLink = (w, p, v) => origin + '/?workspace=' + w + (p ? '&project=' + p : '') + (v ? '&vendor=' + v : '')

  return async function execute(user, request, source = 'web') {
    check(user?.id && user.email, 'Sign in to Outsource', 401)
    check(request && typeof request.op === 'string', 'Invalid request')
    const {op, input = {}} = request
    check(input && typeof input === 'object' && !Array.isArray(input), 'Invalid input')
    if (op === 'account.read' || op === 'account.save' || op === 'support.send') {
      check(account, 'Change your account on the website', 503)
      if (op === 'account.read') return account.read(user)
      if (op === 'account.save') {
        const first = String(input.firstName ?? '').trim(), last = String(input.lastName ?? '').trim(), org = String(input.organization ?? '').trim()
        check(first && last && first.length <= 80 && last.length <= 80, 'Enter your first and last name')
        check(org.length <= 160, 'Enter an organization name of up to 160 characters')
        return account.save(user, {firstName: first, lastName: last, organization: org})
      }
      const message = String(input.message ?? '').trim()
      check(message && message.length <= 5000, 'Write your message (up to 5,000 characters)')
      await account.support(user, message); return {sent: true}
    }
    return db.transaction(async q => {
      if (op === 'team.accept') return accept(q, user, input, source)
      const w = request.workspace || (op === 'bootstrap' && await ensureHome(q, user, source))
      const write = !readOps.has(op)
      const m = await membership(q, w, user, write || op.startsWith('billing.'))
      if (ownerOps.has(op)) check(m.role === 'owner', 'Workspace owner required', 403)
      else if (!anyMemberOps.has(op)) check(m.role !== 'reader', 'Read-only workspace access', 403)
      const plan = paidPlan(m), settings = {...R.DEFAULT_SETTINGS, ...m.settings}
      const sender = {org: m.org_name || person(user), user: person(user), userEmail: user.email}

      // Loaders shared by the operations below.
      const project = async (id, lock = false) => {
        check(uuid(id), 'Invalid project')
        const p = await one(q, 'SELECT * FROM outsource.project WHERE workspace_id=$1 AND id=$2' + (lock ? ' FOR UPDATE' : ''), [w, id])
        check(p, 'Project unavailable', 404)
        // An archived project is read-only: only restoring or deleting it changes it.
        check(!write || !p.archived_at || ['project.restore', 'project.remove'].includes(op), 'This project is archived. Restore it to change it.', 409)
        return p
      }
      const vendor = async (p, id) => {
        check(uuid(id), 'Invalid vendor')
        const v = await one(q, 'SELECT * FROM outsource.vendor WHERE workspace_id=$1 AND project_id=$2 AND id=$3 FOR UPDATE', [w, p.id, id])
        check(v, 'Vendor unavailable', 404); return v
      }
      const recipient = async (p, v) => {
        const r = await one(q, 'SELECT r.*,q.body AS request FROM outsource.recipient r JOIN outsource.request q ON q.workspace_id=r.workspace_id AND q.project_id=r.project_id AND q.id=r.request_id WHERE r.workspace_id=$1 AND r.project_id=$2 AND r.vendor_id=$3 FOR UPDATE OF r', [w, p.id, v.id])
        check(r, v.body.name + ' has no request in this project', 409)
        const resp = await one(q, 'SELECT * FROM outsource.response WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, v.id])
        return {r, resp, state: recipientState(r, resp)}
      }
      const people = (v, r) => v.body.contacts.filter(c => r.contacts.includes(c.id))
      const owner = async p => one(q, 'SELECT user_id,email,display_name FROM outsource.member WHERE workspace_id=$1 AND user_id=coalesce($2,(SELECT owner_id FROM outsource.workspace WHERE id=$1))', [w, p.owner_id])
      const vendorCtx = (p, v, r, c, extra = {}) => ({...sender, vendor: v.body.name, contact: c.name === 'General' ? 'team' : c.firstName || first(c.name), project: p.name, request: r.request.title, openUntil: day(r.due_at), link: vendorLink(r.token), ...extra})
      // One email per contact on the request; link-bearing rows carry the token so the
      // worker drops them if the request is resent or deactivated before delivery.
      const mailContacts = async (template, p, v, r, extra = {}, opts = {}) => {
        for (const c of people(v, r)) await queueMail(q, w, {template, to: c.email, context: vendorCtx(p, v, r, c, extra), project: p.id, vendor: v.id, token: opts.token === false ? null : r.token, due: opts.due, dedupe: opts.dedupe && opts.dedupe + ':' + c.id})
      }
      // Scheduled reminder to the vendor and closing notice to the project owner, at the lead time.
      const schedule = async (p, v, r) => {
        await q('DELETE FROM outsource.mail WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 AND sent_at IS NULL AND (context->>\'automatic\')=\'true\'', [w, p.id, v.id])
        const due = new Date(new Date(r.due_at).getTime() - settings.remindDays * 86400000)
        if (!settings.remindDays || due <= new Date()) return
        await mailContacts('vendorReminder', p, v, r, {automatic: true}, {due, dedupe: 'remind:' + r.token})
        const o = await owner(p)
        if (o) await queueMail(q, w, {template: 'teamClosing', to: o.email, userId: o.user_id, category: 'closing', project: p.id, vendor: v.id, token: r.token, due, dedupe: 'closing:' + r.token,
          context: {...sender, vendor: v.body.name, request: r.request.title, project: p.name, openUntil: day(r.due_at), link: appLink(w, p.id, v.id), automatic: true}})
      }
      const sendNotice = async (p, v, kind, message) => {
        check(plan !== 'free', 'Sending email to vendors is not included in this workspace’s plan', 402)
        check(!v.notice, 'A notice was already sent to ' + v.body.name, 409)
        const {r} = await recipient(p, v)
        check(text(message, 10000), 'The message is too long')
        await mailContacts(kind === 'award' ? 'vendorAward' : 'vendorNonSelection', p, v, r, {message: message || ''}, {token: false})
        const notice = {kind, at: new Date().toISOString(), by: person(user)}
        await q('UPDATE outsource.vendor SET notice=$4 WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, v.id, json(notice)])
        await audit(q, w, p.id, user, source, 'notice.sent', v.id, {vendor: v.body.name, kind})
      }

      if (!write) {
        switch (op) {
          case 'bootstrap': {
            const memberships = await q('SELECT w.id,w.title,w.org_name,m.role,w.plan,w.paid_until,w.suspended FROM outsource.workspace w JOIN outsource.member m ON w.id=m.workspace_id WHERE m.user_id=$1 ORDER BY w.title,w.id', [user.id])
            const projects = await q(`SELECT p.id,p.name,p.status,p.owner_id,p.owner_name,p.template,p.created_at,p.example,p.archived_at,
              (SELECT count(*)::int FROM outsource.vendor v WHERE v.workspace_id=p.workspace_id AND v.project_id=p.id) AS vendors,
              (SELECT count(*)::int FROM outsource.recipient r WHERE r.workspace_id=p.workspace_id AND r.project_id=p.id) AS sent,
              (SELECT count(*)::int FROM outsource.response s WHERE s.workspace_id=p.workspace_id AND s.project_id=p.id AND s.submitted_at IS NOT NULL) AS received
              FROM outsource.project p WHERE p.workspace_id=$1 ORDER BY p.created_at DESC,p.id`, [w])
            return {workspace: w, title: m.title, role: m.role, plan, orgName: m.org_name, settings, preferences: {...R.DEFAULT_PREFERENCES, ...m.preferences},
              user: {id: user.id, name: person(user), email: user.email},
              billing: m.role === 'owner' ? {customer: Boolean(m.customer), plan: m.plan, paidThrough: m.paid_until, suspended: m.suspended} : undefined,
              workspaces: memberships.filter(x => x.role === 'owner' || paidPlan(x) === 'business').map(x => ({id: x.id, title: x.org_name || x.title, role: x.role})),
              members: await q('SELECT user_id AS id,display_name AS name,email,role FROM outsource.member WHERE workspace_id=$1 ORDER BY display_name', [w]),
              projects}
          }
          case 'project.read': return readProject(q, w, (await project(input.project)).id)
          // Custom views: data bindings, theme and procedure for authoring; one view with its live data.
          case 'view.prepare': {
            const s = await readProject(q, w, (await project(input.project)).id), datasets = V.datasets()
            for (const k of Object.keys(datasets)) datasets[k].rows = V.DATASETS[k].rows(s).length
            const current = input.view ? s.views.find(v => v.id === input.view) : undefined
            check(!input.view || current, 'View unavailable', 404)
            return {project: s.project.id, revision: s.project.revision, datasets, kinds: V.KINDS, theme: V.THEME, procedure: V.PROCEDURE, current}
          }
          case 'view.read': {
            const s = await readProject(q, w, (await project(input.project)).id), v = s.views.find(x => x.id === input.view)
            check(v, 'View unavailable', 404)
            return {...v, data: v.renderer === 'live' ? V.run(s, v.query) : undefined}
          }
          case 'directory.search': check(directory, 'Vendor search is unavailable', 503); return findVendors(await directory(), input)
          // The newest audit entry: an open panel polls it to show changes made in the chat.
          case 'activity.latest': return {latest: (await one(q, 'SELECT max(id)::text AS id FROM outsource.audit WHERE workspace_id=$1', [w]))?.id ?? '0'}
          // What an assistant panel shows (project, screen, selection, open drawer), per person and panel, so the
          // assistant can read the screen. Kept a day; never shared with other members.
          case 'screen.save': {
            check(typeof input.instance === 'string' && /^[\w.-]{20,80}$/.test(input.instance), 'Invalid panel')
            const st = input.state
            check(st && typeof st === 'object' && !Array.isArray(st) && json(st).length <= 24000, 'Invalid screen state')
            await q('DELETE FROM outsource.screen WHERE user_id=$1 AND at<now()-interval \'1 day\'', [user.id])
            await q('INSERT INTO outsource.screen(user_id,instance,workspace_id,state) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,instance) DO UPDATE SET workspace_id=excluded.workspace_id,state=excluded.state,at=now()',
              [user.id, input.instance, w, json(st)])
            return {}
          }
          case 'screen.read': {
            const r = await one(q, 'SELECT state,at FROM outsource.screen WHERE user_id=$1 AND instance=$2 AND workspace_id=$3', [user.id, String(input.instance ?? ''), w])
            check(r, 'The panel has not reported its screen yet. Ask the user what they are looking at.', 404)
            return {...r.state, as_of: r.at}
          }
          case 'logs': {
            const before = String(input.before || '9223372036854775807'), search = String(input.search ?? '').trim().slice(0, 200)
            check(/^\d{1,19}$/.test(before), 'Invalid cursor')
            check(!input.project || uuid(input.project), 'Invalid project')
            return {entries: await q(`SELECT id::text AS id,project_id,actor_name,source,action,target,details,happened_at FROM outsource.audit
              WHERE workspace_id=$1 AND id<$2::bigint AND ($3::uuid IS NULL OR project_id=$3) AND ($4::text='' OR position(lower($4) in lower(concat_ws(' ',actor_name,source,action,target,details::text)))>0)
              ORDER BY id DESC LIMIT 50`, [w, before, input.project || null, search])}
          }
          case 'file.get': {
            check(uuid(input.id), 'Invalid file')
            const f = await one(q, 'SELECT id,name,size,content FROM outsource.file WHERE workspace_id=$1 AND id=$2', [w, input.id])
            check(f, 'File unavailable', 404); return f
          }
          case 'team.list': return {members: await q('SELECT user_id,email,display_name,role FROM outsource.member WHERE workspace_id=$1 ORDER BY email', [w]),
            invitations: await q('SELECT id,email,role,expires FROM outsource.invitation WHERE workspace_id=$1 AND expires>now() ORDER BY email', [w])}
          case 'billing.checkout': case 'billing.portal': check(billing, 'Billing unavailable', 503); return billing(q, m, user, op, input)
          default: check(false, 'Unknown operation')
        }
      }

      check(uuid(request.requestId), 'A write request ID is required')
      const fingerprint = hash(json([op, input, request.revision ?? null]))
      const previous = await one(q, 'SELECT digest,result FROM outsource.receipt WHERE workspace_id=$1 AND actor=$2 AND key=$3', [w, user.id, request.requestId])
      if (previous) { check(previous.digest === fingerprint, 'Request ID already used', 409); return previous.result }
      if (sendOps.has(op)) {
        const p = uuid(input.project) && await one(q, 'SELECT example FROM outsource.project WHERE workspace_id=$1 AND id=$2', [w, input.project])
        check(!p?.example, 'The example project never emails vendors. Create your own project to send requests.', 409)
        check(plan !== 'free', 'Sending email to vendors is not included in this workspace’s plan', 402)
      }
      let result = {}
      switch (op) {
        case 'settings.save': {
          const orgName = String(input.orgName ?? m.org_name).trim()
          check(orgName.length <= 120 && !/[<>"]/.test(orgName), 'Invalid organization name')
          const value = R.settings({...m.settings, ...(input.settings ?? {})})
          await q('UPDATE outsource.workspace SET org_name=$2,settings=$3 WHERE id=$1', [w, orgName, json(value)])
          await audit(q, w, null, user, source, op, w, {before: {orgName: m.org_name, settings: m.settings}, after: {orgName, settings: value}}); break
        }
        case 'preferences.save':
          await q('UPDATE outsource.member SET preferences=$3 WHERE workspace_id=$1 AND user_id=$2', [w, user.id, json({...m.preferences, ...R.preferences(input)})]); break

        case 'project.create': {
          check(title(input.name) && text(input.description, 4000) && text(input.template, 240), 'Name the project')
          const id = randomUUID(), scope = R.scope(input.scope ?? {})
          await q('INSERT INTO outsource.project(workspace_id,id,name,status,owner_id,owner_name,template,body) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
            [w, id, input.name.trim(), 'Scoping', user.id, person(user), input.template || '', json({description: input.description || '', scope, notes: []})])
          await audit(q, w, id, user, source, op, id, {name: input.name}); result = {id, revision: 0}
          if (input.scope != null) result.vendorChanges = await syncScope(q,w,id,scope,directory,user,source)
          break
        }
        case 'project.save': {
          const p = await project(input.project, true)
          check(request.revision === p.revision, 'This project changed. Reload before saving.', 409)
          check(title(input.name) && text(input.description, 4000) && R.STATUSES.includes(input.status), 'Invalid project')
          const scope = R.scope(input.scope ?? p.body.scope)
          // Older clients omit the picker. Only an explicit empty string clears it.
          if (scope.serviceIds === undefined && p.body.scope.serviceIds &&
              (scope.serviceId === undefined || scope.serviceId === p.body.scope.serviceId)) {
            scope.serviceIds = p.body.scope.serviceIds
          }
          if (scope.serviceId === undefined && p.body.scope.serviceId) scope.serviceId = p.body.scope.serviceId
          let ownerId = p.owner_id, ownerName = p.owner_name
          if (input.owner !== undefined && input.owner !== p.owner_id) {
            const o = await one(q, 'SELECT user_id,email,display_name,role FROM outsource.member WHERE workspace_id=$1 AND user_id=$2', [w, input.owner])
            check(o && o.role !== 'reader', 'The owner must be an editor or the workspace owner')
            ownerId = o.user_id; ownerName = o.display_name
            if (o.user_id !== user.id) await queueMail(q, w, {template: 'teamOwner', to: o.email, userId: o.user_id, category: 'owner', project: p.id, context: {...sender, project: input.name, link: appLink(w, p.id)}})
          }
          const body = {...p.body, description: input.description || '', scope}
          if (input.scope != null) body.scopeRevision = p.revision + 1
          await q('UPDATE outsource.project SET name=$3,status=$4,owner_id=$5,owner_name=$6,body=$7,revision=revision+1 WHERE workspace_id=$1 AND id=$2', [w, p.id, input.name.trim(), input.status, ownerId, ownerName, json(body)])
          await audit(q, w, p.id, user, source, op, p.id, {before: {name: p.name, status: p.status, owner: p.owner_name, ...p.body, notes: undefined}, after: {name: input.name, status: input.status, owner: ownerName, description: body.description, scope}})
          result = {revision: p.revision + 1}
          if (input.scope != null) result.vendorChanges = await syncScope(q,w,p.id,scope,directory,user,source)
          break
        }
        case 'project.note': {
          const p = await project(input.project, true)
          check(title(input.text, 4000), 'Write a note first')
          const note = {id: randomUUID(), by: person(user), byId: user.id, date: new Date().toISOString(), text: input.text.trim()}
          await q("UPDATE outsource.project SET body=jsonb_set(body,'{notes}',coalesce(body->'notes','[]')||$3::jsonb) WHERE workspace_id=$1 AND id=$2", [w, p.id, json([note])])
          await audit(q, w, p.id, user, source, op, p.id, {text: note.text}); result = {id: note.id}; break
        }
        case 'project.remove': {
          const p = await project(input.project, true)
          check(m.role === 'owner' || p.owner_id === user.id, 'Only the project owner or the workspace owner can delete a project', 403)
          await q('DELETE FROM outsource.mail WHERE workspace_id=$1 AND project_id=$2 AND sent_at IS NULL', [w, p.id])
          await q('DELETE FROM outsource.project WHERE workspace_id=$1 AND id=$2', [w, p.id])
          await audit(q, w, null, user, source, op, p.id, {name: p.name}); break
        }
        // Archiving lists the project apart and makes it read-only. Requests still open for vendors are closed first:
        // their links stop working and queued reminders are dropped (vendors are not emailed). It needs closeRequests
        // when any are open, so the person confirms that first.
        case 'project.archive': {
          const p = await project(input.project, true)
          check(!p.archived_at, 'This project is already archived', 409)
          check(m.role === 'owner' || p.owner_id === user.id, 'Only the project owner or the workspace owner can archive a project', 403)
          const recipients = await q('SELECT vendor_id,due_at,declined_at,deactivated_at FROM outsource.recipient WHERE workspace_id=$1 AND project_id=$2', [w, p.id])
          const submitted = new Set((await q('SELECT vendor_id FROM outsource.response WHERE workspace_id=$1 AND project_id=$2 AND submitted_at IS NOT NULL', [w, p.id])).map(x => x.vendor_id))
          const open = recipients.filter(r => recipientState(r, submitted.has(r.vendor_id) ? {submitted_at: true} : null) === 'open').map(r => r.vendor_id)
          check(!open.length || input.closeRequests === true, 'Archiving closes ' + open.length + ' open request' + (open.length === 1 ? '' : 's') +
            ': vendors can no longer open or answer ' + (open.length === 1 ? 'it' : 'them') + '. Confirm to close ' + (open.length === 1 ? 'it' : 'them') + ' and archive.', 409)
          if (open.length) await q('UPDATE outsource.recipient SET deactivated_at=now() WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=ANY($3::uuid[])', [w, p.id, open])
          await q('DELETE FROM outsource.mail WHERE workspace_id=$1 AND project_id=$2 AND sent_at IS NULL', [w, p.id])
          await q('UPDATE outsource.project SET archived_at=now(),archived_by=$3,revision=revision+1 WHERE workspace_id=$1 AND id=$2', [w, p.id, person(user)])
          await audit(q, w, p.id, user, source, op, p.id, {name: p.name, closed: open.length})
          result = {archived: true, closed: open.length, revision: p.revision + 1}; break
        }
        // Restoring makes the project editable again; requests archiving closed stay closed until resent.
        case 'project.restore': {
          const p = await project(input.project, true)
          check(p.archived_at, 'This project is not archived', 409)
          check(m.role === 'owner' || p.owner_id === user.id, 'Only the project owner or the workspace owner can restore a project', 403)
          await q("UPDATE outsource.project SET archived_at=NULL,archived_by='',revision=revision+1 WHERE workspace_id=$1 AND id=$2", [w, p.id])
          await audit(q, w, p.id, user, source, op, p.id, {name: p.name})
          result = {archived: false, revision: p.revision + 1}; break
        }

        case 'vendor.addMatches': {
          const p = await project(input.project, true)
          check(directory, 'Vendor search is unavailable', 503)
          const selected = directorySelection(await directory(), input)
          const prior = await q("SELECT body->>'name' AS name FROM outsource.vendor WHERE workspace_id=$1 AND project_id=$2", [w,p.id])
          const seen = new Set(prior.map(row=>vendorKey(row.name)))
          const additions = []
          for (const row of selected) {
            const key = vendorKey(row.name)
            if (seen.has(key)) continue
            seen.add(key)
            additions.push(directoryVendor(row,source))
          }
          if (additions.length) {
            await insertVendors(q,w,p.id,additions)
            await audit(q,w,p.id,user,source,op,p.id,{added:additions.length,vendors:additions.map(({id,body,sources})=>({id,name:body.name,sources}))})
          }
          result = {added:additions.length, skipped:selected.length-additions.length}
          break
        }
        case 'vendor.save': {
          const p = await project(input.project), body = R.vendor(input.vendor ?? {}), id = input.vendor.id || randomUUID()
          // A vendor an assistant adds is marked as its suggestion until a person keeps it.
          if (!input.vendor.id && ASSISTANTS.includes(source)) body.suggested = {by: source, date: new Date().toISOString().slice(0, 10), sources: body.suggested?.sources ?? []}
          check(uuid(id), 'Invalid vendor')
          const was = await one(q, 'SELECT * FROM outsource.vendor WHERE workspace_id=$1 AND project_id=$2 AND id=$3 FOR UPDATE', [w, p.id, id])
          if (was) {
            if (vendorKey(was.body.name) === vendorKey(body.name)) {
              if (was.body.scopeMatch !== undefined) body.scopeMatch = was.body.scopeMatch
              if (was.body.directory) body.directory = was.body.directory
              const profile = businessProfile(body.name,body.directory?.website)
              if (profile && !body.contacts.length && resolveContacts(id,was.body,profile).length)
                body.directory = {website:profile.website,skipContact:true}
            }
            const r = await one(q, 'SELECT contacts FROM outsource.recipient WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, id])
            check(!r || r.contacts.every(c => body.contacts.some(x => x.id === c)), 'A contact who received the request cannot be removed', 409)
            await q('UPDATE outsource.vendor SET body=$4 WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, id, json(body)])
          } else {
            const segment = input.vendor.segment ?? 'Longlist'
            check(R.SEGMENTS.includes(segment) && !R.OUTCOMES.includes(segment), 'New vendors start on Longlist, Shortlist, Finalist or On hold')
            await q('INSERT INTO outsource.vendor(workspace_id,project_id,id,body,segment) VALUES($1,$2,$3,$4,$5)', [w, p.id, id, json(body), segment])
          }
          await audit(q, w, p.id, user, source, was ? 'vendor.updated' : 'vendor.created', id, {before: was?.body, after: body}); result = {id}; break
        }
        case 'vendor.remove': {
          const p = await project(input.project), v = await vendor(p, input.vendor)
          check(!loggedContact(v), 'A contacted vendor stays in the project. Move it to Not selected instead.', 409)
          check(!(await one(q, 'SELECT 1 FROM outsource.recipient WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, v.id])), 'A vendor that received a request stays in the project. Move it to Not selected instead.', 409)
          await q('DELETE FROM outsource.vendor WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, v.id])
          await audit(q, w, p.id, user, source, op, v.id, {name: v.body.name}); break
        }
        // Moving to Selected or Not selected may email the vendor, only when asked (notice).
        case 'vendor.segment': {
          const p = await project(input.project), v = await vendor(p, input.vendor)
          check(R.SEGMENTS.includes(input.segment), 'Unknown segment')
          await q('UPDATE outsource.vendor SET segment=$4 WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, v.id, input.segment])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, before: v.segment, after: input.segment})
          if (input.notice) {
            check(R.OUTCOMES.includes(input.segment), 'Only Selected and Not selected can notify the vendor')
            await sendNotice(p, v, input.segment === 'Selected' ? 'award' : 'nonSelection', input.notice.message)
          }
          break
        }
        case 'vendor.comment': {
          const p = await project(input.project), v = await vendor(p, input.vendor)
          check(title(input.text, 4000), 'Write a comment first')
          const c = {id: randomUUID(), by: person(user), byId: user.id, date: new Date().toISOString(), text: input.text.trim()}
          await q('UPDATE outsource.vendor SET comments=comments||$4::jsonb WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, v.id, json([c])])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, text: c.text}); result = {id: c.id}; break
        }
        case 'vendor.log': {
          const p = await project(input.project), v = await vendor(p, input.vendor)
          check(R.LOG_KINDS.includes(input.kind) && title(input.text, 1000) && R.isoDate(input.date), 'A log entry needs a kind, a text and a date')
          const e = {id: randomUUID(), kind: input.kind, text: input.text.trim(), date: input.date, by: person(user), byId: user.id}
          await q('UPDATE outsource.vendor SET log=log||$4::jsonb WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, v.id, json([e])])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, kind: e.kind, text: e.text, date: e.date}); result = {id: e.id}; break
        }
        case 'vendor.qualify': {
          const p = await project(input.project), v = await vendor(p, input.vendor)
          const {scopeMatch, directory: metadata, ...details} = v.body
          const body = R.vendor({...details, fit: input.fit}), quals = new Set(p.body.scope.qualifications.map(x => x.id))
          if (scopeMatch !== undefined) body.scopeMatch = scopeMatch
          if (metadata) body.directory = metadata
          check(Object.keys(body.fit).every(k => quals.has(k)), 'Unknown qualification')
          // Checked once every qualification has a value other than Unknown.
          const qualified = p.body.scope.qualifications.every(x => body.fit[x.id] && body.fit[x.id][0] !== 'Unknown') ? v.qualified ?? {by: person(user), byId: user.id, date: new Date().toISOString()} : null
          await q('UPDATE outsource.vendor SET body=$4,qualified=$5 WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, v.id, json(body), json(qualified)])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, before: v.body.fit, after: body.fit}); break
        }

        // Drafts only: once a request is sent it does not change.
        case 'request.save': {
          const p = await project(input.project), id = input.request?.id || randomUUID()
          check(uuid(id), 'Invalid request')
          const was = await one(q, 'SELECT * FROM outsource.request WHERE workspace_id=$1 AND project_id=$2 AND id=$3 FOR UPDATE', [w, p.id, id])
          check(!was?.sent_at, 'A sent request is not edited. Send a follow-up instead.', 409)
          if (was) check(request.revision === was.revision, 'This request changed. Reload before saving.', 409)
          const body = R.request(input.request ?? {}, p.body.scope)
          body.attachments = await storeFiles(q, w, p.id, null, 'sponsor', user, input.request.attachments, was?.body.attachments ?? [])
          if (was) await q('UPDATE outsource.request SET body=$4,revision=revision+1 WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, id, json(body)])
          else await q('INSERT INTO outsource.request(workspace_id,project_id,id,body) VALUES($1,$2,$3,$4)', [w, p.id, id, json(body)])
          await audit(q, w, p.id, user, source, was ? 'request.updated' : 'request.created', id, {title: body.title, questions: R.questions(body).length})
          result = {id, revision: was ? was.revision + 1 : 0}; break
        }
        case 'request.remove': {
          const p = await project(input.project); check(uuid(input.request), 'Invalid request')
          const gone = await one(q, 'DELETE FROM outsource.request WHERE workspace_id=$1 AND project_id=$2 AND id=$3 AND sent_at IS NULL RETURNING body', [w, p.id, input.request])
          check(gone, 'Only an unsent draft can be deleted', 409)
          await audit(q, w, p.id, user, source, op, input.request, {title: gone.body.title}); break
        }
        // The send panel is the review step: it lists vendors, contacts, the close date and the
        // message. Each vendor receives one request per project.
        case 'request.send': {
          const p = await project(input.project, true); check(uuid(input.request), 'Invalid request')
          const rq = await one(q, 'SELECT * FROM outsource.request WHERE workspace_id=$1 AND project_id=$2 AND id=$3 FOR UPDATE', [w, p.id, input.request])
          check(rq, 'Request unavailable', 404)
          check(R.questions(rq.body).length > 0, 'Add at least one question before sending')
          check(Array.isArray(input.recipients) && input.recipients.length > 0 && input.recipients.length <= 100, 'Choose the vendors to send to')
          check(text(input.message, 10000), 'The message is too long')
          check(input.weeks === undefined || (Number.isInteger(input.weeks) && input.weeks >= 1 && input.weeks <= 26), 'Requests stay open 1 to 26 weeks')
          const weeks = input.weeks ?? rq.body.weeks ?? settings.weeks, due = new Date(Date.now() + weeks * 7 * 86400000), seen = new Set()
          for (const x of input.recipients) {
            check(x && uuid(x.vendor) && !seen.has(x.vendor), 'Invalid vendor'); seen.add(x.vendor)
            const v = await vendor(p, x.vendor)
            // Persist legacy directory contacts before the recipient references
            // them. Roll back with the send if any ID changed since review.
            if (!p.example && !v.body.contacts?.length) {
              const profile = businessProfile(v.body.name,v.body.directory?.website)
              const contacts = resolveContacts(v.id,v.body,profile)
              if (contacts.length) {
                v.body = {...v.body,contacts,directory:{website:profile.website}}
                await q('UPDATE outsource.vendor SET body=$4 WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w,p.id,v.id,json(v.body)])
              }
            }
            check(Array.isArray(x.contacts) && x.contacts.length > 0 && x.contacts.every(c => v.body.contacts.some(k => k.id === c)), 'Choose at least one contact at ' + v.body.name)
            check(!(await one(q, 'SELECT 1 FROM outsource.recipient WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, v.id])), v.body.name + ' already has a request in this project', 409)
            const r = {request_id: rq.id, request: rq.body, contacts: [...new Set(x.contacts)], token: randomBytes(24).toString('base64url'), due_at: due}
            await q('INSERT INTO outsource.recipient(workspace_id,project_id,vendor_id,request_id,contacts,token,sent_by,sent_by_name,sent_at,due_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,now(),$9)',
              [w, p.id, v.id, rq.id, json(r.contacts), r.token, user.id, person(user), due])
            await mailContacts('vendorInvite', p, v, r, {message: input.message || ''})
            await schedule(p, v, r)
          }
          if (!rq.sent_at) await q('UPDATE outsource.request SET sent_at=now() WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, rq.id])
          if (p.status === 'Scoping') await q("UPDATE outsource.project SET status='Requesting' WHERE workspace_id=$1 AND id=$2", [w, p.id])
          await audit(q, w, p.id, user, source, op, rq.id, {title: rq.body.title, vendors: [...seen], openUntil: due.toISOString().slice(0, 10)})
          result = {sent: seen.size, openUntil: due.toISOString()}; break
        }
        case 'recipient.remind': {
          const p = await project(input.project), v = await vendor(p, input.vendor), {r, resp, state} = await recipient(p, v)
          check(state === 'open', 'Only an open request can be reminded', 409); check(text(input.message, 10000), 'The message is too long')
          await mailContacts('vendorReminder', p, v, r, {message: input.message || '', started: Boolean(resp)})
          await q('UPDATE outsource.recipient SET reminded_at=now() WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, v.id])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name}); break
        }
        case 'recipient.deactivate': {
          const p = await project(input.project), v = await vendor(p, input.vendor), {r, state} = await recipient(p, v)
          check(['open', 'expired', 'declined'].includes(state), 'This request cannot be deactivated', 409); check(text(input.message, 10000), 'The message is too long')
          await q('UPDATE outsource.recipient SET deactivated_at=now() WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, v.id])
          await q('DELETE FROM outsource.mail WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 AND sent_at IS NULL', [w, p.id, v.id])
          await mailContacts('vendorDeactivated', p, v, r, {message: input.message || ''}, {token: false})
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name}); break
        }
        // Reopens a declined, expired or deactivated request with a new link and close date.
        // The vendor's earlier draft is kept.
        case 'recipient.resend': {
          const p = await project(input.project), v = await vendor(p, input.vendor), {r, state} = await recipient(p, v)
          check(['declined', 'expired', 'deactivated'].includes(state), 'Only a declined, expired or deactivated request can be resent', 409)
          check(text(input.message, 10000), 'The message is too long')
          const weeks = r.request.weeks ?? settings.weeks
          const next = {...r, token: randomBytes(24).toString('base64url'), due_at: new Date(Date.now() + weeks * 7 * 86400000)}
          await q('UPDATE outsource.recipient SET token=$4,due_at=$5,resent_at=now(),declined_at=NULL,decline_reason=NULL,deactivated_at=NULL WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [w, p.id, v.id, next.token, next.due_at])
          await mailContacts('vendorResend', p, v, next, {message: input.message || ''})
          await schedule(p, v, next)
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, was: state}); break
        }
        // Answers and follow-ups go to one vendor at a time; there is no send-to-all.
        case 'question.answer': {
          const p = await project(input.project), v = await vendor(p, input.vendor), {r, state} = await recipient(p, v)
          check(uuid(input.question) && title(input.text, 10000), 'Write an answer first')
          check(state !== 'deactivated', 'This request is deactivated', 409)
          const qn = await one(q, "SELECT * FROM outsource.message WHERE id=$1 AND workspace_id=$2 AND project_id=$3 AND vendor_id=$4 AND kind='question' FOR UPDATE", [input.question, w, p.id, v.id])
          check(qn, 'Question unavailable', 404); check(!qn.answer, 'This question is already answered', 409)
          const files = await storeFiles(q, w, p.id, v.id, 'sponsor', user, input.files)
          await q('UPDATE outsource.message SET answer=$2,answer_files=$3,answer_user=$4,answer_name=$5,answer_at=now() WHERE id=$1', [qn.id, input.text.trim(), json(files), user.id, person(user)])
          await queueMail(q, w, {template: 'vendorAnswer', to: qn.by_email, project: p.id, vendor: v.id, token: r.token,
            context: {...sender, vendor: v.body.name, contact: first(qn.by_name), project: p.name, request: r.request.title, question: qn.body, asked: qn.by_name, answer: input.text.trim(), link: vendorLink(r.token)}})
          await audit(q, w, p.id, user, source, op, qn.id, {vendor: v.body.name, question: qn.body}); break
        }
        case 'followup.send': {
          const p = await project(input.project), v = await vendor(p, input.vendor), {r, state} = await recipient(p, v)
          check(state === 'submitted', 'Follow-ups go to vendors that have submitted', 409); check(title(input.text, 10000), 'Write a follow-up first')
          const id = randomUUID(), files = await storeFiles(q, w, p.id, v.id, 'sponsor', user, input.files)
          await q("INSERT INTO outsource.message(id,workspace_id,project_id,vendor_id,kind,body,files,by_user,by_name,by_email) VALUES($1,$2,$3,$4,'followup',$5,$6,$7,$8,$9)", [id, w, p.id, v.id, input.text.trim(), json(files), user.id, person(user), user.email])
          await mailContacts('vendorFollowUp', p, v, r, {question: input.text.trim()})
          await audit(q, w, p.id, user, source, op, id, {vendor: v.body.name, text: input.text.trim()}); result = {id}; break
        }

        case 'rating.save': {
          const p = await project(input.project), v = await vendor(p, input.vendor), {state} = await recipient(p, v)
          check(state === 'submitted', 'Assess a response after it is submitted', 409)
          const criterion = input.criterion
          check(criterion === 'overall' || p.body.scope.criteria.some(c => c.id === criterion), 'Unknown criterion')
          check(input.rating === null || R.RATINGS.includes(input.rating), 'Unknown rating'); check(text(input.comment, 4000), 'The comment is too long')
          if (input.rating === null) await q('DELETE FROM outsource.rating WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 AND criterion=$4', [w, p.id, v.id, criterion])
          else await q(`INSERT INTO outsource.rating(workspace_id,project_id,vendor_id,criterion,rating,comment,by_user,by_name,draft_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
            ON CONFLICT(workspace_id,project_id,vendor_id,criterion) DO UPDATE SET rating=excluded.rating,comment=excluded.comment,by_user=excluded.by_user,by_name=excluded.by_name,draft_by=excluded.draft_by,at=now()`,
            [w, p.id, v.id, criterion, input.rating, input.comment || '', user.id, person(user), ASSISTANTS.includes(source) ? source : null])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, criterion, rating: input.rating, comment: input.comment || ''}); break
        }
        case 'view.save': {
          const p = await project(input.project), v = input.view ?? {}
          check(title(v.title, 120) && text(v.summary, 300) && V.KINDS.includes(v.kind ?? 'Table') && ['live', 'static', 'interactive'].includes(v.renderer),
            'A view needs a title (up to 120 characters), a one-line summary, a kind (' + V.KINDS.join(', ') + ') and a renderer (live, static or interactive)')
          let query = null, presentation = ''
          if (v.renderer === 'live') {
            check(!v.presentation, 'A live view saves a query, not HTML')
            query = checked(() => V.checkQuery(v.query))
          } else {
            const bad = V.checkMarkup(v.presentation); check(!bad, bad); presentation = v.presentation
            if (v.query != null) query = checked(() => V.checkQuery(v.query))
          }
          const hash = viewHash(v.renderer, query, presentation)
          let id = v.id, version = 1
          if (id) {
            check(uuid(id) && Number.isInteger(v.version), 'Revise a view with its id and version')
            const row = await one(q, `UPDATE outsource.view SET title=$4,summary=$5,kind=$6,renderer=$7,query=$8,presentation=$9,hash=$10,state='{}',version=version+1,updated_at=now()
              WHERE workspace_id=$1 AND project_id=$2 AND id=$3 AND version=$11 RETURNING version`, [w, p.id, id, v.title.trim(), v.summary || '', v.kind ?? 'Table', v.renderer, query && json(query), presentation, hash, v.version])
            check(row, 'This view changed since you read it; read it again before revising', 409); version = row.version
          } else {
            id = randomUUID()
            await q('INSERT INTO outsource.view(workspace_id,project_id,id,title,summary,kind,renderer,query,presentation,hash,author_id,author_name,source) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)',
              [w, p.id, id, v.title.trim(), v.summary || '', v.kind ?? 'Table', v.renderer, query && json(query), presentation, hash, user.id, person(user), source])
          }
          const saved = await one(q, 'SELECT renderer,query,presentation,hash FROM outsource.view WHERE workspace_id=$1 AND id=$2', [w, id])
          check(saved.hash === hash && viewHash(saved.renderer, saved.query, saved.presentation) === hash, 'The view could not be verified after saving', 500)
          await audit(q, w, p.id, user, source, v.id ? 'view.updated' : 'view.created', id, {title: v.title.trim(), renderer: v.renderer}); result = {id, version, hash}; break
        }
        // Values of an interactive view's controls, shared by the team.
        case 'view.state': {
          const p = await project(input.project), st = input.state
          check(uuid(input.view) && Number.isInteger(input.version), 'Invalid view')
          check(st && typeof st === 'object' && !Array.isArray(st) && Object.keys(st).length <= 300 && json(st).length <= 24000 &&
            Object.entries(st).every(([k, x]) => key(k) && ['string', 'number', 'boolean'].includes(typeof x)), 'Invalid control values')
          const row = await one(q, "UPDATE outsource.view SET state=$5,version=version+1,updated_at=now() WHERE workspace_id=$1 AND project_id=$2 AND id=$3 AND version=$4 AND renderer='interactive' RETURNING version,title",
            [w, p.id, input.view, input.version, json(st)])
          check(row, 'This view changed; reopen it before saving', 409)
          await audit(q, w, p.id, user, source, op, input.view, {title: row.title}); result = {id: input.view, version: row.version}; break
        }
        case 'view.remove': {
          const p = await project(input.project)
          check(uuid(input.view), 'Invalid view')
          const v = await one(q, 'SELECT title,author_id FROM outsource.view WHERE workspace_id=$1 AND project_id=$2 AND id=$3', [w, p.id, input.view])
          check(v, 'View unavailable', 404)
          check(m.role === 'owner' || v.author_id === user.id || p.owner_id === user.id, 'Only its author, the project owner or the workspace owner can delete a view', 403)
          await q('DELETE FROM outsource.view WHERE workspace_id=$1 AND id=$2', [w, input.view])
          await audit(q, w, p.id, user, source, op, input.view, {title: v.title}); break
        }
        // Recording an award sends nothing unless notices are ticked; each is opt-in per vendor.
        case 'award.save': {
          const p = await project(input.project, true), v = await vendor(p, input.vendor), {state} = await recipient(p, v)
          check(state === 'submitted', 'Award a vendor that has submitted a response', 409)
          check(text(input.rationale, 10000) && text(input.approver, 240), 'Invalid award')
          const notices = input.notices ?? []
          check(Array.isArray(notices) && notices.every(n => n && uuid(n.vendor) && text(n.message, 10000)), 'Invalid notices')
          check(!notices.length || plan !== 'free', 'Sending email to vendors is not included in this workspace’s plan', 402)
          await q(`INSERT INTO outsource.award(workspace_id,project_id,vendor_id,rationale,approver,by_user,by_name) VALUES($1,$2,$3,$4,$5,$6,$7)
            ON CONFLICT(workspace_id,project_id) DO UPDATE SET vendor_id=excluded.vendor_id,rationale=excluded.rationale,approver=excluded.approver,by_user=excluded.by_user,by_name=excluded.by_name,decided_at=now()`,
            [w, p.id, v.id, input.rationale || '', input.approver || '', user.id, person(user)])
          await q("UPDATE outsource.vendor SET segment='Selected' WHERE workspace_id=$1 AND project_id=$2 AND id=$3", [w, p.id, v.id])
          // Other vendors that responded move to Not selected; nothing is emailed unless ticked.
          await q(`UPDATE outsource.vendor x SET segment='Not selected' WHERE x.workspace_id=$1 AND x.project_id=$2 AND x.id<>$3
            AND EXISTS (SELECT 1 FROM outsource.response s WHERE s.workspace_id=x.workspace_id AND s.project_id=x.project_id AND s.vendor_id=x.id AND s.submitted_at IS NOT NULL)`, [w, p.id, v.id])
          await q("UPDATE outsource.award SET onboarding=$3 WHERE workspace_id=$1 AND project_id=$2 AND onboarding='[]'::jsonb", [w, p.id, json(ONBOARDING.map(text => ({text, done: false, date: null})))])
          await q("UPDATE outsource.project SET status='Awarded' WHERE workspace_id=$1 AND id=$2", [w, p.id])
          await audit(q, w, p.id, user, source, op, v.id, {vendor: v.body.name, rationale: input.rationale || '', approver: input.approver || ''})
          for (const n of notices) await sendNotice(p, n.vendor === v.id ? v : await vendor(p, n.vendor), n.vendor === v.id ? 'award' : 'nonSelection', n.message)
          break
        }
        case 'award.notice': {
          const p = await project(input.project), v = await vendor(p, input.vendor)
          const a = await one(q, 'SELECT vendor_id FROM outsource.award WHERE workspace_id=$1 AND project_id=$2', [w, p.id])
          check(a, 'Record the award first', 409)
          await sendNotice(p, v, a.vendor_id === v.id ? 'award' : 'nonSelection', input.message); break
        }
        case 'award.onboarding': {
          const p = await project(input.project)
          check(Array.isArray(input.items) && input.items.length <= 50 && input.items.every(x => x && title(x.text, 500) && typeof x.done === 'boolean' && (!x.date || R.isoDate(x.date))), 'Invalid onboarding steps')
          const a = await one(q, 'UPDATE outsource.award SET onboarding=$3 WHERE workspace_id=$1 AND project_id=$2 RETURNING vendor_id', [w, p.id, json(input.items.map(({text, done, date}) => ({text, done, date: date || null})))])
          check(a, 'Record the award first', 409)
          await audit(q, w, p.id, user, source, op, p.id, {items: input.items.length}); break
        }

        case 'team.invite': {
          check(plan === 'business', 'Team members are not included in this workspace’s plan', 402)
          const email = String(input.email ?? '').trim().toLowerCase()
          check(R.email(email) && ['editor', 'reader'].includes(input.role), 'Enter an email and role')
          check(!(await one(q, 'SELECT 1 FROM outsource.member WHERE workspace_id=$1 AND email=$2', [w, email])), 'Already a member', 409)
          await q('DELETE FROM outsource.invitation WHERE workspace_id=$1 AND email=$2', [w, email])
          const token = randomBytes(32).toString('base64url'), id = randomUUID(), expires = new Date(Date.now() + 7 * 86400000)
          await q('INSERT INTO outsource.invitation VALUES($1,$2,$3,$4,$5,$6)', [id, w, email, input.role, hash(token), expires])
          await queueMail(q, w, {template: 'teamInvite', to: email, invitation: id, dedupe: 'invite:' + id,
            context: {...sender, org: m.org_name, role: input.role === 'editor' ? 'Editor' : 'Read only', expires: day(expires), link: origin + '/?invite=' + token}})
          await audit(q, w, null, user, source, op, id, {email, role: input.role}); result = {id}; break
        }
        case 'team.revoke':
          check(uuid(input.id), 'Invalid invitation')
          await q('DELETE FROM outsource.invitation WHERE workspace_id=$1 AND id=$2', [w, input.id]); await audit(q, w, null, user, source, op, input.id); break
        case 'team.member': {
          check(['editor', 'reader', 'remove'].includes(input.role), 'Invalid role')
          const target = await one(q, 'SELECT role FROM outsource.member WHERE workspace_id=$1 AND user_id=$2', [w, input.user])
          check(target && target.role !== 'owner', 'Select an invited member')
          if (input.role === 'remove') await q('DELETE FROM outsource.member WHERE workspace_id=$1 AND user_id=$2', [w, input.user])
          else await q('UPDATE outsource.member SET role=$3 WHERE workspace_id=$1 AND user_id=$2', [w, input.user, input.role])
          await audit(q, w, null, user, source, op, input.user, {before: target.role, after: input.role}); break
        }
        default: check(false, 'Unknown operation')
      }
      await q('INSERT INTO outsource.receipt VALUES($1,$2,$3,$4,$5)', [w, user.id, request.requestId, fingerprint, json(result)])
      return result
    })
  }
}

// Everything the project pages need, in one read. The client computes Overview, Latest update,
// Actions and the status columns from these records, as the prototype does.
const sequence = async fns => { const out = []; for (const f of fns) out.push(await f()); return out }
export async function readProject(q, w, id) {
  const p = await one(q, 'SELECT * FROM outsource.project WHERE workspace_id=$1 AND id=$2', [w, id])
  const where = [w, id]
  const [vendors, requests, recipients, responses, messages, ratings, award, files, views] = await sequence([
    () => q('SELECT id,body,segment,comments,log,qualified,notice FROM outsource.vendor WHERE workspace_id=$1 AND project_id=$2 ORDER BY (body->>\'rank\')::int NULLS LAST,body->>\'name\'', where),
    () => q('SELECT id,body,revision,created_at,sent_at FROM outsource.request WHERE workspace_id=$1 AND project_id=$2 ORDER BY created_at,id', where),
    () => q('SELECT vendor_id,request_id,contacts,sent_by_name,sent_at,due_at,opened_at,reminded_at,resent_at,declined_at,decline_reason,deactivated_at FROM outsource.recipient WHERE workspace_id=$1 AND project_id=$2', where),
    () => q('SELECT vendor_id,request_id,answers,comments,files,started_at,submitted_at,submitted_by_name FROM outsource.response WHERE workspace_id=$1 AND project_id=$2', where),
    () => q('SELECT id,vendor_id,kind,body,files,by_name,at,answer,answer_files,answer_name,answer_at FROM outsource.message WHERE workspace_id=$1 AND project_id=$2 ORDER BY at,id', where),
    () => q('SELECT vendor_id,criterion,rating,comment,by_name,draft_by,at FROM outsource.rating WHERE workspace_id=$1 AND project_id=$2', where),
    () => q('SELECT vendor_id,rationale,approver,by_name,decided_at,onboarding FROM outsource.award WHERE workspace_id=$1 AND project_id=$2', where),
    () => q('SELECT id,vendor_id,side,name,size FROM outsource.file WHERE workspace_id=$1 AND project_id=$2', where),
    () => q('SELECT id,title,summary,kind,renderer,query,presentation,state,version,author_id,author_name,source,created_at,updated_at FROM outsource.view WHERE workspace_id=$1 AND project_id=$2 ORDER BY created_at DESC,id', where),
  ])
  const now = new Date()
  return {
    project: {id: p.id, name: p.name, status: p.status, owner: p.owner_name, ownerId: p.owner_id, template: p.template, created: p.created_at, revision: p.revision, example: p.example, archived: p.archived_at ?? null, archivedBy: p.archived_by || undefined, ...p.body},
    vendors: vendors.map(v => projectVendor(v,p.example)),
    requests: requests.map(r => ({id: r.id, ...r.body, revision: r.revision, created: r.created_at, sent: r.sent_at})),
    recipients: recipients.map(r => ({...r, state: recipientState(r, responses.find(s => s.vendor_id === r.vendor_id)), expired: !r.deactivated_at && new Date(r.due_at) <= now})),
    responses, messages, ratings, award: award[0] ?? null, files, views,
  }
}

async function accept(q, u, input, source) {
  check(typeof input.token === 'string' && /^[\w-]{43}$/.test(input.token), 'Invalid invitation')
  const lookup = await one(q, 'SELECT workspace_id FROM outsource.invitation WHERE digest=$1', [hash(input.token)])
  if (!lookup) {
    const receipt = await one(q, 'SELECT workspace_id FROM outsource.accepted_invitation WHERE digest=$1 AND user_id=$2 AND expires>now()', [hash(input.token), u.id])
    check(receipt, 'Invitation expired or revoked', 410)
    await membership(q, receipt.workspace_id, u); return {workspace: receipt.workspace_id}
  }
  const w = lookup.workspace_id, m = await one(q, 'SELECT * FROM outsource.workspace WHERE id=$1 FOR UPDATE', [w])
  check(paidPlan(m) === 'business', 'Team members are not included in this workspace’s plan', 402)
  const inv = await one(q, 'DELETE FROM outsource.invitation WHERE digest=$1 AND lower(email)=lower($2) AND expires>now() RETURNING *', [hash(input.token), u.email])
  check(inv, 'Sign in with the invited email or request a fresh invitation', 403)
  await q('INSERT INTO outsource.member(workspace_id,user_id,email,display_name,role) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', [w, u.id, u.email.toLowerCase(), person(u), inv.role])
  await q('INSERT INTO outsource.accepted_invitation VALUES($1,$2,$3,$4)', [hash(input.token), w, u.id, inv.expires])
  await audit(q, w, null, u, source, 'team.join', u.id, {role: inv.role}); return {workspace: w}
}
export {plural}
