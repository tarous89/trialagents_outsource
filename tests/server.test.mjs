import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import {hostDb} from './host-db.mjs'
import {outsource} from '../app/server/store.mjs'
import {respond} from '../app/server/respond.mjs'
import {deliverMail, resendSender} from '../app/server/mail.mjs'
import {stripeBilling} from '../app/server/billing.mjs'
import {index} from '../app/server/directory.mjs'

const pg = new PGlite()
const db = hostDb(pg)
const run = outsource(db), vendorRun = respond(db)
const owner = {id: 'u:owner', email: 'alex@example.com', firstName: 'Alex', lastName: 'Example'}
const editor = {id: 'u:editor', email: 'priya@example.com', firstName: 'Priya', lastName: 'Example'}
const reader = {id: 'u:reader', email: 'jordan@example.com', firstName: 'Jordan', lastName: 'Example'}
const dana = {id: 'v:dana', email: 'dana@northbridge.example', firstName: 'Dana', lastName: 'Whitfield'}
const mira = {id: 'v:mira', email: 'mira@aster.example', firstName: 'Mira', lastName: 'Jansen'}
const stranger = {id: 'v:x', email: 'someone@else.example'}
let w, project, revision = 0, north, aster, request
const req = (op, input = {}, extra = {}) => ({op, input, workspace: w, requestId: randomUUID(), ...extra})
const vreq = (op, token, input = {}) => ({op, token, input, requestId: randomUUID()})
const outbox = async () => (await pg.query('SELECT template,recipient,category,context,due_at,sent_at FROM outsource.mail ORDER BY due_at,id')).rows
const deliver = async () => { const sent = []; await deliverMail(db, async m => { sent.push(m) }); return sent }
const tokenOf = async vendor => (await pg.query('SELECT token FROM outsource.recipient WHERE vendor_id=$1', [vendor])).rows[0].token
const pay = plan => pg.query("UPDATE outsource.workspace SET plan=$2,paid_until=now()+interval '1 month',suspended=false WHERE id=$1", [w, plan])

const scope = {
  summary: 'SAD/MAD study in 72 healthy volunteers.', geography: 'EU', assumptions: 'Sponsor provides IMP.',
  milestones: [{text: 'Vendor selected', date: '2027-01-15'}],
  deliverables: [{id: 'd1', text: 'Clinical conduct', level: 'Required'}, {id: 'd2', text: 'Bioanalysis', level: 'Optional'}],
  qualifications: [{id: 'q1', text: 'EU Phase I unit', level: 'Required'}],
  criteria: [{id: 'c1', text: 'Study approach'}, {id: 'c2', text: 'Price'}],
}
const draft = {title: 'Proposal request', weeks: 4, instructions: 'Prices in EUR.', sections: [
  {id: 's1', name: 'Approach', questions: [
    {id: 'k1', type: 'long_text', text: 'Describe your unit.', required: true},
    {id: 'k2', type: 'number', text: 'Beds available?', min: 0, max: 200, unit: 'beds', required: true},
    {id: 'k3', type: 'single_choice', text: 'Lab?', options: ['In-house', 'Partner'], required: false},
  ]},
  {id: 's2', name: 'Pricing', questions: [{id: 'k4', type: 'pricing', text: 'Price per deliverable', per: 'deliverable', deliverables: ['d1'], required: true}]},
]}

before(async () => { await pg.exec(await readFile(new URL('../app/server/schema.sql', import.meta.url), 'utf8')) })
after(() => pg.close())

