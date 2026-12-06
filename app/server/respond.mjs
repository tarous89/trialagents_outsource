// The vendor side. A vendor opens the emailed link (/r/<token>) and signs in with a TrialAgents
// account using the email the request was sent to. The token finds the request; the sign-in
// proves the person is one of the contacts it went to. Neither is enough alone.
import {randomUUID} from 'node:crypto'
import * as R from './rules.mjs'
import {audit, queueMail, person, recipientState, day, hash, plural} from './store.mjs'
const {check, uuid, title, text} = R
const json = JSON.stringify
const one = async (q, s, p) => (await q(s, p))[0]
const first = name => String(name || '').trim().split(/\s+/)[0] || ''

const writeOps = new Set(['save', 'submit', 'decline', 'ask', 'reply'])

export function respond(db, {origin = 'https://outsource.trialagents.com'} = {}) {
  const appLink = (w, p, v) => origin + '/?workspace=' + w + '&project=' + p + '&vendor=' + v
  return async function execute(user, request) {
    check(user?.id && user.email, 'Sign in to respond', 401)
    check(request && typeof request.op === 'string' && typeof request.token === 'string' && /^[\w-]{20,64}$/.test(request.token), 'Invalid link')
    const {op, input = {}} = request
    check(input && typeof input === 'object' && !Array.isArray(input), 'Invalid input')
    return db.transaction(async q => {
      const write = writeOps.has(op)
      const r = await one(q, `SELECT r.*,q.body AS request,p.name AS project_name,p.archived_at,p.body AS project_body,p.owner_id,p.owner_name,w.org_name,w.title AS workspace_title,w.plan,w.paid_until,w.suspended,v.body AS vendor
        FROM outsource.recipient r JOIN outsource.request q ON q.workspace_id=r.workspace_id AND q.project_id=r.project_id AND q.id=r.request_id
        JOIN outsource.project p ON p.workspace_id=r.workspace_id AND p.id=r.project_id JOIN outsource.workspace w ON w.id=r.workspace_id
        JOIN outsource.vendor v ON v.workspace_id=r.workspace_id AND v.project_id=r.project_id AND v.id=r.vendor_id
        WHERE r.token=$1` + (write ? ' FOR UPDATE OF r' : ''), [request.token])
      check(r, 'This link no longer opens a request. Ask the sender for a new one.', 404)
      const contact = r.vendor.contacts.find(c => r.contacts.includes(c.id) && c.email === user.email.toLowerCase())
      check(contact, 'Sign in with the email address the request was sent to', 403)
      const w = r.workspace_id, p = r.project_id, v = r.vendor_id, where = [w, p, v]
      let resp = await one(q, 'SELECT * FROM outsource.response WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3' + (write ? ' FOR UPDATE' : ''), where)
      const state = recipientState(r, resp)
      const org = r.org_name || r.workspace_title
      check(state !== 'deactivated', org + ' has closed this request.', 410)
      check(!write || !r.archived_at, org + ' has closed this request.', 410) // an archived project takes no vendor changes
      const owner = await one(q, 'SELECT user_id,email FROM outsource.member WHERE workspace_id=$1 AND user_id=coalesce($2,(SELECT owner_id FROM outsource.workspace WHERE id=$1))', [w, r.owner_id])
      const sentBy = await one(q, 'SELECT email FROM outsource.member WHERE workspace_id=$1 AND user_id=$2', [w, r.sent_by])
      // Vendor emails reply to the person who sent the request.
      const sender = {org, user: r.sent_by_name, userEmail: sentBy?.email ?? owner?.email ?? ''}
      const team = (template, category, context, to = owner) => to && queueMail(q, w, {template, to: to.email, userId: to.user_id, category, project: p, vendor: v,
        context: {...sender, vendor: r.vendor.name, project: r.project_name, request: r.request.title, link: appLink(w, p, v), ...context}})
      const actor = {id: 'vendor:' + user.id, name: person(user), email: user.email}
      const questions = R.questions(r.request)
      const messages = () => q('SELECT id,kind,body,files,by_name,at,answer,answer_files,answer_name,answer_at FROM outsource.message WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 ORDER BY at,id', where)
      // Files this vendor may download: its own uploads, the request's attachments and files the
      // sponsor attached to answers and follow-ups for this vendor.
      const allowedFiles = async () => {
        const ids = new Set(r.request.attachments.map(f => f.id))
        for (const x of await messages()) for (const f of [...x.files, ...x.answer_files]) ids.add(f.id)
        return ids
      }

      if (!write) {
        switch (op) {
          case 'open': {
            if (!r.opened_at) await q('UPDATE outsource.recipient SET opened_at=now() WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', where)
            const s = r.project_body.scope, contactPerson = s.contact ?? (owner ? {name: r.owner_name, email: owner.email} : null)
            const files = await q("SELECT id,name,size FROM outsource.file WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 AND side='vendor'", where)
            return {
              org, vendor: r.vendor.name, contact: {name: contact.name, email: contact.email}, state, openUntil: r.due_at,
              // Only the vendor-facing scope: never assumptions, criteria or internal notes.
              overview: {project: r.project_name, description: r.project_body.description, summary: s.summary, geography: s.geography, milestones: s.milestones,
                deliverables: s.deliverables, qualifications: s.qualifications, contact: contactPerson},
              request: r.request,
              response: resp ? {answers: resp.answers, comments: resp.comments, files: resp.files, submitted: resp.submitted_at, submittedBy: resp.submitted_by_name} : null,
              messages: await messages(), uploads: files, declined: r.declined_at ? {date: r.declined_at, reason: r.decline_reason} : null,
            }
          }
          case 'file.get': {
            check(uuid(input.id), 'Invalid file')
            const f = await one(q, 'SELECT id,name,size,content,side,vendor_id FROM outsource.file WHERE workspace_id=$1 AND id=$2 AND project_id=$3', [w, input.id, p])
            check(f && ((f.side === 'vendor' && f.vendor_id === v) || (f.side === 'sponsor' && (await allowedFiles()).has(f.id))), 'File unavailable', 404)
            return {id: f.id, name: f.name, size: f.size, content: f.content}
          }
          default: check(false, 'Unknown operation')
        }
      }

      check(uuid(request.requestId), 'A write request ID is required')
      const fingerprint = hash(json([op, request.token, input]))
      const previous = await one(q, 'SELECT digest,result FROM outsource.receipt WHERE workspace_id=$1 AND actor=$2 AND key=$3', [w, actor.id, request.requestId])
      if (previous) { check(previous.digest === fingerprint, 'Request ID already used', 409); return previous.result }
      const closed = {submitted: 'You have already submitted your response.', declined: 'You declined this request.', expired: 'This request closed on ' + day(r.due_at) + '.'}
      let result = {}
      const files = async (list, allowed = []) => {
        check(Array.isArray(list ?? []) && (list ?? []).length <= 20, 'Too many files')
        const out = []
        for (const f of list ?? []) {
          if (f && uuid(f.id) && !f.url) { const was = allowed.find(x => x.id === f.id); check(was, 'Unknown file'); out.push(was); continue }
          const {name, url, size} = R.upload(f), id = randomUUID()
          await q("INSERT INTO outsource.file(workspace_id,id,project_id,vendor_id,side,name,size,content,uploaded_by) VALUES($1,$2,$3,$4,'vendor',$5,$6,$7,$8)", [w, id, p, v, name, size, url, actor.id])
          out.push({id, name, size})
        }
        return out
      }
      switch (op) {
        // Drafts merge: only the questions sent are changed.
        case 'save': {
          check(state === 'open', closed[state] ?? 'This request is not open', 409)
          const answers = {...(resp?.answers ?? {})}, comments = {...(resp?.comments ?? {})}, attached = {...(resp?.files ?? {})}
          const byId = new Map(questions.map(x => [x.id, x]))
          for (const [k, val] of Object.entries(input.answers ?? {})) {
            const qn = byId.get(k); check(qn, 'Unknown question')
            check(R.answer(qn, val), 'Invalid answer to question ' + (questions.indexOf(qn) + 1))
            if (val === null || val === '') delete answers[k]; else answers[k] = val
          }
          for (const [k, val] of Object.entries(input.comments ?? {})) {
            check(byId.has(k) && text(val, 4000), 'Invalid comment')
            if (val) comments[k] = val; else delete comments[k]
          }
          for (const [k, list] of Object.entries(input.files ?? {})) {
            check(byId.has(k) || k === 'extra', 'Unknown question')
            attached[k] = await files(list, attached[k] ?? [])
            if (!attached[k].length) delete attached[k]
          }
          // A file question's answer is the list of its file IDs.
          for (const qn of questions) if (qn.type === 'file') { if (attached[qn.id]?.length) answers[qn.id] = attached[qn.id].map(f => f.id); else delete answers[qn.id] }
          await q(`INSERT INTO outsource.response(workspace_id,project_id,vendor_id,request_id,answers,comments,files,updated_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
            ON CONFLICT(workspace_id,project_id,vendor_id) DO UPDATE SET answers=excluded.answers,comments=excluded.comments,files=excluded.files,updated_by=excluded.updated_by`,
            [w, p, v, r.request_id, json(answers), json(comments), json(attached), actor.id])
          result = {saved: true, files: attached}; break
        }
        case 'submit': {
          check(state === 'open', closed[state] ?? 'This request is not open', 409)
          check(resp, 'Answer the questions before submitting', 409)
          const missing = questions.filter(x => x.required !== false && !R.answered(x, resp.answers[x.id]))
          check(!missing.length, plural(missing.length, 'required question') + ' still need an answer: ' + missing.slice(0, 5).map(x => questions.indexOf(x) + 1).join(', '), 409)
          await q('UPDATE outsource.response SET submitted_at=now(),submitted_by=$4,submitted_by_name=$5 WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [...where, actor.id, actor.name])
          await q('DELETE FROM outsource.mail WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 AND sent_at IS NULL AND (context->>\'automatic\')=\'true\'', where)
          const done = questions.filter(x => R.answered(x, resp.answers[x.id])).length + ' of ' + questions.length
          const nFiles = Object.values(resp.files).reduce((n, l) => n + l.length, 0), date = day(new Date())
          const progress = await one(q, 'SELECT count(*) FILTER (WHERE s.submitted_at IS NOT NULL)::int AS done,(SELECT count(*)::int FROM outsource.recipient x WHERE x.workspace_id=$1 AND x.project_id=$2) AS total FROM outsource.response s WHERE s.workspace_id=$1 AND s.project_id=$2', [w, p])
          await queueMail(q, w, {template: 'vendorReceipt', to: user.email, project: p, vendor: v, token: r.token,
            context: {...sender, vendor: r.vendor.name, contact: first(actor.name), project: r.project_name, request: r.request.title, date, by: actor.name, answers: done, files: plural(nFiles, 'file'), link: origin + '/r/' + r.token}})
          await team('teamResponse', 'response', {date, by: actor.name, answers: done, progress: progress.done + ' of ' + plural(progress.total, 'vendor')})
          await audit(q, w, p, actor, 'vendor', 'response.submitted', v, {vendor: r.vendor.name, answers: done}); result = {submitted: true}; break
        }
        case 'decline': {
          check(state === 'open', closed[state] ?? 'This request is not open', 409)
          check(title(input.reason, 2000), 'Give a short reason')
          await q('UPDATE outsource.recipient SET declined_at=now(),decline_reason=$4 WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [...where, input.reason.trim()])
          await q('DELETE FROM outsource.mail WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3 AND sent_at IS NULL AND (context->>\'automatic\')=\'true\'', where)
          await team('teamDeclined', 'declined', {reason: input.reason.trim(), asked: actor.name})
          await audit(q, w, p, actor, 'vendor', 'request.declined', v, {vendor: r.vendor.name, reason: input.reason.trim()}); break
        }
        case 'ask': {
          check(state === 'open', closed[state] ?? 'This request is not open', 409)
          check(title(input.text, 10000), 'Write your question first')
          const id = randomUUID(), list = await files(input.files)
          await q("INSERT INTO outsource.message(id,workspace_id,project_id,vendor_id,kind,body,files,by_user,by_name,by_email) VALUES($1,$2,$3,$4,'question',$5,$6,$7,$8,$9)", [id, w, p, v, input.text.trim(), json(list), actor.id, actor.name, user.email])
          await team('teamQuestion', 'question', {question: input.text.trim(), asked: actor.name})
          await audit(q, w, p, actor, 'vendor', 'question.asked', id, {vendor: r.vendor.name, question: input.text.trim()}); result = {id}; break
        }
        case 'reply': {
          check(state === 'submitted', 'Follow-ups are answered after you submit', 409)
          check(uuid(input.followup) && title(input.text, 10000), 'Write your reply first')
          const f = await one(q, "SELECT * FROM outsource.message WHERE id=$1 AND workspace_id=$2 AND project_id=$3 AND vendor_id=$4 AND kind='followup' FOR UPDATE", [input.followup, w, p, v])
          check(f, 'Follow-up unavailable', 404); check(!f.answer, 'This follow-up is already answered', 409)
          const list = await files(input.files)
          await q('UPDATE outsource.message SET answer=$2,answer_files=$3,answer_user=$4,answer_name=$5,answer_at=now() WHERE id=$1', [f.id, input.text.trim(), json(list), actor.id, actor.name])
          const asker = await one(q, 'SELECT user_id,email FROM outsource.member WHERE workspace_id=$1 AND user_id=$2', [w, f.by_user])
          await team('teamFollowUpReply', 'followup', {question: f.body, answer: input.text.trim(), asked: actor.name}, asker)
          await audit(q, w, p, actor, 'vendor', 'followup.answered', f.id, {vendor: r.vendor.name}); break
        }
        default: check(false, 'Unknown operation')
      }
      await q('INSERT INTO outsource.receipt VALUES($1,$2,$3,$4,$5)', [w, actor.id, request.requestId, fingerprint, json(result)])
      return result
    })
  }
}
