// TrialAgents Outsource emails. One layout, in the style of the existing TrialAgents emails
// (intel_agent_app/app/lib/email.ts: welcome and report-ready), and one template per email.
// Used by the prototype for previews and by build.mjs to write dist/emails/*.html.
//
// Sender: every email comes from outsource@trialagents.com. The display name is the sponsor's
// organization name, or the sending user's name when no organization is set, followed by
// "via TrialAgents". Replies go to the person who acted (Reply-To), so vendors reach a person.
(() => {
const ADDRESS = 'outsource@trialagents.com';
const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const senderName = (org, user) => ((org || '').trim() || (user || '').trim() || 'TrialAgents') + (/(^|\s)via TrialAgents$/.test(org || '') ? '' : ' via TrialAgents');
const fromHeader = (org, user) => '"' + senderName(org, user).replace(/"/g, '') + '" <' + ADDRESS + '>';

// Shared pieces (inline styles only, table layout, 620px card).
const p = (html, bottom = 14) => '<p style="margin:0 0 ' + bottom + 'px;color:#46564e;font-size:16px;line-height:1.6">' + html + '</p>';
const paras = text => String(text || '').trim().split(/\n{2,}/).map(x => p(E(x).replace(/\n/g, '<br>'))).join('');
const facts = rows => rows.filter(r => r && r[1]).length ? '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:6px 0 22px;background:#f6f9f7;border:1px solid #e3ebe6;border-radius:10px"><tr><td style="padding:6px 18px">' +
  rows.filter(r => r && r[1]).map(([k, v], i) => '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"' + (i ? ' style="border-top:1px solid #e3ebe6"' : '') + '><tr><td width="132" valign="top" style="padding:10px 12px 10px 0;color:#2f8f63;font-size:12px;letter-spacing:.06em;text-transform:uppercase">' + E(k) + '</td><td valign="top" style="padding:10px 0;color:#102018;font-size:15px;line-height:1.5">' + v + '</td></tr></table>').join('') + '</td></tr></table>' : '';
const quote = (label, text, by) => text ? '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px"><tr><td style="padding:12px 16px;border-left:3px solid #9cc3b0;background:#f5f9f7;border-radius:0 8px 8px 0"><p style="margin:0 0 4px;color:#2f8f63;font-size:12px;letter-spacing:.06em;text-transform:uppercase">' + E(label) + '</p><p style="margin:0;color:#102018;font-size:15px;line-height:1.55">' + E(text).replace(/\n/g, '<br>') + '</p>' + (by ? '<p style="margin:6px 0 0;color:#839087;font-size:13px">' + E(by) + '</p>' : '') + '</td></tr></table>' : '';
const button = (label, href) => '<table role="presentation" cellspacing="0" cellpadding="0" style="margin:4px 0 22px"><tr><td style="border-radius:9px;background:#2fa66f"><a href="' + E(href) + '" style="display:inline-block;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:12px 20px;border-radius:9px">' + E(label) + '</a></td></tr></table>';
const small = html => '<p style="margin:0 0 14px;color:#66756d;font-size:14px;line-height:1.6">' + html + '</p>';

function layout({logo, eyebrow, title, preheader, body, footer}) {
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + E(title) + '</title></head>' +
    '<body style="margin:0;background:#f3f6f4;font-family:Inter,Arial,sans-serif;color:#102018">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + E(preheader || '') + '</div>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f6f4;padding:32px 16px"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #dfe7e2;border-radius:14px;overflow:hidden">' +
    '<tr><td style="padding:26px 30px 18px">' +
    '<table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:24px"><tr><td><img src="' + E(logo) + '" alt="" width="34" height="34" style="display:block;width:34px;height:34px;object-fit:contain"></td><td style="padding-left:10px;font-size:18px;font-weight:700;color:#102018">TrialAgents <span style="font-weight:400;color:#46564e">Outsource</span></td></tr></table>' +
    '<p style="margin:0 0 8px;color:#2f8f63;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">' + E(eyebrow) + '</p>' +
    '<h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:#102018">' + E(title) + '</h1>' + body +
    '</td></tr><tr><td style="padding:20px 30px 26px;border-top:1px solid #edf1ef"><p style="margin:0;color:#839087;font-size:12px;line-height:1.6">' + footer + '<br><a href="https://trialagents.com" style="color:#2f8f63;text-decoration:none">TrialAgents.com</a></p></td></tr>' +
    '</table></td></tr></table></body></html>';
}
const vendorFooter = c => 'Sent by ' + E(c.org || c.user) + ' through TrialAgents Outsource from ' + ADDRESS + '. Reply to this email to reach ' + E(c.user) + '.<br>You received this because ' + E(c.org || c.user) + ' invited ' + E(c.vendor) + ' to respond to a request.';
const teamFooter = c => 'Sent by TrialAgents Outsource for ' + E(c.org || c.user) + '. Choose which emails you get in Settings › Notifications.';
const greet = name => p('Dear ' + E(name || 'colleague') + ',');
const own = (c, fallback) => c.message ? (/^\s*(dear|hello|hi)\b/i.test(c.message) ? '' : greet(c.contact)) + paras(c.message) : fallback;
const signoff = c => p('Kind regards,<br>' + E(c.user) + '<br>' + E(c.org || ''), 0);
const requestFacts = c => facts([['From', E(c.org || c.user) + ' · ' + E(c.user)], ['Project', E(c.project)], ['Request', E(c.request)], ['Open until', E(c.openUntil)], ['Questions', 'Ask in the request before you submit']]);

// Each template: who receives it, when, the notification category (team emails can be switched off),
// and a render function. c is the context: org, user, userEmail, vendor, contact, project, request,
// openUntil, link, message (the editable text from the app), question, answer, due, items…
const T = {
  vendorInvite: {audience: 'vendor', when: 'You send a request to a vendor.', subject: c => c.org + ' invites ' + c.vendor + ' to respond: ' + c.request,
    render: c => ({eyebrow: 'Request to respond', title: c.request, preheader: 'Open until ' + c.openUntil + '.', body: own(c, greet(c.contact) + p(E(c.org) + ' invites ' + E(c.vendor) + ' to respond to its ' + E(c.request) + ' for <strong>' + E(c.project) + '</strong>.') + signoff(c)) + requestFacts(c) + button('Open the request', c.link) + small('The first time, you create a free TrialAgents account with this email address. You can save a draft, attach files to any answer and ask questions before you submit.'), footer: vendorFooter(c)})},
  vendorReminder: {audience: 'vendor', when: 'You remind a vendor, or automatically before the request closes (Settings › App).', subject: c => 'Reminder: ' + c.request + ' closes ' + c.openUntil,
    render: c => ({eyebrow: c.automatic ? 'Closing soon' : 'Reminder', title: c.request + ' closes ' + c.openUntil, preheader: 'Your response is due ' + c.openUntil + '.', body: own(c, greet(c.contact) + p('This is a reminder that ' + E(c.org) + '’s ' + E(c.request) + ' is open until ' + E(c.openUntil) + '.' + (c.started ? ' Your draft is saved.' : '')) + signoff(c)) + requestFacts(c) + button(c.started ? 'Continue your response' : 'Open the request', c.link), footer: vendorFooter(c)})},
  vendorResend: {audience: 'vendor', when: 'You resend a request that was declined, expired or deactivated.', subject: c => c.request + ' from ' + c.org + ' is open again',
    render: c => ({eyebrow: 'Request reopened', title: c.request, preheader: 'Open until ' + c.openUntil + '.', body: own(c, greet(c.contact) + p(E(c.org) + ' has opened its ' + E(c.request) + ' for ' + E(c.vendor) + ' again.') + signoff(c)) + requestFacts(c) + button('Open the request', c.link), footer: vendorFooter(c)})},
  vendorDeactivated: {audience: 'vendor', when: 'You deactivate a request for a vendor.', subject: c => c.request + ' has been closed',
    render: c => ({eyebrow: 'Request closed', title: c.request + ' is closed', preheader: 'The request can no longer be opened.', body: own(c, greet(c.contact) + p(E(c.org) + ' has closed its ' + E(c.request) + ' for ' + E(c.vendor) + '. Thank you for your time.') + signoff(c)) + small('The link in earlier emails no longer opens the request. ' + E(c.org) + ' may send it again later.'), footer: vendorFooter(c)})},
  vendorAnswer: {audience: 'vendor', when: 'You answer a vendor’s question.', subject: c => 'Answer to your question: ' + c.request,
    render: c => ({eyebrow: 'Answer to your question', title: c.request, preheader: 'From ' + c.org + '.', body: greet(c.contact) + quote('Your question', c.question, c.asked) + quote('Answer from ' + (c.org || c.user), c.answer, c.user) + button('Open the request', c.link) + small('You can ask further questions in the request until you submit.'), footer: vendorFooter(c)})},
  vendorClarification: {audience: 'vendor', when: 'You share an answer with every vendor on the request. The asker is not named.', subject: c => 'Clarification for all vendors: ' + c.request,
    render: c => ({eyebrow: 'Clarification for all vendors', title: c.request, preheader: 'A question from one vendor, answered for all.', body: greet(c.contact) + p(E(c.org) + ' answered a question from a vendor and shares the answer with everyone responding to this request.') + quote('Question', c.question) + quote('Answer', c.answer, c.user) + button('Open the request', c.link), footer: vendorFooter(c)})},
  vendorFollowUp: {audience: 'vendor', when: 'You send a follow-up after a vendor submits.', subject: c => 'Follow-up on your response: ' + c.request,
    render: c => ({eyebrow: 'Follow-up', title: 'A question about your response', preheader: c.question, body: greet(c.contact) + p(E(c.org) + ' has a follow-up on ' + E(c.vendor) + '’s response to its ' + E(c.request) + '.') + quote('Follow-up from ' + (c.org || c.user), c.question, c.user) + button('Reply in TrialAgents', c.link) + small('You can attach files to your reply.'), footer: vendorFooter(c)})},
  vendorReceipt: {audience: 'vendor', when: 'A vendor submits its response.', subject: c => 'Response submitted: ' + c.request,
    render: c => ({eyebrow: 'Response submitted', title: 'Thank you, ' + c.vendor, preheader: 'Submitted ' + c.date + '.', body: greet(c.contact) + p('Your response to ' + E(c.org) + '’s ' + E(c.request) + ' was submitted on ' + E(c.date) + '. ' + E(c.org) + ' can now read it and may send follow-up questions.') + facts([['Submitted by', E(c.by)], ['Answers', E(c.answers)], ['Files', E(c.files)]]) + button('View your response', c.link), footer: vendorFooter(c)})},
  vendorAward: {audience: 'vendor', when: 'You record an award and send the notices you reviewed.', subject: c => c.org + ' has selected ' + c.vendor,
    render: c => ({eyebrow: 'Selected', title: c.org + ' has selected ' + c.vendor, preheader: c.project, body: own(c, greet(c.contact) + p('We are pleased to tell you that ' + E(c.org) + ' has selected ' + E(c.vendor) + ' for <strong>' + E(c.project) + '</strong>. ' + E(c.user) + ' will contact you about the contract and kick-off.') + signoff(c)), footer: vendorFooter(c)})},
  vendorNonSelection: {audience: 'vendor', when: 'You record an award and send the notices you reviewed.', subject: c => 'Outcome of ' + c.request,
    render: c => ({eyebrow: 'Outcome', title: 'Outcome of ' + c.request, preheader: c.project, body: own(c, greet(c.contact) + p('Thank you for responding to ' + E(c.org) + '’s ' + E(c.request) + '. After careful review, ' + E(c.org) + ' has selected another vendor for ' + E(c.project) + '.') + p('We appreciate the time your team put into the response.') + signoff(c)), footer: vendorFooter(c)})},
  teamInvite: {audience: 'team', when: 'An owner invites a team member (Business plan).', subject: c => c.user + ' invited you to ' + (c.org || 'their team') + ' on TrialAgents Outsource',
    render: c => ({eyebrow: 'Team invitation', title: 'Join ' + (c.org || c.user) + ' on TrialAgents Outsource', preheader: c.user + ' invited you as ' + c.role + '.', body: p(E(c.user) + ' invited you to work on vendor selections for ' + E(c.org || c.user) + ' as ' + (c.role === 'Editor' ? 'an editor' : 'a read-only member') + '.') + facts([['Invited by', E(c.user) + ' · ' + E(c.userEmail)], ['Access', E(c.role)], ['Expires', E(c.expires)]]) + button('Accept invitation', c.link) + small('If you were not expecting this invitation, you can ignore this email.'), footer: 'Sent by TrialAgents Outsource for ' + E(c.org || c.user) + '. The invitation link works once and expires on ' + E(c.expires) + '.'})},
  teamOwner: {audience: 'team', category: 'owner', label: 'Project owner', when: 'You are made the owner of a project.', subject: c => 'You are the owner of ' + c.project,
    render: c => ({eyebrow: 'Project owner', title: c.project, preheader: c.user + ' made you the owner.', body: p(E(c.user) + ' made you the owner and vendor contact for <strong>' + E(c.project) + '</strong>. Vendors see your name and email in its requests.') + button('Open the project', c.link), footer: teamFooter(c)})},
  teamResponse: {audience: 'team', category: 'response', label: 'Response received', when: 'A vendor submits its response.', subject: c => c.vendor + ' responded to ' + c.request,
    render: c => ({eyebrow: 'Response received', title: c.vendor + ' responded', preheader: c.request + ' · ' + c.project, body: p(E(c.vendor) + ' submitted its response to the ' + E(c.request) + ' for <strong>' + E(c.project) + '</strong>.') + facts([['Submitted', E(c.date) + ' · ' + E(c.by)], ['Answers', E(c.answers)], ['Responses so far', E(c.progress)]]) + button('Open the response', c.link), footer: teamFooter(c)})},
  teamQuestion: {audience: 'team', category: 'question', label: 'Vendor question', when: 'A vendor asks a question before submitting.', subject: c => 'Question from ' + c.vendor + ': ' + c.request,
    render: c => ({eyebrow: 'Vendor question', title: c.vendor + ' asked a question', preheader: c.question, body: quote('Question', c.question, c.asked) + p('Answer it from the response page. You can share the answer with every vendor on the request without naming ' + E(c.vendor) + '.') + button('Answer the question', c.link), footer: teamFooter(c)})},
  teamFollowUpReply: {audience: 'team', category: 'followup', label: 'Follow-up reply', when: 'A vendor answers a follow-up.', subject: c => c.vendor + ' answered your follow-up',
    render: c => ({eyebrow: 'Follow-up reply', title: c.vendor + ' answered your follow-up', preheader: c.answer, body: quote('Your follow-up', c.question) + quote('Reply from ' + c.vendor, c.answer, c.asked) + button('Open the response', c.link), footer: teamFooter(c)})},
  teamDeclined: {audience: 'team', category: 'declined', label: 'Vendor declined', when: 'A vendor declines a request.', subject: c => c.vendor + ' declined ' + c.request,
    render: c => ({eyebrow: 'Vendor declined', title: c.vendor + ' declined', preheader: c.reason, body: p(E(c.vendor) + ' declined the ' + E(c.request) + ' for <strong>' + E(c.project) + '</strong>.') + quote('Reason', c.reason, c.asked) + p('You can resend the request from Vendors.') + button('Open Vendors', c.link), footer: teamFooter(c)})},
  teamClosing: {audience: 'team', category: 'closing', label: 'Request closing', when: 'At the lead time in Settings › App, for vendors that have not responded.', subject: c => c.request + ' closes ' + c.openUntil + ' for ' + c.vendor,
    render: c => ({eyebrow: 'Request closing', title: c.request + ' closes ' + c.openUntil, preheader: c.vendor + ' has not responded yet.', body: p(E(c.vendor) + ' has not submitted its response to the ' + E(c.request) + ' yet. It closes on ' + E(c.openUntil) + '.') + p('A reminder goes to the vendor at the same time.') + button('Open Vendors', c.link), footer: teamFooter(c)})},
  teamWeekly: {audience: 'team', category: 'weekly', label: 'Weekly summary', when: 'Mondays, for the projects you own.', subject: c => 'Your week in TrialAgents Outsource',
    render: c => ({eyebrow: 'Weekly summary', title: 'What needs you this week', preheader: c.items.length + ' items', body: c.items.map(([proj, rows]) => '<p style="margin:0 0 6px;color:#102018;font-size:16px;font-weight:700">' + E(proj) + '</p>' + facts(rows.map(([k, v]) => [k, E(v)]))).join('') + button('Open TrialAgents Outsource', c.link), footer: teamFooter(c)})},
};
// Text version of any email, for the text/plain part.
const text = html => html.replace(/<head>.*?<\/head>/, '').replace(/<div style="display:none[^>]*>.*?<\/div>/, '').replace(/<\/td><td valign="top"/g, ':</td><td valign="top"').replace(/<\/td>/g, ' ').replace(/<br>/g, '\n').replace(/<\/(p|h1|tr)>/g, '\n\n').replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, '$2: $1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
function render(key, c, logo) {
  const t = T[key], parts = t.render(c), html = layout({logo, ...parts});
  return {key, audience: t.audience, category: t.category, from: fromHeader(c.org, c.user), replyTo: t.audience === 'vendor' ? c.user + ' <' + c.userEmail + '>' : '', subject: t.subject(c), html, text: text(html)};
}
const api = {ADDRESS, senderName, fromHeader, T, render};
if (typeof window !== 'undefined') window.OUTSOURCE_EMAILS = api;
if (typeof globalThis !== 'undefined') globalThis.OUTSOURCE_EMAILS = api;
})();