test('a new owner gets a workspace and plans a project on Free; sending needs a paid plan', async () => {
  const boot = await run(owner, {op: 'bootstrap'}); w = boot.workspace
  assert.equal(boot.role, 'owner'); assert.equal(boot.plan, 'free'); assert.equal(boot.preferences.weekly, false)
  project = (await run(owner, req('project.create', {name: 'CRO for EX-101', description: 'Phase I'}))).id
  const saved = await run(owner, req('project.save', {project, name: 'CRO for EX-101', description: 'Phase I', status: 'Scoping', scope}, {revision}))
  revision = saved.revision
  await assert.rejects(run(owner, req('project.save', {project, name: 'Stale', status: 'Scoping'}, {revision: 0})), {status: 409})
  await assert.rejects(run(owner, req('project.save', {project, name: 'X', status: 'Scoping', scope: {...scope, criteria: [{id: 'd1', text: 'clash'}]}}, {revision})), {status: 400})
  north = (await run(owner, req('vendor.save', {project, vendor: {name: 'Northbridge Clinical Research', country: 'DE', contacts: [{id: 'c1', name: 'Dana Whitfield', email: 'Dana@Northbridge.example'}, {id: 'c2', name: 'Tomas Reiner', email: 't@northbridge.example'}]}}))).id
  aster = (await run(owner, req('vendor.save', {project, vendor: {name: 'Aster Research Partners', segment: 'Shortlist', contacts: [{id: 'c3', name: 'Mira Jansen', email: 'mira@aster.example'}]}}))).id
  await assert.rejects(run(owner, req('vendor.save', {project, vendor: {name: 'Bad', segment: 'Selected'}})), {status: 400})
  await assert.rejects(run(owner, req('request.save', {project, request: {...draft, sections: [{id: 's1', name: 'A', questions: [{id: 'k1', type: 'essay', text: 'x'}]}]}})), /Invalid question/)
  await assert.rejects(run(owner, req('request.save', {project, request: {...draft, sections: [{id: 's1', name: 'A', questions: [{id: 'k1', type: 'pricing', text: 'x', deliverables: ['d9']}]}]}})), /not in the scope/)
  const created = await run(owner, req('request.save', {project, request: {...draft, attachments: [{name: 'Synopsis.pdf', url: 'data:application/pdf;base64,JVBERi0='}]}}))
  request = created.id
  await assert.rejects(run(owner, req('request.send', {project, request, recipients: [{vendor: north, contacts: ['c1']}]})), {status: 402})
  const read = await run(owner, req('project.read', {project}))
  assert.equal(read.vendors.length, 2); assert.equal(read.requests[0].attachments[0].name, 'Synopsis.pdf'); assert.equal(read.requests[0].sent, null)
  assert.equal(read.vendors.find(v => v.id === north).contacts[0].email, 'dana@northbridge.example')
})

test('new workspaces start with an example oncology project that never emails and can be deleted', async () => {
  const newcomer = {id: 'u:new', email: 'sam@example.com', firstName: 'Sam', lastName: 'Example'}
  const boot = await run(newcomer, {op: 'bootstrap'}), ws = boot.workspace
  assert.equal(boot.projects.length, 1); assert.equal(boot.projects[0].example, true)
  const ex = boot.projects[0].id, call = (op, input) => run(newcomer, {op, workspace: ws, requestId: randomUUID(), input: {project: ex, ...input}})
  const read = await call('project.read')
  assert.equal(read.project.example, true); assert.equal(read.project.scope.deliverables.length, 8)
  assert.deepEqual(read.vendors.map(v => v.name), ['ICON', 'Medpace', 'Parexel', 'PSI CRO', 'IQVIA', 'Syneos Health', 'PPD (Thermo Fisher Scientific)', 'Fortrea', 'Worldwide Clinical Trials'])
  assert.match(read.vendors[0].fit.q1[1], /TrialAgents CRO directory/)
  assert.equal(read.responses.filter(r => r.submitted_at).length, 2); assert.equal(read.messages.length, 1); assert.equal(read.ratings.length, 6)
  assert.ok(read.vendors.every(v => v.contacts.every(c => c.email.endsWith('.example'))))
  // A second bootstrap does not seed again; the example never emails, whatever the plan.
  assert.equal((await run(newcomer, {op: 'bootstrap'})).projects.length, 1)
  await pg.query("UPDATE outsource.workspace SET plan='business',paid_until=now()+interval '1 month' WHERE id=$1", [ws])
  const vendor = read.vendors.find(v => v.name === 'IQVIA').id
  await assert.rejects(call('request.send', {request: read.requests[0].id, recipients: [{vendor, contacts: ['c1']}]}), {status: 409})
  await assert.rejects(call('question.answer', {vendor: read.vendors[3].id, question: read.messages[0].id, text: 'Yes'}), {status: 409})
  await call('project.remove')
  assert.equal((await run(newcomer, {op: 'bootstrap'})).projects.length, 0)
  assert.equal((await pg.query('SELECT count(*)::int AS n FROM outsource.mail WHERE workspace_id=$1', [ws])).rows[0].n, 0)
})

