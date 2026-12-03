// Outbox delivery. Rows are written by store.mjs and respond.mjs in the transaction that causes
// them; this sends due rows, rechecking at send time what may have changed since:
// - team emails: the member still belongs to the workspace (Business for non-owners) and has
//   not switched the category off in Settings › Notifications;
// - invitations: Business plan and the invitation still pending;
// - vendor emails with a link: the request has not been resent (new link) or deactivated since;
// - scheduled reminders and closing notices: also a paid plan, and the vendor has not
//   submitted, declined or expired since.
// The provider idempotency key ties an accepted email to its outbox row, so a retry after a
// crash cannot send twice.
import '../shared/emails.js'
import {paidPlan, recipientState} from './store.mjs'
export const EMAILS = globalThis.OUTSOURCE_EMAILS
export const LOGO = 'https://intel.trialagents.com/trialagents-mark-black.png'

export async function deliverMail(db, send, {limit = 25, logo = LOGO} = {}) {
  let sent = 0
  for (let i = 0; i < limit; i++) {
    const found = await db.transaction(async q => {
      const [job] = await q(`SELECT j.*,w.plan,w.paid_until,w.suspended FROM outsource.mail j JOIN outsource.workspace w ON w.id=j.workspace_id
        WHERE j.sent_at IS NULL AND j.due_at<=now() ORDER BY j.due_at,j.id LIMIT 1 FOR UPDATE OF j SKIP LOCKED`, [])
      if (!job) return false
      const plan = paidPlan(job), t = EMAILS.T[job.template]
      let allowed = Boolean(t)
      if (job.invitation_id) {
        allowed = plan === 'business' && (await q('SELECT 1 FROM outsource.invitation WHERE id=$1 AND expires>now()', [job.invitation_id])).length > 0
      } else if (job.user_id) {
        const [member] = await q('SELECT role,preferences FROM outsource.member WHERE workspace_id=$1 AND user_id=$2', [job.workspace_id, job.user_id])
        allowed = allowed && Boolean(member) && (member.role === 'owner' || plan === 'business') && (!job.category || member.preferences[job.category] !== false)
      }
      if (allowed && job.token) {
        const [r] = await q('SELECT * FROM outsource.recipient WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [job.workspace_id, job.project_id, job.vendor_id])
        const [resp] = r ? await q('SELECT submitted_at FROM outsource.response WHERE workspace_id=$1 AND project_id=$2 AND vendor_id=$3', [job.workspace_id, job.project_id, job.vendor_id]) : []
        allowed = Boolean(r) && r.token === job.token && !r.deactivated_at
        if (allowed && job.context.automatic) allowed = plan !== 'free' && recipientState(r, resp) === 'open'
      }
      if (!allowed) { await q('DELETE FROM outsource.mail WHERE id=$1', [job.id]); return true }
      const m = EMAILS.render(job.template, job.context, logo)
      try {
        await send({id: job.id, to: job.recipient, from: m.from, replyTo: m.replyTo, subject: m.subject, html: m.html, text: m.text})
        // The link and message are not kept once sent; the audit row records what went where.
        await q("UPDATE outsource.mail SET sent_at=now(),context='{}' WHERE id=$1", [job.id])
        await q(`INSERT INTO outsource.audit(workspace_id,project_id,actor,actor_name,source,action,target,details) VALUES($1,$2,'system','TrialAgents','email','email.sent',$3,$4)`,
          [job.workspace_id, job.project_id, job.vendor_id ?? job.user_id ?? job.recipient, JSON.stringify({template: job.template, to: job.recipient, subject: m.subject, audience: t.audience})])
        sent++
      } catch {
        await q("UPDATE outsource.mail SET attempts=attempts+1,due_at=now()+least(3600,30*(attempts+1))*interval '1 second' WHERE id=$1", [job.id])
      }
      return true
    })
    if (!found) break
  }
  return sent
}

// Resend API sender. Called by the worker; the API key comes from the deployment's environment.
// `from` is the deployment's verified sender (AUTH_FROM_EMAIL, as Intel, Pipeline and CTIS use, e.g.
// "TrialAgents <hello@trialagents.com>"): its address replaces the default one and the email keeps its
// "<organization> via TrialAgents" display name.
export function resendSender({apiKey, from, fetch = globalThis.fetch}) {
  const address = from && (/<([^<>\s]+@[^<>\s]+)>/.exec(from)?.[1] || (/^[^<>\s"]+@[^<>\s"]+$/.test(from.trim()) ? from.trim() : null))
  const sender = f => address ? f.replace(/<[^<>]*>\s*$/, '<' + address + '>') : f
  return async mail => {
    const response = await fetch('https://api.resend.com/emails', {method: 'POST',
      headers: {Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': 'outsource/' + mail.id},
      body: JSON.stringify({from: sender(mail.from), to: [mail.to], reply_to: mail.replyTo || undefined, subject: mail.subject, html: mail.html, text: mail.text}), signal: AbortSignal.timeout(10000)})
    if (!response.ok) throw new Error('Email provider returned ' + response.status)
  }
}
