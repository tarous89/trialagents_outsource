// TrialAgents Outsource web client: the transport to /api/outsource and an adapter that turns the
// server's records into the shape the interface renders (the prototype's model), so the screens
// stay as reviewed. Everything shown on Overview, Vendors and Assessment is computed from these
// records by app.js; nothing here invents data.
(() => {
const API = '/api/outsource'
const iso = d => d ? new Date(d).toISOString().slice(0, 10) : ''
const size = n => n == null ? '' : n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB'
const chip = f => ({id: f.id, name: f.name, size: size(f.size)})
const uuid = () => crypto.randomUUID()
// The Team plan is stored as business (Stripe lookup keys, workspace.plan); only its name changed.
const PLAN = {free: 'Free', premium: 'Premium', business: 'Team'}
const ROLE = {owner: 'Owner', editor: 'Editor', reader: 'Read only'}
const PLANS = [
  {id: 'free', name: 'Free', price: '€0', note: 'Plan projects, scope and requests', features: ['Projects, scope and vendor lists', 'Draft requests and preview them as a vendor', 'Find vendors in the TrialAgents CRO directory']},
  {id: 'premium', name: 'Premium', price: '€99', note: 'Send requests and assess responses', features: ['Everything in Free', 'Send requests, reminders and follow-ups', 'Vendor questions, responses and files', 'Assessment and custom views']},
  {id: 'business', name: 'Team', price: '€249', note: 'Premium for your whole team', features: ['Everything in Premium', 'Unlimited editors and read-only members', 'Assign project owners from your team', 'Team audit log']},
]
const TEMPLATES = [
  {id: 'blank', name: 'Blank project', description: 'Start with an empty scope and no request.'},
  {id: 't1', name: 'Clinical CRO services', description: 'Deliverables, milestones, qualifications and criteria for a clinical study.'},
  {id: 't2', name: 'Central laboratory services', description: 'Test menu, kit logistics, sample stability, turnaround and lab pricing.'},
  {id: 't3', name: 'Biotech manufacturing / CMC', description: 'Process, scale, release testing, regulatory history and batch pricing.'},
  {id: 't4', name: 'Laboratory or facility real estate', description: 'Location, fit-out, containment level, availability and lease terms.'},
]

// A record an assistant made shows the assistant (its source); the app, a panel ("<assistant> workspace") and the system show the person.
const assistantSource = src => Boolean(src) && !['web', 'system', 'vendor', 'email'].includes(src) && !/ workspace$/.test(src)
class ApiError extends Error { constructor(status, message) { super(message); this.status = status } }
async function post(path, body) {
  // Inside an assistant's panel, requests run through the panel's own tool on the MCP connection (app/web/claude.js, chatgpt.js).
  const T = window.outsourceTransport
  if (T) { try { return await T(body) } catch (e) { throw new ApiError(e.status ?? 0, e.message || 'Something went wrong. Try again.') } }
  let res
  try { res = await fetch(path, {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}) }
  catch { throw new ApiError(0, 'You appear to be offline. Try again.') }
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) { signIn(); throw new ApiError(401, 'Sign in to continue') }
  if (!res.ok) throw new ApiError(res.status, data.error || 'Something went wrong. Try again.')
  return data
}
function signIn() {
  if (window.outsourceTransport) return
  const back = location.pathname + location.search
  // Vendors usually arrive without an account; sponsors usually have one.
  location.assign('/auth?mode=' + (back.startsWith('/r/') ? 'signup' : 'login') + '&outsource=1' + (back !== '/' ? '&return=' + encodeURIComponent(back) : ''))
}

// Server snapshot (project.read) → the interface's project.
function toProject(s, settings) {
  const P = s.project, weeks = r => r.weeks ?? settings.weeks
  const respIds = new Set(s.responses.map(r => r.vendor_id))
  const msgs = vid => s.messages.filter(m => m.vendor_id === vid)
  const qs = vid => msgs(vid).filter(m => m.kind === 'question').map(m => ({id: m.id, q: m.body, by: m.by_name, date: iso(m.at), files: m.files.map(chip), a: m.answer || undefined, aBy: m.answer_name, aDate: iso(m.answer_at), aFiles: m.answer_files.map(chip)}))
  const fus = vid => msgs(vid).filter(m => m.kind === 'followup').map(m => ({id: m.id, q: m.body, by: m.by_name, date: iso(m.at), files: m.files.map(chip), a: m.answer || undefined, aBy: m.answer_name, aDate: iso(m.answer_at), aFiles: m.answer_files.map(chip)}))
  const files = f => Object.fromEntries(Object.entries(f || {}).map(([k, l]) => [k, l.map(chip)]))
  const responses = s.responses.map(r => ({id: r.vendor_id, requestId: r.request_id, vendorId: r.vendor_id, started: iso(r.started_at), submitted: iso(r.submitted_at), by: r.submitted_by_name || '',
    answers: r.submitted_at ? r.answers : undefined, draft: r.submitted_at ? undefined : r.answers, comments: r.comments, files: files(r.files), vendorQuestions: qs(r.vendor_id), followups: fus(r.vendor_id)}))
  // A vendor that asked a question before saving any answer is shown as in progress.
  for (const rc of s.recipients) if (!respIds.has(rc.vendor_id) && msgs(rc.vendor_id).length)
    responses.push({id: rc.vendor_id, requestId: rc.request_id, vendorId: rc.vendor_id, started: iso(msgs(rc.vendor_id)[0].at), submitted: '', by: '', draft: {}, comments: {}, files: {}, vendorQuestions: qs(rc.vendor_id), followups: fus(rc.vendor_id)})
  const assessments = {}, verdicts = {}
  for (const x of s.ratings) {
    const v = [x.rating, x.comment, x.draft_by ? x.draft_by + ' (draft)' : x.by_name, iso(x.at), x.draft_by || '']
    if (x.criterion === 'overall') verdicts[x.vendor_id] = v; else (assessments[x.vendor_id] ??= {})[x.criterion] = v
  }
  const vendors = s.vendors.map((v, i) => ({...v, raw: {name: v.name, country: v.country || '', hq: v.hq || '', services: v.services || '', contacts: v.contacts, fit: v.fit || {}, rank: v.rank ?? null, suggested: v.suggested ?? null}, rank: v.rank ?? i + 1, hq: v.hq || v.country || '', fit: v.fit || {},
    qualDone: v.qualified ? {by: v.qualified.by, date: iso(v.qualified.date)} : undefined,
    comments: v.comments.map(c => ({...c, date: iso(c.date)})),
    log: [...v.log.map(l => ({...l, date: l.date.slice(0, 10)})), ...(v.notice && !s.award ? [{date: iso(v.notice.at), kind: 'Sent', text: (v.notice.kind === 'award' ? 'Selection' : 'Non-selection') + ' notice emailed', by: v.notice.by}] : [])],
    suggested: v.suggested ? {by: v.suggested.by, date: v.suggested.date || iso(P.created), sources: v.suggested.sources || []} : undefined}))
  const requests = s.requests.map(r => ({id: r.id, title: r.title, created: iso(r.created), weeks: weeks(r), instructions: r.instructions, attachments: r.attachments.map(chip), sections: r.sections, revision: r.revision, sent: iso(r.sent),
    recipients: s.recipients.filter(x => x.request_id === r.id).map(x => ({vendorId: x.vendor_id, to: x.contacts, by: x.sent_by_name, sent: iso(x.resent_at || x.sent_at), due: iso(x.due_at), opened: iso(x.opened_at), reminded: iso(x.reminded_at), resent: Boolean(x.resent_at),
      declined: x.declined_at ? [iso(x.declined_at), x.decline_reason] : undefined, deactivated: x.deactivated_at ? [iso(x.deactivated_at), ''] : undefined}))}))
  const a = s.award
  const award = a && {vendorId: a.vendor_id, responseId: a.vendor_id, rationale: a.rationale, approver: a.approver, date: iso(a.decided_at),
    notices: Object.fromEntries(s.recipients.map(x => { const v = s.vendors.find(o => o.id === x.vendor_id); return [x.vendor_id, [x.vendor_id === a.vendor_id ? 'Award' : 'Non-selection', iso(v?.notice?.at)]] })),
    onboarding: a.onboarding.map(o => [o.text, o.done, o.date || ''])}
  return {id: P.id, name: P.name, description: P.description || '', owner: P.owner, ownerId: P.ownerId, status: P.status, template: P.template, created: iso(P.created), revision: P.revision, example: Boolean(P.example), archived: P.archived ? iso(P.archived) : '', archivedBy: P.archivedBy || '',
    scope: {summary: '', geography: '', milestones: [], deliverables: [], qualifications: [], criteria: [], assumptions: '', ...P.scope, notes: (P.notes || []).map(n => ({...n, date: iso(n.date)}))},
    vendors, requests, responses, assessments, verdicts, award: award || undefined, raw: s,
    views: (s.views || []).map(v => ({id: v.id, title: v.title, summary: v.summary, kind: v.kind, renderer: v.renderer, query: v.query, presentation: v.presentation, state: v.state || {}, version: v.version,
      by: assistantSource(v.source) ? v.source : v.author_name, authorId: v.author_id, date: iso(v.updated_at), created: iso(v.created_at)}))}
}

const C = {
  ApiError, signIn, iso, uuid, size, chip, PLANS, TEMPLATES, state: null,
  // Sponsor app
  async load(workspace) {
    const boot = await post(API, {op: 'bootstrap', ...(workspace ? {workspace} : {})})
    const D = {workspace: boot.workspace, workspaces: boot.workspaces, role: boot.role, settings: boot.settings, today: iso(new Date()),
      user: {id: boot.user.id, name: boot.user.name, email: boot.user.email, initials: boot.user.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()},
      sponsor: boot.orgName, prefs: boot.preferences, plan: PLAN[boot.plan], renews: iso(boot.billing?.paidThrough), billing: boot.billing,
      plans: PLANS, templates: TEMPLATES, team: boot.members.map(m => ({id: m.id, name: m.name, email: m.email, role: ROLE[m.role], key: m.role})), invitations: [], projects: []}
    D.projects = await Promise.all(boot.projects.map(p => C.read(p.id, D.settings, D.workspace)))
    C.state = D
    return D
  },
  async read(id, settings = C.state.settings, workspace = C.state.workspace) {
    return toProject(await post(API, {op: 'project.read', workspace, input: {project: id}}), settings)
  },
  async reload(id) {
    const D = C.state, i = D.projects.findIndex(p => p.id === id), fresh = await C.read(id)
    if (i < 0) D.projects.unshift(fresh); else D.projects[i] = fresh
    return fresh
  },
  async refreshWorkspace() {
    const boot = await post(API, {op: 'bootstrap', workspace: C.state.workspace})
    Object.assign(C.state, {sponsor: boot.orgName, prefs: boot.preferences, plan: PLAN[boot.plan], settings: boot.settings, renews: iso(boot.billing?.paidThrough), billing: boot.billing,
      team: boot.members.map(m => ({id: m.id, name: m.name, email: m.email, role: ROLE[m.role], key: m.role}))})
  },
  query: (op, input = {}) => post(API, {op, workspace: C.state.workspace, input}),
  // Every write carries a fresh request ID; a retry of the same call reuses it.
  // writing and wrote: the live updates (app.js) skip the notice of this tab's own change, which it already shows.
  writing: 0, wrote: 0,
  async write(op, input = {}, revision) {
    C.writing++
    try { return await post(API, {op, workspace: C.state.workspace, input, requestId: uuid(), ...(revision === undefined ? {} : {revision})}) }
    finally { C.writing--; C.wrote = Date.now() }
  },
  async team() {
    const t = await C.query('team.list')
    C.state.invitations = t.invitations.map(i => ({id: i.id, email: i.email, role: ROLE[i.role], expires: iso(i.expires)}))
    C.state.team = t.members.map(m => ({id: m.user_id, name: m.display_name, email: m.email, role: ROLE[m.role], key: m.role}))
  },
  async signOut() { await fetch('/api/auth/logout', {method: 'POST', credentials: 'same-origin'}).catch(() => {}); signIn() },
  // Accepting a team invitation returns the workspace to open.
  accept: token => post(API, {op: 'team.accept', input: {token}, requestId: uuid()}),
  // Vendor page
  vendor: (op, token, input = {}, write = false) => post(API + '/respond', {op, token, input, ...(write ? {requestId: uuid()} : {})}),
  // Files: read for upload as data URLs; download through the API.
  readFiles: list => Promise.all([...list].map(f => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok({name: f.name, bytes: f.size, url: String(r.result).replace(/^data:;base64,/, 'data:application/octet-stream;base64,')}); r.onerror = () => fail(new ApiError(400, 'Could not read ' + f.name)); r.readAsDataURL(f) }))),
  async download(id, token) {
    const f = token ? await C.vendor('file.get', token, {id}) : await C.query('file.get', {id})
    // A host that saves files itself (chatgpt.js) gets the file; elsewhere the browser downloads it.
    if (window.outsourceHost?.download) return window.outsourceHost.download(f)
    const a = document.createElement('a'); a.href = f.content; a.download = f.name; document.body.append(a); a.click(); a.remove()
  },
}
window.OUTSOURCE_CLIENT = C
})()