test('sending: one request per vendor per project, frozen once sent, invitations and reminders queued', async () => {
  await pay('premium')
  await assert.rejects(run(owner, req('request.send', {project, request, recipients: [{vendor: north, contacts: ['c9']}]})), /Choose at least one contact/)
  const sent = await run(owner, req('request.send', {project, request, message: 'Dear Dana,\n\nPlease respond.', recipients: [{vendor: north, contacts: ['c1', 'c2']}, {vendor: aster, contacts: ['c3']}]}))
  assert.equal(sent.sent, 2)
  await assert.rejects(run(owner, req('request.send', {project, request, recipients: [{vendor: north, contacts: ['c1']}]})), {status: 409})
  await assert.rejects(run(owner, req('request.save', {project, request: {id: request, ...draft}}, {revision: 0})), /not edited/)
  await assert.rejects(run(owner, req('request.remove', {project, request})), {status: 409})
  await assert.rejects(run(owner, req('vendor.remove', {project, vendor: north})), {status: 409})
  await assert.rejects(run(owner, req('vendor.save', {project, vendor: {id: north, name: 'Northbridge Clinical Research', contacts: [{id: 'c1', name: 'Dana Whitfield', email: 'dana@northbridge.example'}]}})), /cannot be removed/)
  const mail = await outbox()
  assert.equal(mail.filter(m => m.template === 'vendorInvite').length, 3)
  assert.equal(mail.filter(m => m.template === 'vendorReminder' && m.context.automatic).length, 3)
  assert.equal(mail.filter(m => m.template === 'teamClosing').length, 2)
  assert.equal((await run(owner, req('bootstrap'))).projects[0].status, 'Requesting')
})

test('vendors open the link only when signed in with an invited email, and never see internal scope', async () => {
  const token = await tokenOf(north)
  await assert.rejects(vendorRun(stranger, vreq('open', token)), {status: 403})
  await assert.rejects(vendorRun(dana, vreq('open', 'x'.repeat(32))), {status: 404})
  const view = await vendorRun(dana, vreq('open', token))
  assert.equal(view.state, 'open'); assert.equal(view.vendor, 'Northbridge Clinical Research'); assert.equal(view.org, 'Alex Example')
  assert.equal(view.overview.summary, scope.summary); assert.equal(view.overview.contact.email, owner.email)
  for (const hidden of ['criteria', 'assumptions', 'notes']) assert.equal(view.overview[hidden], undefined)
  assert.ok(!JSON.stringify(view).includes('Sponsor provides IMP'))
  const file = await vendorRun(dana, vreq('file.get', token, {id: view.request.attachments[0].id}))
  assert.equal(file.name, 'Synopsis.pdf')
  assert.ok((await run(owner, req('project.read', {project}))).recipients.find(r => r.vendor_id === north).opened_at)
})

test('questions, drafts and submission notify the right people', async () => {
  const token = await tokenOf(north)
  const asked = await vendorRun(dana, vreq('ask', token, {text: 'Can bioanalysis be reported in two parts?'}))
  await assert.rejects(vendorRun(dana, vreq('save', token, {answers: {k2: 500}})), /Invalid answer to question 2/)
  await assert.rejects(vendorRun(dana, vreq('save', token, {answers: {zz: 'x'}})), /Unknown question/)
  const save = vreq('save', token, {answers: {k1: 'A 72-bed unit in Berlin.', k3: 'In-house'}, comments: {k1: 'Owned since 2015.'}, files: {extra: [{name: 'Quality.pdf', url: 'data:application/pdf;base64,JVBERi0='}]}})
  const first = await vendorRun(dana, save)
  assert.deepEqual(await vendorRun(dana, save), first)
  await assert.rejects(vendorRun(dana, {...save, input: {answers: {k1: 'changed'}}}), {status: 409})
  await assert.rejects(vendorRun(dana, vreq('submit', token)), /2 required questions still need an answer: 2, 4/)
  await vendorRun(dana, vreq('save', token, {answers: {k2: 60, k4: {d1: [2400000, 'Conduct €2.4M']}}}))
  await run(owner, req('question.answer', {project, vendor: north, question: asked.id, text: 'Yes, describe both parts.'}))
  await assert.rejects(run(owner, req('question.answer', {project, vendor: north, question: asked.id, text: 'Again'})), {status: 409})
  await vendorRun(dana, vreq('submit', token))
  await assert.rejects(vendorRun(dana, vreq('save', token, {answers: {k1: 'late'}})), /already submitted/)
  await assert.rejects(vendorRun(dana, vreq('ask', token, {text: 'late'})), {status: 409})
  const mail = await outbox()
  const team = t => mail.filter(m => m.template === t)
  assert.equal(team('teamQuestion').length, 1); assert.equal(team('teamQuestion')[0].category, 'question')
  assert.equal(team('vendorAnswer')[0].recipient, dana.email)
  assert.equal(team('vendorReceipt')[0].recipient, dana.email); assert.equal(team('vendorReceipt')[0].context.answers, '4 of 4')
  assert.equal(team('teamResponse')[0].recipient, owner.email); assert.equal(team('teamResponse')[0].context.progress, '1 of 2 vendors')
  assert.equal(mail.filter(m => m.template === 'vendorReminder' && m.context.automatic && m.context.vendor === 'Northbridge Clinical Research').length, 0)
  const read = await run(owner, req('project.read', {project}))
  const resp = read.responses.find(s => s.vendor_id === north)
  assert.equal(resp.submitted_by_name, 'Dana Whitfield'); assert.equal(resp.files.extra[0].name, 'Quality.pdf')
  assert.equal(read.recipients.find(r => r.vendor_id === north).state, 'submitted')
})

