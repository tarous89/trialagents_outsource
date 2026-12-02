// TrialAgents Outsourcing — clickable interface prototype.
// Renders into the Pipeline shell (#rail, #app, #drawer, header shadow root) using
// Pipeline and Intel class names. State is in memory only.
// Everything on Overview (counts, attention items, activity) is computed from the records
// below — requests, recipients, responses, questions, assessments, notes and the award.
(() => {
const D = structuredClone(window.OUTSOURCE_FIXTURE);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = d => d ? (+d.slice(8, 10)) + ' ' + MON[+d.slice(5, 7) - 1] : '—';
const dayY = d => d ? day(d) + ' ' + d.slice(0, 4) : '—';
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const money = n => n == null ? '—' : '€' + Math.round(n).toLocaleString('en-GB');
const plural = (n, w, ws) => n + ' ' + (n === 1 ? w : (ws || w + 's'));
const icon = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>';
const i15 = d => '<svg aria-hidden="true" fill="none" height="15" viewBox="0 0 24 24" width="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + d + '"></path></svg>';
const I = {
  projects: 'M3 6h6l2 2h10v11H3z', overview: 'M3 4h7v16H3z M14 4h7v6h-7z M14 14h7v6h-7z', scope: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7m-7 4h5',
  vendors: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 10h1m4 0h1M9 14h1m4 0h1', requests: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z',
  responses: 'M3 13h5l2 3h4l2-3h5 M5 5h14l2 8v6H3v-6z', assessment: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  settings: 'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2 M11 3v6M7 9v6m8 0v6', expand: 'M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7',
  plus: 'M12 5v14M5 12h14', question: 'M3 5h18v12H9l-5 4v-4H3z M7 9h10m-10 4h7', lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M8.2 13.9 7 22l5-3 5 3-1.2-8.1', copy: 'M8 8h12v12H8z M4 16V4h12',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16', bell: 'M6 9a6 6 0 1 1 12 0c0 6 3 8 3 8H3s3-2 3-8 M10 21h4', stop: 'M6 6h12v12H6z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
};
const A = window.OUTSOURCE_MARKS || {ChatGPT: '', Claude: ''};
const PAGES = [['overview', 'Overview'], ['scope', 'Scope'], ['vendors', 'Vendors'], ['requests', 'Requests'], ['responses', 'Responses'], ['assessment', 'Assessment']];
const STAGES = ['Longlist', 'Shortlist', 'Finalist', 'On hold', 'Selected', 'Not selected'];
const RATINGS = ['Strong', 'Viable', 'Weak', 'Needs clarification'];
const S = {
  surface: 'sponsor', view: 'overview', projectId: 'p1', teamPlan: true,
  reqId: null, editing: null, draft: null, resp: {request: null, vendor: null}, atab: 'Table', viewId: null, blind: false,
  selected: new Set(), vf: {q: '', stage: '', request: ''}, settingsTab: 'Team',
  sup: {step: 'signin', tab: 'Your response', submitted: false, declined: false},
};

/* ---------- Model helpers ---------- */
const P = () => D.projects.find(p => p.id === S.projectId) || D.projects[0];
const SUP = D.projects.find(p => p.id === 'p1'); // the vendor page demonstrates Lumen Clinical's open request
const V = (p, id) => p.vendors.find(v => v.id === id);
const contact = (p, cid) => { for (const v of p.vendors) { const c = v.contacts.find(x => x.id === cid); if (c) return {...c, vendor: v}; } return {name: '—', email: ''}; };
const R = (p, id) => p.requests.find(r => r.id === id);
const recipientOf = (p, vid) => { for (const r of p.requests) { const rec = r.recipients.find(x => x.vendorId === vid); if (rec) return {r, rec}; } return null; };
const respOf = (p, vid) => p.responses.find(x => x.vendorId === vid);
const respById = (p, id) => p.responses.find(x => x.id === id);
const expiry = (r, rec) => rec.sent ? addDays(rec.sent, r.weeks * 7) : '';
const live = q => !q.change || q.change[0] !== 'Removed';
function reqStatus(p, vid) {
  const x = recipientOf(p, vid);
  if (!x) return {label: 'No request', cls: 'warn'};
  const {r, rec} = x, resp = respOf(p, vid);
  if (resp?.submitted) return {label: 'Submitted', cls: 'good', date: resp.submitted, r, rec};
  if (rec.declined) return {label: 'Declined', cls: 'risk', date: rec.declined[0], r, rec};
  if (rec.deactivated) return {label: 'Deactivated', cls: '', date: rec.deactivated, r, rec};
  if (rec.sent && expiry(r, rec) < D.today) return {label: 'Expired', cls: '', date: expiry(r, rec), r, rec};
  if (resp) return {label: 'In progress', cls: 'info', date: resp.started, r, rec};
  if (rec.opened) return {label: 'Opened', cls: 'info', date: rec.opened, r, rec};
  if (rec.sent) return {label: 'Sent', cls: 'info', date: rec.sent, r, rec};
  return {label: 'Not sent', cls: '', r, rec};
}
const isOpen = s => ['Sent', 'Opened', 'In progress'].includes(s.label);
const crits = p => p.scope.criteria;
const assessOf = (p, resp) => p.assessments[resp.id] || (p.assessments[resp.id] = {});
const unassessed = (p, resp) => crits(p).filter(c => !assessOf(p, resp)[c.id]?.[0]);
const openClar = p => p.responses.flatMap(r => r.clarifications.filter(c => !c.a).map(c => [r, c]));
const openFollow = p => p.responses.flatMap(r => r.followups.filter(f => !f.a).map(f => [r, f]));
const submitted = (p, rid) => p.responses.filter(r => r.submitted && (!rid || r.requestId === rid));

// Activity is derived from the records, never written by an assistant.
function events(p) {
  const ev = [], vn = id => V(p, id)?.name || 'A vendor';
  for (const r of p.requests) {
    for (const q of r.questions) if (q.change) ev.push([q.change[1], 'Request ' + q.change[0].toLowerCase(), r.title + ': “' + q.text + '”']);
    for (const rec of r.recipients) {
      if (rec.sent) ev.push([rec.sent, 'Request sent', r.title + ' sent to ' + vn(rec.vendorId)]);
      if (rec.opened && rec.opened !== rec.sent) ev.push([rec.opened, 'Request opened', vn(rec.vendorId) + ' opened ' + r.title]);
      if (rec.declined) ev.push([rec.declined[0], 'Request declined', vn(rec.vendorId) + ': ' + rec.declined[1]]);
      if (rec.deactivated) ev.push([rec.deactivated, 'Request deactivated', r.title + ' for ' + vn(rec.vendorId)]);
    }
  }
  for (const s of p.responses) {
    for (const c of s.clarifications) { ev.push([c.date, 'Vendor question', vn(s.vendorId) + ' asked: ' + c.q]); if (c.a) ev.push([c.aDate, 'Question answered', c.aBy + ' answered ' + vn(s.vendorId)]); }
    if (s.submitted) ev.push([s.submitted, 'Response submitted', vn(s.vendorId) + ' submitted its response']);
    for (const f of s.followups) { if (!f.group || s === p.responses.find(x => x.followups.some(y => y.group === f.group))) ev.push([f.date, 'Follow-up sent', f.q]); if (f.a) ev.push([f.aDate, 'Follow-up answered', vn(s.vendorId) + ' answered a follow-up']); }
    const byDay = {};
    for (const [cid, a] of Object.entries(p.assessments[s.id] || {})) if (a[0]) { const k = a[3] + '|' + a[2]; byDay[k] = (byDay[k] || 0) + 1; void cid; }
    for (const [k, n] of Object.entries(byDay)) { const [d, by] = k.split('|'); ev.push([d, 'Assessment', by + ' rated ' + plural(n, 'criterion', 'criteria') + ' for ' + vn(s.vendorId)]); }
  }
  for (const n of p.scope.notes) ev.push([n.date, 'Internal note', n.by + ' added a note to the scope']);
  for (const v of p.vendors) if (v.suggested) ev.push([v.suggested.date, 'Vendor suggested', v.suggested.by + ' suggested ' + v.name]);
  if (p.award) { ev.push([p.award.date, 'Award', V(p, p.award.vendorId).name + ' selected']); for (const [o, [k, d]] of Object.entries(p.award.notices)) if (d) ev.push([d, k + ' notice sent', vn(o)]); }
  return ev.sort((a, b) => b[0].localeCompare(a[0]));
}

/* ---------- Small UI pieces ---------- */
const tag = (t, cls = '') => '<span class="tag ' + cls + '">' + E(t) + '</span>';
const statusTag = s => tag(s.label, s.cls);
const ratingCls = {Strong: 'good', Viable: 'info', Weak: 'risk', 'Needs clarification': 'warn'};
const ratingTag = r => r ? tag(r, ratingCls[r]) : '<span class="tag muted-tag">Not assessed</span>';
const levelTag = l => tag(l, l === 'Required' ? 'good' : '');
const stageCls = {Longlist: '', Shortlist: 'info', Finalist: 'info', 'On hold': 'warn', Selected: 'good', 'Not selected': ''};
const projCls = {Scoping: '', Sourcing: 'info', Evaluating: 'warn', Awarded: 'good'};
const who = name => (A[name] ? '<span class="by-ai">' + A[name] + E(name) + '</span>' : E(name));
function notify(msg) { const n = $('#notice'); n.textContent = msg; clearTimeout(notify.t); notify.t = setTimeout(() => n.textContent = '', 2800); }
const assistantButton = (name, verb, kind) => '<button type="button" class="assistant-link" data-handoff="' + name + '" data-kind="' + E(kind || '') + '">' + (A[name] || '') + '<span>' + E(verb) + ' ' + name + '</span></button>';
const assistants = (verb, kind) => '<div class="assistant-actions">' + assistantButton('ChatGPT', verb, kind) + assistantButton('Claude', verb, kind) + '</div>';
const panel = (heading, body, cls = '') => '<section class="panel' + (cls ? ' ' + cls : '') + '">' + (heading ? '<h2>' + heading + '</h2>' : '') + body + '</section>';
const table = (heads, rows, cls = '') => '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const intel = html => '<div class="intel-app root combined-workspace combined-extension-surface project-scope">' + html + '</div>';
const title = (h, actions = '', sub = '') => '<div class="title"><div>' + (S.view !== 'projects' && S.view !== 'settings' ? '<small class="title-project">' + E(P().name) + '</small>' : '') + '<h1>' + h + (P().example && S.view !== 'settings' ? '<small class="example-label">Example data</small>' : '') + '</h1>' + (sub ? '<small class="title-sub">' + sub + '</small>' : '') + '</div><div class="title-actions">' + actions + '</div></div>';
const teamNames = () => (S.teamPlan ? D.team : D.team.slice(0, 1)).map(m => m.name);
const ownerInput = (attrs, value) => '<input list="team-list" ' + attrs + ' value="' + E(value) + '" placeholder="Choose a team member or type a name"><datalist id="team-list">' + teamNames().map(n => '<option value="' + E(n) + '">').join('') + '</datalist>';
const tabStrip = (tabs, current, attr, tools = '') => '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Project tables">' + tabs.map(([k, label, n]) => '<button type="button" ' + attr + '="' + E(k) + '"' + (current === k ? ' aria-current="page"' : '') + '>' + E(label) + (n ? ' <span>' + n + '</span>' : '') + '</button>').join('') + '</nav><div class="workspace-table-tools">' + tools + '</div></div>';

/* ---------- Header and rail ---------- */
function renderHeader() {
  const root = $('#pipeline-header').shadowRoot; if (!root) return;
  const nav = root.querySelector('.assistant-actions');
  nav.innerHTML = S.surface === 'supplier'
    ? (S.sup.step === 'signin' ? '' : '<span style="color:#d8e6dd;font-size:14px">Lucía Ferrer · Lumen Clinical</span><button type="button" class="assistant-link" data-sup-signout>Sign out</button>')
    : ['ChatGPT', 'Claude'].map(n => '<a class="assistant-link" href="#" data-handoff="' + n + '">' + (A[n] || '') + '<span>Open in ' + n + '</span></a>').join('');
  nav.onclick = e => { const b = e.target.closest('[data-handoff],[data-sup-signout]'); if (!b) return; e.preventDefault(); if (b.dataset.supSignout != null) { S.sup.step = 'signin'; render(); } else handoff(b.dataset.handoff, ''); };
}
function renderRail() {
  const p = P(), badge = {responses: openClar(p).length, assessment: submitted(p).filter(r => unassessed(p, r).length).length};
  const btn = (k, t) => '<button data-tab="' + t + '" data-nav="' + k + '" class="' + (S.view === k ? 'active' : '') + '" aria-label="' + t + '" title="' + t + '">' + icon(I[k]) + '<span>' + t + '</span>' + (badge[k] ? '<b class="rail-count">' + badge[k] + '</b>' : '') + '</button>';
  $('#rail').innerHTML = '<nav class="rail-nav" aria-label="Workspace tabs">' + btn('projects', 'Projects') + '<div class="rail-project" title="' + E(p.name) + '">' + E(p.name) + '</div>' + PAGES.map(([k, t]) => btn(k, t)).join('') + '</nav>' +
    btn('settings', 'Settings') + '<div class="sidebar-identity" title="' + E(D.user.email) + '"><span class="account-initials" aria-hidden="true">' + D.user.initials + '</span><small>' + E(D.user.email) + '</small></div>';
}

/* ---------- Projects ---------- */
function renderProjects() {
  const rows = D.projects.map(p => {
    const subs = submitted(p).length, recs = p.requests.reduce((n, r) => n + r.recipients.length, 0);
    return '<tr' + (p.id === S.projectId ? ' class="selected-record"' : '') + '><td><button class="link" data-open-project="' + p.id + '">' + E(p.name) + '</button><small class="row-sub">' + E(p.description) + '</small></td><td>' + tag(p.status, projCls[p.status]) + '</td><td>' + (p.vendors.length || '—') + '</td><td>' + (recs ? subs + ' of ' + recs + ' submitted' : '—') + '</td><td>' + E(p.owner) + '</td><td><button class="edit-action" data-open-project="' + p.id + '" aria-label="Open ' + E(p.name) + '">' + icon(I.expand) + '</button></td></tr>';
  });
  return '<div class="title"><div><h1>Projects</h1><small class="title-sub">One project for each vendor selection decision.</small></div><div class="title-actions"><button class="primary" data-new-project>＋ New project</button></div></div>' +
    panel('', table(['Project', 'Status', 'Vendors', 'Responses', 'Owner', ''], rows));
}

/* ---------- Overview (computed from records) ---------- */
function renderOverview(p) {
  const subs = submitted(p), toAssess = subs.filter(r => unassessed(p, r).length), oc = openClar(p), of = openFollow(p);
  const statuses = p.vendors.map(v => [v, reqStatus(p, v.id)]);
  const open = statuses.filter(([, s]) => isOpen(s));
  const nextExp = open.map(([, s]) => expiry(s.r, s.rec)).sort()[0];
  const cards = [['Responses to assess', toAssess.length, subs.length + ' of ' + statuses.filter(([, s]) => s.label !== 'No request').length + ' vendors submitted'], ['Vendor questions to answer', oc.length, plural(of.length, 'follow-up') + ' awaiting reply'], ['Requests open', open.length, nextExp ? 'First closes ' + day(nextExp) : 'None open']];
  const attention = [
    ...oc.map(([r, c]) => [c.date, V(p, r.vendorId).name, 'Asked a question', c.q, '<button type="button" data-goto-resp="' + r.vendorId + '">Answer</button>']),
    ...toAssess.map(r => [r.submitted, V(p, r.vendorId).name, 'Response to assess', unassessed(p, r).length + ' of ' + crits(p).length + ' criteria not assessed', '<button type="button" data-goto-resp="' + r.vendorId + '">Assess</button>']),
    ...of.map(([r, f]) => [f.date, V(p, r.vendorId).name, 'Follow-up awaiting reply', f.q, '<button type="button" data-remind="' + r.vendorId + '">Remind</button>']),
    ...open.filter(([v]) => !respOf(p, v.id)?.submitted).map(([v, s]) => [s.date, v.name, 'No response yet', s.r.title + ' · ' + s.label.toLowerCase() + ' · closes ' + day(expiry(s.r, s.rec)), '<button type="button" data-remind="' + v.id + '">Remind</button>']),
    ...statuses.filter(([v, s]) => s.label === 'No request' && ['Shortlist', 'Finalist'].includes(v.stage)).map(([v]) => ['', v.name, 'No request sent', v.stage + ' without a request', '<button type="button" data-send-vendor="' + v.id + '">Send request</button>']),
  ];
  const stages = STAGES.map(st => [st, p.vendors.filter(v => v.stage === st)]).filter(([, vs]) => vs.length).map(([st, vs]) => '<tr><td>' + tag(st, stageCls[st]) + '</td><td>' + vs.length + '</td><td class="note">' + vs.map(v => E(v.name)).join(', ') + '</td></tr>');
  const reqRows = p.requests.map(r => { const n = r.recipients.length, sub = submitted(p, r.id).length; return '<tr><td><button class="link" data-open-request="' + r.id + '">' + E(r.title) + '</button></td><td>' + sub + ' of ' + n + '<div class="stage-track" style="width:' + Math.max(40, n * 16) + 'px">' + r.recipients.map(rec => { const s = reqStatus(p, rec.vendorId); return '<i class="' + (s.label === 'Submitted' ? 'past' : isOpen(s) ? 'current' : '') + '"></i>'; }).join('') + '</div></td></tr>'; });
  const ev = events(p).slice(0, 8).map(([d, k, t]) => '<tr><td>' + day(d) + '</td><td>' + E(k) + '</td><td class="note">' + E(t) + '</td></tr>');
  return title(E(p.name).replace(/^/, ''), tag(p.status, projCls[p.status]) + (p.award ? '' : '<button class="primary" data-new-request>＋ New request</button>'), E(p.description)).replace('<small class="title-project">' + E(p.name) + '</small>', '') +
    (p.award ? awardPanel(p) : '') +
    '<div class="strip">' + cards.map(([t, n, s], i) => '<div class="card" style="--c:' + ['#3354ac', '#8538a4', '#cd6835'][i] + '"><small>' + t + '</small><strong>' + n + '</strong><small>' + s + '</small></div>').join('') + '</div>' +
    '<div class="split"><div>' + panel('Needs your attention', attention.length ? table(['Vendor', 'What', ''], attention.map(([d, v, w, t, b]) => '<tr><td><span class="item-name">' + E(v) + '</span>' + (d ? '<small class="row-sub">Since ' + day(d) + '</small>' : '') + '</td><td class="note">' + E(w) + '<small class="row-sub">' + E(t) + '</small></td><td style="text-align:right">' + b + '</td></tr>')) : '<p class="pad">Nothing needs your attention.</p>') +
    panel('Recent activity', ev.length ? table(['Date', 'Event', 'Detail'], ev) + '<div class="subhead"><small>Recorded automatically from requests, responses, questions, assessments and notes.</small></div>' : '<p class="pad">No activity yet.</p>') + '</div><div>' +
    panel('Vendors by stage', stages.length ? table(['Stage', '', 'Vendors'], stages) : '<p class="pad">No vendors yet.</p>') +
    panel('Requests', reqRows.length ? table(['Request', 'Submitted'], reqRows) : '<p class="pad">No requests yet.</p>') + '</div></div>';
}

/* ---------- Scope ---------- */
function renderScope(p) {
  const b = p.scope;
  if (!b.summary) return title('Scope') + '<section class="panel empty-panel"><div><h2>Write the scope</h2><p>Describe the work, the deliverables and what qualifies a vendor, and set the criteria you will assess responses against. Vendors only see the parts you share when you send a request.</p></div><div class="example-actions"><button class="primary" data-edit-scope>Write scope</button></div>' + assistants('Draft in', 'scope') + '</section>';
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  const meet = q => p.vendors.filter(v => v.fit?.[q.id]?.[0] === 'Meets').length;
  const left = panel('Work', '<dl class="details">' + dl('Summary', E(b.summary)) + dl('Geography', E(b.geography)) + dl('Timeline', E(b.timeline)) + '</dl>') +
    panel('Deliverables', '<div class="pad" style="padding-top:0"><div class="segmented" role="group" aria-label="Pricing"><button type="button" data-pricing="each" aria-pressed="' + (b.pricing === 'each') + '">A price for each deliverable</button><button type="button" data-pricing="one" aria-pressed="' + (b.pricing === 'one') + '">One price for everything</button></div></div>' +
      table(['Deliverable', '', 'Vendors price it'], b.deliverables.map(d => '<tr><td class="note">' + E(d.text) + '</td><td>' + levelTag(d.level) + '</td><td>' + (b.pricing === 'each' ? 'With its own total' : 'In the single total') + '</td></tr>'))) +
    panel('Vendor qualifications', table(['Qualification', '', 'Vendors that meet it'], b.qualifications.map(q => '<tr><td class="note">' + E(q.text) + '</td><td>' + levelTag(q.level) + '</td><td>' + meet(q) + ' of ' + p.vendors.length + '</td></tr>')));
  const notes = b.notes.map(n => '<div class="note-entry"><small><strong>' + E(n.by) + '</strong> · ' + dayY(n.date) + '</small><p>' + E(n.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No notes yet.</p>';
  const right = '<section class="panel internal"><h2>' + icon(I.lock) + ' Internal only</h2><div class="pad" style="padding-top:0"><p class="muted" style="margin:0 0 14px;font-size:14px">Never shown to vendors.</p>' +
    '<h3 class="sub-h">Assessment criteria</h3><ol class="criteria">' + b.criteria.map(c => '<li>' + E(c.text) + (c.hint ? '<small>' + E(c.hint) + '</small>' : '') + '</li>').join('') + '</ol>' +
    '<h3 class="sub-h">Assumptions</h3><p style="margin:0 0 16px;font-size:15px">' + E(b.assumptions || '—') + '</p>' +
    '<h3 class="sub-h">Internal notes</h3>' + notes + '<textarea class="note-input" rows="2" placeholder="Add a note" id="new-note"></textarea><div style="margin-top:8px"><button type="button" data-add-note>Add note</button></div></div></section>' +
    panel('Project', '<div class="pad" style="padding-top:0"><label class="field">Owner' + ownerInput('data-owner', p.owner) + '</label><small class="muted">' + (S.teamPlan ? 'Team members come from Settings › Team.' : 'Invite team members with the Team plan in Settings › Team.') + '</small><dl class="details" style="padding:12px 0 0!important"><dt>Status</dt><dd>' + tag(p.status, projCls[p.status]) + '</dd><dt>Created</dt><dd>' + dayY(p.created) + (p.template ? ' from the ' + E(p.template) + ' template' : '') + '</dd></dl></div>');
  return title('Scope', '<button data-handoff-kind="scope">' + i15(I.spark) + ' Draft with assistant</button><button class="primary" data-edit-scope>Edit scope</button>') + '<div class="split"><div>' + left + '</div><div>' + right + '</div></div>';
}

/* ---------- Vendors ---------- */
const MARK = {Meets: 'm', 'Partly meets': 'p', 'Does not meet': 'n', Unknown: 'u'};
function fitSummary(p, v) {
  const qs = p.scope.qualifications, reqd = qs.filter(q => q.level === 'Required');
  const met = reqd.filter(q => v.fit?.[q.id]?.[0] === 'Meets').length;
  return '<span class="fit">' + qs.map(q => '<i class="' + MARK[v.fit?.[q.id]?.[0] || 'Unknown'] + '" title="' + E(q.text + ': ' + (v.fit?.[q.id]?.[0] || 'Unknown')) + '"></i>').join('') + '</span><small class="row-sub">' + met + ' of ' + reqd.length + ' required met</small>';
}
function renderVendors(p) {
  const head = title('Vendors', '<button data-handoff-kind="vendors">' + i15(I.spark) + ' Find vendors with assistant</button><button class="primary" data-add-vendor>＋ Add vendor</button>');
  if (!p.vendors.length) return head + '<section class="panel empty-panel"><div><h2>Build a longlist</h2><p>Add vendors yourself, or ask an assistant to research them with TrialAgents Intel. Each assessment it makes cites a source; gaps stay Unknown.</p></div><div class="example-actions"><button class="primary" data-add-vendor>Add vendor</button></div>' + assistants('Find vendors in', 'vendors') + '</section>';
  const f = S.vf, multi = p.requests.length > 1;
  const sel = (k, label, vals) => '<label style="--control-width: 160px;">' + label + '<select data-vf="' + k + '"><option value="">All</option>' + vals.map(v => '<option' + (f[k] === v ? ' selected' : '') + '>' + E(v) + '</option>').join('') + '</select></label>';
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 180px;">Search<input type="search" data-vf="q" placeholder="Search vendors" value="' + E(f.q) + '"></label>' + sel('stage', 'Stage', STAGES) + sel('request', 'Request', ['No request', 'Sent', 'Opened', 'In progress', 'Submitted', 'Declined', 'Expired', 'Deactivated']) + '<button type="button" data-vf-reset>Reset</button></div></div>';
  const list = p.vendors.filter(v => (!f.q || v.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.stage || v.stage === f.stage) && (!f.request || reqStatus(p, v.id).label === f.request)).sort((a, b) => a.rank - b.rank);
  const selIds = [...S.selected].filter(id => V(p, id));
  const bulk = selIds.length ? '<div class="bulkbar"><strong>' + selIds.length + ' selected</strong><label class="toggle">Move to <select data-bulk-stage class="stage-select"><option value="">Stage…</option>' + STAGES.slice(0, 4).map(s => '<option>' + s + '</option>').join('') + '</select></label><button type="button" class="primary" data-send-selected>Send request</button><button type="button" class="link" data-clear-sel>Clear</button></div>' : '';
  const cols = 'grid-template-columns: 24px 36px 52px minmax(220px, 2fr) minmax(120px, .9fr) 150px minmax(150px, 1fr) 44px;';
  const rows = list.map(v => {
    const s = reqStatus(p, v.id);
    return '<article class="SiteAgentWorkspace_resultRow combined-entity-row" style="' + cols + '"><span><input type="checkbox" data-select="' + v.id + '"' + (S.selected.has(v.id) ? ' checked' : '') + ' aria-label="Select ' + E(v.name) + '"></span><span class="combined-rank">' + v.rank + '</span><span class="combined-country-code" title="' + E(v.hq) + '">' + v.country + '</span><div class="SiteAgentWorkspace_identity"><button type="button" class="vendor-link" data-vendor="' + v.id + '">' + E(v.name) + '</button><small class="row-sub">' + E(v.services) + '</small>' + (v.suggested ? '<small class="row-sub"><span class="tag ai">Suggested by ' + E(v.suggested.by) + '</span></small>' : '') + '</div><span>' + fitSummary(p, v) + '</span><span><select class="stage-select" data-stage="' + v.id + '" aria-label="Stage for ' + E(v.name) + '">' + STAGES.map(st => '<option' + (v.stage === st ? ' selected' : '') + '>' + st + '</option>').join('') + '</select></span><span>' + statusTag(s) + (s.date ? '<small class="row-sub">' + day(s.date) + (multi && s.r ? ' · ' + E(s.r.title) : '') + '</small>' : '') + '</span><span><button class="edit-action" data-vendor="' + v.id + '" aria-label="Open ' + E(v.name) + '">' + icon(I.expand) + '</button></span></article>';
  });
  const tbl = '<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport" tabindex="0" style="margin-top:0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width: 900px;"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '"><span></span><span>Rank</span><span>Country</span><span>Vendor</span><span>Qualifications</span><span>Stage</span><span>Request</span><span></span></div><div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">No vendors match these filters.</p>') + '</div></div></div>';
  return head + filters + bulk + intel(tbl);
}
function vendorDrawer(vid) {
  const p = P(), v = V(p, vid), s = reqStatus(p, vid), resp = respOf(p, vid);
  const fitRows = p.scope.qualifications.map(q => { const [val, src] = v.fit?.[q.id] || ['Unknown', '']; return '<div class="assess-row"><span>' + E(q.text) + ' ' + levelTag(q.level) + '<small class="row-sub">' + (src ? E(src) : 'No source yet') + '</small></span><select class="mark ' + 'mark-' + val.split(' ')[0] + '" data-fit="' + vid + ':' + q.id + '" aria-label="Qualification">' + ['Meets', 'Partly meets', 'Does not meet', 'Unknown'].map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'; }).join('');
  let reqBox;
  if (!s.r) reqBox = '<p style="margin:6px 0 10px">' + statusTag(s) + ' No request sent in this project.</p><button type="button" class="primary" data-send-vendor="' + vid + '">Send request</button>';
  else {
    const steps = [['Sent', s.rec.sent], ['Opened', s.rec.opened], resp?.submitted ? ['Submitted', resp.submitted] : s.rec.declined ? ['Declined', s.rec.declined[0]] : ['Submitted', '']];
    const a = resp?.submitted ? assessOf(p, resp) : null, counts = a ? RATINGS.map(r => [r, crits(p).filter(c => a[c.id]?.[0] === r).length]).filter(([, n]) => n) : [];
    reqBox = '<p style="margin:6px 0">' + statusTag(s) + ' <button class="link" data-open-request="' + s.r.id + '">' + E(s.r.title) + '</button></p><div class="steps">' + steps.map(([t, d]) => '<span class="' + (d ? 'done' : '') + '">' + E(t) + (d ? ' · ' + day(d) : '') + '</span>').join('') + '</div>' +
      (s.rec.declined ? '<p class="muted" style="font-size:14px">“' + E(s.rec.declined[1]) + '”</p>' : '') + (isOpen(s) ? '<p class="muted" style="font-size:14px">Open until ' + dayY(expiry(s.r, s.rec)) + '</p>' : '') +
      (a ? '<p style="font-size:14px">Assessment: ' + (counts.map(([r, n]) => n + ' ' + r.toLowerCase()).join(' · ') || 'not started') + (unassessed(p, resp).length ? ' · ' + unassessed(p, resp).length + ' not assessed' : '') + '</p>' : '') +
      '<div class="example-actions">' + (resp ? '<button type="button" data-goto-resp="' + vid + '">Open response</button>' : '') + (isOpen(s) && !resp?.submitted ? '<button type="button" data-remind="' + vid + '">Remind</button>' : '') + '</div>';
  }
  const comments = (v.comments || []).map(c => '<div class="note-entry"><small><strong>' + E(c.by) + '</strong> · ' + dayY(c.date) + '</small><p>' + E(c.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No comments yet.</p>';
  const checklist = v.checklist ? '<details open><summary>Finalist checklists</summary>' + Object.entries(v.checklist).map(([g, items]) => '<div class="checklist"><strong class="sub-h">' + g + '</strong>' + items.map(([t, done, d], i) => '<label><input type="checkbox" data-check="' + vid + '|' + g + '|' + i + '"' + (done ? ' checked' : '') + '>' + E(t) + '<small>' + (d ? day(d) : '') + '</small></label>').join('') + '</div>').join('') + '</details>' : '';
  drawer(E(v.name), (v.suggested ? '<div class="banner info"><span>' + E(v.suggested.by) + ' suggested this vendor from TrialAgents Intel on ' + day(v.suggested.date) + '. Check the cited qualifications.</span><span class="example-actions"><button type="button" class="primary" data-accept="' + vid + '">Keep</button><button type="button" data-dismiss="' + vid + '">Remove</button></span></div>' : '') +
    '<p class="muted" style="margin:0 0 14px">' + E(v.hq) + ' · ' + E(v.services) + '</p><label class="field">Stage<select data-stage="' + vid + '">' + STAGES.map(st => '<option' + (v.stage === st ? ' selected' : '') + '>' + st + '</option>').join('') + '</select></label>' +
    '<div class="risk-summary"><strong>Request</strong>' + reqBox + '</div>' +
    '<details open><summary>Qualifications</summary>' + fitRows + '</details>' +
    '<details open><summary>Contacts · ' + v.contacts.length + '</summary>' + v.contacts.map(c => '<div class="contact-line"><span>' + E(c.name) + '<small>' + E(c.title) + '</small></span><span>' + E(c.email) + '</span></div>').join('') + '<div class="inline-add"><button type="button" data-add-contact="' + vid + '">＋ Add contact</button></div></details>' +
    '<details open><summary>Comments</summary>' + comments + '<div class="inline-add"><input placeholder="Add a comment" id="new-comment"><button type="button" data-comment="' + vid + '">Add</button></div></details>' + checklist, '');
}

/* ---------- Requests (questions sent; answers live in Responses) ---------- */
function recipientRow(p, r, rec) {
  const v = V(p, rec.vendorId), s = reqStatus(p, v.id), done = ['Submitted', 'Declined', 'Deactivated', 'Expired'].includes(s.label);
  return '<tr><td><button type="button" class="vendor-link" data-vendor="' + v.id + '">' + E(v.name) + '</button></td><td>' + rec.to.map(cid => E(contact(p, cid).name)).join(', ') + '</td><td>' + day(rec.sent) + '</td><td>' + statusTag(s) + (s.date && s.label !== 'Sent' ? '<small class="row-sub">' + day(s.date) + '</small>' : '') + '</td><td>' + (done ? '—' : day(expiry(r, rec))) + '</td><td class="row-actions">' + (done ? '' : '<button type="button" data-remind="' + v.id + '">' + i15(I.bell) + ' Remind</button><button type="button" data-deactivate="' + r.id + '|' + v.id + '">' + i15(I.stop) + ' Deactivate</button>') + '</td></tr>';
}
function renderRequests(p) {
  if (S.editing) return renderEditor(p);
  if (S.reqId) return renderRequest(p, R(p, S.reqId));
  const head = title('Requests', '<button class="primary" data-new-request>＋ New request</button>', 'Questions you send to vendors. Each vendor receives one request in a project; answers appear under Responses.');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>Prepare your first request</h2><p>Start from the scope or write questions yourself, then choose the vendors and contacts to send it to.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  return head + p.requests.map(r => {
    const n = r.recipients.length, sub = submitted(p, r.id).length, live_ = r.questions.filter(live).length;
    return '<section class="panel"><div class="program-head"><h2 style="padding:16px 20px"><button class="link" style="font-size:16px" data-open-request="' + r.id + '">' + E(r.title) + '</button><small class="row-sub" style="font-weight:400">' + plural(live_, 'question') + ' · open ' + r.weeks + ' weeks from sending' + (r.from ? ' · duplicated from ' + E(r.from) : '') + '</small></h2><span><span class="req-stats"><b>' + n + '</b> ' + (n === 1 ? 'vendor' : 'vendors') + ' · <b>' + sub + '</b> submitted</span></span></div>' +
      table(['Vendor', 'Sent to', 'Sent', 'Status', 'Open until', ''], r.recipients.map(rec => recipientRow(p, r, rec)), 'recipient-table') +
      '<div class="subhead example-actions"><button type="button" data-edit-request="' + r.id + '">Edit questions</button><button type="button" data-duplicate="' + r.id + '">' + i15(I.copy) + ' Duplicate and edit</button><button type="button" data-send="' + r.id + '">＋ Send to more vendors</button></div></section>';
  }).join('');
}
function questionList(r, opts = {}) {
  let n = 0;
  return [...new Set(r.questions.map(q => q.section))].map(sec => '<div class="plan-group">' + E(sec) + '</div>' + r.questions.filter(q => q.section === sec).map(q => {
    const removed = !live(q);
    return '<div class="entry q-entry' + (removed ? ' removed' : '') + '"><span class="qn">' + (removed ? '—' : ++n) + '</span><span>' + E(q.text) + (q.change ? ' <span class="tag ' + (removed ? 'risk' : 'warn') + '">' + E(q.change[0]) + ' ' + day(q.change[1]) + '</span>' : '') + '</span>' + (opts.types === false ? '' : tag(q.type)) + '</div>';
  }).join('')).join('');
}
function renderRequest(p, r) {
  const hasChanges = r.questions.some(q => q.change);
  return '<div class="title"><div><button class="link crumb" data-back-requests>Requests</button><h1>' + E(r.title) + '</h1><small class="title-sub">Created ' + dayY(r.created) + (r.from ? ' · duplicated from ' + E(r.from) : '') + ' · open ' + r.weeks + ' weeks from sending</small></div><div class="title-actions"><button data-edit-request="' + r.id + '">Edit questions</button><button data-duplicate="' + r.id + '">Duplicate and edit</button><button data-preview-supplier>Preview vendor page</button><button class="primary" data-send="' + r.id + '">＋ Send to more vendors</button></div></div>' +
    '<div class="split"><div>' + panel('Questions', questionList(r) + (hasChanges ? '<div class="subhead"><small>Changes are dated and shown to vendors who have not submitted yet.</small></div>' : '')) + '</div><div>' +
    panel('Sent to', table(['Vendor', 'Status', ''], r.recipients.map(rec => { const s = reqStatus(p, rec.vendorId); return '<tr><td><button type="button" class="vendor-link" data-vendor="' + rec.vendorId + '">' + E(V(p, rec.vendorId).name) + '</button><small class="row-sub">' + rec.to.map(c => E(contact(p, c).email)).join(', ') + '</small></td><td>' + statusTag(s) + '</td><td>' + (s.label === 'Submitted' || s.label === 'In progress' || s.label === 'Declined' ? '<button type="button" class="link" data-goto-resp="' + rec.vendorId + '">Response</button>' : '') + '</td></tr>'; }), 'recipient-table')) +
    panel('Settings', '<div class="pad" style="padding-top:0"><label class="field">Open for<select data-weeks="' + r.id + '">' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === r.weeks ? ' selected' : '') + '>' + w + ' weeks after sending</option>').join('') + '</select></label><small class="muted">The request closes for each vendor this long after it was sent to them. Deactivate it for one vendor at any time from the Requests list.</small><dl class="details" style="padding:12px 0 0!important"><dt>Instructions</dt><dd>' + E(r.instructions || '—') + '</dd><dt>Shared from the scope</dt><dd>' + E(r.shared.join(', ')) + '</dd><dt>Files</dt><dd>' + (r.attachments.map(E).join('<br>') || '—') + '</dd></dl></div>') + '</div></div>';
}
function renderEditor(p) {
  const [mode, rid] = S.editing.split(':');
  if (!S.draft) {
    const src = rid ? R(p, rid) : null;
    S.draft = mode === 'edit' ? structuredClone(src) : {id: 'new', title: src ? src.title + ' (copy)' : 'New request', weeks: src ? src.weeks : 4, instructions: src ? src.instructions : '', shared: src ? [...src.shared] : ['Summary', 'Deliverables', 'Geography', 'Timeline', 'Qualifications'], attachments: src ? [...src.attachments] : [], from: src?.title,
      questions: src ? src.questions.filter(live).map(q => ({id: 'n' + q.id, section: q.section, text: q.text, type: q.type, deliverables: q.deliverables})) : [{id: 'n1', section: 'Pricing', text: 'Price for each deliverable, with a cost breakdown.', type: 'Pricing'}], recipients: []};
  }
  const d = S.draft, sent = mode === 'edit' && d.recipients.length, subs = mode === 'edit' ? submitted(p, d.id).length : 0;
  const types = ['Text', 'Text and files', 'Yes / No', 'Choice', 'Number', 'Date', 'File', 'Pricing'];
  const rows = d.questions.map((q, i) => { const removed = !live(q); return '<tr class="' + (removed ? 'removed' : '') + '"><td style="width:150px"><input value="' + E(q.section) + '" data-q="' + i + '" data-k="section" aria-label="Section"' + (removed ? ' disabled' : '') + '></td><td><input value="' + E(q.text) + '" data-q="' + i + '" data-k="text" aria-label="Question"' + (removed ? ' disabled' : '') + '>' + (q.change ? '<small class="row-sub">' + E(q.change[0]) + ' ' + dayY(q.change[1]) + '</small>' : '') + '</td><td style="width:160px"><select data-q="' + i + '" data-k="type"' + (removed ? ' disabled' : '') + '>' + types.map(t => '<option' + (t === q.type ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></td><td style="width:120px">' + (removed ? '<button type="button" data-qrestore="' + i + '">Restore</button>' : '<div class="move"><button type="button" data-qmove="' + i + ':-1" aria-label="Move up">↑</button><button type="button" data-qmove="' + i + ':1" aria-label="Move down">↓</button><button type="button" data-qdel="' + i + '" aria-label="Remove">✕</button></div>') + '</td></tr>'; });
  return '<div class="title"><div><button class="link crumb" data-cancel-edit>Requests</button><h1>' + (mode === 'edit' ? 'Edit questions' : mode === 'dup' ? 'Duplicate and edit' : 'New request') + '</h1>' + (mode === 'dup' ? '<small class="title-sub">A new request based on ' + E(d.from) + '. Send it to vendors who do not have a request in this project yet.</small>' : '') + '</div></div>' +
    (sent ? '<div class="banner info"><span>Sent to ' + plural(d.recipients.length, 'vendor') + '. Vendors who have not submitted see your changes, marked as added, edited or removed by ' + D.sponsor + ' with today’s date.' + (subs ? ' ' + plural(subs, 'vendor') + ' already submitted and keep the questions they answered — ask them follow-up questions instead.' : '') + '</span></div>' : '') +
    panel('Details', '<div class="pad" style="padding-top:0"><div class="grid"><label class="field">Request name<input data-d="title" value="' + E(d.title) + '"></label><label class="field">Open for<select data-d="weeks">' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === d.weeks ? ' selected' : '') + '>' + w + ' weeks after sending</option>').join('') + '</select></label></div><label class="field">Instructions to vendors<textarea data-d="instructions">' + E(d.instructions) + '</textarea></label></div>') +
    '<div class="split"><div>' + panel('Questions', table(['Section', 'Question', 'Answer type', ''], rows, 'editor-table') + '<div class="subhead"><button type="button" data-qadd>＋ Add question</button></div>') + '</div><div>' +
    panel('Shared from the scope', '<div class="pad" style="padding-top:0"><div class="share-list">' + ['Summary', 'Deliverables', 'Geography', 'Timeline', 'Qualifications'].map(k => '<label><input type="checkbox" data-share="' + k + '"' + (d.shared.includes(k) ? ' checked' : '') + '>' + k + '</label>').join('') + ['Assessment criteria', 'Assumptions and internal notes'].map(t => '<label class="locked">' + icon(I.lock) + E(t) + '<small>' + tag('Always private', 'lock') + '</small></label>').join('') + '</div></div>') +
    panel('Files', '<div class="pad" style="padding-top:0">' + d.attachments.map(a => '<div class="contact-line"><span>' + E(a) + '</span><span><button type="button" class="link">Remove</button></span></div>').join('') + '<label class="field">Add files<input type="file" multiple></label></div>') + '</div></div>' +
    '<div class="save" style="position:sticky;bottom:0"><button type="button" class="cancel" data-cancel-edit>Cancel</button><button type="button" data-preview-supplier>Preview vendor page</button>' + (mode === 'edit' ? '<button type="button" class="primary" data-save-request>Save changes</button>' : '<button type="button" class="primary" data-send="draft">Choose vendors and send</button>') + '</div>';
}

/* ---------- Responses (answers, questions, and assessing them) ---------- */
function renderResponses(p) {
  const head = title('Responses');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>No responses yet</h2><p>Each vendor answers the request you send them. Their answers, their questions and your follow-ups appear here, with your assessment beside them.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  if (!R(p, S.resp.request)) S.resp.request = p.requests[0].id;
  const r = R(p, S.resp.request);
  const recs = r.recipients.filter(rec => ['Submitted', 'In progress', 'Declined'].includes(reqStatus(p, rec.vendorId).label));
  if (!recs.some(rec => rec.vendorId === S.resp.vendor)) S.resp.vendor = recs[0]?.vendorId || null;
  const reqSel = p.requests.length > 1 ? '<label class="toggle">Request <select data-resp-request class="stage-select">' + p.requests.map(x => '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + E(x.title) + '</option>').join('') + '</select></label>' : '';
  if (!recs.length) return title('Responses', reqSel) + intel('<p class="pad">No vendor has started a response to ' + E(r.title) + ' yet.</p>');
  const tabs = recs.map(rec => { const v = V(p, rec.vendorId), s = respOf(p, v.id), q = s ? s.clarifications.filter(c => !c.a).length : 0; return [v.id, v.name, q || '']; });
  const resp = respOf(p, S.resp.vendor), v = V(p, S.resp.vendor), st = reqStatus(p, v.id);
  const tools = resp?.submitted ? '<button type="button" data-scroll="followups">' + i15(I.question) + ' Ask follow-up</button><button type="button" data-handoff-kind="assess">' + i15(I.spark) + ' Assess with assistant</button>' : '';
  return title('Responses', reqSel) + intel(tabStrip(tabs, v.id, 'data-resp-vendor', tools) + '<div class="resp-layout"><div class="resp-main">' + responseDocument(p, r, v, resp, st) + '</div><div class="resp-side">' + assessmentSide(p, resp) + '</div></div>');
}
function answerHtml(p, q, a) {
  if (q.type !== 'Pricing') return a ? '<p class="answer">' + E(a) + '</p>' : '<p class="notasked">No answer</p>';
  const lines = Object.entries(a || {}), sc = p.scope;
  if (!lines.length) return '<p class="notasked">No answer</p>';
  const name = id => id === 'all' ? 'All deliverables' : sc.deliverables.find(d => d.id === id)?.text || id;
  const lvl = id => sc.deliverables.find(d => d.id === id)?.level;
  const total = lines.reduce((t, [, [n]]) => t + (n || 0), 0), missing = lines.filter(([id, [n]]) => n == null && lvl(id) === 'Required');
  return '<table class="price-table"><tbody>' + lines.map(([id, [n, bd]]) => '<tr><td>' + E(name(id)) + (lvl(id) ? ' ' + levelTag(lvl(id)) : '') + '<small class="row-sub">' + E(bd) + '</small></td><td class="money">' + (n == null ? tag('Not offered', lvl(id) === 'Required' ? 'risk' : '') : money(n)) + '</td></tr>').join('') + (lines.length > 1 ? '<tr class="total"><td>Total' + (missing.length ? ' <span class="tag warn">Excludes a required deliverable</span>' : '') + '</td><td class="money">' + money(total) + '</td></tr>' : '') + '</tbody></table>';
}
function responseDocument(p, r, v, resp, st) {
  if (st.label === 'Declined') return '<div class="banner warn"><span><strong>' + E(v.name) + ' declined this request on ' + dayY(st.date) + '.</strong> “' + E(st.rec.declined[1]) + '”</span></div>';
  const clarFor = qid => resp.clarifications.filter(c => c.question === qid).map(c => '<div class="thread vendor-q"><small>' + E(c.by) + ' asked before submitting · ' + day(c.date) + '</small><p>' + E(c.q) + '</p>' + (c.a ? '<div class="reply"><p>' + E(c.a) + '</p><small>' + E(c.aBy) + ' · ' + day(c.aDate) + '</small></div>' : '<textarea class="note-input" rows="2" placeholder="Your answer" id="ans-' + c.id + '"></textarea><label class="toggle" style="margin:6px 0"><input type="checkbox" id="share-' + c.id + '"> Also share the question and answer with every vendor on this request, without their name</label><div><button type="button" class="primary" data-answer="' + v.id + '|' + c.id + '">Send answer</button></div>') + '</div>').join('');
  if (!resp.submitted) {
    const open = resp.clarifications.filter(c => !c.a);
    return '<div class="banner info"><span><strong>Not submitted yet.</strong> ' + E(v.name) + ' opened the request on ' + day(st.rec.opened) + ' and started a response on ' + day(resp.started) + '. It is open until ' + dayY(expiry(st.r, st.rec)) + '. Answers appear here when they submit.</span><button type="button" data-remind="' + v.id + '">Remind</button></div>' +
      panel('Questions from ' + E(v.name) + (open.length ? ' · ' + open.length + ' to answer' : ''), '<div class="pad" style="padding-top:0">' + st.r.questions.filter(q => resp.clarifications.some(c => c.question === q.id)).map(q => '<p class="qtext" style="margin:12px 0 0">On: ' + E(q.text) + '</p>' + clarFor(q.id)).join('') + '</div>');
  }
  let n = 0;
  const sections = [...new Set(r.questions.map(q => q.section))].map(sec => panel(E(sec), r.questions.filter(q => q.section === sec).map(q => {
    if (!live(q)) return '<div class="qa removed"><div class="q"><span class="qn">—</span><span>' + E(q.text) + ' <span class="tag risk">Removed ' + day(q.change[1]) + '</span></span></div></div>';
    return '<div class="qa"><div class="q"><span class="qn">' + (++n) + '</span><span>' + E(q.text) + (q.change ? ' <span class="tag warn">' + E(q.change[0]) + ' ' + day(q.change[1]) + '</span>' : '') + '</span></div><div class="a">' + answerHtml(p, q, resp.answers[q.id]) + clarFor(q.id) + '</div></div>';
  }).join(''))).join('');
  const others = submitted(p, r.id).filter(x => x !== resp);
  const fol = resp.followups.map(f => { const q = r.questions.find(x => x.id === f.question); return '<div class="thread' + (f.group ? ' shared' : '') + '"><small>' + E(f.by) + ' · ' + day(f.date) + (f.group ? ' · also asked of other vendors' : '') + (q ? ' · about question “' + E(q.text) + '”' : '') + '</small><p>' + E(f.q) + '</p>' + (f.a ? '<div class="reply"><p>' + E(f.a) + '</p><small>' + E(f.aBy) + ' · ' + day(f.aDate) + '</small></div>' : '<p><span class="tag info">Awaiting reply</span> <button type="button" class="link" data-remind="' + v.id + '">Remind</button></p>') + '</div>'; }).join('');
  return '<div class="banner good"><span><strong>Submitted ' + dayY(resp.submitted) + '</strong> by ' + E(resp.by) + ' · ' + E(r.title) + (resp.files.length ? ' · ' + plural(resp.files.length, 'file') + ': ' + resp.files.map(E).join(', ') : '') + '</span></div>' + sections +
    panel('Follow-up questions', '<div class="pad" style="padding-top:0" id="followups">' + (fol || '<p class="muted" style="font-size:14px">No follow-up questions yet.</p>') + '<label class="field">Ask ' + E(v.name) + ' a follow-up question<textarea id="new-followup" placeholder="Your question"></textarea></label>' + (others.length ? '<label class="toggle" style="margin:0 0 10px"><input type="checkbox" id="followup-all"> Also ask the ' + plural(others.length, 'other vendor') + ' who submitted (' + others.map(x => E(V(p, x.vendorId).name)).join(', ') + ')</label>' : '') + '<div><button type="button" class="primary" data-followup="' + v.id + '">Send follow-up</button></div></div>');
}
function assessmentSide(p, resp) {
  if (!resp?.submitted) return panel('Assessment', '<p class="pad" style="padding-top:0">Available once the vendor submits.</p>');
  const a = assessOf(p, resp);
  if (!crits(p).length) return panel('Assessment', '<p class="pad" style="padding-top:0">Add assessment criteria to the scope first.</p>');
  return panel('Assessment', '<div class="pad" style="padding-top:0"><p class="muted" style="margin:0 0 6px;font-size:13px">Rate each criterion from the scope. Criteria can draw on any answers.</p>' + crits(p).map(c => { const [rt, note, by, d] = a[c.id] || ['', '', '', '']; return '<div class="crit"><div class="crit-name">' + E(c.text) + (c.hint ? '<small>' + E(c.hint) + '</small>' : '') + '</div><select class="mark ' + (rt ? 'mark-' + rt.split(' ')[0] : 'mark-none') + '" data-rate="' + resp.id + '|' + c.id + '" aria-label="Rating for ' + E(c.text) + '"><option value="">Not assessed</option>' + RATINGS.map(x => '<option' + (x === rt ? ' selected' : '') + '>' + x + '</option>').join('') + '</select><input class="note-input" placeholder="Why (optional)" value="' + E(note) + '" data-rate-note="' + resp.id + '|' + c.id + '">' + (by ? '<small class="crit-by">' + who(by) + ' · ' + day(d) + '</small>' : '') + '</div>'; }).join('') +
    '<div class="example-actions" style="margin-top:14px"><button type="button" data-handoff-kind="assess">' + i15(I.spark) + ' Assess with assistant</button><button type="button" class="link" data-nav="assessment">Compare all</button></div></div>');
}

/* ---------- Assessment (comparison across responses) ---------- */
function renderAssessment(p) {
  const head = title('Assessment', p.award || !submitted(p).length ? '' : '<button class="primary" data-award>Record award</button>');
  if (!submitted(p).length) return head + '<section class="panel empty-panel"><div><h2>Nothing to assess yet</h2><p>Once vendors submit, rate their responses against the scope’s criteria on the Responses page. This page compares the ratings side by side.</p></div></section>';
  const tools = S.atab === 'Custom views' ? '<button type="button" data-handoff-kind="view">' + i15(I.spark) + ' Create with assistant</button>' : '<button type="button" data-handoff-kind="assess">' + i15(I.spark) + ' Assess with assistant</button><button type="button" data-handoff-kind="compare">' + i15(I.spark) + ' Summarize differences</button>';
  const bar = tabStrip([['Table', 'Table'], ['Custom views', 'Custom views', p.views.length || '']], S.atab, 'data-atab', tools);
  return head + (p.award ? awardPanel(p) : '') + intel(bar + (S.atab === 'Table' ? assessmentTable(p) : renderViews(p)));
}
function assessmentTable(p) {
  if (!R(p, S.resp.request)) S.resp.request = p.requests[0].id;
  const r = R(p, S.resp.request), subs = submitted(p, r.id);
  const name = (s, i) => S.blind ? 'Vendor ' + String.fromCharCode(65 + i) : V(p, s.vendorId).name;
  const filters = '<div class="filters adaptive-bar"><div class="filter-line">' + (p.requests.length > 1 ? '<label style="--control-width: 220px;">Request<select data-resp-request>' + p.requests.map(x => '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + E(x.title) + '</option>').join('') + '</select></label>' : '') + '<label class="toggle" style="--control-width:140px;align-self:center"><input type="checkbox" data-blind' + (S.blind ? ' checked' : '') + '> Blind review</label></div></div>';
  if (!subs.length) return filters + '<p class="pad">No submitted responses to this request yet.</p>';
  const pq = r.questions.find(q => q.type === 'Pricing' && live(q));
  const totals = subs.map(s => { const a = pq && s.answers[pq.id]; if (!a) return null; const lines = Object.entries(a); return {t: lines.reduce((x, [, [n]]) => x + (n || 0), 0), miss: lines.some(([id, [n]]) => n == null && p.scope.deliverables.find(d => d.id === id)?.level === 'Required')}; });
  const low = Math.min(...totals.filter(t => t && !t.miss).map(t => t.t));
  const rows = [];
  if (pq) rows.push('<tr class="resp"><td>Price<small class="row-sub">From the pricing answers</small></td>' + totals.map(t => '<td>' + (t ? '<span class="money' + (!t.miss && t.t === low ? ' lowest' : '') + '">' + money(t.t) + '</span>' + (!t.miss && t.t === low ? ' ' + tag('Lowest', 'good') : '') + (t.miss ? '<br>' + tag('Excludes a required deliverable', 'warn') : '') : '—') + '</td>').join('') + '</tr>');
  for (const c of crits(p)) rows.push('<tr><td><span class="qtext">' + E(c.text) + '</span>' + (c.hint ? '<small class="row-sub">' + E(c.hint) + '</small>' : '') + '</td>' + subs.map(s => { const [rt, note, by, d] = assessOf(p, s)[c.id] || []; return '<td class="cell-link" data-goto-resp="' + s.vendorId + '">' + ratingTag(rt) + (note ? '<p class="answer" style="margin:6px 0 0;font-size:13px">' + E(note) + '</p>' : '') + (by ? '<small class="crit-by">' + (S.blind ? '' : who(by) + ' · ') + day(d) + '</small>' : '') + '</td>'; }).join('') + '</tr>');
  rows.push('<tr class="resp"><td>Summary</td>' + subs.map(s => { const a = assessOf(p, s); const counts = RATINGS.map(x => [x, crits(p).filter(c => a[c.id]?.[0] === x).length]).filter(([, n]) => n); const left = unassessed(p, s).length; return '<td>' + counts.map(([x, n]) => n + ' ' + x.toLowerCase()).join(' · ') + (left ? '<small class="row-sub">' + left + ' not assessed</small>' : '') + '</td>'; }).join('') + '</tr>');
  return filters + '<section class="panel" style="margin-top:0"><div class="scroll"><table class="cmp" style="--cols:' + subs.length + '"><thead><tr><th>Criterion</th>' + subs.map((s, i) => '<th class="vhead"><button type="button" class="link" data-goto-resp="' + s.vendorId + '">' + E(name(s, i)) + '</button><small class="row-sub" style="text-transform:none;letter-spacing:0">Submitted ' + day(s.submitted) + '</small></th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div></section><p class="muted" style="font-size:13px">Select a rating to open that response and change it.</p>';
}
function awardPanel(p) {
  const a = p.award, done = a.onboarding.filter(x => x[1]).length;
  return '<section class="panel award"><div class="pad"><div class="line"><h2>' + icon(I.award) + ' Awarded to ' + E(V(p, a.vendorId).name) + '</h2>' + tag('Selected', 'good') + '</div><dl class="grid3"><div><dt>Decided</dt><dd>' + dayY(a.date) + ' · ' + E(a.approver) + '</dd></div><div><dt>Response</dt><dd>Submitted ' + day(respById(p, a.responseId).submitted) + '</dd></div><div><dt>Notices</dt><dd>' + Object.entries(a.notices).map(([o, [k, d]]) => E(V(p, o).name) + ': ' + E(k) + (d ? ' sent ' + day(d) : ' ready to review')).join('<br>') + '</dd></div></dl><p style="margin-top:12px"><strong>Rationale.</strong> ' + E(a.rationale) + '</p></div><h2 style="border-top:1px solid #e1e6ec">Onboarding · ' + done + ' of ' + a.onboarding.length + ' done</h2><div class="pad checklist" style="padding-top:0">' + a.onboarding.map(([t, d, dt], i) => '<label><input type="checkbox" data-onboard="' + i + '"' + (d ? ' checked' : '') + '>' + E(t) + '<small>' + (dt ? day(dt) : '') + '</small></label>').join('') + '</div></section>';
}

/* ---------- Custom views ---------- */
function renderViews(p) {
  if (S.viewId) {
    const v = p.views.find(x => x.id === S.viewId);
    return '<div style="margin:0 0 12px"><button class="link crumb" data-view-back>All custom views</button><h2 style="font-size:20px;margin:0">' + E(v.title) + '</h2><small>' + E(v.kind) + ' · created by ' + E(v.by) + ' · data as of ' + dayY(v.date) + '</small></div>' + panel('', '<div class="view-frame">' + viewBody(p, v) + '</div>');
  }
  const rows = p.views.map(v => '<tr><td><button class="link" data-open-view="' + v.id + '">' + E(v.title) + '</button><small class="row-sub">' + E(v.summary) + '</small></td><td>' + E(v.kind) + '</td><td>' + who(v.by) + '</td><td>' + day(v.date) + '</td></tr>');
  return panel('Saved views', table(['View', 'Type', 'Creator', 'Created'], rows.length ? rows : ['<tr><td colspan="4">No saved views yet.</td></tr>'])) +
    panel('Create with an assistant', '<div class="pad" style="padding-top:0"><p style="margin:0 0 14px;font-size:14px">Ask for any view of this project — a CDA tracker, a bid-defence scorecard, a price chart — and save it here.</p>' + assistants('Create with', 'view') + '</div>');
}
function viewBody(p, v) {
  const subs = submitted(p, 'r1');
  if (v.id === 'v1') return p.scope.deliverables.map((d, i) => { const vals = subs.map(s => [V(p, s.vendorId).name, s.answers.k6?.[d.id]?.[0]]); const max = Math.max(...vals.map(x => x[1] || 0)); return '<h3 style="margin:16px 0 6px">' + E(d.text) + '</h3>' + vals.map(([n, x]) => '<div class="hbar"><span>' + E(n) + '</span><span class="track2"><i style="--c:' + ['#3354ac', '#8538a4', '#cd6835', '#14644e'][i % 4] + ';width:' + ((x || 0) / max * 100) + '%"></i></span><strong style="font-weight:500;text-align:right">' + money(x) + '</strong></div>').join(''); }).join('');
  if (v.id === 'v2') return table(['Vendor', 'CDA sent', 'CDA signed', 'Status'], p.vendors.map((x, i) => '<tr><td>' + E(x.name) + '</td><td>' + day('2026-10-1' + (i % 9)) + '</td><td>' + (i < 6 ? day('2026-10-2' + i) : '—') + '</td><td>' + (i < 6 ? tag('Signed', 'good') : tag('Pending', 'warn')) + '</td></tr>'));
  return table(['Criterion', 'Weight', 'Northbridge', 'Aster', 'Kestrel'], [['Team presentation', '25%'], ['Answers to sponsor questions', '25%'], ['Recruitment plan', '20%'], ['Risk mitigation', '15%'], ['Cultural fit', '15%']].map(([c, w]) => '<tr><td>' + c + '</td><td>' + w + '</td><td>–</td><td>–</td><td>–</td></tr>'));
}

/* ---------- Settings ---------- */
function renderSettings() {
  const tabs = ['Account', 'Notifications', 'Assistants', 'Team'];
  const pref = (t, s, on) => '<div class="mail-pref"><span><strong>' + t + '</strong><small>' + s + '</small></span><input type="checkbox" role="switch"' + (on ? ' checked' : '') + ' aria-label="' + t + '"></div>';
  let body;
  if (S.settingsTab === 'Team') {
    body = S.teamPlan
      ? panel('Team plan', '<div class="pad" style="padding-top:0"><p style="margin:0 0 12px">' + D.plan.price + ' per month · renews ' + dayY(D.plan.renews) + ' · unlimited editors and read-only members.</p><button type="button" data-done="Prototype: billing would open in Stripe">Manage billing</button></div>') +
        panel('Members', table(['Member', 'Access'], D.team.map(m => '<tr><td>' + E(m.name) + '<small class="row-sub">' + E(m.email) + '</small></td><td>' + (m.role === 'Owner' ? 'Owner' : '<select class="stage-select"><option' + (m.role === 'Editor' ? ' selected' : '') + '>Editor</option><option' + (m.role === 'Read only' ? ' selected' : '') + '>Read only</option><option>Remove member</option></select>') + '</td></tr>'))) +
        panel('Invite team members', '<form class="pad gearform" data-invite><label class="field">Email<input type="email" required></label><label class="field">Access<select><option>Editor</option><option>Read only</option></select></label><button class="primary">Send invitation</button></form>') +
        panel('Pending invitations', table(['Recipient', 'Access', ''], D.invitations.map(i => '<tr><td>' + E(i.email) + '<small class="row-sub">Sent ' + day(i.sent) + '</small></td><td>' + E(i.role) + '</td><td><button type="button">Revoke</button></td></tr>')))
      : '<section class="combined-premium-banner pipeline-team-offer" aria-label="Outsourcing Team"><div class="combined-premium-pitch"><span class="combined-premium-eyebrow">Outsourcing Team</span><h2>Invite your team.</h2><p>Run vendor selections together.</p><ul><li>Unlimited editors and read-only members</li><li>Assign project owners from your team</li><li>Shared assessments, notes and custom views</li></ul></div><div class="combined-premium-offers"><p class="combined-offers-heading">Team subscription</p><button type="button" data-done="Prototype: Stripe Checkout would open"><span>Monthly</span><strong>' + D.plan.price + ' <small>/ month</small></strong><span class="combined-offer-action">Upgrade to Team</span></button><p>Individual access is free. The team subscription renews monthly and can be canceled in Billing.</p></div></section>' +
        panel('Members', '<div class="pad"><p style="margin:0 0 12px">Invite unlimited team members for ' + D.plan.price + ' per month.</p><button class="primary team-upgrade" data-done="Prototype: Stripe Checkout would open">Upgrade · ' + D.plan.price + ' / month</button></div>');
  } else if (S.settingsTab === 'Notifications') body = panel('Email notifications', '<div class="pad gearform" style="max-width:none;padding-top:0">' + pref('Responses', 'A vendor submits its response.', true) + pref('Vendor questions', 'A vendor asks a question before submitting.', true) + pref('Follow-up replies', 'A vendor answers one of your follow-up questions.', true) + pref('Requests closing', 'Two days before a request closes for a vendor who has not submitted.', true) + pref('Weekly summary', 'Open requests and responses to assess.', false) + '</div>');
  else if (S.settingsTab === 'Assistants') body = '<div class="assistant-settings-cards">' + ['ChatGPT', 'Claude'].map(n => panel(n, '<div class="pad"><p>Connect to use Outsourcing inside ' + n + '. With your permission, ' + n + ' can draft scopes, requests and follow-ups, research vendors with TrialAgents Intel, suggest assessments and save custom views. You review anything sent to vendors.</p>' + assistantButton(n, 'Connect to') + '</div>')).join('') + '</div>';
  else body = panel('Account', '<div class="pad">Name, email and password are managed by your TrialAgents account.</div>');
  return '<div class="title"><h1>Settings</h1></div><div class="settings-page pipeline-settings"><nav class="settings-tabs">' + tabs.map(t => '<button type="button" data-settings="' + t + '" class="' + (S.settingsTab === t ? 'active' : '') + '">' + t + '</button>').join('') + '</nav><div class="settings-sections">' + body + '</div></div>';
}

/* ---------- Vendor page (Lumen Clinical, response in progress) ---------- */
function renderSupplier() {
  const p = SUP, r = R(p, 'r1'), rec = r.recipients.find(x => x.vendorId === 'o5'), resp = respOf(p, 'o5'), close = expiry(r, rec);
  if (S.sup.step === 'signin') return '<div class="supplier-content"><section class="panel signin"><div class="pad"><h2 style="font-size:20px">Respond to ' + E(r.title) + '</h2><p>' + D.sponsor + ' invited Lumen Clinical to respond by ' + dayY(close) + '. Create a TrialAgents Outsourcing account to open the request. Returning users sign in with the same link.</p></div><form class="pad" style="padding-top:0" data-sup-signin><label class="field">Work email<input type="email" value="lucia.ferrer@lumen.example" readonly></label><label class="field">Password<input type="password" value="example-password"></label><div class="grid"><label class="field">Full name<input value="Lucía Ferrer"></label><label class="field">Title<input value="BD Manager"></label></div><label class="field">Organization<input value="Lumen Clinical"></label><div class="save" style="position:static;box-shadow:none"><button type="button" class="link" data-sup-existing>I already have an account</button><button type="submit" class="primary">Create account and open request</button></div></form></section></div>';
  const done = S.sup.submitted, declined = S.sup.declined;
  const qCount = resp.clarifications.length + resp.followups.length;
  const bar = tabStrip([['Request', 'Request'], ['Your response', 'Your response'], ['Questions', 'Questions', qCount || '']], S.sup.tab, 'data-sup-tab', '<button type="button">' + i15(I.download) + ' Download as PDF</button>');
  const changes = r.questions.filter(q => q.change);
  let body = '';
  if (declined) body = '<div class="banner warn"><span>You declined this request on ' + dayY(D.today) + '. ' + D.sponsor + ' has been told.</span></div>';
  else if (S.sup.tab === 'Request') {
    const b = p.scope;
    body = panel('About the work', '<dl class="details"><dt>Summary</dt><dd>' + E(b.summary) + '</dd><dt>Deliverables</dt><dd>' + b.deliverables.map(d => E(d.text) + ' ' + levelTag(d.level)).join('<br>') + '</dd><dt>Geography</dt><dd>' + E(b.geography) + '</dd><dt>Timeline</dt><dd>' + E(b.timeline) + '</dd><dt>Vendor qualifications</dt><dd>' + b.qualifications.map(q => E(q.text) + ' ' + levelTag(q.level)).join('<br>') + '</dd></dl>') +
      panel('Instructions and files', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px">' + E(r.instructions) + '</p>' + r.attachments.map(a => '<div class="contact-line"><span>' + E(a) + '</span><span><button class="link">Download</button></span></div>').join('') + '</div>') +
      (changes.length ? panel('Changes by ' + D.sponsor, '<div class="pad" style="padding-top:0">' + changes.map(q => '<p style="margin:6px 0">' + tag(q.change[0] + ' ' + day(q.change[1]), q.change[0] === 'Removed' ? 'risk' : 'warn') + ' ' + E(q.text) + '</p>').join('') + '</div>') : '') +
      (done ? '' : panel('Not able to respond?', '<div class="pad" style="padding-top:0"><label class="field">Reason (shared with ' + D.sponsor + ')<textarea id="decline-reason"></textarea></label><button type="button" data-sup-decline>Decline this request</button></div>'));
  } else if (S.sup.tab === 'Your response') {
    const ro = done ? ' readonly' : '';
    const field = q => {
      if (!live(q)) return '<div class="qa removed"><p>' + E(q.text) + '</p><small>Removed by ' + D.sponsor + ' on ' + dayY(q.change[1]) + ' — no answer needed.</small></div>';
      const flag = q.change ? '<small class="change-note">' + E(q.change[0]) + ' by ' + D.sponsor + ' on ' + dayY(q.change[1]) + '</small>' : '';
      const val = resp.draft?.[q.id] || '';
      if (q.type === 'Pricing') return '<div class="qa"><p class="qtext">' + E(q.text) + '</p>' + flag + p.scope.deliverables.map(d => '<div class="price-block"><h3>' + E(d.text) + ' ' + levelTag(d.level) + '</h3><div class="grid"><label class="field">Total (EUR)<input inputmode="decimal"' + ro + '></label><label class="field">Budget file<input type="file"' + (done ? ' disabled' : '') + '></label></div><label class="field">Cost breakdown<textarea' + ro + '></textarea></label></div>').join('') + '</div>';
      return '<div class="qa"><label class="field">' + E(q.text) + flag + (q.type === 'Date' ? '<input value="' + E(val) + '"' + ro + '>' : '<textarea' + ro + '>' + E(val) + '</textarea>') + '</label>' + (q.type === 'Text and files' ? '<label class="field">Files<input type="file" multiple' + (done ? ' disabled' : '') + '></label>' : '') + '</div>';
    };
    body = (done ? '<div class="banner good"><span><strong>Submitted ' + dayY(D.today) + '.</strong> ' + D.sponsor + ' can now see your answers. They may send follow-up questions.</span></div>' : '<div class="banner info"><span>Your answers are saved as you type. ' + D.sponsor + ' sees them only after you submit. You can submit once.</span></div>') +
      [...new Set(r.questions.map(q => q.section))].map(sec => panel(E(sec), '<div class="pad" style="padding-top:0">' + r.questions.filter(q => q.section === sec).map(field).join('') + '</div>')).join('');
  } else {
    body = (done ? '' : panel('Ask ' + D.sponsor + ' a question', '<div class="pad" style="padding-top:0"><label class="field">About<select><option>General</option>' + r.questions.filter(live).map(q => '<option>' + E(q.text) + '</option>').join('') + '</select></label><label class="field">Your question<textarea placeholder="Ask about the scope, a question or the format"></textarea></label><button class="primary" data-done="Prototype: your question would be sent to ' + D.sponsor + '">Send question</button><p class="muted" style="font-size:13px">You can ask questions until you submit. After that, ' + D.sponsor + ' may send you follow-up questions.</p></div>')) +
      panel('Your questions', '<div class="pad" style="padding-top:0">' + (resp.clarifications.map(c => '<div class="thread vendor-q"><small>' + E(c.by) + ' · ' + day(c.date) + '</small><p>' + E(c.q) + '</p>' + (c.a ? '<div class="reply"><p>' + E(c.a) + '</p><small>' + D.sponsor + ' · ' + day(c.aDate) + '</small></div>' : '<p class="muted">Awaiting answer</p>') + '</div>').join('') || '<p class="muted">None yet.</p>') + '</div>') +
      (done ? panel('Follow-up questions from ' + D.sponsor, '<p class="pad" style="padding-top:0">None yet.</p>') : '');
  }
  const dock = declined ? '' : '<div class="workspace-access-dock"><div class="workspace-access workspace-access-docked"><p>' + (done ? 'Submitted ' + dayY(D.today) : 'Draft saved · open until ' + dayY(close)) + '</p><button type="button" data-sup-submit' + (done ? ' disabled' : '') + '>' + (done ? 'Submitted' : 'Submit response') + '</button></div></div>';
  return intel('<div class="supplier-content"><h2 class="combined-table-title">' + E(r.title) + '</h2><p class="supplier-meta">From ' + D.sponsor + ' · EX-101 Phase I study · Responding as Lumen Clinical</p>' + bar + '<div style="margin-top:16px">' + body + '</div>' + dock + '</div>');
}

/* ---------- Drawers ---------- */
function drawer(heading, body, actions) {
  const d = $('#drawer');
  d.innerHTML = '<div class="grip"></div><form id="editform"><div class="line"><h2>' + heading + '</h2><button type="button" data-close aria-label="Close">✕</button></div>' + body + (actions ? '<div class="save"><button type="button" class="cancel" data-close>Cancel</button>' + actions + '</div>' : '') + '</form>';
  if (!d.open) d.showModal();
}
const closeDrawer = () => $('#drawer').open && $('#drawer').close();
function handoff(name, kind) {
  const p = P();
  const prompts = {
    vendors: 'Using TrialAgents Intel, suggest vendors for “' + p.name + '”. Check each against the scope’s qualifications, cite the source for every check and mark gaps Unknown. Add them to Vendors on the longlist for my review.',
    scope: 'Review the scope for “' + p.name + '” and draft missing deliverables, qualifications and assessment criteria. Save it as a draft for my review.',
    assess: 'Rate the submitted responses in “' + p.name + '” against the scope’s assessment criteria, with a one-line reason for each rating. Leave ratings I have already made unchanged.',
    compare: 'Summarize how the submitted responses in “' + p.name + '” differ on each assessment criterion. Do not change any ratings.',
    view: 'Create a custom view for “' + p.name + '” and save it to the project.',
    request: 'Draft a request for “' + p.name + '” from its scope. Save it as a draft for my review; do not send it.',
  };
  drawer('Continue in ' + (name || 'an assistant'), '<p style="font-size:14px">' + (name || 'The assistant') + ' opens with this request. What it drafts or rates comes back here, marked with its name, for your review. Nothing is sent to vendors without your confirmation.</p><label class="field">Prepared request<textarea rows="6">' + E(prompts[kind] || 'Open TrialAgents Outsourcing for “' + p.name + '”.') + '</textarea></label>' + (name ? '' : assistants('Open in', kind)), '<button type="button" data-copy>Copy</button>' + (name ? '<button type="button" class="primary" data-done="Prototype: ' + E(name) + ' would open here">Open ' + E(name) + '</button>' : ''));
}
function sendDrawer(rid, pre) {
  const p = P(), r = rid === 'draft' ? S.draft : R(p, rid), preset = new Set(pre || []);
  const free = p.vendors.filter(v => !recipientOf(p, v.id)).sort((a, b) => a.rank - b.rank), taken = p.vendors.filter(v => recipientOf(p, v.id));
  const row = v => '<div class="send-vendor"><label class="toggle send-name"><input type="checkbox" data-send-v="' + v.id + '"' + (preset.has(v.id) ? ' checked' : '') + '> ' + E(v.name) + ' ' + tag(v.stage, stageCls[v.stage]) + '</label>' + v.contacts.map((c, i) => '<label class="send-contact"><input type="checkbox" data-send-c="' + c.id + '" data-of="' + v.id + '"' + (i === 0 ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') + '</div>';
  drawer('Send ' + E(r.title), '<div class="privacy">' + icon(I.lock) + '<span>Each vendor receives one request in a project. Vendors see the questions, files and the scope sections you shared — never other vendors, criteria, ratings or internal notes.</span></div><label class="field">Open for<select data-send-weeks>' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === r.weeks ? ' selected' : '') + '>' + w + ' weeks</option>').join('') + '</select></label><h3 class="sub-h">Vendors without a request</h3>' + (free.map(row).join('') || '<p class="muted">Every vendor in this project already has a request.</p>') +
    (taken.length ? '<details><summary>Already have a request · ' + taken.length + '</summary>' + taken.map(v => { const s = reqStatus(p, v.id); return '<p style="margin:6px 0;font-size:14px">' + E(v.name) + ' · ' + E(s.r.title) + ' ' + statusTag(s) + '</p>'; }).join('') + '</details>' : '') +
    '<p class="muted" style="font-size:14px" data-send-summary></p><label class="field">Message (optional)<textarea>We would welcome your response for the EX-101 Phase I study.</textarea></label>', '<button type="button" data-copy-link>' + icon(I.link) + ' Copy share link</button><button type="button" class="primary" data-confirm-send="' + E(rid) + '">Send</button>');
  updateSend();
}
function updateSend() {
  $$('[data-send-v]').forEach(b => $$('[data-of="' + b.dataset.sendV + '"]').forEach(c => { c.disabled = !b.checked; }));
  const vs = $$('[data-send-v]:checked').filter(b => $('[data-of="' + b.dataset.sendV + '"]:checked')), cs = $$('[data-send-c]:checked:not(:disabled)');
  const s = $('[data-send-summary]'); if (s) s.textContent = plural(vs.length, 'vendor') + ', ' + plural(cs.length, 'contact') + '. Invitations come from TrialAgents Outsourcing.';
  const btn = $('[data-confirm-send]'); if (btn) { btn.textContent = 'Send to ' + plural(vs.length, 'vendor'); btn.disabled = !vs.length; }
}
function awardDrawer() {
  const p = P(), subs = submitted(p);
  const notice = p.requests.flatMap(r => r.recipients).map(rec => { const v = V(p, rec.vendorId), c = contact(p, rec.to[0]); return '<tr><td><input type="checkbox" checked></td><td>' + E(v.name) + '<small class="row-sub">' + E(c.email) + '</small></td><td data-notice="' + v.id + '">' + (v.id === subs[0].vendorId ? tag('Award', 'good') : tag('Non-selection')) + '</td></tr>'; });
  drawer('Record award', '<label class="field">Vendor<select data-award-vendor>' + subs.map(s => '<option value="' + s.id + '">' + E(V(p, s.vendorId).name) + '</option>').join('') + '</select></label><label class="field">Rationale<textarea id="award-why">Best-fit unit with in-house GLP bioanalysis; strong on approach, team and timeline; total within budget.</textarea></label><div class="grid"><label class="field">Approver' + ownerInput('id="award-approver"', 'Head of Clinical Operations') + '</label><label class="field">Decision date<input type="date" value="' + D.today + '"></label></div><details open><summary>Notices to review</summary><p style="font-size:14px">Drafted for review and sent only when you confirm.</p><div class="panel" style="margin:0">' + table(['', 'Vendor', 'Notice'], notice, 'recipient-table') + '</div></details>', '<button type="button" class="primary" data-confirm-award>Record award</button>');
}
const rowInput = (cls, text, level) => '<div class="row-input ' + cls + '"><input value="' + E(text) + '" aria-label="Text">' + (level !== undefined ? '<select aria-label="Required or optional"><option' + (level === 'Required' ? ' selected' : '') + '>Required</option><option' + (level === 'Optional' ? ' selected' : '') + '>Optional</option></select>' : '') + '<button type="button" data-row-remove aria-label="Remove">✕</button></div>';
function scopeDrawer() {
  const p = P(), b = p.scope;
  drawer(b.summary ? 'Edit scope' : 'Write scope', '<label class="field">Project name *<input id="s-name" value="' + E(p.name) + '" class="plan-name"></label><label class="field">Description<textarea id="s-desc">' + E(p.description) + '</textarea></label><label class="field">Owner' + ownerInput('id="s-owner"', p.owner) + '</label>' +
    '<details open><summary>Work</summary><label class="field">Summary<textarea id="s-summary" rows="4">' + E(b.summary) + '</textarea></label><div class="grid"><label class="field">Geography<input id="s-geo" value="' + E(b.geography) + '"></label><label class="field">Timeline<input id="s-time" value="' + E(b.timeline) + '"></label></div></details>' +
    '<details open><summary>Deliverables</summary><div data-rows="del">' + b.deliverables.map(d => rowInput('del', d.text, d.level)).join('') + '</div><button type="button" data-row-add="del">＋ Add deliverable</button><div class="radio-cards"><label><input type="radio" name="pricing" value="each"' + (b.pricing === 'each' ? ' checked' : '') + '><span><strong>A price for each deliverable</strong>Vendors enter a total and a breakdown for every deliverable</span></label><label><input type="radio" name="pricing" value="one"' + (b.pricing === 'one' ? ' checked' : '') + '><span><strong>One price for everything</strong>Vendors enter one total and one breakdown</span></label></div></details>' +
    '<details open><summary>Vendor qualifications</summary><div data-rows="qual">' + b.qualifications.map(q => rowInput('qual', q.text, q.level)).join('') + '</div><button type="button" data-row-add="qual">＋ Add qualification</button></details>' +
    '<details open><summary>' + icon(I.lock) + ' Internal only</summary><h3 class="sub-h">Assessment criteria</h3><div data-rows="crit">' + b.criteria.map(c => rowInput('crit', c.text)).join('') + '</div><button type="button" data-row-add="crit">＋ Add criterion</button><label class="field">Assumptions<textarea id="s-assume">' + E(b.assumptions) + '</textarea></label><small class="muted">Add internal notes on the Scope page; each is saved with your name and the date.</small></details>',
    '<button type="button" class="primary" data-save-scope>Save</button>');
}
function newRequestDrawer() {
  const p = P();
  drawer('New request', '<p style="font-size:14px">A request is a set of questions you send to a group of vendors. Each vendor receives one request in a project.</p><div class="newchoices"><button type="button" data-start="new">' + icon(I.scope) + '<span>Write questions<small class="row-sub">Starts with a pricing question for the scope’s ' + plural(p.scope.deliverables.length, 'deliverable') + '</small></span></button>' + p.requests.map(r => '<button type="button" data-start="dup:' + r.id + '">' + icon(I.copy) + '<span>Duplicate ' + E(r.title) + '<small class="row-sub">' + plural(r.questions.filter(live).length, 'question') + ', then edit for a new group of vendors</small></span></button>').join('') + '<button type="button" data-start="assistant">' + icon(I.spark) + '<span>Assistant draft<small class="row-sub">ChatGPT or Claude drafts it from the scope for your review</small></span></button></div>', '');
}
function newProjectDrawer() {
  drawer('New project', '<p style="font-size:14px">One project for each vendor selection decision.</p><label class="field">Project name *<input class="plan-name" placeholder="Select a CRO for…" id="np-name"></label><label class="field">Description<textarea id="np-desc"></textarea></label><label class="field">Owner' + ownerInput('id="np-owner"', D.user.name) + '</label><h3 class="sub-h">Start from</h3><div class="radio-cards">' + D.templates.map((t, i) => '<label><input type="radio" name="tpl" value="' + t.id + '"' + (i === 1 ? ' checked' : '') + '><span><strong>' + E(t.name) + '</strong>' + E(t.description) + '</span></label>').join('') + '</div><p class="muted" style="font-size:13px">A template fills in the scope, assessment criteria and a first request. After that you edit them directly.</p>', '<button type="button" class="primary" data-create-project>Create project</button>');
}
function addVendorDrawer() {
  drawer('Add vendor', '<label class="field">Organization name *<input class="plan-name" placeholder="Full legal name"></label><div class="grid"><label class="field">Country<input></label><label class="field">Services<input placeholder="e.g. Phase I clinical conduct"></label></div><details open><summary>Contact</summary><div class="grid"><label class="field">Name<input></label><label class="field">Title<input></label></div><label class="field">Email<input type="email"></label><button type="button">＋ Add another contact</button></details>', '<button type="button" class="primary" data-done="Prototype: vendor would be added to the longlist">Add to longlist</button>');
}

/* ---------- Render and events ---------- */
function render() {
  document.body.classList.toggle('supplier', S.surface === 'supplier');
  renderHeader();
  if (S.surface === 'supplier') { $('#rail').innerHTML = ''; $('#app').innerHTML = renderSupplier(); syncProto(); return; }
  renderRail();
  const p = P();
  $('#app').innerHTML = {projects: renderProjects, overview: () => renderOverview(p), scope: () => renderScope(p), vendors: () => renderVendors(p), requests: () => renderRequests(p), responses: () => renderResponses(p), assessment: () => renderAssessment(p), settings: renderSettings}[S.view]();
  syncProto();
}
function syncProto() { const s = $('#proto select'); if (s) s.value = S.surface === 'supplier' ? 'supplier-' + S.sup.step : S.teamPlan ? 'sponsor' : 'sponsor-free'; }
function go(patch) { Object.assign(S, patch); render(); $('#app').scrollTop = 0; }
function gotoResponse(vid) { const p = P(), x = recipientOf(p, vid); closeDrawer(); go({view: 'responses', resp: {request: x?.r.id, vendor: vid}}); }
function addEvent() { render(); }

document.addEventListener('click', e => {
  const t = e.target.closest('button,a,td.cell-link'); if (!t) return;
  const d = t.dataset, p = P();
  if (t.tagName === 'A' && d.handoff) e.preventDefault();
  if (d.nav) { closeDrawer(); return go({view: d.nav, reqId: null, editing: null, draft: null, viewId: null}); }
  if (d.openProject) return go({projectId: d.openProject, view: 'overview', reqId: null, editing: null, draft: null, resp: {request: null, vendor: null}, viewId: null, selected: new Set()});
  if (d.newProject != null) return newProjectDrawer();
  if (d.createProject != null) {
    const tpl = $('[name=tpl]:checked').value, id = 'p' + Date.now() % 100000, cro = tpl === 't1';
    D.projects.unshift({id, created: D.today, name: $('#np-name').value.trim() || 'Untitled selection', description: $('#np-desc').value, owner: $('#np-owner').value || D.user.name, status: 'Scoping', template: tpl === 'blank' ? '' : D.templates.find(x => x.id === tpl).name,
      scope: tpl === 'blank' ? {summary: '', geography: '', timeline: '', pricing: 'each', deliverables: [], qualifications: [], criteria: [], assumptions: '', notes: []} : {summary: cro ? 'Full-service conduct of a clinical study.' : 'Describe the work.', geography: '', timeline: '', pricing: 'each', deliverables: (cro ? ['Regulatory and ethics submissions', 'Clinical conduct', 'Data management', 'Clinical study report'] : ['Main service']).map((x, i) => ({id: 'd' + i, text: x, level: i ? 'Required' : 'Optional'})), qualifications: [{id: 'q1', text: cro ? 'Relevant phase and indication experience' : 'Relevant experience', level: 'Required'}], criteria: ['Approach', 'Team', 'Timeline', 'Quality record', 'Price'].map((x, i) => ({id: 'c' + i, text: x, hint: ''})), assumptions: '', notes: []},
      vendors: [], requests: [], responses: [], assessments: {}, views: []});
    closeDrawer(); notify('Project created'); return go({projectId: id, view: 'scope', selected: new Set()});
  }
  if (d.editScope != null) return scopeDrawer();
  if (d.rowAdd) { $('[data-rows="' + d.rowAdd + '"]').insertAdjacentHTML('beforeend', rowInput(d.rowAdd, '', d.rowAdd === 'crit' ? undefined : 'Required')); $('[data-rows="' + d.rowAdd + '"] .row-input:last-child input').focus(); return; }
  if (d.rowRemove != null) { t.closest('.row-input').remove(); return; }
  if (d.saveScope != null) {
    const rows = k => $$('[data-rows="' + k + '"] .row-input').map((r, i) => ({id: k[0] + i + Date.now() % 1000, text: r.querySelector('input').value.trim(), level: r.querySelector('select')?.value})).filter(x => x.text);
    const b = p.scope, old = b.deliverables;
    Object.assign(p, {name: $('#s-name').value.trim() || p.name, description: $('#s-desc').value, owner: $('#s-owner').value.trim() || p.owner});
    Object.assign(b, {summary: $('#s-summary').value, geography: $('#s-geo').value, timeline: $('#s-time').value, pricing: $('[name=pricing]:checked').value, assumptions: $('#s-assume').value,
      deliverables: rows('del').map(x => ({...x, id: old.find(o => o.text === x.text)?.id || x.id})), qualifications: rows('qual').map(x => ({...x, id: b.qualifications.find(o => o.text === x.text)?.id || x.id})), criteria: rows('crit').map(x => ({...x, id: b.criteria.find(o => o.text === x.text)?.id || x.id, hint: b.criteria.find(o => o.text === x.text)?.hint || ''}))});
    closeDrawer(); notify('Scope saved'); return render();
  }
  if (d.addNote != null) { const v = $('#new-note').value.trim(); if (!v) return notify('Write a note first'); p.scope.notes.push({by: D.user.name, date: D.today, text: v}); notify('Note added'); return render(); }
  if (d.pricing) { p.scope.pricing = d.pricing; return render(); }
  if (d.handoff) return handoff(d.handoff, d.kind);
  if (d.handoffKind) return handoff('', d.handoffKind);
  if (d.copy != null) { navigator.clipboard?.writeText($('#editform textarea')?.value || '').then(() => notify('Copied'), () => notify('Copy is not available here — select the text instead')); return; }
  if (d.done) { closeDrawer(); notify(d.done); return; }
  if (d.close != null) return closeDrawer();
  if (d.vendor) return vendorDrawer(d.vendor);
  if (d.vfReset != null) { S.vf = {q: '', stage: '', request: ''}; return render(); }
  if (d.clearSel != null) { S.selected.clear(); return render(); }
  if (d.sendSelected != null) { const free = [...S.selected].filter(id => !recipientOf(p, id)); if (!p.requests.length) return newRequestDrawer(); return sendDrawer(p.requests[p.requests.length - 1].id, free); }
  if (d.sendVendor) { closeDrawer(); if (!p.requests.length) return newRequestDrawer(); return sendDrawer(p.requests[p.requests.length - 1].id, [d.sendVendor]); }
  if (d.send) return sendDrawer(d.send);
  if (d.confirmSend != null) {
    const vs = $$('[data-send-v]:checked').map(b => b.dataset.sendV).filter(id => $('[data-of="' + id + '"]:checked')), weeks = +$('[data-send-weeks]').value;
    const recs = vs.map(id => ({vendorId: id, to: $$('[data-of="' + id + '"]:checked').map(c => c.dataset.sendC), sent: D.today}));
    let r = R(p, d.confirmSend);
    if (d.confirmSend === 'draft') { r = {...S.draft, id: 'r' + (p.requests.length + 1) + Date.now() % 1000, created: D.today, weeks, recipients: []}; p.requests.push(r); }
    r.weeks = weeks; r.recipients.push(...recs); closeDrawer(); notify('Prototype: sent to ' + plural(recs.length, 'vendor')); return go({view: 'requests', editing: null, draft: null, reqId: null});
  }
  if (d.copyLink != null) { notify('Prototype: a share link would be created. You confirm which vendor it belongs to when it is used.'); return; }
  if (d.remind) { notify('Prototype: reminder sent to ' + V(p, d.remind).name); return; }
  if (d.deactivate) { const [rid, vid] = d.deactivate.split('|'); R(p, rid).recipients.find(x => x.vendorId === vid).deactivated = D.today; notify(V(p, vid).name + ' can no longer open ' + R(p, rid).title); return render(); }
  if (d.openRequest) { closeDrawer(); return go({view: 'requests', reqId: d.openRequest, editing: null, draft: null}); }
  if (d.backRequests != null) return go({reqId: null});
  if (d.newRequest != null) return newRequestDrawer();
  if (d.start) { if (d.start === 'assistant') return handoff('', 'request'); closeDrawer(); return go({view: 'requests', reqId: null, editing: d.start === 'new' ? 'new' : d.start, draft: null}); }
  if (d.editRequest) return go({view: 'requests', editing: 'edit:' + d.editRequest, draft: null});
  if (d.duplicate) return go({view: 'requests', editing: 'dup:' + d.duplicate, draft: null});
  if (d.cancelEdit != null) return go({editing: null, draft: null});
  if (d.qadd != null) { S.draft.questions.push({id: 'n' + Date.now(), section: 'General', text: '', type: 'Text', added: true}); return render(); }
  if (d.qdel) { const q = S.draft.questions[+d.qdel]; if (S.editing.startsWith('edit') && !q.added) q.change = ['Removed', D.today]; else S.draft.questions.splice(+d.qdel, 1); return render(); }
  if (d.qrestore) { delete S.draft.questions[+d.qrestore].change; return render(); }
  if (d.qmove) { const [i, dir] = d.qmove.split(':').map(Number), qs = S.draft.questions, j = i + dir; if (j >= 0 && j < qs.length) [qs[i], qs[j]] = [qs[j], qs[i]]; return render(); }
  if (d.saveRequest != null) {
    const r = R(p, S.draft.id);
    S.draft.questions.forEach(q => { const old = r.questions.find(o => o.id === q.id); if (q.added && q.text) q.change = ['Added', D.today]; else if (old && live(q) && (old.text !== q.text || old.type !== q.type)) q.change = ['Edited', D.today]; delete q.added; });
    Object.assign(r, {...S.draft, questions: S.draft.questions.filter(q => q.text)}); notify('Saved. Vendors who have not submitted see the changes.'); return go({editing: null, draft: null, reqId: r.id});
  }
  if (d.previewSupplier != null) { S.surface = 'supplier'; S.sup.step = 'respond'; S.sup.tab = 'Request'; return render(); }
  if (d.gotoResp) return gotoResponse(d.gotoResp);
  if (d.respVendor) { S.resp.vendor = d.respVendor; return render(); }
  if (d.scroll) { $('#' + d.scroll)?.scrollIntoView({block: 'start', behavior: 'smooth'}); setTimeout(() => $('#new-followup')?.focus(), 300); return; }
  if (d.answer) { const [vid, cid] = d.answer.split('|'), c = respOf(p, vid).clarifications.find(x => x.id === cid), v = $('#ans-' + cid).value.trim(); if (!v) return notify('Write an answer first'); Object.assign(c, {a: v, aBy: D.user.name, aDate: D.today, shared: $('#share-' + cid).checked}); notify('Answer sent'); return render(); }
  if (d.followup) { const text = $('#new-followup').value.trim(); if (!text) return notify('Write a question first'); const all = $('#followup-all')?.checked, g = all ? 'g' + Date.now() : undefined; const targets = all ? submitted(p, R(p, S.resp.request).id) : [respOf(p, d.followup)]; targets.forEach(s => s.followups.push({id: 'f' + Date.now() + s.id, group: g, q: text, by: D.user.name, date: D.today})); notify('Follow-up sent to ' + plural(targets.length, 'vendor')); return render(); }
  if (d.atab) return go({atab: d.atab, viewId: null});
  if (d.award != null) return awardDrawer();
  if (d.confirmAward != null) { const s = respById(p, $('[data-award-vendor]').value); p.award = {vendorId: s.vendorId, responseId: s.id, rationale: $('#award-why').value, approver: $('#award-approver').value, date: D.today, notices: Object.fromEntries(p.requests.flatMap(r => r.recipients).map(x => [x.vendorId, [x.vendorId === s.vendorId ? 'Award' : 'Non-selection', '']])), onboarding: [['Award and non-selection notices sent', false, ''], ['Contract and work order executed', false, ''], ['Quality agreement signed', false, ''], ['Kick-off meeting', false, ''], ['Vendor set up in finance system', false, ''], ['Hand off to the study team in TrialAgents Pipeline', false, '']]}; p.status = 'Awarded'; p.vendors.forEach(v => { if (v.id === s.vendorId) v.stage = 'Selected'; else if (respOf(p, v.id)?.submitted) v.stage = 'Not selected'; }); closeDrawer(); notify('Award recorded'); return render(); }
  if (d.openView) return go({viewId: d.openView});
  if (d.viewBack != null) return go({viewId: null});
  if (d.settings) return go({settingsTab: d.settings});
  if (d.addVendor != null) return addVendorDrawer();
  if (d.addContact) return drawer('Add contact', '<div class="grid"><label class="field">Name<input></label><label class="field">Title<input></label></div><label class="field">Email<input type="email"></label>', '<button type="button" class="primary" data-done="Prototype: contact would be added">Save</button>');
  if (d.comment) { const v = $('#new-comment').value.trim(); if (!v) return; V(p, d.comment).comments.push({date: D.today, by: D.user.name, text: v}); return vendorDrawer(d.comment); }
  if (d.accept) { delete V(p, d.accept).suggested; notify('Kept on the longlist'); render(); return vendorDrawer(d.accept); }
  if (d.dismiss) { p.vendors = p.vendors.filter(v => v.id !== d.dismiss); closeDrawer(); notify('Removed'); return render(); }
  if (d.supTab) { S.sup.tab = d.supTab; return render(); }
  if (d.supSubmit != null) { S.sup.submitted = true; S.sup.tab = 'Your response'; notify('Prototype: response submitted; ' + D.sponsor + ' is notified'); return render(); }
  if (d.supDecline != null) { S.sup.declined = true; notify('Prototype: ' + D.sponsor + ' would see Declined with your reason'); return render(); }
  if (d.supExisting != null) { S.sup.step = 'respond'; return render(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset, p = S.surface === 'sponsor' ? P() : null;
  if (d.select) { t.checked ? S.selected.add(d.select) : S.selected.delete(d.select); return render(); }
  if (d.vf && t.tagName === 'SELECT') { S.vf[d.vf] = t.value; return render(); }
  if (d.bulkStage != null && t.value) { p.vendors.forEach(v => { if (S.selected.has(v.id)) v.stage = t.value; }); notify('Moved ' + plural(S.selected.size, 'vendor') + ' to ' + t.value); return render(); }
  if (d.stage) { V(p, d.stage).stage = t.value; notify('Stage updated'); render(); if ($('#drawer').open) vendorDrawer(d.stage); return; }
  if (d.fit) { const [o, q] = d.fit.split(':'); V(p, o).fit[q] = [t.value, D.user.name + ' · ' + day(D.today)]; return vendorDrawer(o); }
  if (d.check) { const [o, g, i] = d.check.split('|'); V(p, o).checklist[g][+i][1] = t.checked; return; }
  if (d.onboard) { p.award.onboarding[+d.onboard][1] = t.checked; return render(); }
  if (d.owner != null) { p.owner = t.value.trim() || p.owner; notify('Owner set to ' + p.owner); return render(); }
  if (d.weeks) { R(p, d.weeks).weeks = +t.value; notify('Request open for ' + t.value + ' weeks after sending'); return render(); }
  if (d.respRequest != null) { S.resp = {request: t.value, vendor: null}; return render(); }
  if (d.blind != null) { S.blind = t.checked; return render(); }
  if (d.rate) { const [sid, cid] = d.rate.split('|'), a = assessOf(p, respById(p, sid)); a[cid] = t.value ? [t.value, a[cid]?.[1] || '', D.user.name, D.today] : ['', a[cid]?.[1] || '', '', '']; return render(); }
  if (d.rateNote) { const [sid, cid] = d.rateNote.split('|'), a = assessOf(p, respById(p, sid)); a[cid] = [a[cid]?.[0] || '', t.value, D.user.name, D.today]; return render(); }
  if (d.q != null && S.draft) { S.draft.questions[+d.q][d.k] = t.value; return; }
  if (d.d && S.draft) { S.draft[d.d] = d.d === 'weeks' ? +t.value : t.value; return; }
  if (d.share && S.draft) { S.draft.shared = t.checked ? [...S.draft.shared, d.share] : S.draft.shared.filter(x => x !== d.share); return; }
  if (d.sendV || d.sendC) return updateSend();
  if (d.awardVendor != null) { const vid = respById(p, t.value).vendorId; $$('[data-notice]').forEach(c => c.innerHTML = c.dataset.notice === vid ? tag('Award', 'good') : tag('Non-selection')); return; }
});
document.addEventListener('input', e => { if (e.target.dataset.vf === 'q') { S.vf.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-vf="q"]'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-sup-signin]')) { S.sup.step = 'respond'; S.sup.tab = 'Your response'; render(); } if (e.target.matches('[data-invite]')) notify('Prototype: invitation would be sent'); });
$('#drawer').addEventListener('click', e => { if (e.target === $('#drawer')) closeDrawer(); });

// Prototype-only screen switcher.
const proto = document.createElement('div');
proto.id = 'proto';
proto.innerHTML = '<span>Prototype</span><select aria-label="Prototype screen"><option value="sponsor">Sponsor · Team plan</option><option value="sponsor-free">Sponsor · no Team plan</option><option value="supplier-signin">Vendor · first sign-in</option><option value="supplier-respond">Vendor · response page</option></select>';
proto.querySelector('select').onchange = e => { const v = e.target.value; if (v.startsWith('sponsor')) { S.surface = 'sponsor'; S.teamPlan = v === 'sponsor'; } else { S.surface = 'supplier'; S.sup.step = v.split('-')[1]; S.sup.tab = 'Your response'; } render(); };
document.body.append(proto);

// Deep links for review and screenshots, e.g. #p1/overview, #p1/vendors/o1, #p1/requests/r1, #p1/requests/edit:r1,
// #p1/responses/o1, #p1/assessment, #p1/assessment/views/v1, #projects, #settings/Team, #supplier/respond/Questions
function fromHash() {
  const [a, b, c, x] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!a) return;
  closeDrawer();
  if (a === 'supplier') { S.surface = 'supplier'; S.sup.step = b || 'signin'; S.sup.tab = c || 'Your response'; return; }
  S.surface = 'sponsor';
  if (a === 'projects') { S.view = a; return; }
  if (a === 'settings') { S.view = a; if (b) S.settingsTab = b; return; }
  S.projectId = a; S.view = b || 'overview'; S.reqId = null; S.editing = null; S.draft = null; S.viewId = null; S.atab = 'Table';
  if (S.view === 'requests' && c) { if (c.includes(':') || c === 'new') S.editing = c; else S.reqId = c; }
  if (S.view === 'responses' && c) S.resp = {request: recipientOf(P(), c)?.r.id, vendor: c};
  if (S.view === 'assessment' && c === 'views') { S.atab = 'Custom views'; S.viewId = x || null; }
  if (S.view === 'vendors' && c) setTimeout(() => vendorDrawer(c));
}
fromHash();
window.addEventListener('hashchange', () => { fromHash(); render(); });
window.outsourcing = {S, D, render, sendDrawer, awardDrawer, handoff, newRequestDrawer, scopeDrawer, vendorDrawer, newProjectDrawer, events};
render();
})();
