// TrialAgents Outsourcing — clickable interface prototype.
// Renders into the Pipeline shell (#rail, #app, #drawer, header shadow root) using
// Pipeline and Intel class names unchanged. State is in memory only.
(() => {
const D = structuredClone(window.OUTSOURCE_FIXTURE);
const $ = s => document.querySelector(s);
const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = d => d ? (+d.slice(8, 10)) + ' ' + MON[+d.slice(5, 7) - 1] : '—';
const dayY = d => d ? day(d) + ' ' + d.slice(0, 4) : '—';
const money = n => n == null ? '—' : '€' + Math.round(n).toLocaleString('en-GB');
const plural = (n, w, ws) => n + ' ' + (n === 1 ? w : (ws || w + 's'));
const icon = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>';
const i15 = d => '<svg aria-hidden="true" fill="none" height="15" viewBox="0 0 24 24" width="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + d + '"></path></svg>';
const I = {
  overview: 'M3 4h7v16H3z M14 4h7v6h-7z M14 14h7v6h-7z', scope: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7m-7 4h5',
  vendors: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 10h1m4 0h1M9 14h1m4 0h1', requests: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z',
  responses: 'M3 13h5l2 3h4l2-3h5 M5 5h14l2 8v6H3v-6z', settings: 'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2 M11 3v6M7 9v6m8 0v6',
  expand: 'M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7', assess: 'M12 3 2 8l10 5 10-5-10-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  contacts: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  chevron: 'm9 18 6-6-6-6', plus: 'M12 5v14M5 12h14', question: 'M3 5h18v12H9l-5 4v-4H3z M7 9h10m-10 4h7',
  revise: 'M3 12a9 9 0 0 1 15-6.7L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15 6.7L3 16 M3 21v-5h5', lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  note: 'M4 20h4L19 9l-4-4L4 16z M13 7l4 4', award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M8.2 13.9 7 22l5-3 5 3-1.2-8.1', copy: 'M8 8h12v12H8z M4 16V4h12',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16', answers: 'M5 4h14v16H5z M8 8h8m-8 4h8m-8 4h5',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
};
const A = window.OUTSOURCE_MARKS || {ChatGPT: '', Claude: ''};
const PAGES = [['overview', 'Overview'], ['scope', 'Scope'], ['vendors', 'Vendors'], ['requests', 'Requests'], ['responses', 'Responses']];
const S = {
  surface: 'sponsor', view: 'overview', projectId: 'p1', setId: null, editing: null, draft: null,
  expanded: {}, selected: new Set(['o1', 'o2', 'o6']), vf: {q: '', stage: '', status: '', fit: ''}, rf: {status: '', vendor: ''},
  rtab: 'List', rset: null, show: 'all', weighted: true, blind: false, hidden: new Set(), versions: {}, viewId: null,
  settingsTab: 'Notifications', sup: {step: 'signin', tab: 'Your response', copy: false},
};

/* ---------- Model helpers ---------- */
const P = () => D.projects.find(p => p.id === S.projectId) || D.projects[0];
const SUPPLIER_PROJECT = D.projects.find(p => p.id === 'p1'); // the vendor page always shows the example request
const V = (p, id) => p.vendors.find(v => v.id === id);
const C = (p, cid) => { for (const v of p.vendors) { const c = v.contacts.find(x => x.id === cid); if (c) return {...c, vendor: v}; } };
const R = (p, id) => p.requests.find(r => r.id === id);
const respFor = (p, rid) => p.responses.find(x => x.requestId === rid);
const reqOf = (p, resp) => R(p, resp.requestId);
const vendorOf = (p, resp) => V(p, reqOf(p, resp).vendorId);
const setOf = (p, resp) => p.sets[reqOf(p, resp).set];
const last = resp => resp.versions[resp.versions.length - 1];
const pickV = resp => resp.versions.find(v => v.v === S.versions[resp.id]) || last(resp);
const evalFor = (resp, v) => resp.evaluations[v] || (resp.evaluations[v] = {answers: {}, overall: null});
const openClar = p => p.responses.flatMap(r => r.clarifications.filter(c => !c.a).map(c => [r, c]));
const openFollow = p => p.responses.flatMap(r => r.followups.filter(f => !f.a).map(f => [r, f]));
const toReview = p => p.responses.filter(r => r.versions.length && !evalFor(r, last(r).v).overall);
const latestSet = p => Object.keys(p.sets).slice(-1)[0];
const blindName = (p, resp) => 'Vendor ' + String.fromCharCode(65 + p.responses.filter(x => reqOf(p, x).set === reqOf(p, resp).set).indexOf(resp));
const vName = (p, resp, tbl) => S.blind && tbl ? blindName(p, resp) : vendorOf(p, resp).name;
function responseStatus(resp) {
  if (resp.draft || !resp.versions.length) return ['Draft in progress', 'info'];
  if (resp.revision && !/Submitted/.test(resp.revision.status)) return ['Revision requested', 'warn'];
  return resp.versions.length > 1 ? ['Revised', 'good'] : ['Submitted', 'good'];
}

/* ---------- Small UI pieces ---------- */
const tag = (t, cls = '') => '<span class="tag ' + cls + '">' + E(t) + '</span>';
const markClass = v => 'mark-' + (v ? v.split(' ')[0] : 'none');
const stageCls = {Longlist: '', Shortlist: 'info', Finalist: 'warn', Selected: 'good'};
const vstatusCls = {Active: '', 'On hold': 'warn', 'Declined to bid': 'risk', Excluded: 'risk', 'Not selected': ''};
const reqCls = {Draft: '', Sent: 'info', Viewed: 'info', Responded: 'good', Declined: 'risk', Withdrawn: '', Closed: ''};
const projCls = {Scoping: '', Sourcing: 'info', 'Requests out': 'info', Evaluating: 'warn', Awarded: 'good'};
function notify(msg) { const n = $('#notice'); n.textContent = msg; clearTimeout(notify.t); notify.t = setTimeout(() => n.textContent = '', 2800); }
const assistantButton = (name, verb, kind) => '<button type="button" class="assistant-link" data-handoff="' + name + '" data-kind="' + E(kind || '') + '">' + (A[name] || '') + '<span>' + E(verb) + ' ' + name + '</span></button>';
const assistants = (verb, kind) => '<div class="assistant-actions">' + assistantButton('ChatGPT', verb, kind) + assistantButton('Claude', verb, kind) + '</div>';
const panel = (heading, body, cls = '') => '<section class="panel' + (cls ? ' ' + cls : '') + '">' + (heading ? '<h2>' + heading + '</h2>' : '') + body + '</section>';
const table = (heads, rows, cls = '') => '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const chev = open => '<svg aria-hidden="true" class="SiteAgentWorkspace_' + (open ? 'openChevron' : 'chevron') + '" fill="none" height="14" viewBox="0 0 24 24" width="14" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + I.chevron + '"></path></svg>';
const detailBtn = (key, kind, cls, d, label) => '<button type="button" class="SiteAgentWorkspace_detailButton SiteAgentWorkspace_' + cls + ' combined-detail-button" aria-expanded="' + (S.expanded[key] === kind) + '" data-expand="' + key + '" data-kind="' + kind + '">' + i15(d) + '<span>' + label + '</span>' + chev(S.expanded[key] === kind) + '</button>';
const intel = html => '<div class="intel-app root combined-workspace combined-extension-surface project-scope">' + html + '</div>';
const title = (h, actions = '', sub = '') => '<div class="title"><div><h1>' + h + (P().example ? '<small class="example-label">Example data</small>' : '') + '</h1>' + (sub ? '<small class="title-sub">' + sub + '</small>' : '') + '</div><div class="title-actions">' + actions + '</div></div>';

/* ---------- Header and rail ---------- */
function renderHeader() {
  const root = $('#pipeline-header').shadowRoot; if (!root) return;
  const nav = root.querySelector('.assistant-actions');
  nav.innerHTML = S.surface === 'supplier'
    ? (S.sup.step === 'signin' ? '' : '<span style="color:#d8e6dd;font-size:14px">Dana Whitfield · Northbridge Clinical Research</span><button type="button" class="assistant-link" data-sup-signout>Sign out</button>')
    : ['ChatGPT', 'Claude'].map(n => '<a class="assistant-link" href="#" data-handoff="' + n + '">' + (A[n] || '') + '<span>Open in ' + n + '</span></a>').join('');
  nav.onclick = e => { const b = e.target.closest('[data-handoff],[data-sup-signout]'); if (!b) return; e.preventDefault(); if (b.dataset.supSignout != null) { S.sup.step = 'signin'; render(); } else handoff(b.dataset.handoff, ''); };
}
function projectSelect(id) {
  return '<select id="' + id + '" class="project-switch" aria-label="Switch project">' + D.projects.map(p => '<option value="' + p.id + '"' + (p.id === S.projectId && S.view !== 'projects' ? ' selected' : '') + '>' + E(p.name) + '</option>').join('') + '<option disabled>──────────</option><option value="__all"' + (S.view === 'projects' ? ' selected' : '') + '>All projects</option><option value="__new">＋ New project</option></select>';
}
function renderRail() {
  const badge = {responses: toReview(P()).length + openClar(P()).length};
  $('#rail').innerHTML = projectSelect('project-switch') + '<nav class="rail-nav" aria-label="Project">' + PAGES.map(([k, t]) => '<button data-tab="' + t + '" data-nav="' + k + '" class="' + (S.view === k ? 'active' : '') + '" aria-label="' + t + '" title="' + t + '">' + icon(I[k]) + '<span>' + t + '</span>' + (badge[k] ? '<b class="rail-count">' + badge[k] + '</b>' : '') + '</button>').join('') + '</nav>' +
    '<button data-tab="Settings" data-nav="settings" class="' + (S.view === 'settings' ? 'active' : '') + '" aria-label="Settings" title="Settings">' + icon(I.settings) + '<span>Settings</span></button>' +
    '<div class="sidebar-identity" title="' + E(D.user.email) + '"><span class="account-initials" aria-hidden="true">' + D.user.initials + '</span><small>' + E(D.user.email) + '</small></div>';
}

/* ---------- All projects ---------- */
function renderProjects() {
  const rows = D.projects.map(p => {
    const sub = p.responses.filter(r => r.versions.length).length;
    const due = Object.values(p.sets).map(s => s.deadline).filter(d => d >= D.today).sort()[0];
    return '<tr><td><button class="link" data-open-project="' + p.id + '">' + E(p.name) + '</button><small class="row-sub">' + E(p.description) + '</small></td><td>' + tag(p.status, projCls[p.status]) + '</td><td>' + (p.vendors.length || '—') + '</td><td>' + (p.requests.length || '—') + '</td><td>' + (sub || '—') + (toReview(p).length ? '<small class="row-sub">' + toReview(p).length + ' to review</small>' : '') + '</td><td>' + day(due) + '</td><td>' + E(p.owner) + '</td></tr>';
  });
  return '<div class="title"><h1>All projects</h1><div class="title-actions"><button class="primary" data-new-project>＋ New project</button></div></div>' +
    panel('Vendor selections', table(['Project', 'Status', 'Vendors', 'Requests', 'Responses', 'Next deadline', 'Owner'], rows)) +
    '<p class="muted" style="font-size:14px">One project for each vendor selection decision. Selecting the clinical CRO and the central lab for the same study are two projects.</p>';
}

/* ---------- Overview ---------- */
function renderOverview(p) {
  const rev = toReview(p), oc = openClar(p), of = openFollow(p);
  const waiting = p.requests.filter(r => ['Sent', 'Viewed'].includes(r.status));
  const due = Object.values(p.sets).map(s => s.deadline).filter(d => d >= D.today).sort()[0];
  const cards = [['Responses to review', rev.length, plural(p.responses.filter(r => r.versions.length).length, 'response') + ' received'], ['Vendor questions to answer', oc.length, of.length + ' of your follow-ups open'], ['Next deadline', day(due), waiting.length ? plural(waiting.length, 'request') + ' awaiting a response' : 'No open requests']];
  const attention = [
    ...oc.map(([r, c]) => [c.date, 'Clarifying question', E(c.q), vendorOf(p, r).name, '<button type="button" data-goto-resp="' + r.id + ':qa">Answer</button>']),
    ...rev.map(r => [last(r).date, last(r).v > 1 ? 'Revised response' : 'New response', E(setOf(p, r).title) + ' · version ' + last(r).v, vendorOf(p, r).name, '<button type="button" data-goto-resp="' + r.id + ':answers">Review</button>']),
    ...of.map(([r, f]) => [f.date, 'Follow-up awaiting reply', E(f.q), vendorOf(p, r).name, '<button type="button" data-remind-resp="' + r.id + '">Remind</button>']),
    ...waiting.map(q => [q.viewed || q.sent, 'No response yet', E(p.sets[q.set].title) + ' · due ' + day(p.sets[q.set].deadline), V(p, q.vendorId).name, '<button type="button" data-open-req="' + q.id + '">Open request</button>']),
  ].sort((a, b) => b[0].localeCompare(a[0]));
  const stages = ['Longlist', 'Shortlist', 'Finalist', 'Selected'].map(s => { const vs = p.vendors.filter(v => v.stage === s); return '<tr><td>' + tag(s, stageCls[s]) + '</td><td style="font-variant-numeric:tabular-nums">' + vs.length + '</td><td class="note">' + (vs.map(v => E(v.name) + (v.status !== 'Active' ? ' <small>(' + E(v.status.toLowerCase()) + ')</small>' : '')).join(', ') || '—') + '</td></tr>'; });
  const sets = Object.entries(p.sets).map(([k, s]) => { const rs = p.requests.filter(r => r.set === k), n = rs.filter(r => r.status === 'Responded').length; return '<tr><td><button class="link" data-open-set="' + k + '">' + E(s.title) + '</button> ' + tag(s.label) + '</td><td>' + day(s.deadline) + '</td><td>' + n + ' of ' + rs.length + '<div class="stage-track" style="width:110px">' + rs.map(r => '<i class="' + (r.status === 'Responded' ? 'past' : ['Sent', 'Viewed'].includes(r.status) ? 'current' : '') + '"></i>').join('') + '</div></td></tr>'; });
  const activity = p.activity.slice(0, 8).map(([d, ev, t]) => '<tr><td>' + day(d) + '</td><td>' + E(ev) + '</td><td class="note">' + E(t) + '</td></tr>');
  return title(E(p.name), tag(p.status, projCls[p.status]) + (p.award ? '' : '<button class="primary" data-new-request>＋ New request</button>'), E(p.description)) +
    (p.award ? awardPanel(p) : '') +
    '<div class="strip">' + cards.map(([t, n, s], i) => '<div class="card" style="--c:' + ['#3354ac', '#8538a4', '#cd6835'][i] + '"><small>' + t + '</small><strong>' + n + '</strong><small>' + s + '</small></div>').join('') + '</div>' +
    '<div class="split"><div>' + panel('Needs your attention', attention.length ? table(['Since', 'Item', ''], attention.map(([d, w, t, v, b]) => '<tr><td>' + day(d) + '</td><td class="note"><strong class="item-name">' + E(v) + '</strong> · ' + E(w) + '<small class="row-sub">' + t + '</small></td><td style="text-align:right">' + b + '</td></tr>')) : '<p class="pad">Nothing needs your attention.</p>') +
    panel('Recent activity', activity.length ? table(['Date', 'Event', 'Detail'], activity) : '<p class="pad">No activity yet.</p>') + '</div><div>' +
    panel('Selection progress', p.vendors.length ? table(['Stage', 'Vendors', ''], stages) : '<p class="pad">No vendors yet.</p>') +
    panel('Requests', sets.length ? table(['Request', 'Due', 'Responded'], sets) : '<p class="pad">No requests yet.</p>') + '</div></div>' +
    (p.example ? '<section class="panel empty-panel"><div><h2>Explore the EX-101 example</h2><p>Fictional vendors, requests and responses show a CRO selection mid-evaluation. Switch projects at the top of the sidebar to see an awarded central-lab selection.</p></div><div class="example-actions"><button class="primary" data-remove-examples>Delete example projects</button><button data-new-project>New project</button></div></section>' : '');
}

/* ---------- Scope ---------- */
function renderScope(p) {
  const b = p.scope;
  if (!b.summary) return title('Scope') + '<section class="panel empty-panel"><div><h2>Write the scope</h2><p>Describe the work, the services you want priced and what qualifies a vendor. Start from a template, write it yourself, or ask an assistant to draft it. Vendors only see the parts you choose when you send a request.</p></div><div class="example-actions"><button class="primary" data-edit-scope>Write scope</button></div>' + assistants('Draft in', 'scope') + '</section>';
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  const meet = q => p.vendors.filter(v => v.a?.[q.id]?.[0] === 'Meets').length;
  const left = panel('Work and deliverables', '<dl class="details">' + dl('Summary', E(b.summary)) + dl('Deliverables', '<ul style="margin:4px 0;padding-left:18px">' + b.deliverables.map(d => '<li>' + E(d) + '</li>').join('') + '</ul>') + dl('Geography', E(b.geography)) + dl('Timeline', E(b.timeline)) + '</dl>') +
    panel('Services and pricing', '<div class="pad" style="padding-top:0"><p class="muted" style="margin:0 0 12px;font-size:14px">Vendors enter a total and a cost breakdown. Responses compares the totals and shows the breakdown beside them.</p><div class="segmented" role="group" aria-label="Pricing structure"><button type="button" data-pricing="separate" aria-pressed="' + (b.pricingMode === 'separate') + '">A total for each service</button><button type="button" data-pricing="bundle" aria-pressed="' + (b.pricingMode === 'bundle') + '">One bundled total</button></div></div>' +
      table(['Service', 'Vendors enter'], b.services.map(s => '<tr><td>' + E(s.name) + '</td><td>' + (b.pricingMode === 'separate' ? 'Total + breakdown' : 'Included in the bundle') + '</td></tr>').concat(b.pricingMode === 'bundle' ? ['<tr><td><strong>All services</strong></td><td>One total + breakdown</td></tr>'] : []))) +
    panel('Vendor qualifications', table(['Qualification', 'Level', 'Vendors that meet it'], b.qualifications.map(q => '<tr><td class="note">' + E(q.text) + '</td><td>' + tag(q.level, q.level === 'Required' ? 'good' : '') + '</td><td>' + meet(q) + ' of ' + p.vendors.length + '</td></tr>')));
  const right = '<section class="panel"><h2>' + icon(I.lock) + ' Internal only</h2><div class="pad" style="padding-top:0"><div class="privacy">' + icon(I.lock) + '<span>Budget, assumptions, rankings, assessments and notes are never shown to vendors.</span></div><dl class="details" style="padding:0!important">' + dl('Budget', E(b.budget)) + dl('Assumptions', E(b.assumptions || '—')) + '</dl></div></section>' +
    panel('Project', '<dl class="details">' + dl('Owner', E(p.owner)) + dl('Status', tag(p.status, projCls[p.status])) + dl('Started from', E(b.template ? b.template + ' template' : 'Blank scope')) + dl('Last updated', dayY(p.updated)) + '</dl>') +
    panel('Assistant', '<div class="pad" style="padding-top:0"><p style="margin:0 0 14px;font-size:14px">Ask ChatGPT or Claude to draft or tighten the scope. Changes come back here for your review.</p>' + assistants('Draft in', 'scope') + '</div>');
  return title('Scope', '<button data-handoff-kind="scope">' + i15(I.spark) + ' Draft with assistant</button><button class="primary" data-edit-scope>Edit scope</button>') + '<div class="split"><div>' + left + '</div><div>' + right + '</div></div>';
}

/* ---------- Vendors ---------- */
const MARK = {Meets: 'm', 'Partly meets': 'p', 'Does not meet': 'n', Unknown: 'u'};
function fitSummary(p, v) {
  const qs = p.scope.qualifications, reqd = qs.filter(q => q.level === 'Required');
  const metReq = reqd.filter(q => v.a?.[q.id]?.[0] === 'Meets').length, met = qs.filter(q => v.a?.[q.id]?.[0] === 'Meets').length;
  return '<span class="fit">' + qs.map(q => '<i class="' + MARK[v.a?.[q.id]?.[0] || 'Unknown'] + '" title="' + E(q.text + ': ' + (v.a?.[q.id]?.[0] || 'Unknown')) + '"></i>').join('') + '</span>' + met + '/' + qs.length + '<small class="row-sub">' + metReq + '/' + reqd.length + ' required met</small>';
}
function vendorRequests(p, v) {
  return p.requests.filter(r => r.vendorId === v.id).map(r => '<small class="row-sub" style="margin:0 0 2px">' + E(p.sets[r.set].label || p.sets[r.set].title) + ' · ' + E(r.status) + '</small>').join('') || '<small class="row-sub">No requests</small>';
}
function filteredVendors(p) {
  const f = S.vf;
  return p.vendors.filter(v => (!f.q || v.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.stage || v.stage === f.stage) && (!f.status || v.status === f.status) &&
    (!f.fit || (f.fit === 'all') === p.scope.qualifications.filter(q => q.level === 'Required').every(q => v.a?.[q.id]?.[0] === 'Meets'))).sort((a, b) => a.rank - b.rank);
}
function renderVendors(p) {
  const head = title('Vendors', '<button data-handoff-kind="vendors">' + i15(I.spark) + ' Find vendors with assistant</button><button class="primary" data-add-vendor>＋ Add vendor</button>');
  if (!p.vendors.length) return head + '<section class="panel empty-panel"><div><h2>Build a longlist</h2><p>Add vendors yourself, or ask an assistant to research them with TrialAgents Intel. Every assessment it makes cites a source; gaps stay Unknown.</p></div><div class="example-actions"><button class="primary" data-add-vendor>Add vendor</button></div>' + assistants('Find vendors in', 'vendors') + '</section>';
  const opt = (k, vals, label) => '<label style="--control-width: 150px;">' + label + '<select data-vf="' + k + '"><option value="">All</option>' + vals.map(v => '<option' + (S.vf[k] === v[0] ? ' selected' : '') + ' value="' + E(v[0]) + '">' + E(v[1]) + '</option>').join('') + '</select></label>';
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 165px;">Search<input type="search" data-vf="q" placeholder="Search vendors" value="' + E(S.vf.q) + '"></label>' + opt('stage', ['Longlist', 'Shortlist', 'Finalist', 'Selected'].map(s => [s, s]), 'Stage') + opt('status', ['Active', 'On hold', 'Declined to bid', 'Excluded', 'Not selected'].map(s => [s, s]), 'Status') + opt('fit', [['all', 'Meets all required'], ['gaps', 'Has gaps']], 'Qualifications') + '<button type="button" data-vf-reset>Reset</button></div></div>';
  const sel = [...S.selected].filter(id => V(p, id));
  const bulk = sel.length ? '<div class="bulkbar"><strong>' + sel.length + ' selected</strong><button type="button" data-bulk-stage="Shortlist">Move to Shortlist</button><button type="button" data-bulk-stage="Finalist">Move to Finalist</button><button type="button" class="primary" data-send-selected>Send a request</button><button type="button" class="link" data-clear-sel>Clear</button></div>' : '';
  const cols = 'grid-template-columns: 24px 36px 52px minmax(200px, 2fr) minmax(130px, 1fr) 150px minmax(120px, .9fr) 236px;';
  const rows = filteredVendors(p).map(v => {
    const open = S.expanded[v.id];
    return '<article class="SiteAgentWorkspace_resultRow combined-entity-row" style="' + cols + '"><span><input type="checkbox" data-select="' + v.id + '"' + (S.selected.has(v.id) ? ' checked' : '') + ' aria-label="Select ' + E(v.name) + '"></span><span class="combined-rank">' + v.rank + '</span><span class="combined-country-code" title="' + E(v.hq) + '">' + v.country + '</span><div class="SiteAgentWorkspace_identity"><span>' + E(v.name) + '</span><small class="row-sub">' + E(v.services.join(' · ')) + ' · ' + plural(v.contacts.length, 'contact') + '</small>' + (v.suggested ? '<small class="row-sub"><span class="tag ai">Suggested by ' + E(v.suggested) + ' · review</span></small>' : '') + '</div><span>' + fitSummary(p, v) + '</span><span><select class="stage-select" data-stage="' + v.id + '" aria-label="Stage for ' + E(v.name) + '">' + ['Longlist', 'Shortlist', 'Finalist', 'Selected'].map(s => '<option' + (v.stage === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>' + (v.status !== 'Active' ? '<small class="row-sub">' + tag(v.status, vstatusCls[v.status]) + '</small>' : '') + '</span><span>' + vendorRequests(p, v) + '</span><div class="combined-row-actions">' + detailBtn(v.id, 'assess', 'insightsButton', I.assess, 'Assessment') + detailBtn(v.id, 'contacts', 'historyButton', I.contacts, 'Contacts') + '</div></article>' +
      (open ? '<div class="SiteAgentWorkspace_evidencePanel combined-entity-details">' + (open === 'assess' ? assessPanel(p, v) : contactsPanel(p, v)) + '</div>' : '');
  });
  const tbl = '<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport" tabindex="0" style="margin-top:0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width: 1060px; --combined-table-width: 1060px;"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '"><span></span><span>Rank</span><span>Country</span><span>Vendor</span><span>Qualifications</span><span>Stage · status</span><span>Requests</span><span>Explore</span></div><div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">No vendors match these filters.</p>') + '</div></div></div>';
  return head + filters + bulk + intel(tbl);
}
function assessPanel(p, v) {
  const src = s => ({Intel: 'TrialAgents Intel', Response: 'Response', User: 'Your note'}[s] || s);
  const quals = p.scope.qualifications.map(q => { const [val, s, note] = v.a?.[q.id] || ['Unknown', '', '']; return '<div class="assess-row"><span>' + E(q.text) + '</span>' + tag(q.level, q.level === 'Required' ? 'good' : '') + '<select class="mark ' + markClass(val) + '" data-assess="' + v.id + ':' + q.id + '" aria-label="Assessment">' + ['Meets', 'Partly meets', 'Does not meet', 'Unknown'].map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select><small>' + (s ? '<strong>' + src(s) + '</strong> · ' + E(note || 'No detail recorded') : 'No source yet') + '</small></div>'; }).join('');
  const comments = (v.comments || []).map(c => '<div class="comment">' + E(c.text) + '<small>' + dayY(c.date) + ' · ' + E(c.author) + '</small></div>').join('') || '<p class="muted" style="font-size:14px;margin:0">No comments yet.</p>';
  const checklist = v.checklist ? '<h4>Finalist checklists</h4>' + Object.entries(v.checklist).map(([g, items]) => '<div class="checklist"><strong style="font-size:13px;color:#526277">' + g + '</strong>' + items.map(([t, done, d], i) => '<label><input type="checkbox" data-check="' + v.id + '|' + g + '|' + i + '"' + (done ? ' checked' : '') + '>' + E(t) + '<small>' + (d ? day(d) : '') + '</small></label>').join('') + '</div>').join('') : '';
  const statusSel = '<label class="toggle" style="margin:0 0 14px">Status <select class="stage-select" data-vstatus="' + v.id + '">' + ['Active', 'On hold', 'Declined to bid', 'Excluded', 'Not selected'].map(s => '<option' + (v.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>';
  const suggestion = v.suggested ? '<div class="banner info"><span>' + E(v.suggested) + ' added this vendor from TrialAgents Intel on 30 Nov. Review the cited assessments before it moves past Longlist.</span><span class="example-actions"><button type="button" class="primary" data-accept="' + v.id + '">Keep on longlist</button><button type="button" data-dismiss="' + v.id + '">Remove</button></span></div>' : '';
  return suggestion + '<div class="combined-detail-heading">' + i15(I.assess) + '<h3>Qualification assessment</h3></div><div class="evidence-cols"><div class="evidence-grid">' + quals + '</div><div>' + statusSel + '<h4 style="margin-top:0">Comments</h4>' + comments + '<div class="inline-add"><input placeholder="Add a dated comment" data-comment-input="' + v.id + '"><button type="button" data-comment="' + v.id + '">Add</button></div>' + checklist + '</div></div>';
}
function contactsPanel(p, v) {
  const contacts = v.contacts.map(c => '<div class="contact-line"><span>' + E(c.name) + '<small>' + E(c.title) + ' · ' + E(c.dept) + '</small></span><span>' + E(c.email) + '</span></div>').join('');
  const reqs = p.requests.filter(r => r.vendorId === v.id).map(r => { const resp = respFor(p, r.id); return '<tr><td><button class="link" data-open-req="' + r.id + '">' + E(p.sets[r.set].title) + '</button> ' + tag(p.sets[r.set].label) + '</td><td>' + r.to.map(cid => E(C(p, cid).name)).join(', ') + '<small class="row-sub">Sent ' + day(r.sent) + '</small></td><td>' + tag(r.status, reqCls[r.status]) + '</td><td>' + (resp ? resp.versions.length ? '<button class="link" data-goto-resp="' + resp.id + ':answers">Version ' + last(resp).v + ' · ' + day(last(resp).date) + '</button>' : tag('Draft in progress', 'info') : '—') + '</td></tr>'; });
  return '<div class="combined-detail-heading">' + i15(I.vendors) + '<h3>' + E(v.name) + '</h3></div><p class="muted" style="margin:4px 0 0;font-size:14px">' + E(v.hq) + '</p><div class="evidence-cols"><div><h4>Contacts</h4>' + contacts + '<div class="inline-add"><button type="button" data-add-contact="' + v.id + '">＋ Add contact</button></div></div><div><h4>Requests and responses</h4>' + (reqs.length ? '<div class="panel" style="margin:0">' + table(['Request', 'Sent to', 'Status', 'Response'], reqs) + '</div>' : '<p class="muted" style="font-size:14px">No requests sent yet.</p><button type="button" data-send-vendor="' + v.id + '">Send a request</button>') + '</div></div>';
}

/* ---------- Requests ---------- */
function respCell(p, r) {
  const resp = respFor(p, r.id);
  if (!resp) return r.status === 'Declined' ? '<small>' + E(r.note || 'Declined') + '</small>' : '—';
  const q = resp.clarifications.filter(c => !c.a).length;
  if (!resp.versions.length) return '<button class="link" data-goto-resp="' + resp.id + ':qa">Draft in progress</button>' + (q ? '<small class="row-sub">' + plural(q, 'question') + ' to answer</small>' : '');
  const [st] = responseStatus(resp);
  return '<button class="link" data-goto-resp="' + resp.id + ':answers">' + E(st) + ' · v' + last(resp).v + '</button><small class="row-sub">' + day(last(resp).date) + ' · ' + E(last(resp).by) + (q ? ' · ' + plural(q, 'question') + ' to answer' : '') + '</small>';
}
function renderRequests(p) {
  if (S.editing) return renderEditor(p);
  if (S.setId) return renderSet(p, S.setId);
  const head = title('Requests', '<button class="primary" data-new-request>＋ New request</button>');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>Prepare your first request</h2><p>Start from the scope, a template, an earlier request or an assistant draft. Each vendor you send it to gets its own request and can submit one response.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  const f = S.rf;
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 170px;">Vendor<select data-rf="vendor"><option value="">All</option>' + p.vendors.filter(v => p.requests.some(r => r.vendorId === v.id)).map(v => '<option value="' + v.id + '"' + (f.vendor === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>').join('') + '</select></label><label style="--control-width: 150px;">Status<select data-rf="status"><option value="">All</option>' + ['Sent', 'Viewed', 'Responded', 'Declined'].map(s => '<option' + (f.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></div></div>';
  const groups = Object.entries(p.sets).reverse().map(([k, s]) => {
    const rs = p.requests.filter(r => r.set === k && (!f.vendor || r.vendorId === f.vendor) && (!f.status || r.status === f.status));
    if (!rs.length) return '';
    const all = p.requests.filter(r => r.set === k), n = all.filter(r => r.status === 'Responded').length;
    const rows = rs.map(r => { const v = V(p, r.vendorId); return '<tr><td><strong class="item-name">' + E(v.name) + '</strong><small class="row-sub">' + tag(v.stage, stageCls[v.stage]) + '</small></td><td>' + r.to.map(cid => { const c = C(p, cid); return E(c.name) + '<small class="row-sub">' + E(c.email) + '</small>'; }).join('') + '</td><td>' + day(r.sent) + '</td><td>' + tag(r.status, reqCls[r.status]) + (r.viewed && r.status === 'Viewed' ? '<small class="row-sub">' + day(r.viewed) + '</small>' : '') + '</td><td>' + respCell(p, r) + '</td><td><button class="edit-action" data-open-req="' + r.id + '" aria-label="Open request to ' + E(v.name) + '">' + icon(I.expand) + '</button></td></tr>'; });
    return '<section class="panel"><div class="program-head"><h2 style="padding:16px 20px"><button class="link" style="font-size:16px" data-open-set="' + k + '">' + E(s.title) + '</button> ' + tag(s.label) + '</h2><span><small>Due ' + day(s.deadline) + '</small><span class="req-stats"><b>' + all.length + '</b> vendors · <b>' + n + '</b> responded</span><button type="button" data-send-set="' + k + '">＋ Send to more vendors</button></span></div>' + table(['Vendor', 'Sent to', 'Sent', 'Status', 'Response', ''], rows, 'recipient-table') + '</section>';
  }).join('');
  return head + filters + (groups || '<p class="pad">No requests match these filters.</p>');
}
function renderSet(p, k) {
  const s = p.sets[k], rs = p.requests.filter(r => r.set === k);
  const resps = rs.map(r => respFor(p, r.id)).filter(Boolean);
  const cards = [[rs.length, 'Vendors sent this request', plural(rs.reduce((a, r) => a + r.to.length, 0), 'contact')], [resps.filter(r => r.versions.length).length, 'Responses submitted', resps.filter(r => r.versions.length > 1).length + ' revised'], [resps.reduce((a, r) => a + r.clarifications.filter(c => !c.a).length, 0), 'Vendor questions to answer', resps.reduce((a, r) => a + r.clarifications.length, 0) + ' asked in total']];
  const secs = [...new Set(s.questions.map(q => q.section))]; let n = 0;
  const content = secs.map(sec => '<div class="plan-group">' + E(sec) + '</div>' + s.questions.filter(q => q.section === sec).map(q => '<div class="entry"><div class="line"><span><span class="muted">' + (++n) + '.</span> ' + E(q.text) + '</span><span>' + tag(q.type) + (q.weight ? ' <small>' + q.weight + '%</small>' : '') + '</span></div></div>').join('')).join('');
  const rows = rs.map(r => '<tr><td><strong class="item-name">' + E(V(p, r.vendorId).name) + '</strong></td><td>' + day(r.sent) + '</td><td>' + tag(r.status, reqCls[r.status]) + '</td><td>' + respCell(p, r) + '</td><td><button class="edit-action" data-open-req="' + r.id + '" aria-label="Open">' + icon(I.expand) + '</button></td></tr>');
  const hist = [...rs.map(r => [r.sent, 'Sent to ' + V(p, r.vendorId).name]), ...resps.flatMap(x => x.versions.map(v => [v.date, vendorOf(p, x).name + ' submitted version ' + v.v])), ...resps.filter(x => x.revision).map(x => [x.revision.date, 'Revision requested from ' + vendorOf(p, x).name])].sort((a, b) => b[0].localeCompare(a[0]));
  return '<div class="title"><div><button class="link crumb" data-back-requests>Requests</button><h1>' + E(s.title) + ' ' + tag(s.label) + '</h1><small class="title-sub">Due ' + dayY(s.deadline) + ' · created ' + day(s.created) + (s.template ? ' from the ' + E(s.template) + ' template' : '') + '</small></div><div class="title-actions"><button data-edit-set="' + k + '">Edit request</button><button data-preview-supplier>Preview vendor page</button><button class="primary" data-send-set="' + k + '">＋ Send to more vendors</button></div></div>' +
    '<div class="strip">' + cards.map(([v, t, sub], i) => '<div class="card" style="--c:' + ['#3354ac', '#14644e', '#cd6835'][i] + '"><small>' + t + '</small><strong>' + v + '</strong><small>' + sub + '</small></div>').join('') + '</div>' +
    '<div class="split"><div>' + panel('Sent to', table(['Vendor', 'Sent', 'Status', 'Response', ''], rows, 'recipient-table')) + panel('Questions and deliverables', content + '<div class="subhead"><small>Each vendor receives its own copy, so later edits never change what earlier recipients saw.' + (s.attachments ? ' · ' + plural(s.attachments.length, 'attachment') : '') + '</small></div>') + '</div><div>' +
    panel('What vendors see', '<div class="pad" style="padding-top:0"><div class="share-list">' + ['Scope summary', 'Deliverables', 'Geography', 'Timeline', 'Qualifications'].map(x => '<label>' + tag('Shared', 'good') + E(x) + '</label>').join('') + ['Budget and assumptions', 'Rankings, assessments and notes', 'Other vendors and their responses'].map(x => '<label class="locked">' + tag('Private', 'lock') + E(x) + '</label>').join('') + '</div></div>') +
    panel('History', hist.map(([d, t]) => '<div class="entry"><strong style="font-weight:500">' + E(t) + '</strong><small style="display:block">' + dayY(d) + '</small></div>').join('')) + '</div></div>';
}
function renderEditor(p) {
  const isNew = S.editing === 'new';
  if (!S.draft) S.draft = isNew ? {key: 'new', title: 'Final pricing for finalists', label: 'Quote', deadline: '2026-12-19', instructions: 'Confirm your final price for each service against the revised scope.', template: 'Copy of Full proposal and budget', questions: [{id: 'n1', section: 'Budget', text: 'Pricing — total and breakdown for each service', type: 'Pricing', weight: 100}], shared: {scope: true, deliverables: true, geography: true, timeline: true, qualifications: false}, attachments: []} : {key: S.editing, ...structuredClone(p.sets[S.editing])};
  const d = S.draft, b = p.scope;
  const types = ['Text', 'Text + files', 'Yes / No', 'Choice', 'Number', 'Date', 'File', 'Pricing'];
  const qrows = d.questions.map((q, i) => '<tr><td style="width:150px"><input value="' + E(q.section) + '" data-q="' + i + '" data-k="section" aria-label="Section"></td><td><input value="' + E(q.text) + '" data-q="' + i + '" data-k="text" aria-label="Question"></td><td style="width:150px"><select data-q="' + i + '" data-k="type">' + types.map(t => '<option' + (t === q.type ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></td><td class="narrow"><input type="number" value="' + (q.weight ?? '') + '" data-q="' + i + '" data-k="weight" aria-label="Weight %"></td><td style="width:120px"><div class="move"><button type="button" data-qmove="' + i + ':-1" aria-label="Move up">↑</button><button type="button" data-qmove="' + i + ':1" aria-label="Move down">↓</button><button type="button" data-qdel="' + i + '" aria-label="Remove" style="color:#97382f">✕</button></div></td></tr>');
  const share = [['scope', 'Scope summary'], ['deliverables', 'Deliverables'], ['geography', 'Geography'], ['timeline', 'Timeline'], ['qualifications', 'Qualifications (Required and Preferred)']];
  const sentTo = isNew ? 0 : p.requests.filter(r => r.set === S.editing).length;
  return '<div class="title"><div><button class="link crumb" data-cancel-edit>' + (isNew ? 'Requests' : E(d.title)) + '</button><h1>' + (isNew ? 'New request' : 'Edit request') + '</h1></div></div>' +
    (sentTo ? '<div class="banner info"><span>Already sent to ' + plural(sentTo, 'vendor') + '. Saving updates the copy for vendors you send it to next; you choose whether vendors who already received it get the update.</span></div>' : '') +
    panel('Details', '<div class="pad" style="padding-top:0"><div class="grid"><label class="field">Request name<input data-d="title" value="' + E(d.title) + '"></label><label class="field">Label (optional)<select data-d="label">' + ['', 'RFI', 'RFP', 'Quote'].map(l => '<option' + (l === d.label ? ' selected' : '') + ' value="' + l + '">' + (l || 'None') + '</option>').join('') + '</select></label><label class="field">Response deadline<input type="date" data-d="deadline" value="' + E(d.deadline) + '"></label><label class="field">Template<select data-d="template">' + [...new Set(['Copy of Full proposal and budget', d.template, ...D.templates.map(t => t.name), 'None'].filter(Boolean))].map(t => '<option' + (t === d.template ? ' selected' : '') + '>' + E(t) + '</option>').join('') + '</select></label></div><label class="field">Instructions to vendors<textarea data-d="instructions">' + E(d.instructions || '') + '</textarea></label></div>') +
    '<div class="split"><div>' + panel('Questions and deliverables', table(['Section', 'Question', 'Answer type', 'Weight %', ''], qrows, 'editor-table') + '<div class="subhead example-actions"><button type="button" data-qadd>＋ Add question</button><button type="button" data-save-template>Save as template</button></div>') +
    panel('Pricing', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px;font-size:14px">Each pricing question asks for a total and a breakdown. Choose how the scope’s services are quoted.</p><div class="radio-cards"><label><input type="radio" name="pm" data-pricing="separate"' + (b.pricingMode === 'separate' ? ' checked' : '') + '><span><strong>A total for each service</strong>' + b.services.map(s => E(s.name)).join(' · ') + ' — each with its own total and breakdown</span></label><label><input type="radio" name="pm" data-pricing="bundle"' + (b.pricingMode === 'bundle' ? ' checked' : '') + '><span><strong>One bundled total</strong>All services priced together, with one breakdown</span></label></div></div>') + '</div><div>' +
    panel('Shared from the scope', '<div class="pad" style="padding-top:0"><p style="margin:0 0 6px;font-size:14px">Review exactly what vendors will see.</p><div class="share-list">' + share.map(([k, t]) => '<label><input type="checkbox" data-share="' + k + '"' + (d.shared?.[k] ? ' checked' : '') + '>' + E(t) + '</label>').join('') + ['Budget and assumptions', 'Rankings, assessments and notes'].map(t => '<label class="locked">' + icon(I.lock) + E(t) + '<small>' + tag('Always private', 'lock') + '</small></label>').join('') + '</div></div>') +
    panel('Attachments', '<div class="pad" style="padding-top:0">' + (d.attachments || []).map(a => '<div class="contact-line"><span>' + E(a) + '</span><span><button type="button" class="link">Remove</button></span></div>').join('') + '<label class="field">Add files<input type="file" multiple></label></div>') + '</div></div>' +
    '<div class="save" style="position:sticky;bottom:0"><button type="button" class="cancel" data-cancel-edit>Cancel</button><button type="button" data-save-draft>Save draft</button><button type="button" data-preview-supplier>Preview vendor page</button><button type="button" class="primary" data-review-send>Choose vendors and send</button></div>';
}

/* ---------- Responses ---------- */
function respTabs(p) {
  const n = p.responses.filter(r => reqOf(p, r).set === S.rset).length;
  const tools = S.rtab === 'Custom views' ? '<button type="button" data-handoff-kind="view">' + i15(I.spark) + ' Create with assistant</button>' : '<button type="button" data-followup>' + i15(I.question) + ' Ask follow-up</button><button type="button" data-revision>' + i15(I.revise) + ' Request revision</button><button type="button" data-handoff-kind="compare">' + i15(I.spark) + ' Summarize differences</button>';
  return '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Project tables">' + [['List', n], ['Table', null], ['Custom views', p.views.length]].map(([t, c]) => '<button type="button" data-rtab="' + t + '"' + (S.rtab === t ? ' aria-current="page"' : '') + '>' + t + (c == null ? '' : ' <span>' + c + '</span>') + '</button>').join('') + '</nav><div class="workspace-table-tools">' + tools + '</div></div>';
}
function renderResponses(p) {
  if (!p.responses.length) return title('Responses') + '<section class="panel empty-panel"><div><h2>No responses yet</h2><p>Each request you send can receive one response. Vendors’ answers, clarifying questions and your follow-ups appear here.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  if (!S.rset || !p.sets[S.rset]) S.rset = latestSet(p);
  const head = title('Responses', p.award ? '' : '<button class="primary" data-award>Record award</button>');
  if (S.rtab === 'Custom views') return head + intel(respTabs(p) + renderViews(p));
  const resps = p.responses.filter(r => reqOf(p, r).set === S.rset);
  const toolbar = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 240px;">Request<select data-rset>' + Object.entries(p.sets).map(([k, s]) => '<option value="' + k + '"' + (k === S.rset ? ' selected' : '') + '>' + E(s.title) + (s.label ? ' (' + s.label + ')' : '') + '</option>').join('') + '</select></label><label style="--control-width: 180px;">Show<select data-show><option value="all"' + (S.show === 'all' ? ' selected' : '') + '>All</option><option value="attention"' + (S.show === 'attention' ? ' selected' : '') + '>Needs attention</option><option value="changed"' + (S.show === 'changed' ? ' selected' : '') + '>Changed — re-review</option><option value="questions"' + (S.show === 'questions' ? ' selected' : '') + '>Open questions</option></select></label>' +
    (S.rtab === 'Table' ? '<label class="toggle" style="--control-width:150px;align-self:center"><input type="checkbox" data-weighted' + (S.weighted ? ' checked' : '') + '> Weighted scoring</label><label class="toggle" style="--control-width:130px;align-self:center"><input type="checkbox" data-blind' + (S.blind ? ' checked' : '') + '> Blind review</label>' : '') + '</div>' +
    (S.rtab === 'Table' ? '<div class="filter-extra" style="margin-top:12px"><span class="toggle" style="flex:none">Vendors</span>' + resps.filter(r => r.versions.length).map(r => '<label class="toggle" style="flex:none"><input type="checkbox" data-hide="' + r.id + '"' + (S.hidden.has(r.id) ? '' : ' checked') + '> ' + E(vName(p, r, true)) + '</label>').join('') + p.requests.filter(q => q.set === S.rset && !(respFor(p, q.id)?.versions.length)).map(q => '<span class="tag" style="flex:none">' + E(S.blind ? 'Vendor' : V(p, q.vendorId).name) + ' · ' + (respFor(p, q.id) ? 'draft in progress' : q.status.toLowerCase()) + '</span>').join('') + '</div>' : '') + '</div>';
  return head + (p.award ? awardPanel(p) : '') + intel(respTabs(p) + toolbar + (S.rtab === 'List' ? responseList(p, resps) : compareTable(p, resps.filter(r => r.versions.length && !S.hidden.has(r.id)))));
}
function needsAttention(p, r) {
  if (!r.versions.length) return r.clarifications.some(c => !c.a);
  const v = pickV(r), ev = evalFor(r, v.v);
  return !ev.overall || v.changed?.length || r.clarifications.some(c => !c.a) || r.followups.some(f => !f.a) || Object.values(ev.answers).some(([m]) => m === 'Needs clarification' || m === 'Unacceptable');
}
function responseList(p, resps) {
  const shown = resps.filter(r => S.show === 'all' || (S.show === 'attention' && needsAttention(p, r)) || (S.show === 'changed' && r.versions.length && pickV(r).changed?.length) || (S.show === 'questions' && (r.clarifications.some(c => !c.a) || r.followups.some(f => !f.a))));
  const cols = 'grid-template-columns: minmax(180px, 1.4fr) 140px minmax(150px, 1.1fr) 140px minmax(140px, 1fr) 262px;';
  const rows = shown.map(r => {
    const [st, cls] = responseStatus(r), v = r.versions.length ? pickV(r) : null, ov = v && evalFor(r, v.v).overall;
    const oc = r.clarifications.filter(c => !c.a).length, of = r.followups.filter(f => !f.a).length, total = r.clarifications.length + r.followups.length;
    const vend = vendorOf(p, r);
    return '<article class="SiteAgentWorkspace_resultRow combined-entity-row" style="' + cols + '"><div class="SiteAgentWorkspace_identity"><span>' + E(vend.name) + '</span><small class="row-sub">' + tag(vend.stage, stageCls[vend.stage]) + '</small></div><span>' + tag(st, cls) + (r.revision && !/Submitted/.test(r.revision.status) ? '<small class="row-sub">Asked ' + day(r.revision.date) + '</small>' : '') + '</span><span>' + (v ? 'Version ' + v.v + ' of ' + r.versions.length + '<small class="row-sub">' + day(v.date) + ' · ' + E(v.by) + '</small>' + (v.changed ? '<small class="row-sub"><span class="sig risk">' + plural(v.changed.length, 'changed answer') + '</span></small>' : '') : '<small class="row-sub">Not submitted</small>') + '</span><span>' + (v ? '<select class="mark ' + markClass(ov?.[0]) + '" data-omark="' + r.id + '|' + v.v + '" aria-label="Overall assessment"><option value="">Not assessed</option>' + ['Strong', 'Viable', 'Weak'].map(x => '<option' + (x === ov?.[0] ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' : '—') + '</span><span>' + (total ? (oc ? tag(plural(oc, 'question') + ' to answer', 'warn') + ' ' : '') + (of ? tag(of + ' follow-up' + (of > 1 ? 's' : '') + ' open', 'info') : '') + (!oc && !of ? '<small>' + plural(total, 'question') + ', all answered</small>' : '') : '<small>None</small>') + '</span><div class="combined-row-actions">' + (r.versions.length ? detailBtn(r.id, 'answers', 'insightsButton', I.answers, 'Answers') : '<span></span>') + detailBtn(r.id, 'qa', 'historyButton', I.question, 'Questions') + '</div></article>' +
      (S.expanded[r.id] ? '<div class="SiteAgentWorkspace_evidencePanel combined-entity-details">' + (S.expanded[r.id] === 'answers' && r.versions.length ? answersPanel(p, r) : qaPanel(p, r)) + '</div>' : '');
  });
  return '<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport" tabindex="0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width: 1040px; --combined-table-width: 1040px;"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '"><span>Vendor</span><span>Status</span><span>Version</span><span>Assessment</span><span>Questions</span><span>Explore</span></div><div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">No responses match.</p>') + '</div></div></div>';
}
function answerBody(p, r, q, v) {
  const ans = v.answers[q.id];
  if (q.type === 'Pricing') return Object.entries(ans || {}).map(([sid, [n, bd]]) => { const s = p.scope.services.find(x => x.id === sid); return '<div style="margin-bottom:8px"><small>' + E(s ? s.name : 'All services') + '</small><div class="money">' + money(n) + '</div><details><summary style="font-size:12px">Breakdown</summary><small>' + E(bd) + '</small></details></div>'; }).join('') || '<span class="notasked">No answer</span>';
  return ans ? '<p class="answer">' + E(ans) + '</p>' : '<span class="notasked">No answer</span>';
}
function threadsFor(r, qid) {
  return r.clarifications.filter(c => c.question === qid).map(c => '<div class="thread vendor-q"><small>Vendor asked · ' + day(c.date) + '</small><p>' + E(c.q) + '</p>' + (c.a ? '<div class="reply"><p>' + E(c.a) + '</p><small>' + E(c.aBy) + ' · ' + day(c.aDate) + '</small></div>' : '<p><span class="tag warn">Awaiting your answer</span></p>') + '</div>').join('') +
    r.followups.filter(f => f.question === qid && !f.group).map(f => '<div class="thread"><small>Your follow-up · ' + day(f.date) + '</small><p>' + E(f.q) + '</p>' + (f.a ? '<div class="reply"><p>' + E(f.a) + '</p><small>' + E(f.aBy) + ' · ' + day(f.aDate) + '</small></div>' : '<p class="muted">Awaiting reply</p>') + '</div>').join('');
}
function answerTools(r, v, q) {
  const [m, note] = evalFor(r, v.v).answers[q.id] || ['', ''];
  return '<div class="cell-tools"><select class="mark ' + markClass(m) + '" data-amark="' + r.id + '|' + v.v + '|' + q.id + '" aria-label="Answer assessment"><option value="">Not assessed</option>' + ['Acceptable', 'Needs clarification', 'Unacceptable'].map(x => '<option' + (x === m ? ' selected' : '') + '>' + x + '</option>').join('') + '</select><button type="button" class="icon-btn" title="Private note" aria-label="Private note" data-note-toggle="' + r.id + q.id + '">' + icon(I.note) + '</button><button type="button" class="icon-btn" title="Ask follow-up" aria-label="Ask follow-up" data-followup="' + r.id + '|' + q.id + '">' + icon(I.question) + '</button></div>' +
    (note || S.expanded['note' + r.id + q.id] ? '<input class="note-input" placeholder="Private note" value="' + E(note) + '" data-anote="' + r.id + '|' + v.v + '|' + q.id + '">' : '');
}
function answersPanel(p, r) {
  const s = setOf(p, r), v = pickV(r);
  const vsel = '<select class="stage-select" data-version="' + r.id + '" aria-label="Version">' + r.versions.map(x => '<option value="' + x.v + '"' + (x.v === v.v ? ' selected' : '') + '>Version ' + x.v + ' · ' + day(x.date) + ' · ' + E(x.by) + (x === last(r) ? ' (latest)' : '') + '</option>').join('') + '</select>';
  const rows = s.questions.map(q => '<div class="answer-row' + (v.changed?.includes(q.id) ? ' changed' : '') + '"><div><small class="muted">' + E(q.section) + '</small><div class="qtext">' + E(q.text) + '</div>' + (v.changed?.includes(q.id) ? '<span class="sig risk" style="display:inline-block;margin-top:6px">Changed in v' + v.v + ' · re-review</span>' : '') + '</div><div>' + answerBody(p, r, q, v) + answerTools(r, v, q) + threadsFor(r, q.id) + '</div></div>').join('');
  const ov = evalFor(r, v.v).overall;
  return '<div class="combined-detail-heading">' + i15(I.answers) + '<h3>' + E(s.title) + '</h3></div><div class="line" style="margin:10px 0 6px">' + vsel + '<small>' + (ov ? 'Overall: ' + E(ov[0]) + (ov[1] ? ' — ' + E(ov[1]) : '') + ' · ' + day(ov[2]) : 'Overall assessment not recorded for this version') + '</small></div>' + (r.revision ? '<div class="banner ' + (/Submitted/.test(r.revision.status) ? 'info' : 'warn') + '"><span>Revision requested ' + day(r.revision.date) + ': ' + E(r.revision.message) + '</span>' + tag(r.revision.status, /Submitted/.test(r.revision.status) ? 'good' : 'warn') + '</div>' : '') + rows;
}
function qaPanel(p, r) {
  const qText = id => setOf(p, r).questions.find(x => x.id === id)?.text;
  const clar = r.clarifications.map(c => '<div class="thread vendor-q"><small>' + E(c.by) + ' · ' + day(c.date) + (qText(c.question) ? ' · on “' + E(qText(c.question)) + '”' : '') + '</small><p>' + E(c.q) + '</p>' + (c.a ? '<div class="reply"><p>' + E(c.a) + '</p><small>' + E(c.aBy) + ' · ' + day(c.aDate) + (c.shared ? ' · shared with all vendors on this request' : '') + '</small></div>' : '<textarea class="note-input" rows="2" placeholder="Your answer" data-answer-input="' + r.id + '|' + c.id + '"></textarea><label class="toggle" style="margin:6px 0"><input type="checkbox" data-answer-share="' + r.id + '|' + c.id + '"> Also share this question and answer with every vendor on this request (vendor name hidden)</label><div><button type="button" class="primary" data-answer="' + r.id + '|' + c.id + '">Send answer</button></div>') + '</div>').join('') || '<p class="muted" style="font-size:14px">The vendor has not asked any questions.</p>';
  const fol = r.followups.map(f => '<div class="thread' + (f.group ? ' shared' : '') + '"><small>' + (f.group ? 'Sent to several vendors' : 'Sent to this vendor') + ' · ' + day(f.date) + (qText(f.question) ? ' · on “' + E(qText(f.question)) + '”' : '') + '</small><p>' + E(f.q) + '</p>' + (f.a ? '<div class="reply"><p>' + E(f.a) + '</p><small>' + E(f.aBy) + ' · ' + day(f.aDate) + '</small></div>' : '<p><span class="tag info">Awaiting reply</span> <button type="button" class="link" data-remind-resp="' + r.id + '">Send reminder</button></p>') + '</div>').join('') || '<p class="muted" style="font-size:14px">No follow-up questions yet.</p>';
  return '<div class="combined-detail-heading">' + i15(I.question) + '<h3>Questions on this response</h3></div><div class="evidence-cols even"><div><h4>Clarifying questions from ' + E(vendorOf(p, r).name) + '</h4>' + clar + '</div><div><h4>Your follow-up questions</h4>' + fol + (r.versions.length ? '<button type="button" style="margin-top:10px" data-followup="' + r.id + '|">＋ Ask follow-up</button>' : '<p class="muted" style="font-size:13px">Follow-ups open once the vendor submits.</p>') + '</div></div>';
}
function weightedScore(s, ev) {
  if (!ev.scores) return null;
  let tw = 0, ts = 0;
  for (const sec of new Set(s.questions.map(q => q.section))) { const w = s.questions.filter(q => q.section === sec).reduce((a, q) => a + (q.weight || 0), 0); if (ev.scores[sec] != null) { tw += w; ts += w * ev.scores[sec]; } }
  return tw ? ts / tw : null;
}
function priceTotal(p, s, v) {
  const pq = s.questions.find(q => q.type === 'Pricing'); if (!pq || !v.answers[pq.id]) return null;
  const lines = Object.entries(v.answers[pq.id]);
  return {total: lines.reduce((a, [, [n]]) => a + (n || 0), 0), missing: lines.filter(([, [n]]) => n == null).map(([sid]) => p.scope.services.find(x => x.id === sid)?.name || 'a service')};
}
function compareTable(p, resps) {
  if (!resps.length) return '<p class="pad">No submitted responses to compare yet.</p>';
  const s = setOf(p, resps[0]), vs = Object.fromEntries(resps.map(r => [r.id, pickV(r)]));
  const headRow = '<tr><th>Question</th>' + resps.map(r => '<th class="vhead"><strong>' + E(vName(p, r, true)) + '</strong><select data-version="' + r.id + '" aria-label="Version">' + r.versions.map(x => '<option value="' + x.v + '"' + (x.v === vs[r.id].v ? ' selected' : '') + '>v' + x.v + ' · ' + day(x.date) + ' · ' + E(S.blind ? 'Vendor contact' : x.by) + (x === last(r) ? ' (latest)' : '') + '</option>').join('') + '</select></th>').join('') + '</tr>';
  const totals = resps.map(r => priceTotal(p, s, vs[r.id]));
  const minT = Math.min(...totals.filter(t => t && !t.missing.length).map(t => t.total));
  const respRows = ['<tr class="resp"><td>Overall assessment</td>' + resps.map(r => { const ov = evalFor(r, vs[r.id].v).overall; return '<td><select class="mark ' + markClass(ov?.[0]) + '" data-omark="' + r.id + '|' + vs[r.id].v + '" aria-label="Overall assessment"><option value="">Not assessed</option>' + ['Strong', 'Viable', 'Weak'].map(x => '<option' + (x === ov?.[0] ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' + (ov?.[1] ? '<p class="answer" style="margin-top:6px;font-size:13px">' + E(ov[1]) + '</p><small>' + day(ov[2]) + ' · Alex Example</small>' : '') + '</td>'; }).join('') + '</tr>'];
  if (S.weighted) respRows.push('<tr class="resp"><td>Weighted score</td>' + resps.map(r => { const sc = weightedScore(s, evalFor(r, vs[r.id].v)); return '<td>' + (sc == null ? '<small class="muted">Score each section below</small>' : '<div class="score"><strong>' + sc.toFixed(1) + '</strong><span class="bar"><i style="width:' + (sc / 5 * 100) + '%"></i></span><small>/ 5</small></div>') + '</td>'; }).join('') + '</tr>');
  if (totals.some(Boolean)) respRows.push('<tr class="resp"><td>Total price<small class="row-sub" style="font-weight:400">Sum of service totals in the selected versions</small></td>' + totals.map(t => { if (!t) return '<td>—</td>'; const low = !t.missing.length && t.total === minT; return '<td><span class="money ' + (low ? 'lowest' : '') + '">' + money(t.total) + '</span>' + (low ? ' ' + tag('Lowest complete', 'good') : '') + (t.missing.length ? '<br>' + tag('Excludes ' + t.missing.join(', '), 'warn') : '') + '</td>'; }).join('') + '</tr>');
  const openQ = (r, qid) => r.clarifications.some(c => c.question === qid && !c.a) || r.followups.some(f => f.question === qid && !f.a);
  const show = q => S.show === 'all' || (S.show === 'changed' && resps.some(r => vs[r.id].changed?.includes(q.id))) || (S.show === 'questions' && resps.some(r => openQ(r, q.id))) || (S.show === 'attention' && resps.some(r => { const m = evalFor(r, vs[r.id].v).answers[q.id]?.[0]; return m === 'Needs clarification' || m === 'Unacceptable' || vs[r.id].changed?.includes(q.id) || openQ(r, q.id); }));
  const body = [...new Set(s.questions.map(q => q.section))].map(sec => {
    const qs = s.questions.filter(q => q.section === sec && show(q)); if (!qs.length) return '';
    const w = s.questions.filter(q => q.section === sec).reduce((a, q) => a + (q.weight || 0), 0);
    const group = '<tr class="group"><td>' + E(sec) + (w ? ' <small style="font-weight:400">· weight ' + w + '%</small>' : '') + '</td>' + resps.map(r => { const ev = evalFor(r, vs[r.id].v); return '<td>' + (S.weighted ? '<label class="toggle" style="font-weight:500">Score <select data-score="' + r.id + '|' + vs[r.id].v + '|' + E(sec) + '" style="border:1px solid #c9d3dd;border-radius:5px;padding:3px"><option value="">–</option>' + [1, 2, 3, 4, 5].map(n => '<option' + (ev.scores?.[sec] === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' : '') + '</td>'; }).join('') + '</tr>';
    return group + qs.map(q => {
      const row = '<tr><td><div class="qtext">' + E(q.text) + '</div><div class="qmeta">' + tag(q.type) + '<button type="button" class="link" style="font-size:13px" data-followup="|' + q.id + '">Ask several vendors</button></div></td>' + resps.map(r => { const v = vs[r.id], ch = v.changed?.includes(q.id); return '<td class="' + (ch ? 'changed' : '') + '">' + (ch ? '<span class="sig risk" style="display:inline-block;margin-bottom:6px">Changed in v' + v.v + ' · re-review</span>' : '') + answerBody(p, r, q, v) + answerTools(r, v, q) + threadsFor(r, q.id) + '</td>'; }).join('') + '</tr>';
      const groups = [...new Set(resps.flatMap(r => r.followups.filter(f => f.question === q.id && f.group).map(f => f.group)))];
      const shared = groups.map(g => { const f0 = resps.flatMap(r => r.followups).find(f => f.group === g); return '<tr><td><div class="thread shared" style="margin:0"><small>Follow-up to several vendors · ' + day(f0.date) + '</small><p>' + E(f0.q) + '</p></div></td>' + resps.map(r => { const f = r.followups.find(x => x.group === g); if (!f) return '<td><span class="notasked">Not asked</span></td>'; return '<td>' + (f.a ? '<div class="thread shared" style="margin:0"><p>' + E(f.a) + '</p><small>' + E(S.blind ? 'Vendor' : f.aBy) + ' · ' + day(f.aDate) + '</small></div>' : '<span class="tag info">Awaiting reply</span>') + '</td>'; }).join('') + '</tr>'; }).join('');
      return row + shared;
    }).join('');
  }).join('');
  return '<section class="panel" style="margin-top:0"><div class="scroll"><table class="cmp" style="--cols:' + resps.length + '"><thead>' + headRow + '</thead><tbody>' + respRows.join('') + body + '</tbody></table></div></section>';
}
function awardPanel(p) {
  const a = p.award, r = p.responses.find(x => x.id === a.responseId), done = a.onboarding.filter(x => x[1]).length;
  return '<section class="panel award"><div class="pad"><div class="line"><h2>' + icon(I.award) + ' Awarded to ' + E(V(p, a.vendorId).name) + '</h2>' + tag('Selected', 'good') + '</div><dl class="grid3"><div><dt>Response used</dt><dd>' + E(setOf(p, r).title) + ' · version ' + a.v + ' · ' + day(r.versions.find(v => v.v === a.v).date) + '</dd></div><div><dt>Approved by</dt><dd>' + E(a.approver) + ' · ' + dayY(a.date) + '</dd></div><div><dt>Notices</dt><dd>' + Object.entries(a.notices).map(([o, t]) => E(V(p, o).name) + ': ' + E(t)).join('<br>') + '</dd></div></dl><p style="margin-top:12px"><strong>Rationale.</strong> ' + E(a.rationale) + '</p></div><h2 style="border-top:1px solid #e1e6ec">Onboarding · ' + done + ' of ' + a.onboarding.length + ' done</h2><div class="pad checklist" style="padding-top:0">' + a.onboarding.map(([t, d, dt], i) => '<label><input type="checkbox" data-onboard="' + i + '"' + (d ? ' checked' : '') + '>' + E(t) + '<small>' + (dt ? day(dt) : '') + '</small></label>').join('') + '</div></section>';
}

/* ---------- Custom views ---------- */
function renderViews(p) {
  if (S.viewId) {
    const v = p.views.find(x => x.id === S.viewId);
    return '<div style="margin:0 0 12px"><button class="link crumb" data-view-back>All custom views</button><h2 style="font-size:20px;margin:0">' + E(v.title) + '</h2><small>' + E(v.kind) + ' · created by ' + E(v.by) + ' on ' + dayY(v.date) + ' · data as of ' + dayY(v.date) + '</small></div>' + panel('', '<div class="view-frame">' + viewBody(p, v) + '</div>');
  }
  const rows = p.views.map(v => '<tr><td><button class="link" data-open-view="' + v.id + '">' + E(v.title) + '</button><small class="row-sub">' + E(v.summary) + '</small></td><td>' + E(v.kind) + '</td><td><span class="assistant-actions" style="gap:6px">' + (A[v.by] || '') + E(v.by) + '</span></td><td>' + day(v.date) + '</td></tr>');
  return panel('Saved views', table(['View', 'Type', 'Creator', 'Created'], rows.length ? rows : ['<tr><td colspan="4">No saved views yet.</td></tr>'])) +
    panel('Create with an assistant', '<div class="pad" style="padding-top:0"><p style="margin:0 0 14px;font-size:14px">Ask for any view of this project’s responses — a CDA tracker, a bid-defence scorecard, a cost chart — and save it here. Views state their data date.</p>' + assistants('Create with', 'view') + '</div>');
}
function viewBody(p, v) {
  const rs = p.responses.filter(r => reqOf(p, r).set === 'rfp' && r.versions.length);
  if (v.id === 'v1') return '<p style="margin:0 0 12px;font-size:14px">Latest submitted totals for Full proposal and budget.</p>' + p.scope.services.map((s, si) => { const vals = rs.map(r => [vendorOf(p, r).name, last(r).answers.k6[s.id][0]]); const max = Math.max(...vals.map(x => x[1] || 0)); return '<h3 style="margin:16px 0 6px">' + E(s.name) + '</h3>' + vals.map(([n, x]) => '<div class="hbar"><span>' + E(n) + '</span><span class="track2"><i style="--c:' + ['#3354ac', '#8538a4'][si] + ';width:' + ((x || 0) / max * 100) + '%"></i></span><strong style="font-weight:500;text-align:right">' + money(x) + '</strong></div>').join(''); }).join('');
  if (v.id === 'v2') return table(['Vendor', 'CDA sent', 'CDA signed', 'Status'], p.vendors.map((x, i) => '<tr><td>' + E(x.name) + '</td><td>' + day('2026-10-1' + (i % 9)) + '</td><td>' + (i < 6 ? day('2026-10-2' + i) : '—') + '</td><td>' + (i < 6 ? tag('Signed', 'good') : tag('Pending', 'warn')) + '</td></tr>'));
  return table(['Criterion', 'Weight', 'Northbridge', 'Aster', 'Kestrel'], [['Team presentation', '25%'], ['Answers to sponsor questions', '25%'], ['Recruitment plan', '20%'], ['Risk mitigation', '15%'], ['Cultural fit', '15%']].map(([c, w]) => '<tr><td>' + c + '</td><td>' + w + '</td><td>–</td><td>–</td><td>–</td></tr>'));
}

/* ---------- Settings ---------- */
function renderSettings() {
  const tabs = ['Account', 'Notifications', 'Assistants', 'Team'];
  const pref = (t, s, on) => '<div class="mail-pref"><span><strong>' + t + '</strong><small>' + s + '</small></span><input type="checkbox" role="switch"' + (on ? ' checked' : '') + ' aria-label="' + t + '"></div>';
  const body = S.settingsTab === 'Notifications' ? panel('Email notifications', '<div class="pad gearform" style="max-width:none;padding-top:0">' + pref('Responses', 'A vendor submits or revises a response.', true) + pref('Clarifying questions', 'A vendor asks a question while drafting its response.', true) + pref('Follow-up replies', 'A vendor answers one of your follow-up questions.', true) + pref('Reminder approvals', 'Ask me before sending deadline reminders to vendors.', true) + pref('Weekly summary', 'One email per week with open requests and responses to review.', false) + '</div>')
    : S.settingsTab === 'Assistants' ? '<div class="assistant-settings-cards">' + ['ChatGPT', 'Claude'].map(n => panel(n, '<div class="pad"><p>Connect to use Outsourcing inside ' + n + '. With your permission, ' + n + ' can draft scopes, requests and follow-ups, research vendors with TrialAgents Intel and save custom views. You review anything sent to vendors.</p>' + assistantButton(n, 'Connect to') + '</div>')).join('') + '</div>'
    : panel(S.settingsTab, '<div class="pad">' + (S.settingsTab === 'Team' ? 'Invite colleagues as Editor or Read only. Reviewers see assessments and notes; vendors never do.' : 'Name, email and password are managed by your TrialAgents account.') + '</div>');
  return '<div class="title"><h1>Settings</h1></div><div class="settings-page pipeline-settings"><nav class="settings-tabs">' + tabs.map(t => '<button type="button" data-settings="' + t + '" class="' + (S.settingsTab === t ? 'active' : '') + '">' + t + '</button>').join('') + '</nav><div class="settings-sections">' + body + '</div></div>';
}

/* ---------- Vendor (supplier) page ---------- */
function renderSupplier() {
  const p = SUPPLIER_PROJECT, s = p.sets.rfp, resp = p.responses.find(r => r.id === 'rs7');
  if (S.sup.step === 'signin') return '<div class="supplier-content"><section class="panel signin"><div class="pad"><h2 style="font-size:20px">Respond to Full proposal and budget</h2><p>' + D.sponsor + ' invited Northbridge Clinical Research to respond by ' + dayY(s.deadline) + '. Create a TrialAgents Outsourcing account to open the request. Returning users sign in with the same link.</p></div><form class="pad" style="padding-top:0" data-sup-signin><label class="field">Work email<input type="email" value="dana.whitfield@northbridge.example" readonly></label><label class="field">Password<input type="password" value="example-password"></label><div class="grid"><label class="field">Full name<input value="Dana Whitfield"></label><label class="field">Title<input value="Director, Proposals"></label></div><label class="field">Organization<input value="Northbridge Clinical Research"></label><div class="save" style="position:static;box-shadow:none"><button type="button" class="link" data-sup-existing>I already have an account</button><button type="submit" class="primary">Create account and open request</button></div></form></section></div>';
  const lv = last(resp);
  const counts = {Questions: resp.clarifications.length + resp.followups.length, Versions: resp.versions.length};
  const bar = '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Project tables">' + ['Request', 'Your response', 'Questions', 'Versions'].map(t => '<button type="button" data-sup-tab="' + t + '"' + (S.sup.tab === t ? ' aria-current="page"' : '') + '>' + t + (counts[t] ? ' <span>' + counts[t] + '</span>' : '') + '</button>').join('') + '</nav><div class="workspace-table-tools"><button type="button">' + i15(I.download) + ' Download as PDF</button></div></div>';
  let body = '';
  if (S.sup.tab === 'Request') {
    const b = p.scope;
    body = panel('About the work', '<dl class="details"><dt>Scope</dt><dd>' + E(b.summary) + '</dd><dt>Deliverables</dt><dd>' + b.deliverables.map(E).join(' · ') + '</dd><dt>Geography</dt><dd>' + E(b.geography) + '</dd><dt>Timeline</dt><dd>' + E(b.timeline) + '</dd><dt>Vendor qualifications</dt><dd>' + b.qualifications.map(q => E(q.text) + ' (' + q.level.toLowerCase() + ')').join('<br>') + '</dd></dl>') + panel('Instructions and files', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px">' + E(s.instructions) + '</p>' + s.attachments.map(a => '<div class="contact-line"><span>' + E(a) + '</span><span><button class="link">Download</button></span></div>').join('') + '</div>');
  } else if (S.sup.tab === 'Your response') {
    const ans = lv.answers, ed = S.sup.copy, ro = ed ? '' : ' readonly';
    const field = q => {
      const a = ans[q.id];
      if (q.type === 'Pricing') return p.scope.services.map(sv => '<div class="price-block"><h3>' + E(sv.name) + '</h3><div class="grid"><label class="field">Total (EUR)<input inputmode="decimal" value="' + (a[sv.id][0] ?? '') + '"' + ro + '></label><label class="field">Attach budget file<input type="file"' + (ed ? '' : ' disabled') + '></label></div><label class="field">Cost breakdown<textarea' + ro + '>' + E(a[sv.id][1]) + '</textarea></label></div>').join('') + '<p class="muted" style="font-size:14px">Total across services: <strong>' + money(p.scope.services.reduce((t, sv) => t + (a[sv.id][0] || 0), 0)) + '</strong></p>';
      return '<label class="field">' + E(q.text) + (q.type === 'Date' ? '<input value="' + E(a) + '"' + ro + '>' : '<textarea' + ro + '>' + E(a) + '</textarea>') + '</label>' + (q.type === 'Text + files' ? '<label class="field">Files<input type="file" multiple' + (ed ? '' : ' disabled') + '></label>' : '');
    };
    body = (ed ? '<div class="banner info"><span>You are editing a copy of version ' + lv.v + '. Version ' + lv.v + ' stays on record until you submit version ' + (lv.v + 1) + '.</span><button type="button" data-sup-copy="0">Discard copy</button></div>' : '<div class="banner info"><span>Version ' + lv.v + ' submitted ' + dayY(lv.date) + ' by ' + E(lv.by) + '. ' + D.sponsor + ' sees this version.</span><button type="button" class="primary" data-sup-copy="1">Edit a copy</button></div>') +
      [...new Set(s.questions.map(q => q.section))].map(sec => panel(E(sec), '<div class="pad" style="padding-top:0">' + s.questions.filter(q => q.section === sec).map(field).join('') + '</div>')).join('');
  } else if (S.sup.tab === 'Questions') {
    body = panel('Ask ' + D.sponsor + ' a question', '<div class="pad" style="padding-top:0"><label class="field">About<select><option>General</option>' + s.questions.map(q => '<option>' + E(q.text) + '</option>').join('') + '</select></label><label class="field">Your question<textarea placeholder="Ask about the scope, questions or format"></textarea></label><button class="primary" data-sup-ask>Send question</button></div>') +
      panel('Your questions', '<div class="pad" style="padding-top:0">' + resp.clarifications.map(c => '<div class="thread vendor-q"><small>' + E(c.by) + ' · ' + day(c.date) + '</small><p>' + E(c.q) + '</p>' + (c.a ? '<div class="reply"><p>' + E(c.a) + '</p><small>' + D.sponsor + ' · ' + day(c.aDate) + '</small></div>' : '<p class="muted">Awaiting answer</p>') + '</div>').join('') + '</div>') +
      panel('Follow-up questions from ' + D.sponsor, '<div class="pad" style="padding-top:0">' + resp.followups.map(f => '<div class="thread"><small>' + D.sponsor + ' · ' + day(f.date) + '</small><p>' + E(f.q) + '</p>' + (f.a ? '<div class="reply"><p>' + E(f.a) + '</p><small>' + E(f.aBy) + ' · ' + day(f.aDate) + '</small></div>' : '<label class="field">Your answer<textarea></textarea></label><button class="primary">Send answer</button>') + '</div>').join('') + '</div>');
  } else {
    body = panel('Submitted versions', table(['Version', 'Submitted', 'By', 'Changed answers', ''], resp.versions.slice().reverse().map(v => '<tr><td>Version ' + v.v + (v === lv ? ' ' + tag('Current', 'good') : '') + '</td><td>' + dayY(v.date) + '</td><td>' + E(v.by) + '</td><td>' + (v.changed ? v.changed.length + ' (Budget)' : '—') + '</td><td><button class="link">View</button></td></tr>')) + '<div class="subhead"><small>Revision requested ' + day(resp.revision.date) + ': ' + E(resp.revision.message) + '</small></div>');
  }
  const dock = '<div class="workspace-access-dock"><div class="workspace-access workspace-access-docked"><p>' + (S.sup.copy ? 'Draft copy saved just now · Due ' + dayY(s.deadline) : 'Due ' + dayY(s.deadline) + ' · Version ' + lv.v + ' submitted') + '</p><button type="button" data-sup-submit' + (S.sup.copy ? '' : ' disabled') + '>' + (S.sup.copy ? 'Submit version ' + (lv.v + 1) : 'Submitted') + '</button></div></div>';
  return intel('<div class="supplier-content"><h2 class="combined-table-title">Full proposal and budget</h2><p class="supplier-meta">From ' + D.sponsor + ' · EX-101 Phase I study · Invited ' + dayY('2026-11-12') + ' · Responding as Northbridge Clinical Research</p>' + bar + '<div style="margin-top:16px">' + body + '</div>' + dock + '</div>');
}

/* ---------- Drawers ---------- */
function drawer(heading, body, actions) {
  const d = $('#drawer');
  d.innerHTML = '<div class="grip"></div><form id="editform"><div class="line"><h2>' + heading + '</h2><button type="button" data-close aria-label="Close">✕</button></div>' + body + '<div class="save"><button type="button" class="cancel" data-close>Cancel</button>' + actions + '</div></form>';
  if (!d.open) d.showModal();
}
const closeDrawer = () => $('#drawer').open && $('#drawer').close();
function handoff(name, kind) {
  const p = P();
  const prompts = {
    vendors: 'Using TrialAgents Intel, suggest CROs for “' + p.name + '”. Assess each against the project’s qualifications, cite the source for every assessment and mark gaps Unknown. Add them to Vendors on the longlist for my review.',
    scope: 'Review the scope for “' + p.name + '” and draft missing work, deliverables and qualifications. Save the changes as a draft for my review.',
    compare: 'Summarize the differences between the latest responses to “' + (p.sets[S.rset]?.title || 'the request') + '”, by section, and list answers that need clarification. Do not change assessments.',
    view: 'Create a custom view of the responses in “' + p.name + '” and save it to the project.',
    request: 'Draft a request for “' + p.name + '” from its scope. Save it as a draft for my review; do not send it.',
    followup: 'Draft follow-up questions for the answers marked Needs clarification in “' + p.name + '”. Do not send them.',
  };
  drawer('Continue in ' + (name || 'an assistant'), '<p style="font-size:14px">' + (name || 'The assistant') + ' opens with this request. Anything it drafts — vendors, scope, requests, follow-ups, views — comes back here for your review. Nothing is sent to vendors without your confirmation.</p><label class="field">Prepared request<textarea rows="6">' + E(prompts[kind] || 'Open TrialAgents Outsourcing for “' + p.name + '”.') + '</textarea></label>' + (name ? '' : assistants('Open in', kind)), '<button type="button" data-copy>Copy</button>' + (name ? '<button type="button" class="primary" data-close data-done="Prototype: ' + E(name) + ' would open here">Open ' + E(name) + '</button>' : ''));
}
function sendDrawer(setKey, preselect) {
  const p = P(), s = p.sets[setKey] || {title: S.draft?.title || 'New request', label: S.draft?.label, deadline: S.draft?.deadline};
  const has = new Set(p.requests.filter(r => r.set === setKey).map(r => r.vendorId));
  const pre = new Set(preselect || p.vendors.filter(v => ['Finalist', 'Shortlist'].includes(v.stage) && v.status === 'Active').map(v => v.id));
  const vendorRow = v => '<div class="send-vendor"><label class="toggle" style="font-size:14px;color:#172638"><input type="checkbox" data-send-v="' + v.id + '"' + (pre.has(v.id) ? ' checked' : '') + '> <strong>' + E(v.name) + '</strong> ' + tag(v.stage, stageCls[v.stage]) + (v.status !== 'Active' ? ' ' + tag(v.status, vstatusCls[v.status]) : '') + '</label>' + v.contacts.map((c, i) => '<label class="send-contact"><input type="checkbox" data-send-c="' + c.id + '" data-of="' + v.id + '"' + (i === 0 ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.title) + ' · ' + E(c.email) + '</small></label>').join('') + '</div>';
  const fresh = p.vendors.filter(v => !has.has(v.id)).sort((a, b) => a.rank - b.rank), done = p.vendors.filter(v => has.has(v.id));
  drawer('Send request', '<p style="font-size:14px;margin:0 0 6px"><strong>' + E(s.title) + '</strong> ' + (s.label ? tag(s.label) : '') + ' · due ' + dayY(s.deadline) + '</p><div class="privacy">' + icon(I.lock) + '<span>Each vendor gets its own request and can submit one response. Vendors see the request, its files and the scope sections you shared — never other vendors, budget, rankings or assessments.</span></div><h3 style="margin:16px 0 8px">Vendors and contacts</h3>' + (fresh.map(vendorRow).join('') || '<p>Every vendor already has this request.</p>') + (done.length ? '<details><summary>Already sent · ' + plural(done.length, 'vendor') + '</summary>' + done.map(v => '<p style="margin:6px 0;font-size:14px">' + E(v.name) + ' · ' + tag(p.requests.find(r => r.set === setKey && r.vendorId === v.id).status) + '</p>').join('') + '</details>' : '') + '<p class="muted" style="font-size:14px" data-send-summary></p><label class="field">Message (optional)<textarea>We would welcome your response for the EX-101 Phase I study.</textarea></label>', '<button type="button" data-copy-link>' + icon(I.link) + ' Copy share link</button><button type="button" class="primary" data-confirm-send="' + E(setKey) + '">Send</button>');
  updateSend();
}
function updateSend() {
  document.querySelectorAll('[data-send-v]').forEach(b => document.querySelectorAll('[data-of="' + b.dataset.sendV + '"]').forEach(c => { c.disabled = !b.checked; }));
  const vs = [...document.querySelectorAll('[data-send-v]:checked')].filter(b => document.querySelector('[data-of="' + b.dataset.sendV + '"]:checked'));
  const cs = [...document.querySelectorAll('[data-send-c]:checked:not(:disabled)')];
  const s = $('[data-send-summary]'); if (s) s.textContent = 'Creates ' + plural(vs.length, 'request') + ', one for each vendor, sent to ' + plural(cs.length, 'contact') + ' from TrialAgents Outsourcing.';
  const btn = $('[data-confirm-send]'); if (btn) { btn.textContent = 'Send ' + plural(vs.length, 'request'); btn.disabled = !vs.length; }
}
function requestDrawer(rid) {
  const p = P(), r = R(p, rid), v = V(p, r.vendorId), s = p.sets[r.set], resp = respFor(p, rid);
  const steps = [['Sent', r.sent], ['Viewed', r.viewed || (r.status === 'Responded' ? r.sent : '')], [resp ? (resp.versions.length ? 'Response submitted' : 'Response in progress') : r.status === 'Declined' ? 'Declined' : 'Response', resp?.versions[0]?.date || (resp ? 'x' : '')]];
  drawer(E(s.title) + ' · ' + E(v.name), '<p style="font-size:14px;margin:0 0 12px">' + tag(s.label) + ' ' + tag(r.status, reqCls[r.status]) + ' One request to one vendor; it can have one response.</p><div class="risk-summary"><strong>Progress</strong>' + steps.map(([t, d]) => '<p>' + (d || r.status === t ? '✓ ' : '○ ') + E(t) + (d && d !== 'x' ? ' · ' + day(d) : '') + '</p>').join('') + '</div><h3 style="margin:18px 0 8px">Sent to</h3>' + v.contacts.map(c => '<label class="send-contact" style="margin-left:0"><input type="checkbox"' + (r.to.includes(c.id) ? ' checked disabled' : '') + '> ' + E(c.name) + ' <small>' + E(c.title) + ' · ' + E(c.email) + '</small></label>').join('') + '<div class="grid"><label class="field">Deadline for this vendor<input type="date" value="' + s.deadline + '"></label><label class="field">Response<input value="' + E(resp ? resp.versions.length ? 'Version ' + last(resp).v + ' · ' + day(last(resp).date) : 'Draft in progress' : r.status === 'Declined' ? (r.note || 'Declined') : 'None yet') + '" readonly></label></div>' + (r.note ? '<p style="font-size:14px">Vendor’s note: ' + E(r.note) + '</p>' : ''),
    (resp ? '<button type="button" data-goto-resp="' + resp.id + ':' + (resp.versions.length ? 'answers' : 'qa') + '">Open response</button>' : '') + (['Sent', 'Viewed'].includes(r.status) ? '<button type="button" data-close data-done="Prototype: reminder drafted for your review">Send reminder</button>' : '') + '<button type="button" class="primary" data-close data-done="Saved">Save</button>');
}
function followupDrawer(kind, from) {
  const p = P(); if (!S.rset) S.rset = latestSet(p);
  const [rid, qid] = (from || '|').split('|');
  const all = p.responses.filter(r => reqOf(p, r).set === S.rset && r.versions.length), sel = all.filter(r => !S.hidden.has(r.id));
  const s = p.sets[S.rset], q = s.questions.find(x => x.id === qid), one = rid && p.responses.find(r => r.id === rid);
  const scope = '<h3 style="margin:18px 0 6px">Send to</h3><div class="radio-cards">' + (one ? '<label><input type="radio" name="to" checked><span><strong>' + E(vendorOf(p, one).name) + ' only</strong>Added to their response</span></label>' : '') + '<label><input type="radio" name="to"' + (one ? '' : ' checked') + '><span><strong>Selected vendors (' + sel.length + ')</strong>' + sel.map(r => E(vendorOf(p, r).name)).join(', ') + '</span></label><label><input type="radio" name="to"><span><strong>All vendors with a response (' + all.length + ')</strong>Shown once in Table with replies side by side; others show “Not asked”</span></label></div>';
  if (kind === 'revision') return drawer('Request revision', '<p style="font-size:14px">Each vendor edits a copy of its response and submits a new version. The response keeps earlier versions and their assessments, and changed answers are flagged for re-review.</p>' + scope + '<label class="field">Message (optional)<textarea>Please revise your budget to the updated sample count (1,850 samples).</textarea></label>', '<button type="button" class="primary" data-close data-done="Prototype: revision request would be sent">Request revision</button>');
  drawer('Ask follow-up', '<p style="font-size:14px">A follow-up belongs to the vendor’s response. Each vendor sees only its own question and reply.</p><label class="field">Related question<select><option>' + (q ? E(q.text) : 'General — not linked to a question') + '</option>' + s.questions.filter(x => x !== q).map(x => '<option>' + E(x.text) + '</option>').join('') + '</select></label><label class="field">Question<textarea placeholder="What would you like to ask?"></textarea></label><button type="button" data-more-q>＋ Add another question</button>' + scope, '<button type="button" data-handoff-kind="followup">Draft with assistant</button><button type="button" class="primary" data-close data-done="Prototype: follow-up would be sent">Send follow-up</button>');
}
function awardDrawer() {
  const p = P(); if (!S.rset) S.rset = latestSet(p);
  const resps = p.responses.filter(r => reqOf(p, r).set === S.rset && r.versions.length);
  const notice = p.requests.filter(r => r.set === S.rset).map(r => { const v = V(p, r.vendorId), c = C(p, r.to[0]); return '<tr><td><input type="checkbox" checked></td><td>' + E(v.name) + '</td><td>' + E(c.name) + '<small class="row-sub">' + E(c.email) + '</small></td><td data-notice="' + v.id + '">' + (v.id === vendorOf(p, resps[0]).id ? tag('Award', 'good') : tag('Non-selection')) + '</td></tr>'; });
  drawer('Record award', '<div class="grid"><label class="field">Vendor<select data-award-vendor>' + resps.map(r => '<option value="' + r.id + '">' + E(vendorOf(p, r).name) + '</option>').join('') + '</select></label><label class="field">Response version<select data-award-version>' + resps[0].versions.slice().reverse().map(v => '<option value="' + v.v + '">Version ' + v.v + ' · ' + day(v.date) + ' · ' + E(v.by) + '</option>').join('') + '</select></label></div><label class="field">Rationale<textarea>Best-fit unit with in-house GLP bioanalysis; revised budget within range; strongest weighted score (4.6).</textarea></label><div class="grid"><label class="field">Approver<input value="Head of Clinical Operations"></label><label class="field">Decision date<input type="date" value="2026-12-01"></label></div><details open><summary>Notices to review</summary><p style="font-size:14px">Award and non-selection notices are drafted for review and sent only when you confirm.</p><div class="panel" style="margin:0">' + table(['', 'Vendor', 'Contact', 'Notice'], notice, 'recipient-table') + '</div></details>', '<button type="button" class="primary" data-confirm-award>Record award</button>');
}
function scopeDrawer() {
  const p = P(), b = p.scope;
  drawer(b.summary ? 'Edit scope' : 'Write scope', '<label class="field">Start from a template<select><option>' + (b.summary ? 'Keep current content' : 'Blank scope') + '</option>' + D.templates.filter(t => t.kind !== 'Request').map(t => '<option>' + E(t.name) + '</option>').join('') + '</select></label><label class="field">Project name *<input value="' + E(p.name) + '" class="plan-name"></label><label class="field">Summary<textarea rows="4">' + E(b.summary) + '</textarea></label><label class="field">Deliverables (one per line)<textarea rows="5">' + E(b.deliverables.join('\n')) + '</textarea></label><div class="grid"><label class="field">Geography<input value="' + E(b.geography) + '"></label><label class="field">Owner<input value="' + E(p.owner) + '"></label></div><label class="field">Timeline<input value="' + E(b.timeline) + '"></label><details open><summary>Services</summary>' + b.services.map(s => '<label class="field"><input value="' + E(s.name) + '" aria-label="Service"></label>').join('') + '<button type="button">＋ Add service</button></details><details open><summary>Vendor qualifications</summary>' + b.qualifications.map(q => '<div class="hier-row"><input value="' + E(q.text) + '" aria-label="Qualification"><select aria-label="Level"><option' + (q.level === 'Required' ? ' selected' : '') + '>Required</option><option' + (q.level === 'Preferred' ? ' selected' : '') + '>Preferred</option></select></div>').join('') + '<button type="button">＋ Add qualification</button></details><details open><summary>' + icon(I.lock) + ' Internal only</summary><label class="field">Budget<input value="' + E(b.budget) + '"></label><label class="field">Assumptions<textarea>' + E(b.assumptions) + '</textarea></label></details>', '<button type="button" data-save-template>Save as template</button><button type="button" class="primary" data-close data-done="Saved">Save</button>');
}
function newRequestDrawer() {
  const p = P();
  drawer('New request', '<p style="font-size:14px">Choose a starting point. You can edit every question, deliverable and file, then choose the vendors. Each vendor gets its own request.</p><div class="newchoices"><button type="button" data-start="scope">' + icon(I.scope) + '<span>From the scope<small class="row-sub">Work, deliverables, qualifications and pricing for ' + plural(p.scope.services.length, 'service') + '</small></span></button><button type="button" data-start="copy">' + icon(I.copy) + '<span>Copy an earlier request<small class="row-sub">' + (Object.values(p.sets).map(s => E(s.title)).join(' · ') || 'None in this project yet') + '</small></span></button><button type="button" data-start="blank">' + icon(I.plus) + '<span>Blank request<small class="row-sub">Start with no questions</small></span></button><button type="button" data-start="assistant">' + icon(I.spark) + '<span>Assistant draft<small class="row-sub">ChatGPT or Claude drafts it for your review</small></span></button></div><details open><summary>From a template</summary><div class="radio-cards">' + D.templates.map((t, i) => '<label><input type="radio" name="tpl"' + (i === 0 ? ' checked' : '') + '><span><strong>' + E(t.name) + '</strong>' + E(t.description) + ' · ' + t.questions + ' questions</span></label>').join('') + '</div><button type="button" data-start="template">Use template</button></details>', '');
}
function newProjectDrawer() {
  drawer('New project', '<p style="font-size:14px">One project for each vendor selection decision. A name and description are enough to begin; write the scope next.</p><label class="field">Project name *<input class="plan-name" placeholder="Select a CRO for…" data-np-name></label><label class="field">Description<textarea data-np-desc></textarea></label>', '<button type="button" class="primary" data-create-project>Create project</button>');
}
function addVendorDrawer() {
  drawer('Add vendor', '<label class="field">Organization name *<input class="plan-name" placeholder="Full legal name"></label><div class="grid"><label class="field">Country<input></label><label class="field">Services<input placeholder="e.g. Phase I clinical conduct"></label></div><details open><summary>Contacts</summary><div class="grid"><label class="field">Name<input></label><label class="field">Title<input></label><label class="field">Department<input placeholder="Business development"></label><label class="field">Email<input type="email"></label></div><button type="button">＋ Add another contact</button></details>', '<button type="button" class="primary" data-close data-done="Prototype: vendor would be added to the longlist">Add to longlist</button>');
}

/* ---------- Render and events ---------- */
function render() {
  document.body.classList.toggle('supplier', S.surface === 'supplier');
  renderHeader();
  if (S.surface === 'supplier') { $('#rail').innerHTML = ''; $('#app').innerHTML = renderSupplier(); syncProto(); return; }
  renderRail();
  const p = P();
  const body = {projects: renderProjects, overview: () => renderOverview(p), scope: () => renderScope(p), vendors: () => renderVendors(p), requests: () => renderRequests(p), responses: () => renderResponses(p), settings: renderSettings}[S.view]();
  $('#app').innerHTML = '<div class="mobile-switch">' + projectSelect('project-switch-m') + '</div>' + body;
  syncProto();
}
function syncProto() { const s = $('#proto select'); if (s) s.value = S.surface === 'supplier' ? 'supplier-' + S.sup.step : 'sponsor'; }
function go(patch) { Object.assign(S, patch); render(); $('#app').scrollTop = 0; }
function gotoResponse(id, kind) {
  const p = P(), r = p.responses.find(x => x.id === id);
  closeDrawer(); S.expanded[id] = kind; go({view: 'responses', rtab: 'List', rset: reqOf(p, r).set, show: 'all', viewId: null});
  requestAnimationFrame(() => document.querySelector('[data-expand="' + id + '"]')?.scrollIntoView({block: 'center'}));
}
function switchProject(v) {
  if (v === '__new') { render(); return newProjectDrawer(); }
  if (v === '__all') return go({view: 'projects'});
  go({projectId: v, view: 'overview', setId: null, editing: null, draft: null, rset: null, viewId: null, hidden: new Set()});
}

document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset, p = P();
  if (t.tagName === 'A' && d.handoff) e.preventDefault();
  if (d.nav) return go({view: d.nav, setId: null, editing: null, draft: null, viewId: null});
  if (d.openProject) return switchProject(d.openProject);
  if (d.openSet) return go({view: 'requests', setId: d.openSet, editing: null});
  if (d.backRequests != null) return go({setId: null});
  if (d.openReq) return requestDrawer(d.openReq);
  if (d.gotoResp) { const [id, kind] = d.gotoResp.split(':'); return gotoResponse(id, kind); }
  if (d.editSet) return go({editing: d.editSet, draft: null});
  if (d.cancelEdit != null) return go({editing: null, draft: null});
  if (d.start) { if (d.start === 'assistant') return handoff('', 'request'); closeDrawer(); return go({view: 'requests', setId: null, editing: 'new', draft: null}); }
  if (d.newRequest != null) return newRequestDrawer();
  if (d.newProject != null) return newProjectDrawer();
  if (d.createProject != null) { const name = $('[data-np-name]').value.trim() || 'Untitled selection', id = 'p' + (D.projects.length + 1) + Date.now() % 1000; D.projects.unshift({id, name, description: $('[data-np-desc]').value, owner: D.user.name, status: 'Scoping', updated: D.today, scope: {summary: '', deliverables: [], geography: '', timeline: '', services: [], pricingMode: 'separate', budget: '', assumptions: '', qualifications: []}, vendors: [], sets: {}, requests: [], responses: [], views: [], activity: []}); closeDrawer(); notify('Project created'); return go({projectId: id, view: 'scope'}); }
  if (d.removeExamples != null) return drawer('Delete example projects', '<p style="font-size:14px">The two fictional EX-101 projects and their vendors, requests and responses are removed. Your own projects are kept.</p>', '<button type="button" class="primary" data-confirm-remove>Delete examples</button>');
  if (d.confirmRemove != null) { D.projects = D.projects.filter(x => !x.example); closeDrawer(); notify('Examples removed.'); if (!D.projects.length) { render(); return newProjectDrawer(); } return go({projectId: D.projects[0].id, view: 'overview'}); }
  if (d.editScope != null) return scopeDrawer();
  if (d.pricing) { p.scope.pricingMode = d.pricing; notify(d.pricing === 'bundle' ? 'Vendors will enter one bundled total' : 'Vendors will enter a total for each service'); return render(); }
  if (d.handoff) return handoff(d.handoff, d.kind);
  if (d.handoffKind) return handoff('', d.handoffKind);
  if (d.copy != null) { const text = $('#editform textarea')?.value || ''; navigator.clipboard?.writeText(text).then(() => notify('Copied'), () => notify('Copy is not available here — select the text instead')); return; }
  if (d.done) { closeDrawer(); notify(d.done); return; }
  if (d.close != null) return closeDrawer();
  if (d.expand) { S.expanded[d.expand] = S.expanded[d.expand] === d.kind ? null : d.kind; return render(); }
  if (d.vfReset != null) { S.vf = {q: '', stage: '', status: '', fit: ''}; return render(); }
  if (d.bulkStage) { p.vendors.forEach(v => { if (S.selected.has(v.id)) v.stage = d.bulkStage; }); notify('Moved ' + plural(S.selected.size, 'vendor') + ' to ' + d.bulkStage); return render(); }
  if (d.clearSel != null) { S.selected.clear(); return render(); }
  if (d.sendSelected != null) return sendDrawer(latestSet(p), [...S.selected]);
  if (d.sendVendor) return sendDrawer(latestSet(p), [d.sendVendor]);
  if (d.sendSet) return sendDrawer(d.sendSet);
  if (d.confirmSend != null) { const n = [...document.querySelectorAll('[data-send-v]:checked')].length; closeDrawer(); notify('Prototype: ' + plural(n, 'request') + ' would be sent'); if (S.editing) go({editing: null, draft: null}); return; }
  if (d.copyLink != null) { notify('Prototype: a share link would be created. You confirm which vendor it belongs to when it is used.'); return; }
  if (d.reviewSend != null) return sendDrawer(S.editing === 'new' ? 'new' : S.editing);
  if (d.saveDraft != null) { notify('Draft saved'); return; }
  if (d.saveTemplate != null) { notify('Saved as a template — offered when drafting a scope or request'); return; }
  if (d.qadd != null) { S.draft.questions.push({id: 'n' + Date.now(), section: 'General', text: '', type: 'Text', weight: 0}); return render(); }
  if (d.qdel) { S.draft.questions.splice(+d.qdel, 1); return render(); }
  if (d.qmove) { const [i, dir] = d.qmove.split(':').map(Number), qs = S.draft.questions, j = i + dir; if (j >= 0 && j < qs.length) [qs[i], qs[j]] = [qs[j], qs[i]]; return render(); }
  if (d.followup != null) return followupDrawer('followup', d.followup);
  if (d.revision != null) return followupDrawer('revision');
  if (d.award != null) return awardDrawer();
  if (d.confirmAward != null) { const r = p.responses.find(x => x.id === $('[data-award-vendor]').value), vid = vendorOf(p, r).id; p.award = {vendorId: vid, responseId: r.id, v: +$('[data-award-version]').value, rationale: $('#editform textarea').value, approver: 'Head of Clinical Operations', date: D.today, notices: Object.fromEntries(p.requests.filter(q => q.set === S.rset).map(q => [q.vendorId, q.vendorId === vid ? 'Award notice ready to review' : 'Non-selection notice ready to review'])), onboarding: [['Award and non-selection notices sent', false, ''], ['Contract and work order executed', false, ''], ['Quality agreement signed', false, ''], ['Kick-off meeting', false, ''], ['Vendor set up in finance system', false, ''], ['Hand off to study team in TrialAgents Pipeline', false, '']]}; p.status = 'Awarded'; V(p, vid).stage = 'Selected'; p.activity.unshift([D.today, 'Award', V(p, vid).name + ' selected', vid]); closeDrawer(); notify('Award recorded'); return render(); }
  if (d.remindResp) { notify('Prototype: reminder drafted for your review'); return; }
  if (d.answer) { const [rid, cid] = d.answer.split('|'), r = p.responses.find(x => x.id === rid), c = r.clarifications.find(x => x.id === cid), text = $('[data-answer-input="' + d.answer + '"]').value.trim(); if (!text) return notify('Write an answer first'); Object.assign(c, {a: text, aBy: D.user.name, aDate: D.today, shared: $('[data-answer-share="' + d.answer + '"]').checked}); p.activity.unshift([D.today, 'Question answered', 'You answered ' + vendorOf(p, r).name + '’s clarifying question', vendorOf(p, r).id]); notify('Answer sent'); return render(); }
  if (d.previewSupplier != null) { S.surface = 'supplier'; S.sup.step = 'respond'; S.sup.tab = 'Request'; return render(); }
  if (d.rtab) return go({rtab: d.rtab, viewId: null});
  if (d.noteToggle) { S.expanded['note' + d.noteToggle] = !S.expanded['note' + d.noteToggle]; return render(); }
  if (d.openView) return go({viewId: d.openView});
  if (d.viewBack != null) return go({viewId: null});
  if (d.settings) return go({settingsTab: d.settings});
  if (d.addVendor != null) return addVendorDrawer();
  if (d.addContact) return drawer('Add contact', '<div class="grid"><label class="field">Name<input></label><label class="field">Title<input></label></div><label class="field">Department<input placeholder="e.g. Bioanalytical laboratory"></label><label class="field">Email<input type="email"></label>', '<button type="button" class="primary" data-close data-done="Prototype: contact would be added">Save</button>');
  if (d.comment) { const inp = $('[data-comment-input="' + d.comment + '"]'); if (inp.value.trim()) { V(p, d.comment).comments.push({date: D.today, author: D.user.name, text: inp.value.trim()}); render(); } return; }
  if (d.accept) { delete V(p, d.accept).suggested; notify('Kept on longlist'); return render(); }
  if (d.dismiss) { p.vendors = p.vendors.filter(v => v.id !== d.dismiss); notify('Removed from vendors'); return render(); }
  if (d.confirmOverall) { const [rid, v, m] = d.confirmOverall.split('|'); evalFor(p.responses.find(x => x.id === rid), +v).overall = [m, $('#overall-comment').value.trim(), D.today]; closeDrawer(); notify('Assessment saved'); return render(); }
  if (d.moreQ != null) { t.insertAdjacentHTML('beforebegin', '<label class="field">Another question<textarea></textarea></label>'); return; }
  if (d.supTab) { S.sup.tab = d.supTab; return render(); }
  if (d.supCopy) { S.sup.copy = d.supCopy === '1'; S.sup.tab = 'Your response'; return render(); }
  if (d.supSubmit != null) { S.sup.copy = false; notify('Prototype: version 3 would be submitted and ' + D.sponsor + ' notified'); return render(); }
  if (d.supAsk != null) { notify('Prototype: your question would be sent to ' + D.sponsor); return; }
  if (d.supExisting != null) { S.sup.step = 'respond'; return render(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset, p = S.surface === 'sponsor' ? P() : null;
  if (t.classList.contains('project-switch')) return switchProject(t.value);
  if (d.select) { t.checked ? S.selected.add(d.select) : S.selected.delete(d.select); return render(); }
  if (d.vf && t.tagName === 'SELECT') { S.vf[d.vf] = t.value; return render(); }
  if (d.rf) { S.rf[d.rf] = t.value; return render(); }
  if (d.stage) { V(p, d.stage).stage = t.value; notify('Stage updated'); return render(); }
  if (d.vstatus) { V(p, d.vstatus).status = t.value; notify('Status updated'); return render(); }
  if (d.assess) { const [o, q] = d.assess.split(':'); V(p, o).a[q] = [t.value, 'User', 'Your assessment · ' + day(D.today)]; return render(); }
  if (d.check) { const [o, g, i] = d.check.split('|'); V(p, o).checklist[g][+i][1] = t.checked; return; }
  if (d.onboard) { p.award.onboarding[+d.onboard][1] = t.checked; return render(); }
  if (d.rset != null) { S.rset = t.value; S.hidden.clear(); return render(); }
  if (d.show != null) { S.show = t.value; return render(); }
  if (d.weighted != null) { S.weighted = t.checked; return render(); }
  if (d.blind != null) { S.blind = t.checked; return render(); }
  if (d.hide) { t.checked ? S.hidden.delete(d.hide) : S.hidden.add(d.hide); return render(); }
  if (d.version) { S.versions[d.version] = +t.value; return render(); }
  if (d.amark) { const [rid, v, q] = d.amark.split('|'), ev = evalFor(p.responses.find(x => x.id === rid), +v); ev.answers[q] = [t.value, ev.answers[q]?.[1] || '']; return render(); }
  if (d.anote) { const [rid, v, q] = d.anote.split('|'), ev = evalFor(p.responses.find(x => x.id === rid), +v); ev.answers[q] = [ev.answers[q]?.[0] || '', t.value]; return; }
  if (d.omark) { const [rid, v] = d.omark.split('|'), r = p.responses.find(x => x.id === rid), ev = evalFor(r, +v); if (!t.value) { ev.overall = null; return render(); } return drawer('Overall assessment · ' + E(vendorOf(p, r).name), '<p style="font-size:14px">' + tag(t.value, markClass(t.value)) + ' for version ' + v + '. This is separate from the vendor’s stage and from the award.</p><label class="field">Comment (dated)<textarea id="overall-comment">' + E(ev.overall?.[1] || '') + '</textarea></label>', '<button type="button" class="primary" data-confirm-overall="' + rid + '|' + v + '|' + E(t.value) + '">Save assessment</button>'); }
  if (d.score) { const [rid, v, sec] = d.score.split('|'), ev = evalFor(p.responses.find(x => x.id === rid), +v); ev.scores = ev.scores || {}; ev.scores[sec] = t.value ? +t.value : undefined; return render(); }
  if (d.q != null && S.draft) { S.draft.questions[+d.q][d.k] = d.k === 'weight' ? +t.value : t.value; return; }
  if (d.d && S.draft) { S.draft[d.d] = t.value; return; }
  if (d.share && S.draft) { S.draft.shared[d.share] = t.checked; return; }
  if (d.sendV || d.sendC) return updateSend();
  if (d.awardVendor != null) { const r = p.responses.find(x => x.id === t.value), vid = vendorOf(p, r).id; $('[data-award-version]').innerHTML = r.versions.slice().reverse().map(v => '<option value="' + v.v + '">Version ' + v.v + ' · ' + day(v.date) + ' · ' + E(v.by) + '</option>').join(''); document.querySelectorAll('[data-notice]').forEach(c => c.innerHTML = c.dataset.notice === vid ? tag('Award', 'good') : tag('Non-selection')); return; }
});
document.addEventListener('input', e => { if (e.target.dataset.vf === 'q') { S.vf.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-vf="q"]'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-sup-signin]')) { S.sup.step = 'respond'; S.sup.tab = 'Request'; render(); } });
$('#drawer').addEventListener('click', e => { if (e.target === $('#drawer')) closeDrawer(); });

// Prototype-only screen switcher.
const proto = document.createElement('div');
proto.id = 'proto';
proto.innerHTML = '<span>Prototype</span><select aria-label="Prototype screen"><option value="sponsor">Sponsor app</option><option value="supplier-signin">Vendor · first sign-in</option><option value="supplier-respond">Vendor · response page</option></select>';
proto.querySelector('select').onchange = e => { const v = e.target.value; if (v === 'sponsor') S.surface = 'sponsor'; else { S.surface = 'supplier'; S.sup.step = v.split('-')[1]; S.sup.tab = 'Your response'; } render(); };
document.body.append(proto);

// Deep links for review and screenshots: #p1/overview, #p1/vendors/o1:assess, #p1/requests/rfp, #p1/requests/edit,
// #p1/responses/List/rs7:answers, #p1/responses/Table, #p1/responses/Custom views/v1, #projects, #settings, #supplier/respond/Questions
function fromHash() {
  const [a, b, c, x] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!a) return;
  if (a === 'supplier') { S.surface = 'supplier'; S.sup.step = b || 'signin'; S.sup.tab = c || 'Your response'; S.sup.copy = x === 'copy'; return; }
  S.surface = 'sponsor'; S.expanded = {};
  if (a === 'projects' || a === 'settings') { S.view = a; return; }
  S.projectId = a; S.view = b || 'overview'; S.setId = null; S.editing = null; S.draft = null; S.viewId = null; S.rset = null;
  if (S.view === 'vendors' && c) S.expanded[c.split(':')[0]] = c.split(':')[1] || 'assess';
  if (S.view === 'requests' && c) { if (c === 'edit') S.editing = 'rfp'; else S.setId = c; }
  if (S.view === 'responses') { S.rtab = c || 'List'; if (x && S.rtab === 'Custom views') S.viewId = x; else if (x) S.expanded[x.split(':')[0]] = x.split(':')[1]; }
}
fromHash();
window.addEventListener('hashchange', () => { fromHash(); render(); });
window.outsourcing = {S, D, render, sendDrawer, followupDrawer, awardDrawer, handoff, newRequestDrawer, scopeDrawer, requestDrawer, newProjectDrawer};
render();
})();