test('declined requests can be resent with a new link; the old link stops working and the draft is kept', async () => {
  const token = await tokenOf(aster)
  await vendorRun(mira, vreq('save', token, {answers: {k1: 'Draft from Leiden'}}))
  await vendorRun(mira, vreq('decline', token, {reason: 'Fully booked until Q3.'}))
  await assert.rejects(vendorRun(mira, vreq('save', token, {answers: {k1: 'x'}})), /declined/)
  await assert.rejects(run(owner, req('recipient.remind', {project, vendor: aster})), {status: 409})
  await run(owner, req('recipient.resend', {project, vendor: aster, message: 'Our timeline moved; please reconsider.'}))
  await assert.rejects(vendorRun(mira, vreq('open', token)), {status: 404})
  const view = await vendorRun(mira, vreq('open', await tokenOf(aster)))
  assert.equal(view.state, 'open'); assert.equal(view.response.answers.k1, 'Draft from Leiden')
  const mail = await outbox()
  assert.equal(mail.filter(m => m.template === 'teamDeclined').length, 1)
  assert.equal(mail.filter(m => m.template === 'vendorResend')[0].context.message, 'Our timeline moved; please reconsider.')
})

test('follow-ups go to one vendor after submission and replies reach the sender', async () => {
  await assert.rejects(run(owner, req('followup.send', {project, vendor: aster, text: 'Too early'})), {status: 409})
  const f = await run(owner, req('followup.send', {project, vendor: north, text: 'Confirm bed capacity for a repeated cohort.', files: [{name: 'Cohorts.xlsx', url: 'data:application/octet-stream;base64,AAAA'}]}))
  const token = await tokenOf(north)
  const view = await vendorRun(dana, vreq('open', token))
  const followup = view.messages.find(x => x.kind === 'followup')
  assert.equal(followup.files[0].name, 'Cohorts.xlsx')
  assert.equal((await vendorRun(dana, vreq('file.get', token, {id: followup.files[0].id}))).name, 'Cohorts.xlsx')
  await vendorRun(dana, vreq('reply', token, {followup: f.id, text: 'Two overflow beds are available.'}))
  await assert.rejects(vendorRun(dana, vreq('reply', token, {followup: f.id, text: 'again'})), {status: 409})
  const reply = (await outbox()).find(m => m.template === 'teamFollowUpReply')
  assert.equal(reply.recipient, owner.email); assert.equal(reply.context.answer, 'Two overflow beds are available.')
  assert.equal((await outbox()).filter(m => m.template === 'vendorFollowUp').length, 2)
})

test('assessment, award and opt-in outcome notices', async () => {
  await assert.rejects(run(owner, req('rating.save', {project, vendor: aster, criterion: 'c1', rating: 'Strong'})), {status: 409})
  await assert.rejects(run(owner, req('rating.save', {project, vendor: north, criterion: 'c9', rating: 'Strong'})), /Unknown criterion/)
  await run(owner, req('rating.save', {project, vendor: north, criterion: 'c1', rating: 'Strong', comment: 'Clear plan.'}))
  await run(owner, req('rating.save', {project, vendor: north, criterion: 'overall', rating: 'Viable'}))
  await run(owner, req('award.save', {project, vendor: north, rationale: 'Best unit.', approver: 'Steering committee'}))
  let read = await run(owner, req('project.read', {project}))
  assert.equal(read.award.vendor_id, north); assert.equal(read.project.status, 'Awarded')
  assert.equal(read.vendors.find(v => v.id === north).segment, 'Selected'); assert.equal(read.vendors.find(v => v.id === north).notice, null)
  assert.equal(read.award.onboarding.length, 6); assert.equal(read.award.onboarding[0].done, false)
  assert.equal((await outbox()).filter(m => m.template === 'vendorAward').length, 0)
  await run(owner, req('award.notice', {project, vendor: north, message: ''}))
  await assert.rejects(run(owner, req('award.notice', {project, vendor: north})), {status: 409})
  await run(owner, req('vendor.segment', {project, vendor: aster, segment: 'Not selected', notice: {message: 'Thank you for your time.'}}))
  read = await run(owner, req('project.read', {project}))
  assert.equal(read.vendors.find(v => v.id === aster).notice.kind, 'nonSelection')
  const mail = await outbox()
  assert.equal(mail.filter(m => m.template === 'vendorAward').length, 2)
  assert.equal(mail.filter(m => m.template === 'vendorNonSelection')[0].recipient, mira.email)
  assert.equal(read.ratings.length, 2)
})

test('delivery renders branded emails, honours preferences and drops stale links', async () => {
  await run(owner, req('settings.save', {orgName: 'Example Bio'}))
  await run(owner, req('preferences.save', {followup: false}))
  // A link-bearing email queued before a resend is dropped: its token is no longer current.
  await pg.query("INSERT INTO outsource.mail(id,workspace_id,template,recipient,context,dedupe,project_id,vendor_id,token) VALUES($1,$2,'vendorReminder','old@aster.example','{}','stale',$3,$4,'stale-token')", [randomUUID(), w, project, aster])
  const sent = await deliver()
  assert.ok(sent.length > 10)
  assert.ok(!sent.some(m => m.to === 'old@aster.example'))
  assert.ok(!sent.some(m => /answered your follow-up/.test(m.subject)))
  const invite = sent.find(m => /invites Northbridge/.test(m.subject))
  assert.equal(invite.from, '"Alex Example via TrialAgents" <outsource@trialagents.com>')
  assert.equal(invite.replyTo, 'Alex Example <alex@example.com>')
  assert.match(invite.html, /Please respond\./); assert.match(invite.text, /Open the request: https:\/\/outsource\.trialagents\.com\/r\//)
  const team = sent.find(m => /responded to Proposal request/.test(m.subject))
  assert.equal(team.replyTo, ''); assert.equal(team.to, owner.email)
  const rows = (await pg.query('SELECT count(*)::int AS n FROM outsource.mail WHERE sent_at IS NOT NULL AND context<>$1', ['{}'])).rows[0].n
  assert.equal(rows, 0)
  const logged = await run(owner, req('logs', {search: 'email.sent'}))
  assert.ok(logged.entries.length >= 10)
  // Scheduled reminders wait for their time.
  assert.ok((await outbox()).some(m => !m.sent_at && m.template === 'vendorReminder'))
  const later = await pg.query("UPDATE outsource.mail SET due_at=now() WHERE sent_at IS NULL RETURNING template")
  assert.ok(later.rows.length >= 2)
  const due = await deliver()
  assert.ok(due.some(m => /^Reminder: Proposal request closes/.test(m.subject) && m.to === mira.email))
  assert.ok(due.some(m => /closes .* for Aster/.test(m.subject)))
})

test('deactivation closes the link; failed sends retry with backoff', async () => {
  await assert.rejects(run(owner, req('recipient.deactivate', {project, vendor: north})), {status: 409})
  await run(owner, req('recipient.deactivate', {project, vendor: aster, message: 'We have closed this round.'}))
  await assert.rejects(vendorRun(mira, vreq('open', await tokenOf(aster))), {status: 410})
  let calls = 0
  await deliverMail(db, async () => { calls++; throw new Error('provider down') })
  assert.equal(calls, 1)
  const [row] = (await pg.query("SELECT attempts,due_at>now() AS later FROM outsource.mail WHERE template='vendorDeactivated'")).rows
  assert.equal(row.attempts, 1); assert.equal(row.later, true)
})

test('roles, Team-plan-only team, idempotent writes and rollback', async () => {
  await assert.rejects(run(owner, req('team.invite', {email: editor.email, role: 'editor'})), {status: 402})
  await pay('business')
  for (const [u, role] of [[editor, 'editor'], [reader, 'reader']]) {
    await run(owner, req('team.invite', {email: u.email, role}))
    let token; await deliverMail(db, async m => { token = m.html.match(/invite=([\w-]+)/)?.[1] ?? token })
    await assert.rejects(run(owner, req('team.accept', {token})), {status: 403})
    assert.equal((await run(u, req('team.accept', {token}))).workspace, w)
  }
  await assert.rejects(run(reader, req('vendor.comment', {project, vendor: north, text: 'Hi'})), {status: 403})
  await run(reader, req('preferences.save', {weekly: true}))
  assert.equal((await run(reader, req('project.read', {project}))).vendors.length, 2)
  await assert.rejects(run(editor, req('settings.save', {orgName: 'X'})), {status: 403})
  const comment = req('vendor.comment', {project, vendor: north, text: 'Confirm MAD overlap.'})
  const a = await run(editor, comment), b = await run(editor, comment)
  assert.deepEqual(a, b)
  assert.equal((await run(editor, req('project.read', {project}))).vendors.find(v => v.id === north).comments.length, 1)
  await assert.rejects(run(editor, {...comment, input: {...comment.input, text: 'other'}}), {status: 409})
  const before = (await run(owner, req('logs'))).entries.length
  await assert.rejects(run(editor, req('vendor.log', {project, vendor: north, kind: 'Meeting', text: 'Visit', date: '2026-02-30'})), {status: 400})
  assert.equal((await run(owner, req('logs'))).entries.length, before)
  // Project owner changes email the new owner.
  const p = await run(owner, req('project.read', {project}))
  await run(owner, req('project.save', {project, name: p.project.name, description: '', status: 'Awarded', owner: editor.id, scope}, {revision: p.project.revision}))
  assert.equal((await outbox()).filter(m => m.template === 'teamOwner')[0].recipient, editor.email)
  await assert.rejects(run(owner, req('project.save', {project, name: 'x', status: 'Awarded', owner: reader.id}, {revision: p.project.revision + 1})), /editor/)
})

test('billing webhook sets the plan from the subscription price, and expiry removes team access', async () => {
  await pg.query("UPDATE outsource.workspace SET stripe_mode='test',customer='cus_1',plan=NULL,paid_until=NULL WHERE id=$1", [w])
  let status = 'active', price = 'price_business'
  const stripe = stripeBilling({stripeMode: () => 'test', priceId: (mode, plan) => 'price_' + plan,
    stripeRequest: async () => Response.json({data: [{id: 'sub_1', status, metadata: {outsource_workspace: w}, items: {data: [{price: {id: price}, quantity: 1, current_period_end: Math.floor(Date.now() / 1000) + 3600}]}}]})})
  const event = id => ({id, type: 'customer.subscription.updated', livemode: false, data: {object: {customer: 'cus_1', metadata: {outsource_workspace: w}}}})
  await stripe.webhook(db, event('evt_1'))
  assert.equal((await run(owner, req('bootstrap'))).plan, 'business'); assert.equal((await run(editor, req('bootstrap'))).role, 'editor')
  price = 'price_premium'; await stripe.webhook(db, event('evt_2')); await stripe.webhook(db, event('evt_2'))
  assert.equal((await run(owner, req('bootstrap'))).plan, 'premium')
  await assert.rejects(run(editor, req('bootstrap')), {status: 403})
  status = 'canceled'; await stripe.webhook(db, event('evt_3'))
  assert.equal((await run(owner, req('bootstrap'))).plan, 'free')
  await assert.rejects(run(owner, req('recipient.remind', {project, vendor: north})), {status: 402})
})

test('mail goes from the deployment sender with the organization display name', async () => {
  const sent = []
  const fetch = async (url, init) => { sent.push(JSON.parse(init.body).from); return {ok: true} }
  const mail = {id: 'm1', to: 'v@example.com', from: '"Example Bio via TrialAgents" <outsource@trialagents.com>', subject: 's', text: 't'}
  await resendSender({apiKey: 'k', from: 'TrialAgents <hello@trialagents.com>', fetch})(mail)
  await resendSender({apiKey: 'k', from: 'notify@trialagents.com', fetch})(mail)
  await resendSender({apiKey: 'k', fetch})(mail)
  assert.deepEqual(sent, ['"Example Bio via TrialAgents" <hello@trialagents.com>', '"Example Bio via TrialAgents" <notify@trialagents.com>', '"Example Bio via TrialAgents" <outsource@trialagents.com>'])
})

test('custom views: live queries, authored markup guardrails, versions and control state', async () => {
  const u = {id: 'u:views', email: 'kim@example.com', firstName: 'Kim', lastName: 'Example'}
  const ws = (await run(u, {op: 'bootstrap'})).workspace, ex = (await run(u, {op: 'bootstrap'})).projects[0].id
  const call = (op, input, source) => run(u, {op, workspace: ws, requestId: randomUUID(), input: {project: ex, ...input}}, source)
  const prep = await call('view.prepare')
  assert.equal(prep.datasets.vendors.rows, 9); assert.equal(prep.datasets.prices.rows, 16); assert.match(prep.theme, /Inter/); assert.match(prep.procedure, /interactive/)
  await assert.rejects(call('view.save', {view: {title: 'Bad', renderer: 'live', query: {dataset: 'prices', fields: ['price']}}}), /Unknown field "price".*amount/)
  const live = await call('view.save', {view: {title: 'Price by deliverable', summary: 'Submitted prices', kind: 'Chart', renderer: 'live', query: {dataset: 'prices', group: 'vendor', sum: 'amount'}}}, 'Claude')
  const read = await call('view.read', {view: live.id})
  assert.deepEqual(read.data.groups.map(g => [g.key, g.sum]).sort(), [['ICON', 2540000], ['Medpace', 2135000]])
  assert.equal(read.source, 'Claude')
  await assert.rejects(call('view.save', {view: {title: 'X', renderer: 'static', presentation: '<p>Hi</p><script>alert(1)</script>'}}), /scripts/)
  await assert.rejects(call('view.save', {view: {title: 'X', renderer: 'static', presentation: '<img src="https://evil.example/x.png">'}}), /external/)
  await assert.rejects(call('view.save', {view: {title: 'X', renderer: 'static', presentation: '<p onclick="x()">Hi</p>'}}), /event handlers/)
  const form = await call('view.save', {view: {title: 'Bid defence scorecard', kind: 'Scorecard', renderer: 'interactive', presentation: '<label>ICON <select id="icon"><option>Strong</option><option>Weak</option></select></label>'}})
  const state = await call('view.state', {view: form.id, version: 1, state: {icon: 'Weak'}})
  assert.equal(state.version, 2)
  await assert.rejects(call('view.state', {view: form.id, version: 1, state: {icon: 'Strong'}}), {status: 409})
  await assert.rejects(call('view.save', {view: {id: form.id, version: 1, title: 'Stale', renderer: 'interactive', presentation: '<p>x</p>'}}), {status: 409})
  const revised = await call('view.save', {view: {id: form.id, version: 2, title: 'Scorecard v2', kind: 'Scorecard', renderer: 'interactive', presentation: '<input id="note">'}})
  assert.equal(revised.version, 3)
  const project = await call('project.read')
  assert.deepEqual(project.views.map(v => v.title).sort(), ['Price by deliverable', 'Scorecard v2']); assert.deepEqual(project.views.find(v => v.id === form.id).state, {})
  await call('view.remove', {view: live.id})
  assert.equal((await call('project.read')).views.length, 1)
  const logs = await run(u, {op: 'logs', workspace: ws, input: {}})
  assert.ok(['view.created', 'view.state', 'view.updated', 'view.remove'].every(a => logs.entries.some(e => e.action === a)))
})

test('assistant suggestions and draft ratings carry the assistant name; vendor search uses the CRO directory', async () => {
  const u = {id: 'u:ai', email: 'lee@example.com', firstName: 'Lee', lastName: 'Example'}
  const fixture = {updated: '2026-10-09', fields: {services: ['Clinical monitoring', 'Data management', 'Central imaging'], country_codes: ['ES', 'FR', 'US'], therapeutic_areas: ['Solid Tumor Oncology', 'Neurology'], modalities: ['Small molecule'], phase: ['2', '3']},
    trials: [{country_codes: [0], therapeutic_areas: [0], modalities: [0], phase: [0]}, {country_codes: [1], therapeutic_areas: [0], modalities: [0], phase: [0]}, {country_codes: [0], therapeutic_areas: [1], modalities: [0], phase: [1]}],
    companies: [{name: 'Alpha CRO', slug: 'alpha', aliases: [], entries: [[0, [0]], [1, [0, 1]], [2, [0]]]}, {name: 'Beta Research', slug: 'beta', aliases: [], entries: [[1, [0]], [2, [2]]]}]}
  const runAi = outsource(db, {directory: async () => index(fixture)})
  const ws = (await runAi(u, {op: 'bootstrap'})).workspace, ex = (await runAi(u, {op: 'bootstrap'})).projects[0].id
  const call = (op, input, source) => runAi(u, {op, workspace: ws, requestId: randomUUID(), input: {project: ex, ...input}}, source)
  const found = await call('directory.search', {services: ['monitoring'], therapeutic_areas: ['oncology'], phases: ['Phase 2']})
  assert.deepEqual(found.results.map(r => [r.name, r.matching_trials]), [['Alpha CRO', 2], ['Beta Research', 1]])
  assert.equal(found.results[0].url, 'https://trialagents.com/cros/alpha'); assert.match(found.coverage, /does not cover/)
  const miss = await call('directory.search', {therapeutic_areas: ['cardiology']})
  assert.deepEqual(miss.unmatched, ['therapeutic_areas']); assert.ok(miss.options.therapeutic_areas.includes('Neurology'))
  const added = await call('vendor.save', {vendor: {name: 'Alpha CRO', suggested: {by: 'Claude', sources: ['https://trialagents.com/cros/alpha']}}}, 'Claude')
  let read = await call('project.read')
  assert.deepEqual(read.vendors.find(v => v.id === added.id).suggested.sources, ['https://trialagents.com/cros/alpha'])
  assert.equal(read.vendors.find(v => v.id === added.id).suggested.by, 'Claude')
  const medpace = read.vendors.find(v => v.name === 'Medpace').id
  await call('rating.save', {vendor: medpace, criterion: 'c1', rating: 'Viable', comment: 'Plausible timeline'}, 'Claude')
  read = await call('project.read')
  assert.equal(read.ratings.find(r => r.vendor_id === medpace).draft_by, 'Claude')
  await call('rating.save', {vendor: medpace, criterion: 'c1', rating: 'Strong', comment: 'Agreed after review'})
  assert.equal((await call('project.read')).ratings.find(r => r.vendor_id === medpace).draft_by, null)
  await assert.rejects(run(u, {op: 'directory.search', workspace: ws, input: {}}), {status: 503})
})

test('archiving closes open requests only once confirmed, makes the project read-only and lists it apart; restoring reopens it for edits', async () => {
  const sam = {id: 'u:archiver', email: 'sam@example.com', firstName: 'Sam', lastName: 'Example'}
  const boot = await run(sam, {op: 'bootstrap'}), ws = boot.workspace, ex = boot.projects[0].id
  const r = (op, input = {}, extra = {}) => ({op, input, workspace: ws, requestId: randomUUID(), ...extra})
  const states = async () => Object.fromEntries((await pg.query(`SELECT v.body->>'name' AS name, r.deactivated_at IS NOT NULL AS closed FROM outsource.recipient r
    JOIN outsource.vendor v ON v.workspace_id=r.workspace_id AND v.project_id=r.project_id AND v.id=r.vendor_id WHERE r.workspace_id=$1`, [ws])).rows.map(x => [x.name, x.closed]))
  const tokens = Object.fromEntries((await pg.query(`SELECT v.body->>'name' AS name, r.token, v.body->'contacts'->0->>'email' AS email FROM outsource.recipient r
    JOIN outsource.vendor v ON v.workspace_id=r.workspace_id AND v.project_id=r.project_id AND v.id=r.vendor_id WHERE r.workspace_id=$1`, [ws])).rows.map(x => [x.name, x]))
  const icon = Object.keys(tokens).find(n => /ICON/i.test(n)), psi = Object.keys(tokens).find(n => /PSI/i.test(n))
  const queued = async () => Number((await pg.query('SELECT count(*) FROM outsource.mail WHERE workspace_id=$1 AND sent_at IS NULL', [ws])).rows[0].count)

  // Two requests are open (Parexel started, PSI CRO not); archiving needs the person to confirm closing them.
  await assert.rejects(run(sam, r('project.archive', {project: ex})), e => e.status === 409 && /closes 2 open requests/.test(e.message))
  assert.ok(Object.values(await states()).every(c => !c), 'nothing closed before confirming')
  const done = await run(sam, r('project.archive', {project: ex, closeRequests: true}))
  assert.equal(done.closed, 2)
  const closed = await states()
  assert.deepEqual(Object.entries(closed).filter(([, c]) => c).map(([n]) => n).sort(), Object.keys(closed).filter(n => !/ICON|Medpace/i.test(n)).sort(), 'only the open requests are closed')
  assert.equal(await queued(), 0, 'no reminders left queued')
  assert.equal((await pg.query("SELECT count(*) FROM outsource.mail WHERE workspace_id=$1 AND template='vendorDeactivated'", [ws])).rows[0].count, 0, 'vendors are not emailed')

  // Listed apart and read-only; vendors can no longer change anything.
  const listed = (await run(sam, {op: 'bootstrap', workspace: ws})).projects.find(p => p.id === ex)
  assert.ok(listed.archived_at)
  const read = await run(sam, {op: 'project.read', workspace: ws, input: {project: ex}})
  assert.ok(read.project.archived); assert.equal(read.project.archivedBy, 'Sam Example')
  await assert.rejects(run(sam, r('project.note', {project: ex, text: 'Late note'})), e => e.status === 409 && /archived/.test(e.message))
  await assert.rejects(run(sam, r('project.archive', {project: ex, closeRequests: true})), {status: 409})
  await assert.rejects(vendorRun({id: 'v:psi', email: tokens[psi].email}, vreq('save', tokens[psi].token, {answers: {}})), {status: 410})
  await assert.rejects(vendorRun({id: 'v:icon', email: tokens[icon].email}, vreq('ask', tokens[icon].token, {text: 'One more question'})), {status: 410})

  // Restoring makes it editable again; the closed requests stay closed until resent.
  await run(sam, r('project.restore', {project: ex}))
  await run(sam, r('project.note', {project: ex, text: 'Back in scoping'}))
  assert.deepEqual(await states(), closed)
  // A project with nothing open archives at once.
  const plain = (await run(sam, r('project.create', {name: 'Second'}))).id
  assert.equal((await run(sam, r('project.archive', {project: plain}))).closed, 0)
  const sources = (await pg.query("SELECT action FROM outsource.audit WHERE workspace_id=$1 AND action IN ('project.archive','project.restore') ORDER BY id", [ws])).rows.map(x => x.action)
  assert.deepEqual(sources, ['project.archive', 'project.restore', 'project.archive'])
})
