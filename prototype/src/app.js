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
const icon = (d, size) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + '><path d="' + d + '"></path></svg>';
const I = {
  projects: 'M3 6h6l2 2h10v11H3z', orgs: 'M4 21V5l8-3 8 3v16 M9 21v-4h6v4 M8 8h1m3 0h1m3 0h1M8 12h1m3 0h1m3 0h1',
  templates: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7m-7 4h5', activity: 'M6 9a6 6 0 1 1 12 0c0 6 3 8 3 8H3s3-2 3-8 M10 21h4',
  settings: 'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2 M11 3v6M7 9v6m8 0v6', expand: 'M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7',
  assess: 'M12 3 2 8l10 5 10-5-10-5z M3 12l9 5 9-5 M3 16l9 5 9-5', contacts: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  chevron: 'm9 18 6-6-6-6', filter: 'M4 5h16M7 12h10M10 19h4', plus: 'M12 5v14M5 12h14',
  send: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z', question: 'M3 5h18v12H9l-5 4v-4H3z M7 9h10m-10 4h7', download: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16', spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  revise: 'M3 12a9 9 0 0 1 15-6.7L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15 6.7L3 16 M3 21v-5h5', lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  note: 'M4 20h4L19 9l-4-4L4 16z M13 7l4 4', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M8.2 13.9 7 22l5-3 5 3-1.2-8.1', building: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 10h1m4 0h1M9 14h1m4 0h1',
  copy: 'M8 8h12v12H8z M4 16V4h12', link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
};
const A = window.OUTSOURCE_MARKS || {ChatGPT: '', Claude: ''};
const S = {
  surface: 'sponsor', view: 'projects', projectId: 'p1', tab: 'Brief', requestId: null, editing: null,
  expanded: {}, selected: new Set(['o1', 'o2', 'o6']), vf: {q: '', stage: '', fit: '', country: '', group: ''},
  cmp: {requestId: 'r2', hidden: new Set(), mode: 'table', show: 'all', blind: false, weighted: true, qi: 0, versions: {}},
  viewId: null, templateId: null, settingsTab: 'Notifications', activityMode: 'All',
  sup: {step: 'signin', tab: 'Your response', copy: false},
};
// The supplier page always demonstrates the example request, even after the sponsor deletes examples.
const SUPPLIER_PROJECT = D.projects.find(p => p.id === 'p1');
const org = id => D.orgs.find(o => o.id === id);
const contact = id => { for (const o of D.orgs) for (const d of o.departments) for (const c of d.contacts) if (c.id === id) return {...c, org: o, dept: d.name}; };
const proj = () => D.projects.find(p => p.id === S.projectId);
const req = (p, id) => p.requests.find(r => r.id === id);
const latest = (r, oid) => { const v = r.responses[oid]; return v ? v[v.length - 1] : null; };
const vName = (p, r, oid) => S.cmp.blind && S.tab === 'Compare' ? 'Vendor ' + String.fromCharCode(65 + Object.keys(r.responses).indexOf(oid)) : org(oid).name;
const markClass = v => 'mark-' + (v ? v.split(' ')[0] : 'none');
const tag = (t, cls = '') => '<span class="tag ' + cls + '">' + E(t) + '</span>';
const stageCls = {Candidate: '', Shortlisted: 'info', Finalist: 'warn', Selected: 'good', Declined: 'risk'};
const statusCls = {Brief: '', Sourcing: 'info', 'Requests out': 'info', Evaluating: 'warn', Awarded: 'good', Draft: '', Open: 'good', Closed: ''};
function notify(msg) { const n = $('#notice'); n.textContent = msg; clearTimeout(notify.t); notify.t = setTimeout(() => n.textContent = '', 2600); }
function assistantButton(name, verb, prompt) {
  return '<button type="button" class="assistant-link" data-handoff="' + E(name) + '" data-prompt="' + E(prompt || '') + '">' + (A[name] || '') + '<span>' + E(verb) + ' ' + name + '</span></button>';
}
const assistants = (verb, prompt) => '<div class="assistant-actions">' + assistantButton('ChatGPT', verb, prompt) + assistantButton('Claude', verb, prompt) + '</div>';
const panel = (title, body, extra = '') => '<section class="panel' + (extra ? ' ' + extra : '') + '">' + (title ? '<h2>' + title + '</h2>' : '') + body + '</section>';
const table = (heads, rows, cls = '') => '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const chev = up => '<svg aria-hidden="true" class="SiteAgentWorkspace_' + (up ? 'openChevron' : 'chevron') + '" fill="none" height="14" viewBox="0 0 24 24" width="14" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + I.chevron + '"></path></svg>';
const i15 = d => '<svg aria-hidden="true" fill="none" height="15" viewBox="0 0 24 24" width="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + d + '"></path></svg>';

/* ---------- Header and rail ---------- */
function renderHeader() {
  const root = $('#pipeline-header').shadowRoot;
  if (!root) return;
  const title = root.querySelector('.workspaceTitle');
  if (title) title.textContent = 'TrialAgents Outsourcing';
  const nav = root.querySelector('.assistant-actions');
  if (S.surface === 'supplier') {
    nav.innerHTML = S.sup.step === 'signin' ? '' : '<span style="color:#d8e6dd;font-size:14px">Dana Whitfield · Northbridge Clinical Research</span><button type="button" class="assistant-link" data-sup-signout>Sign out</button>';
  } else {
    nav.innerHTML = ['ChatGPT', 'Claude'].map(n => '<a class="assistant-link" href="#" data-handoff="' + n + '">' + (A[n] || '') + '<span>Open in ' + n + '</span></a>').join('');
  }
  nav.onclick = e => { const b = e.target.closest('[data-handoff],[data-sup-signout]'); if (!b) return; e.preventDefault(); if (b.dataset.supSignout != null) { S.sup.step = 'signin'; render(); } else handoff(b.dataset.handoff, ''); };
}
function renderRail() {
  const items = [['projects', 'Projects', I.projects], ['orgs', 'Organizations', I.orgs], ['templates', 'Templates', I.templates], ['activity', 'Activity', I.activity]];
  const active = S.view === 'project' ? 'projects' : S.view;
  $('#rail').innerHTML = '<nav class="rail-nav" aria-label="Workspace tabs">' + items.map(([k, t, d]) => '<button data-tab="' + t + '" data-nav="' + k + '" class="' + (active === k ? 'active' : '') + '" aria-label="' + t + '" title="' + t + '">' + icon(d) + '<span>' + t + '</span></button>').join('') + '</nav>' +
    '<button data-tab="Settings" data-nav="settings" class="' + (active === 'settings' ? 'active' : '') + '" aria-label="Settings" title="Settings">' + icon(I.settings) + '<span>Settings</span></button>' +
    '<div class="sidebar-identity" title="' + E(D.user.email) + '"><span class="account-initials" aria-hidden="true">' + D.user.initials + '</span><small>' + E(D.user.email) + '</small></div>';
}

/* ---------- Projects ---------- */
function projectStats(p) {
  let invited = 0, responded = 0, review = 0, follow = 0;
  for (const r of p.requests) {
    invited += new Set(r.batches.flatMap(b => b.to.map(c => contact(c).org.id))).size;
    for (const oid of Object.keys(r.responses)) { responded++; const v = latest(r, oid); if (!r.evaluations[oid + ':' + v.v]?.overall) review++; }
    for (const f of r.followups) for (const o of f.to) if (!f.replies[o]) follow++;
  }
  return {invited, responded, review, follow};
}
function nextDeadline(p) { const open = p.requests.filter(r => r.status === 'Open').map(r => r.deadline).sort(); return open[0]; }
function renderProjects() {
  const ps = D.projects, st = ps.map(projectStats);
  const cards = [[ps.filter(p => p.status !== 'Awarded').length, 'Active selections'], [st.reduce((a, s) => a + s.review, 0), 'Responses to review'], [st.reduce((a, s) => a + s.follow, 0), 'Follow-ups awaiting reply']];
  const rows = ps.map((p, i) => {
    const s = st[i], fin = p.vendors.filter(v => ['Finalist', 'Selected'].includes(v.stage)).length;
    return '<tr><td><button class="link" data-open-project="' + p.id + '">' + E(p.name) + '</button><small class="row-sub">' + E(p.description) + '</small></td><td>' + tag(p.status, statusCls[p.status]) + '</td><td>' + (p.vendors.length ? p.vendors.length + ' vendors' + (fin ? '<small class="row-sub">' + fin + ' finalists</small>' : '') : '—') + '</td><td>' + (p.requests.length ? p.requests.length + ' request' + (p.requests.length > 1 ? 's' : '') + '<small class="row-sub">' + p.requests.filter(r => r.status === 'Open').length + ' open</small>' : '—') + '</td><td>' + (s.responded ? s.responded + ' responses' + (s.review ? '<small class="row-sub">' + s.review + ' to review</small>' : '') : '—') + '</td><td>' + day(nextDeadline(p)) + '</td><td>' + E(p.owner) + '</td><td><button class="edit-action" data-open-project="' + p.id + '" aria-label="Open ' + E(p.name) + '">' + icon(I.expand) + '</button></td></tr>';
  });
  return '<div class="title"><h1>Projects<small class="example-label">Example data</small></h1><div><button class="primary" data-new-project>＋ New project</button></div></div>' +
    '<div class="strip">' + cards.map(([n, t], i) => '<div class="card" style="--c:' + ['#3354ac', '#8538a4', '#cd6835'][i] + '"><small>' + t + '</small><strong>' + n + '</strong></div>').join('') + '</div>' +
    panel('Vendor selections', table(['Project', 'Stage', 'Vendors', 'Requests', 'Responses', 'Next deadline', 'Owner', ''], rows)) +
    '<section class="panel empty-panel"><div><h2>Explore the EX-101 example</h2><p>Two fictional selections show a CRO evaluation in progress and an awarded central lab. Remove them when you start your own project.</p></div><div class="example-actions"><button class="primary" data-remove-examples>Delete example projects</button><button data-new-project>New project</button></div></section>';
}

/* ---------- Project frame ---------- */
const TABS = ['Brief', 'Vendors', 'Requests', 'Compare', 'Custom views'];
function tabCount(p, t) {
  if (t === 'Vendors') return p.vendors.length;
  if (t === 'Requests') return p.requests.length;
  if (t === 'Compare') { const r = req(p, S.cmp.requestId) || p.requests[p.requests.length - 1]; return r ? Object.keys(r.responses).length : 0; }
  if (t === 'Custom views') return p.views.length;
  return null;
}
function tabTools(p) {
  const b = (attr, d, t) => '<button type="button" ' + attr + '>' + i15(d) + ' ' + t + '</button>';
  if (S.tab === 'Brief') return b('data-handoff-prompt="brief"', I.spark, 'Draft with assistant');
  if (S.tab === 'Vendors') return b('data-handoff-prompt="vendors"', I.spark, 'Find vendors with assistant') + b('data-add-org', I.plus, 'Add organization');
  if (S.tab === 'Requests') return S.editing ? '' : S.requestId ? b('data-preview-supplier', I.eye, 'Preview supplier page') : b('data-nav="templates"', I.templates, 'Templates');
  if (S.tab === 'Compare') return b('data-followup', I.question, 'Ask follow-up') + b('data-revision', I.revise, 'Request revision') + b('data-handoff-prompt="compare"', I.spark, 'Summarize differences');
  if (S.tab === 'Custom views') return b('data-handoff-prompt="view"', I.spark, 'Create with assistant');
  return '';
}
function renderProject() {
  const p = proj();
  const primary = {Brief: p.brief.scope ? '<button class="primary" data-edit-brief>Edit brief</button>' : '', Vendors: '<button class="primary" data-send-selected>Invite selected to a request</button>', Requests: S.editing ? '' : S.requestId ? '<button class="primary" data-send="' + S.requestId + '">Invite vendors</button>' : '<button class="primary" data-new-request>＋ New request</button>', Compare: p.award ? '' : '<button class="primary" data-award>Record award</button>', 'Custom views': ''}[S.tab];
  const head = '<div class="title"><div><button class="link crumb" data-nav="projects">Projects</button><h1>' + E(p.name) + (p.example ? '<small class="example-label">Example data</small>' : '') + '</h1></div><div class="title-actions">' + tag(p.status, statusCls[p.status]) + primary + '</div></div>';
  const bar = '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Project tables">' + TABS.map(t => { const n = tabCount(p, t); return '<button type="button" data-ptab="' + t + '"' + (S.tab === t ? ' aria-current="page"' : '') + '>' + t + (n == null ? '' : ' <span>' + n + '</span>') + '</button>'; }).join('') + '</nav><div class="workspace-table-tools">' + tabTools(p) + '</div></div>';
  const body = {Brief: renderBrief, Vendors: renderVendors, Requests: renderRequests, Compare: renderCompare, 'Custom views': renderViews}[S.tab](p);
  return head + '<div class="intel-app root combined-workspace combined-extension-surface project-scope">' + bar + '<div class="tab-panel">' + body + '</div></div>';
}

/* ---------- Brief ---------- */
function renderBrief(p) {
  const b = p.brief;
  if (!b.scope) return '<section class="panel empty-panel"><div><h2>Write the brief</h2><p>Describe the work, the services you want priced and what qualifies a vendor. Vendors only see the parts you choose when you send a request.</p></div><div class="example-actions"><button class="primary" data-edit-brief>Write brief</button></div>' + assistants('Draft in', 'brief') + '</section>';
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  const meet = q => p.vendors.filter(v => v.a?.[q.id]?.[0] === 'Meets').length;
  const left = panel('Scope and deliverables', '<dl class="details" style="padding-top:4px">' + dl('Description', E(p.description)) + dl('Scope', E(b.scope)) + dl('Deliverables', '<ul style="margin:4px 0;padding-left:18px">' + b.deliverables.map(d => '<li>' + E(d) + '</li>').join('') + '</ul>') + dl('Geography', E(b.geography)) + dl('Timeline', E(b.timeline)) + '</dl>') +
    panel('Services and pricing', '<div class="pad" style="padding-top:0"><p class="muted" style="margin:0 0 12px;font-size:14px">Vendors enter a total and a cost breakdown. Compare uses the totals; the breakdown is shown beside them.</p><div class="segmented" role="group" aria-label="Pricing structure"><button type="button" data-pricing="separate" aria-pressed="' + (b.pricingMode === 'separate') + '">A total for each service</button><button type="button" data-pricing="bundle" aria-pressed="' + (b.pricingMode === 'bundle') + '">One bundled total</button></div></div>' +
      table(['Service', 'Vendors enter'], b.services.map(s => '<tr><td>' + E(s.name) + '</td><td>' + (b.pricingMode === 'separate' ? 'Total + breakdown' : 'Included in bundle') + '</td></tr>').concat(b.pricingMode === 'bundle' ? ['<tr><td><strong>All services</strong></td><td>One total + breakdown</td></tr>'] : []))) +
    panel('Vendor qualifications', table(['Qualification', 'Level', 'Vendors that meet it'], b.qualifications.map(q => '<tr><td class="note">' + E(q.text) + '</td><td>' + tag(q.level, q.level === 'Required' ? 'good' : '') + '</td><td>' + meet(q) + ' of ' + p.vendors.length + '</td></tr>')));
  const right = '<section class="panel"><h2>' + icon(I.lock) + ' Internal only</h2><div class="pad" style="padding-top:0"><div class="privacy">' + icon(I.lock) + '<span>Budget, assumptions, rankings, qualification notes and evaluations are never shown to vendors.</span></div><dl class="details" style="padding:0">' + dl('Budget', E(b.budget)) + dl('Assumptions', E(b.assumptions || '—')) + '</dl></div></section>' +
    panel('Project', '<dl class="details" style="padding-top:4px">' + dl('Owner', E(p.owner)) + dl('Status', tag(p.status, statusCls[p.status])) + dl('Last updated', dayY(p.updated)) + '</dl>') +
    panel('Assistant', '<div class="pad" style="padding-top:0"><p style="margin:0 0 14px;font-size:14px">Ask ChatGPT or Claude to draft or tighten the brief. Changes come back here for your review.</p>' + assistants('Draft in', 'brief') + '</div>');
  return '<div class="split">' + '<div>' + left + '</div><div>' + right + '</div></div>';
}

/* ---------- Vendors ---------- */
const MARK = {Meets: 'm', 'Partly meets': 'p', 'Does not meet': 'n', Unknown: 'u'};
function fitSummary(p, v) {
  const qs = p.brief.qualifications, req = qs.filter(q => q.level === 'Required');
  const metReq = req.filter(q => v.a?.[q.id]?.[0] === 'Meets').length, met = qs.filter(q => v.a?.[q.id]?.[0] === 'Meets').length;
  return '<span class="fit">' + qs.map(q => '<i class="' + MARK[v.a?.[q.id]?.[0] || 'Unknown'] + '" title="' + E(q.text + ': ' + (v.a?.[q.id]?.[0] || 'Unknown')) + '"></i>').join('') + '</span>' + met + '/' + qs.length + '<small class="row-sub">' + metReq + '/' + req.length + ' required met</small>';
}
function vendorRounds(p, oid) {
  return p.requests.filter(r => r.batches.some(b => b.to.some(c => contact(c).org.id === oid))).map(r => { const l = latest(r, oid); return E(r.label || r.name) + ' ' + (l ? (r.responses[oid].length > 1 ? 'v' + l.v : '✓') : '·'); }).join(' · ') || '—';
}
function filteredVendors(p) {
  const f = S.vf;
  return p.vendors.filter(v => {
    const o = org(v.orgId);
    if (f.q && !o.name.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.stage && v.stage !== f.stage) return false;
    if (f.country && o.country !== f.country) return false;
    if (f.group && (v.group || '') !== f.group) return false;
    if (f.fit) { const req = p.brief.qualifications.filter(q => q.level === 'Required'); const all = req.every(q => v.a?.[q.id]?.[0] === 'Meets'); if ((f.fit === 'all') !== all) return false; }
    return true;
  }).sort((a, b) => a.rank - b.rank);
}
function renderVendors(p) {
  if (!p.vendors.length) return '<section class="panel empty-panel"><div><h2>Build a longlist</h2><p>Add organizations yourself, or ask an assistant to research vendors with TrialAgents Intel. Every assessment it makes cites a source; gaps stay Unknown.</p></div><div class="example-actions"><button class="primary" data-add-org>Add organization</button></div>' + assistants('Find vendors in', 'vendors') + '</section>';
  const opt = (name, k, vals, label) => '<label style="--control-width: 150px;">' + label + '<select data-vf="' + k + '"><option value="">All</option>' + vals.map(v => '<option' + (S.vf[k] === v[0] ? ' selected' : '') + ' value="' + E(v[0]) + '">' + E(v[1]) + '</option>').join('') + '</select></label>';
  const countries = [...new Set(p.vendors.map(v => org(v.orgId).country))].sort();
  const groups = [...new Set(p.vendors.map(v => v.group).filter(Boolean))];
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 165px;">Search<input type="search" data-vf="q" placeholder="Search organizations" value="' + E(S.vf.q) + '"></label>' + opt('', 'stage', ['Candidate', 'Shortlisted', 'Finalist', 'Selected', 'Declined'].map(s => [s, s]), 'Stage') + opt('', 'fit', [['all', 'Meets all required'], ['gaps', 'Has gaps']], 'Qualifications') + opt('', 'country', countries.map(c => [c, c]), 'Country') + opt('', 'group', groups.map(g => [g, g]), 'Outreach group') + '<button type="button" data-vf-reset>Reset</button></div></div>';
  const sel = [...S.selected].filter(id => p.vendors.some(v => v.orgId === id));
  const bulk = sel.length ? '<div class="bulkbar"><strong>' + sel.length + ' selected</strong><button type="button" data-bulk-stage="Shortlisted">Move to Shortlisted</button><button type="button" data-bulk-stage="Finalist">Move to Finalist</button><button type="button" data-bulk-group>Save as outreach group</button><button type="button" class="primary" data-send-selected>Invite to a request</button><button type="button" class="link" data-clear-sel>Clear</button></div>' : '';
  const cols = 'grid-template-columns: 24px 36px 52px minmax(200px, 2fr) minmax(130px, 1fr) 128px minmax(110px, .9fr) 236px;';
  const head = '<div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '"><span></span><span>Rank</span><span>Country</span><span>Organization</span><span>Qualifications</span><span>Stage</span><span>Requests</span><span>Explore</span></div>';
  const rows = filteredVendors(p).map(v => {
    const o = org(v.orgId), open = S.expanded[v.orgId];
    const contacts = o.departments.reduce((n, d) => n + d.contacts.length, 0);
    const btn = (k, cls, d, t) => '<button type="button" class="SiteAgentWorkspace_detailButton SiteAgentWorkspace_' + cls + ' combined-detail-button" aria-expanded="' + (open === k) + '" data-expand="' + v.orgId + '" data-kind="' + k + '">' + i15(d) + '<span>' + t + '</span>' + chev(open === k) + '</button>';
    const row = '<article class="SiteAgentWorkspace_resultRow combined-entity-row" style="' + cols + '"><span><input type="checkbox" data-select="' + v.orgId + '"' + (S.selected.has(v.orgId) ? ' checked' : '') + ' aria-label="Select ' + E(o.name) + '"></span><span class="combined-rank">' + v.rank + '</span><span class="combined-country-code" title="' + E(o.hq) + '">' + o.country + '</span><div class="SiteAgentWorkspace_identity"><span>' + E(o.name) + '</span><small class="row-sub">' + E(o.services.join(' · ')) + ' · ' + contacts + ' contact' + (contacts > 1 ? 's' : '') + '</small>' + (v.suggested ? '<small class="row-sub"><span class="tag ai">Suggested by ' + E(v.suggested) + ' · review</span></small>' : '') + '</div><span>' + fitSummary(p, v) + '</span><span><select class="stage-select" data-stage="' + v.orgId + '" aria-label="Stage for ' + E(o.name) + '">' + ['Candidate', 'Shortlisted', 'Finalist', 'Selected', 'Declined'].map(s => '<option' + (v.stage === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></span><span>' + vendorRounds(p, v.orgId) + '</span><div class="combined-row-actions">' + btn('assess', 'insightsButton', I.assess, 'Assessment') + btn('contacts', 'historyButton', I.contacts, 'Contacts') + '</div></article>';
    return row + (open ? '<div class="SiteAgentWorkspace_evidencePanel combined-entity-details">' + (open === 'assess' ? assessPanel(p, v) : contactsPanel(p, v)) + '</div>' : '');
  });
  return filters + bulk + '<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport" tabindex="0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width: 1040px; --combined-table-width: 1040px;">' + head + '<div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">No vendors match these filters.</p>') + '</div></div></div>';
}
function assessPanel(p, v) {
  const o = org(v.orgId);
  const srcLabel = s => ({Intel: 'TrialAgents Intel', RFI: 'Response', User: 'Your note'}[s] || s);
  const quals = p.brief.qualifications.map(q => { const [val, src, note] = v.a?.[q.id] || ['Unknown', '', '']; return '<div class="assess-row"><span>' + E(q.text) + '</span>' + tag(q.level, q.level === 'Required' ? 'good' : '') + '<select class="mark ' + markClass(val) + '" data-assess="' + v.orgId + ':' + q.id + '" aria-label="Assessment">' + ['Meets', 'Partly meets', 'Does not meet', 'Unknown'].map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select><small>' + (src ? '<strong>' + srcLabel(src) + '</strong> · ' + E(note || 'No detail recorded') : 'No source yet') + '</small></div>'; }).join('');
  const comments = (v.comments || []).map(c => '<div class="comment">' + E(c.text) + '<small>' + dayY(c.date) + ' · ' + E(c.author) + '</small></div>').join('') || '<p class="muted" style="font-size:14px;margin:0">No comments yet.</p>';
  const checklist = v.checklist ? '<h4>Finalist checklists</h4>' + Object.entries(v.checklist).map(([g, items]) => '<div class="checklist"><strong style="font-size:13px;color:#526277">' + g + '</strong>' + items.map(([t, done, d], i) => '<label><input type="checkbox" data-check="' + v.orgId + '|' + g + '|' + i + '"' + (done ? ' checked' : '') + '>' + E(t) + '<small>' + (d ? day(d) : '') + '</small></label>').join('') + '</div>').join('') : '';
  const suggestion = v.suggested ? '<div class="banner info"><span>' + E(v.suggested) + ' added this organization from TrialAgents Intel on 30 Nov. Review the cited assessments before it joins your shortlist.</span><span class="example-actions"><button type="button" class="primary" data-accept="' + v.orgId + '">Keep as candidate</button><button type="button" data-dismiss="' + v.orgId + '">Remove</button></span></div>' : '';
  return suggestion + '<div class="combined-detail-heading">' + i15(I.assess) + '<h3>Qualification assessment</h3></div><div class="evidence-cols"><div class="evidence-grid">' + quals + '</div><div><h4 style="margin-top:0">Comments</h4>' + comments + '<div class="inline-add"><input placeholder="Add a dated comment" data-comment-input="' + v.orgId + '"><button type="button" data-comment="' + v.orgId + '">Add</button></div>' + checklist + '</div></div>';
}
function contactsPanel(p, v) {
  const o = org(v.orgId);
  const depts = o.departments.map(d => '<h4>' + E(d.name) + '</h4>' + d.contacts.map(c => '<div class="contact-line"><span>' + E(c.name) + '<small>' + E(c.title) + '</small></span><span>' + E(c.email) + '</span></div>').join('')).join('');
  const rounds = p.requests.map(r => { const inv = r.batches.flatMap(b => b.to.map(c => [b, contact(c)])).filter(([, c]) => c.org.id === v.orgId); if (!inv.length) return ''; const vs = r.responses[v.orgId] || []; return '<tr><td>' + E(r.name) + ' ' + tag(r.label) + '</td><td>' + inv.map(([b, c]) => E(c.name) + ' · ' + day(b.date)).join('<br>') + '</td><td>' + (vs.length ? vs.map(x => 'v' + x.v + ' · ' + day(x.date) + ' · ' + E(x.by)).join('<br>') : '<span class="tag">No response</span>') + '</td></tr>'; }).filter(Boolean);
  return '<div class="combined-detail-heading">' + i15(I.building) + '<h3>' + E(o.name) + '</h3></div><p class="muted" style="margin:4px 0 0;font-size:14px">' + E(o.hq) + ' · Operates in ' + o.countries.join(', ') + '</p><div class="evidence-cols"><div>' + depts + '<div class="inline-add"><button type="button" data-add-contact="' + v.orgId + '">＋ Add contact or department</button></div></div><div><h4>Requests and responses</h4>' + (rounds.length ? '<div class="panel" style="margin:0">' + table(['Request', 'Invited', 'Submitted'], rounds) + '</div>' : '<p class="muted" style="font-size:14px">Not invited to any request yet.</p>') + '</div></div>';
}

/* ---------- Requests ---------- */
function reqCounts(r) {
  const orgsInvited = [...new Set(r.batches.flatMap(b => b.to.map(c => contact(c).org.id)))];
  const responded = Object.keys(r.responses).length;
  const waiting = new Set(r.followups.flatMap(f => f.to.filter(o => !f.replies[o]))).size + r.revisions.reduce((n, x) => n + x.to.filter(o => !/Submitted/.test(x.status?.[o] || '')).length, 0);
  return {invited: orgsInvited.length, contacts: r.batches.reduce((n, b) => n + b.to.length, 0), responded, waiting, orgsInvited};
}
const statsLine = c => '<span class="req-stats"><b>' + c.invited + '</b> invited · <b>' + c.responded + '</b> responded · <b>' + c.waiting + '</b> awaiting follow-up</span>';
function recipientStatus(r, c) {
  const oid = c.org.id, vs = r.responses[oid];
  const rev = r.revisions.find(x => x.to.includes(oid) && !/Submitted/.test(x.status?.[oid] || ''));
  if (rev) return tag('Revision requested', 'warn');
  if (vs) { const l = vs[vs.length - 1]; return l.by === c.name || vs.some(x => x.by === c.name) ? tag('Submitted v' + l.v, 'good') : tag('Submitted by colleague', 'good'); }
  if (r.status === 'Closed') return tag('No response', 'risk');
  return tag(c.name === 'Lucía Ferrer' ? 'Opened 22 Nov' : 'Not opened');
}
function renderRequests(p) {
  if (S.editing) return renderRequestEditor(p, S.editing);
  if (S.requestId) return renderRequestDetail(p, req(p, S.requestId));
  if (!p.requests.length) return '<section class="panel empty-panel"><div><h2>Prepare your first request</h2><p>Start from the brief, a template, a blank request or an assistant draft. Nothing is visible to vendors until you review and send it.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  return p.requests.slice().reverse().map(r => {
    const c = reqCounts(r);
    const rows = r.batches.flatMap((b, bi) => b.to.map(id => { const ct = contact(id); return '<tr><td><strong class="item-name">' + E(ct.org.name) + '</strong></td><td>' + E(ct.name) + '<small class="row-sub">' + E(ct.dept) + '</small></td><td>' + E(ct.email) + '</td><td>Batch ' + (bi + 1) + ' · ' + day(b.date) + '</td><td>' + recipientStatus(r, ct) + '</td></tr>'; }));
    return '<section class="panel"><div class="program-head"><h2 style="padding:16px 20px"><button class="link" style="font-size:16px" data-open-request="' + r.id + '">' + E(r.name) + '</button> ' + tag(r.label) + '</h2><span><small>Due ' + day(r.deadline) + '</small>' + tag(r.status, statusCls[r.status]) + statsLine(c) + '<button class="edit-action" data-open-request="' + r.id + '" aria-label="Open ' + E(r.name) + '">' + icon(I.expand) + '</button></span></div>' + table(['Organization', 'Contact', 'Email', 'Invited', 'Status'], rows, 'recipient-table') + '</section>';
  }).join('');
}
function correspondence(p, r, only) {
  const items = [];
  for (const f of r.followups) {
    if (only && !f.to.includes(only)) continue;
    const q = r.questions.find(x => x.id === f.q);
    items.push([f.date, '<div class="entry"><div class="line"><strong>' + (f.scope === 'shared' ? 'Shared follow-up' : 'Follow-up') + ' · ' + f.to.map(o => E(org(o).name)).join(', ') + '</strong><small>' + day(f.date) + ' · ' + E(f.by) + '</small></div>' + (q ? '<small>On: ' + E(q.text) + '</small>' : '') + '<p>' + E(f.text) + '</p>' + f.to.filter(o => !only || o === only).map(o => { const rp = f.replies[o]; return '<div class="thread ' + (f.scope === 'shared' ? 'shared' : '') + '"><small><strong>' + E(org(o).name) + '</strong></small>' + (rp ? '<p>' + E(rp[0]) + '</p><small>' + day(rp[1]) + ' · ' + E(rp[2]) + '</small>' : '<p class="muted">Awaiting reply</p>') + '</div>'; }).join('') + '</div>']);
  }
  for (const x of r.revisions) {
    if (only && !x.to.includes(only)) continue;
    items.push([x.date, '<div class="entry"><div class="line"><strong>Revision requested · ' + x.to.map(o => E(org(o).name)).join(', ') + '</strong><small>' + day(x.date) + '</small></div><p>' + E(x.message) + '</p>' + x.to.map(o => tag(x.status?.[o] || 'Awaiting revision', /Submitted/.test(x.status?.[o] || '') ? 'good' : 'warn')).join(' ') + '</div>']);
  }
  items.sort((a, b) => b[0].localeCompare(a[0]));
  return items.map(i => i[1]).join('') || '<p class="pad muted">No follow-ups or revision requests yet.</p>';
}
function renderRequestDetail(p, r) {
  const c = reqCounts(r);
  const cards = [[c.invited, 'Organizations invited', c.contacts + ' contacts'], [c.responded, 'Responded', Object.values(r.responses).filter(v => v.length > 1).length + ' revised'], [c.waiting, 'Awaiting follow-up', r.followups.length + ' follow-ups sent']];
  const sections = [...new Set(r.questions.map(q => q.section))];
  let n = 0;
  const content = sections.map(s => '<div class="plan-group">' + E(s) + '</div>' + r.questions.filter(q => q.section === s).map(q => '<div class="entry"><div class="line"><span><span class="muted">' + (++n) + '.</span> ' + E(q.text) + '</span><span>' + tag(q.type) + (q.weight ? ' <small>' + q.weight + '%</small>' : '') + '</span></div></div>').join('')).join('');
  const batches = r.batches.map((b, i) => '<div class="plan-group">Batch ' + (i + 1) + ' · sent ' + dayY(b.date) + ' by ' + E(b.by) + ' · ' + b.to.length + ' contact' + (b.to.length > 1 ? 's' : '') + '</div>' + b.to.map(id => { const ct = contact(id); return '<div class="entry"><div class="line"><span><strong class="item-name">' + E(ct.org.name) + '</strong> · ' + E(ct.name) + ' <small>' + E(ct.email) + '</small></span>' + recipientStatus(r, ct) + '</div></div>'; }).join('')).join('');
  const hist = r.history.slice().reverse().map(([d, t, by]) => '<div class="entry"><strong style="font-weight:500">' + E(t) + '</strong><small style="display:block">' + dayY(d) + ' · ' + E(by) + '</small></div>').join('');
  const shared = r.shared ? Object.entries({scope: 'Scope', deliverables: 'Deliverables', geography: 'Geography', timeline: 'Timeline', qualifications: 'Qualifications'}).filter(([k]) => r.shared[k]).map(([, v]) => v).join(', ') : 'Scope, deliverables';
  return '<div class="title" style="margin-top:0"><div><button class="link crumb" data-back-requests>All requests</button><h2 style="font-size:20px">' + E(r.name) + ' ' + tag(r.label) + ' ' + tag(r.status, statusCls[r.status]) + '</h2><small>Due ' + dayY(r.deadline) + ' · created ' + day(r.created) + '</small></div><div class="example-actions"><button data-edit-request="' + r.id + '">Edit request</button><button data-remind="' + r.id + '">Send reminder</button></div></div>' +
    '<div class="strip">' + cards.map(([v, t, s], i) => '<div class="card" style="--c:' + ['#3354ac', '#14644e', '#cd6835'][i] + '"><small>' + t + '</small><strong>' + v + '</strong><small>' + s + '</small></div>').join('') + '</div>' +
    '<div class="split"><div>' + panel('Recipients', batches + '<div class="subhead"><button type="button" data-send="' + r.id + '">＋ Invite more vendors</button></div>') + panel('Correspondence', '<div>' + correspondence(p, r) + '</div><div class="subhead"><button type="button" data-followup>Ask follow-up</button> <button type="button" data-revision>Request revision</button></div>') + panel('Questions and deliverables', content + '<div class="subhead"><small>Vendors also see: ' + E(shared) + (r.attachments ? ' · ' + r.attachments.length + ' attachments' : '') + '</small></div>') + '</div><div>' +
    panel('What vendors see', '<div class="pad" style="padding-top:0"><div class="share-list">' + ['Scope', 'Deliverables', 'Geography', 'Timeline', 'Qualifications'].map(x => '<label>' + tag('Shared', 'good') + E(x) + '</label>').join('') + ['Budget and assumptions', 'Rankings and assessments', 'Evaluations and notes'].map(x => '<label class="locked">' + tag('Private', 'lock') + E(x) + '</label>').join('') + '</div></div>') +
    panel('Revision history', hist) + '</div></div>';
}
function renderRequestEditor(p, id) {
  const r = id === 'new' ? {id: 'new', name: 'Final pricing for finalists', label: 'Quote', deadline: '2026-12-19', instructions: '', questions: [{id: 'n1', section: 'Budget', text: 'Pricing — total and breakdown for each service', type: 'Pricing', weight: 100}], shared: {scope: true, deliverables: true, geography: true, timeline: true, qualifications: false}, attachments: []} : structuredClone(req(p, id));
  S.draft = S.draft && S.draft.id === r.id ? S.draft : r;
  const d = S.draft, b = p.brief;
  const types = ['Text', 'Text + files', 'Yes / No', 'Choice', 'Number', 'Date', 'File', 'Pricing'];
  const qrows = d.questions.map((q, i) => '<tr><td style="width:150px"><input value="' + E(q.section) + '" data-q="' + i + '" data-k="section" aria-label="Section"></td><td><input value="' + E(q.text) + '" data-q="' + i + '" data-k="text" aria-label="Question"></td><td style="width:150px"><select data-q="' + i + '" data-k="type">' + types.map(t => '<option' + (t === q.type ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></td><td class="narrow"><input type="number" value="' + (q.weight ?? '') + '" data-q="' + i + '" data-k="weight" aria-label="Weight %"></td><td style="width:120px"><div class="move"><button type="button" data-qmove="' + i + ':-1" aria-label="Move up">↑</button><button type="button" data-qmove="' + i + ':1" aria-label="Move down">↓</button><button type="button" data-qdel="' + i + '" aria-label="Remove" style="color:#97382f">✕</button></div></td></tr>');
  const share = [['scope', 'Scope'], ['deliverables', 'Deliverables'], ['geography', 'Geography'], ['timeline', 'Timeline'], ['qualifications', 'Qualifications (Required and Preferred)']];
  return '<div class="title" style="margin-top:0"><div><button class="link crumb" data-cancel-edit>' + (id === 'new' ? 'All requests' : E(d.name)) + '</button><h2 style="font-size:20px">' + (id === 'new' ? 'New request' : 'Edit request') + '</h2></div></div>' +
    (id !== 'new' && req(p, id)?.batches.length ? '<div class="banner info"><span>This request has been sent. Saving creates a new revision; recipients see the change and earlier versions stay in the revision history.</span></div>' : '') +
    panel('Details', '<div class="pad" style="padding-top:0"><div class="grid"><label class="field">Request name<input data-d="name" value="' + E(d.name) + '"></label><label class="field">Label (optional)<select data-d="label">' + ['', 'RFI', 'RFP', 'Quote'].map(l => '<option' + (l === d.label ? ' selected' : '') + ' value="' + l + '">' + (l || 'None') + '</option>').join('') + '</select></label><label class="field">Response deadline<input type="date" data-d="deadline" value="' + E(d.deadline) + '"></label><label class="field">Template<select><option>Copy of Clinical CRO services</option><option>None</option></select></label></div><label class="field">Instructions to vendors<textarea data-d="instructions">' + E(d.instructions || '') + '</textarea></label></div>') +
    '<div class="split"><div>' + panel('Questions and deliverables', table(['Section', 'Question', 'Answer type', 'Weight %', ''], qrows, 'editor-table') + '<div class="subhead example-actions"><button type="button" data-qadd>＋ Add question</button><button type="button" data-save-template>Save as template</button></div>') +
    panel('Pricing', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px;font-size:14px">Each pricing question asks for a total and a breakdown. Choose how the services in the brief are quoted.</p><div class="radio-cards"><label><input type="radio" name="pm" data-pricing="separate"' + (b.pricingMode === 'separate' ? ' checked' : '') + '><span><strong>A total for each service</strong>' + b.services.map(s => E(s.name)).join(' · ') + ' — each with its own total and breakdown</span></label><label><input type="radio" name="pm" data-pricing="bundle"' + (b.pricingMode === 'bundle' ? ' checked' : '') + '><span><strong>One bundled total</strong>All services priced together, with one breakdown</span></label></div></div>') + '</div><div>' +
    panel('Shared from the brief', '<div class="pad" style="padding-top:0"><p style="margin:0 0 6px;font-size:14px">Review exactly what recipients will see.</p><div class="share-list">' + share.map(([k, t]) => '<label><input type="checkbox" data-share="' + k + '"' + (d.shared?.[k] ? ' checked' : '') + '>' + E(t) + '</label>').join('') + ['Budget and assumptions', 'Rankings, assessments and notes'].map(t => '<label class="locked">' + icon(I.lock) + E(t) + '<small>' + tag('Always private', 'lock') + '</small></label>').join('') + '</div></div>') +
    panel('Attachments', '<div class="pad" style="padding-top:0">' + (d.attachments || []).map(a => '<div class="contact-line"><span>' + E(a) + '</span><span><button type="button" class="link">Remove</button></span></div>').join('') + '<label class="field drawer-file">Add files<input type="file" multiple></label></div>') + '</div></div>' +
    '<div class="save" style="position:sticky;bottom:0"><button type="button" class="cancel" data-cancel-edit>Cancel</button><button type="button" data-save-draft>Save draft</button><button type="button" data-preview-supplier>Preview supplier page</button><button type="button" class="primary" data-review-send>Review and send</button></div>';
}

/* ---------- Compare ---------- */
function cmpRequest(p) { return req(p, S.cmp.requestId) || p.requests[p.requests.length - 1]; }
function cmpVersion(r, oid) { const want = S.cmp.versions[r.id + ':' + oid]; const vs = r.responses[oid]; return vs.find(v => v.v === want) || vs[vs.length - 1]; }
function evalFor(r, oid, v) { return r.evaluations[oid + ':' + v] || (r.evaluations[oid + ':' + v] = {answers: {}, overall: null}); }
function weightedScore(r, ev) {
  if (!ev.scores) return null;
  const secs = [...new Set(r.questions.map(q => q.section))];
  let tw = 0, ts = 0;
  for (const s of secs) { const w = r.questions.filter(q => q.section === s).reduce((a, q) => a + (q.weight || 0), 0); if (ev.scores[s] != null) { tw += w; ts += w * ev.scores[s]; } }
  return tw ? ts / tw : null;
}
function priceTotals(p, r, ans) {
  const pq = r.questions.find(q => q.type === 'Pricing'); if (!pq || !ans?.[pq.id]) return null;
  const lines = Object.entries(ans[pq.id]);
  const missing = lines.filter(([, [n]]) => n == null).map(([sid]) => p.brief.services.find(s => s.id === sid)?.name || 'a service');
  return {total: lines.reduce((a, [, [n]]) => a + (n || 0), 0), missing};
}
function renderCompare(p) {
  if (!p.requests.length) return '<section class="panel empty-panel"><div><h2>Nothing to compare yet</h2><p>Responses appear here side by side once vendors submit them.</p></div></section>';
  const r = cmpRequest(p);
  const vendors = Object.keys(r.responses).filter(o => !S.cmp.hidden.has(o));
  const invited = reqCounts(r).orgsInvited;
  const toolbar = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 230px;">Request<select data-cmp-request>' + p.requests.map(x => '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + E(x.name) + (x.label ? ' (' + x.label + ')' : '') + '</option>').join('') + '</select></label><label style="--control-width: 170px;">Show<select data-cmp-show><option value="all"' + (S.cmp.show === 'all' ? ' selected' : '') + '>All answers</option><option value="attention"' + (S.cmp.show === 'attention' ? ' selected' : '') + '>Needs attention</option><option value="changed"' + (S.cmp.show === 'changed' ? ' selected' : '') + '>Changed — re-review</option></select></label><div class="segmented" style="--control-width:170px;align-self:end"><button type="button" data-cmp-mode="table" aria-pressed="' + (S.cmp.mode === 'table') + '">Table</button><button type="button" data-cmp-mode="cards" aria-pressed="' + (S.cmp.mode === 'cards') + '">Cards</button></div><label class="toggle" style="--control-width:150px;align-self:center"><input type="checkbox" data-cmp-weighted' + (S.cmp.weighted ? ' checked' : '') + '> Weighted scoring</label><label class="toggle" style="--control-width:130px;align-self:center"><input type="checkbox" data-cmp-blind' + (S.cmp.blind ? ' checked' : '') + '> Blind review</label></div><div class="filter-extra" style="margin-top:12px"><span class="toggle" style="flex:none">Vendors</span>' + Object.keys(r.responses).map(o => '<label class="toggle" style="flex:none"><input type="checkbox" data-cmp-vendor="' + o + '"' + (S.cmp.hidden.has(o) ? '' : ' checked') + '> ' + E(vName(p, r, o)) + '</label>').join('') + invited.filter(o => !r.responses[o]).map(o => '<span class="tag" style="flex:none">' + E(S.cmp.blind ? 'Invited vendor' : org(o).name) + ' · no response</span>').join('') + '</div></div>';
  const award = p.award ? awardPanel(p) : '';
  return award + toolbar + (S.cmp.mode === 'table' ? compareTable(p, r, vendors) : compareCards(p, r, vendors));
}
function answerCell(p, r, q, oid, v) {
  const ans = r.answers[oid]?.[v.v]?.[q.id];
  const ev = evalFor(r, oid, v.v), [m, note] = ev.answers[q.id] || ['', ''];
  const changed = v.changed?.includes(q.id);
  let body;
  if (q.type === 'Pricing') {
    const mode = p.brief.pricingMode;
    body = Object.entries(ans || {}).map(([sid, [n, bd]]) => { const s = p.brief.services.find(x => x.id === sid); return '<div style="margin-bottom:8px"><small>' + E(s ? s.name : 'All services') + '</small><div class="money">' + money(n) + '</div><details><summary style="font-size:12px">Breakdown</summary><small>' + E(bd) + '</small></details></div>'; }).join('') || '<span class="notasked">No answer</span>';
    void mode;
  } else body = ans ? '<p class="answer">' + E(ans) + '</p>' : '<span class="notasked">No answer</span>';
  const fu = r.followups.filter(f => f.q === q.id && f.scope === 'private' && f.to.includes(oid)).map(f => { const rp = f.replies[oid]; return '<div class="thread"><small>Follow-up · ' + day(f.date) + '</small><p>' + E(f.text) + '</p>' + (rp ? '<div class="reply"><p>' + E(rp[0]) + '</p><small>' + E(rp[2]) + ' · ' + day(rp[1]) + '</small></div>' : '<p class="muted">Awaiting reply</p>') + '</div>'; }).join('');
  return '<td class="' + (changed ? 'changed' : '') + '">' + (changed ? '<span class="sig risk" style="display:inline-block;margin-bottom:6px">Changed in v' + v.v + ' · re-review</span>' : '') + body +
    '<div class="cell-tools"><select class="mark ' + markClass(m) + '" data-amark="' + r.id + '|' + oid + '|' + v.v + '|' + q.id + '" aria-label="Answer assessment"><option value="">Not assessed</option>' + ['Acceptable', 'Needs clarification', 'Unacceptable'].map(x => '<option' + (x === m ? ' selected' : '') + '>' + x + '</option>').join('') + '</select><button type="button" class="icon-btn" title="Private note" aria-label="Private note" data-note-toggle="' + oid + q.id + '">' + icon(I.note) + '</button><button type="button" class="icon-btn" title="Ask follow-up" aria-label="Ask follow-up" data-followup="' + oid + '|' + q.id + '">' + icon(I.question) + '</button></div>' +
    (note || S.expanded['note' + oid + q.id] ? '<input class="note-input" placeholder="Private note" value="' + E(note) + '" data-anote="' + r.id + '|' + oid + '|' + v.v + '|' + q.id + '">' : '') + fu + '</td>';
}
function compareTable(p, r, vendors) {
  const vs = Object.fromEntries(vendors.map(o => [o, cmpVersion(r, o)]));
  const head = '<tr><th>Question</th>' + vendors.map(o => { const all = r.responses[o], v = vs[o]; return '<th class="vhead"><strong>' + E(vName(p, r, o)) + '</strong><select data-cmp-version="' + r.id + ':' + o + '" aria-label="Version">' + all.map(x => '<option value="' + x.v + '"' + (x.v === v.v ? ' selected' : '') + '>v' + x.v + ' · ' + day(x.date) + ' · ' + E(S.cmp.blind ? 'Vendor contact' : x.by) + (x.v === all[all.length - 1].v ? ' (latest)' : '') + '</option>').join('') + '</select></th>'; }).join('') + '</tr>';
  const totals = vendors.map(o => priceTotals(p, r, r.answers[o]?.[vs[o].v]));
  const minT = Math.min(...totals.filter(t => t && !t.missing.length).map(t => t.total));
  const resp = [];
  resp.push('<tr class="resp"><td>Overall assessment</td>' + vendors.map(o => { const ev = evalFor(r, o, vs[o].v), ov = ev.overall; return '<td><select class="mark ' + markClass(ov?.[0]) + '" data-omark="' + r.id + '|' + o + '|' + vs[o].v + '" aria-label="Overall assessment"><option value="">Not assessed</option>' + ['Strong', 'Viable', 'Weak'].map(x => '<option' + (x === ov?.[0] ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' + (ov?.[1] ? '<p class="answer" style="margin-top:6px;font-size:13px">' + E(ov[1]) + '</p><small>' + day(ov[2]) + ' · Alex Example</small>' : (vs[o].v > 1 && !ov ? '<small class="row-sub">New version — not yet assessed</small>' : '')) + '</td>'; }).join('') + '</tr>');
  if (S.cmp.weighted) resp.push('<tr class="resp"><td>Weighted score</td>' + vendors.map(o => { const s = weightedScore(r, evalFor(r, o, vs[o].v)); return '<td>' + (s == null ? '<small class="muted">Score each section below</small>' : '<div class="score"><strong>' + s.toFixed(1) + '</strong><span class="bar"><i style="width:' + (s / 5 * 100) + '%"></i></span><small>/ 5</small></div>') + '</td>'; }).join('') + '</tr>');
  if (totals.some(Boolean)) resp.push('<tr class="resp"><td>Total price<small class="row-sub" style="font-weight:400">Sum of service totals in the selected versions</small></td>' + vendors.map((o, i) => { const t = totals[i]; if (!t) return '<td>—</td>'; const low = !t.missing.length && t.total === minT; return '<td><span class="money ' + (low ? 'lowest' : '') + '">' + money(t.total) + '</span>' + (low ? ' ' + tag('Lowest complete', 'good') : '') + (t.missing.length ? '<br>' + tag('Excludes ' + t.missing.join(', '), 'warn') : '') + '</td>'; }).join('') + '</tr>');
  const secs = [...new Set(r.questions.map(q => q.section))];
  const body = secs.map(s => {
    const qs = r.questions.filter(q => q.section === s && showQ(r, q, vendors, vs));
    if (!qs.length) return '';
    const w = r.questions.filter(q => q.section === s).reduce((a, q) => a + (q.weight || 0), 0);
    const group = '<tr class="group"><td>' + E(s) + (w ? ' <small style="font-weight:400">· weight ' + w + '%</small>' : '') + '</td>' + vendors.map(o => { const ev = evalFor(r, o, vs[o].v); return '<td>' + (S.cmp.weighted ? '<label class="toggle" style="font-weight:500">Score <select data-score="' + r.id + '|' + o + '|' + vs[o].v + '|' + E(s) + '" style="border:1px solid #c9d3dd;border-radius:5px;padding:3px"><option value="">–</option>' + [1, 2, 3, 4, 5].map(n => '<option' + (ev.scores?.[s] === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' : '') + '</td>'; }).join('') + '</tr>';
    return group + qs.map(q => {
      const row = '<tr class="' + (vendors.some(o => vs[o].changed?.includes(q.id)) ? 'changed' : '') + '"><td><div class="qtext">' + E(q.text) + '</div><div class="qmeta">' + tag(q.type) + '<button type="button" class="link" style="font-size:13px" data-followup="|' + q.id + '">Ask all vendors</button></div></td>' + vendors.map(o => answerCell(p, r, q, o, vs[o])).join('') + '</tr>';
      const shared = r.followups.filter(f => f.q === q.id && f.scope === 'shared').map(f => '<tr><td><div class="thread shared" style="margin:0"><small>Shared follow-up · ' + day(f.date) + '</small><p>' + E(f.text) + '</p></div></td>' + vendors.map(o => { if (!f.to.includes(o)) return '<td><span class="notasked">Not asked</span></td>'; const rp = f.replies[o]; return '<td>' + (rp ? '<div class="thread shared" style="margin:0"><p>' + E(rp[0]) + '</p><small>' + E(S.cmp.blind ? 'Vendor' : rp[2]) + ' · ' + day(rp[1]) + '</small></div>' : '<span class="tag warn">Awaiting reply</span>') + '</td>'; }).join('') + '</tr>').join('');
      return row + shared;
    }).join('');
  }).join('');
  return '<section class="panel"><div class="scroll"><table class="cmp" style="--cols:' + vendors.length + '"><thead>' + head + '</thead><tbody>' + resp.join('') + body + '</tbody></table></div></section>';
}
function showQ(r, q, vendors, vs) {
  if (S.cmp.show === 'all') return true;
  if (S.cmp.show === 'changed') return vendors.some(o => vs[o].changed?.includes(q.id));
  return vendors.some(o => { const m = evalFor(r, o, vs[o].v).answers[q.id]?.[0]; return m === 'Needs clarification' || m === 'Unacceptable' || vs[o].changed?.includes(q.id) || r.followups.some(f => f.q === q.id && f.to.includes(o) && !f.replies[o]); });
}
function compareCards(p, r, vendors) {
  const vs = Object.fromEntries(vendors.map(o => [o, cmpVersion(r, o)]));
  const qs = r.questions.filter(q => showQ(r, q, vendors, vs));
  if (!qs.length) return '<p class="pad">No answers need attention.</p>';
  S.cmp.qi = Math.min(S.cmp.qi, qs.length - 1);
  const q = qs[S.cmp.qi];
  const nav = '<div class="qnav"><button type="button" data-qi="-1"' + (S.cmp.qi === 0 ? ' disabled' : '') + '>← Previous</button><select data-qi-select aria-label="Question">' + qs.map((x, i) => '<option value="' + i + '"' + (i === S.cmp.qi ? ' selected' : '') + '>' + (i + 1) + '. ' + E(x.section) + ' — ' + E(x.text) + '</option>').join('') + '</select><button type="button" data-qi="1"' + (S.cmp.qi === qs.length - 1 ? ' disabled' : '') + '>Next →</button></div>';
  const cards = vendors.map(o => { const v = vs[o]; const td = answerCell(p, r, q, o, v).replace(/^<td[^>]*>/, '').replace(/<\/td>$/, ''); return '<section class="panel"><div class="program-head"><h2 style="padding:14px 16px">' + E(vName(p, r, o)) + '</h2><span><small>v' + v.v + ' · ' + day(v.date) + '</small></span></div><div class="pad" style="padding-top:0">' + td + '</div></section>'; }).join('');
  return nav + panel('', '<div class="pad"><strong>' + E(q.text) + '</strong> ' + tag(q.type) + '</div>') + '<div class="cards-grid">' + cards + '</div>';
}
function awardPanel(p) {
  const a = p.award, r = req(p, a.request), done = a.onboarding.filter(x => x[1]).length;
  return '<section class="panel award"><div class="pad"><div class="line"><h2>' + icon(I.award) + ' Awarded to ' + E(org(a.orgId).name) + '</h2>' + tag('Selected', 'good') + '</div><dl class="grid3"><div><dt>Response used</dt><dd>' + E(r.name) + ' · v' + a.v + ' · ' + day(latest(r, a.orgId).date) + '</dd></div><div><dt>Approved by</dt><dd>' + E(a.approver) + ' · ' + dayY(a.date) + '</dd></div><div><dt>Notices</dt><dd>' + Object.entries(a.notices).map(([o, t]) => E(org(o).name) + ': ' + E(t)).join('<br>') + '</dd></div></dl><p style="margin-top:12px"><strong>Rationale.</strong> ' + E(a.rationale) + '</p></div><h2 style="border-top:1px solid #e1e6ec">Onboarding · ' + done + ' of ' + a.onboarding.length + ' done</h2><div class="pad checklist" style="padding-top:0">' + a.onboarding.map(([t, d, dt], i) => '<label><input type="checkbox" data-onboard="' + i + '"' + (d ? ' checked' : '') + '>' + E(t) + '<small>' + (dt ? day(dt) : '') + '</small></label>').join('') + '</div></section>';
}

/* ---------- Custom views ---------- */
function renderViews(p) {
  if (S.viewId) {
    const v = p.views.find(x => x.id === S.viewId);
    return '<div class="title" style="margin-top:0"><div><button class="link crumb" data-view-back>All custom views</button><h2 style="font-size:20px">' + E(v.title) + '</h2><small>' + E(v.kind) + ' · created by ' + E(v.by) + ' on ' + dayY(v.date) + ' · data as of ' + dayY(v.date) + '</small></div></div>' + panel('', '<div class="view-frame">' + viewBody(p, v) + '</div>');
  }
  const rows = p.views.map(v => '<tr><td><button class="link" data-open-view="' + v.id + '">' + E(v.title) + '</button><small class="row-sub">' + E(v.summary) + '</small></td><td>' + E(v.kind) + '</td><td><span class="assistant-actions" style="gap:6px">' + (A[v.by] || '') + E(v.by) + '</span></td><td>' + day(v.date) + '</td></tr>');
  return panel('Saved views', table(['View', 'Type', 'Creator', 'Created'], rows.length ? rows : ['<tr><td colspan="4">No saved views yet.</td></tr>'])) +
    panel('Create with an assistant', '<div class="pad" style="padding-top:0"><p style="margin:0 0 14px;font-size:14px">Ask for any view of this project — a CDA tracker, a bid-defence scorecard, a cost chart — and save it here. Views read the project’s records and state their data date.</p>' + assistants('Create with', 'view') + '</div>');
}
function viewBody(p, v) {
  const r = req(p, 'r2');
  if (v.id === 'v1') {
    const colors = ['#3354ac', '#8538a4'];
    return '<p style="margin:0 0 12px;font-size:14px">Latest submitted totals for ' + E(r.name) + '. Lowest per service highlighted in the table view.</p>' + p.brief.services.map((s, si) => { const vals = Object.keys(r.responses).map(o => [o, r.answers[o][latest(r, o).v].k6[s.id][0]]); const max = Math.max(...vals.map(x => x[1] || 0)); return '<h3 style="margin:16px 0 6px">' + E(s.name) + '</h3>' + vals.map(([o, n]) => '<div class="hbar"><span>' + E(org(o).name) + '</span><span class="track2"><i style="--c:' + colors[si] + ';width:' + ((n || 0) / max * 100) + '%"></i></span><strong style="font-weight:500;text-align:right">' + money(n) + '</strong></div>').join(''); }).join('');
  }
  if (v.id === 'v2') return table(['Organization', 'CDA sent', 'CDA signed', 'Status'], p.vendors.map((x, i) => '<tr><td>' + E(org(x.orgId).name) + '</td><td>' + day('2026-10-1' + (i % 9)) + '</td><td>' + (i < 5 ? day('2026-10-2' + i) : '—') + '</td><td>' + (i < 5 ? tag('Signed', 'good') : tag('Pending', 'warn')) + '</td></tr>'));
  return table(['Criterion', 'Weight', 'Northbridge', 'Aster', 'Kestrel'], [['Team presentation', '25%'], ['Answers to sponsor questions', '25%'], ['Recruitment plan', '20%'], ['Risk mitigation', '15%'], ['Cultural fit', '15%']].map(([c, w]) => '<tr><td>' + c + '</td><td>' + w + '</td><td>–</td><td>–</td><td>–</td></tr>'));
}

/* ---------- Organizations, templates, activity, settings ---------- */
function renderOrgs() {
  const cols = 'grid-template-columns: 64px minmax(220px, 2fr) minmax(200px, 1.6fr) minmax(140px, 1fr) minmax(160px, 1.2fr);';
  const rows = D.orgs.map(o => { const ps = D.projects.filter(p => p.vendors.some(v => v.orgId === o.id)); const n = o.departments.reduce((a, d) => a + d.contacts.length, 0); return '<article class="SiteAgentWorkspace_resultRow combined-entity-row" style="' + cols + '"><span class="combined-country-code">' + o.country + '</span><div class="SiteAgentWorkspace_identity"><span>' + E(o.name) + '</span><small class="row-sub">' + E(o.hq) + '</small></div><span>' + E(o.services.join(' · ')) + '</span><span>' + o.departments.length + ' department' + (o.departments.length > 1 ? 's' : '') + ' · ' + n + ' contact' + (n > 1 ? 's' : '') + '</span><span>' + (ps.map(p => E(p.vendors.find(v => v.orgId === o.id).stage) + ' · ' + E(p.name.replace(/^Select a /, ''))).join('<br>') || '—') + '</span></article>'; });
  return '<div class="title"><h1>Organizations<small class="example-label">Example data</small></h1><div><button class="primary" data-add-org>＋ Add organization</button></div></div><div class="intel-app root combined-workspace combined-extension-surface project-scope"><div class="SiteAgentWorkspace_tableViewport combined-entity-viewport" style="margin-top:0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width: 900px;"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '"><span>Country</span><span>Organization</span><span>Services</span><span>Contacts</span><span>Projects</span></div><div class="SiteAgentWorkspace_resultList">' + rows.join('') + '</div></div></div></div>';
}
function renderTemplates() {
  if (S.templateId) {
    const t = D.templates.find(x => x.id === S.templateId);
    const qs = [['Organization', 'Describe the legal entity, ownership and locations that would perform the work.', 'Text'], ['Experience', 'List comparable studies in the last five years.', 'Text + files'], ['Team', 'Name the proposed project lead and attach a CV.', 'Text + files'], ['Quality', 'Summarise the last two regulatory inspections.', 'Text'], ['Timeline', 'Confirm the earliest start date.', 'Date'], ['Budget', 'Pricing — total and breakdown for each service.', 'Pricing']];
    return '<div class="title"><div><button class="link crumb" data-template-back>Templates</button><h1>' + E(t.name) + '</h1></div><div class="title-actions"><button data-handoff-prompt="template">Revise with assistant</button><button class="primary" data-save-tpl>Save template</button></div></div><p class="muted" style="margin:-8px 0 16px">Each request gets its own copy, so editing a template never changes what earlier recipients saw.</p>' + panel('Questions', table(['Section', 'Question', 'Answer type', ''], qs.map(([s, q, ty]) => '<tr><td style="width:160px"><input value="' + s + '"></td><td><input value="' + E(q) + '"></td><td style="width:150px"><select><option>' + ty + '</option></select></td><td style="width:120px"><div class="move"><button>↑</button><button>↓</button><button style="color:#97382f">✕</button></div></td></tr>'), 'editor-table') + '<div class="subhead"><button>＋ Add question</button></div>');
  }
  const rows = D.templates.map(t => '<tr><td><button class="link" data-open-template="' + t.id + '">' + E(t.name) + '</button><small class="row-sub note">' + E(t.description) + '</small></td><td>' + (t.starter ? tag('Starter') : tag('Saved', 'info')) + '</td><td>' + t.questions + '</td><td>' + day(t.updated) + '</td></tr>');
  return '<div class="title"><h1>Templates</h1><div class="title-actions"><button data-handoff-prompt="template">Create with assistant</button><button class="primary" data-open-template="t1">＋ New template</button></div></div>' + panel('Request templates', table(['Template', 'Type', 'Questions', 'Updated'], rows));
}
function renderActivity() {
  const items = D.activity.filter(a => S.activityMode === 'All' || ['Submission', 'Revised response'].includes(a[1]));
  return '<div class="title"><h1>Activity<small class="example-label">Example data</small></h1><div></div></div><div class="tabs adaptive-bar"><div class="filter-line">' + ['All', 'Needs review'].map(m => '<button data-activity="' + m + '" class="' + (S.activityMode === m ? 'active' : '') + '" style="--control-width: 110px;">' + m + '</button>').join('') + '</div></div>' + panel('Notifications', table(['Date', 'Event', 'Item', 'Project'], items.map(([d, ev, t, p, r]) => '<tr><td>' + day(d) + '</td><td>' + E(ev) + '</td><td><button class="link" style="font-weight:500!important" data-goto="' + p + '|' + r + '">' + E(t) + '</button></td><td>' + E(D.projects.find(x => x.id === p).name) + '</td></tr>')));
}
function renderSettings() {
  const tabs = ['Account', 'Notifications', 'Assistants', 'Team'];
  const pref = (t, s, on) => '<div class="mail-pref"><span><strong>' + t + '</strong><small>' + s + '</small></span><input type="checkbox" role="switch"' + (on ? ' checked' : '') + ' aria-label="' + t + '"></div>';
  const body = S.settingsTab === 'Notifications' ? panel('Email notifications', '<div class="pad gearform" style="max-width:none;padding-top:0">' + pref('Submissions', 'A vendor submits a response to one of your requests.', true) + pref('Replies to follow-ups', 'A vendor answers a follow-up question.', true) + pref('Revised responses', 'A vendor submits a new version after a revision request.', true) + pref('Reminder approvals', 'Ask me before sending deadline reminders to vendors.', true) + pref('Weekly summary', 'One email per week with open requests and pending reviews.', false) + '</div>')
    : S.settingsTab === 'Assistants' ? '<div class="assistant-settings-cards">' + ['ChatGPT', 'Claude'].map(n => panel(n, '<div class="pad"><p>Connect to use Outsourcing inside ' + n + '. With your permission, ' + n + ' can draft briefs, requests and follow-ups, research vendors with TrialAgents Intel and save custom views. You review anything sent to vendors.</p>' + assistantButton(n, 'Connect to') + '</div>')).join('') + '</div>'
    : panel(S.settingsTab, '<div class="pad">' + (S.settingsTab === 'Team' ? 'Invite colleagues as Editor or Read only. Reviewers see evaluations; vendors never do.' : 'Name, email and password are managed by your TrialAgents account.') + '</div>');
  return '<div class="title"><h1>Settings</h1></div><div class="settings-page pipeline-settings"><nav class="settings-tabs">' + tabs.map(t => '<button type="button" data-settings="' + t + '" class="' + (S.settingsTab === t ? 'active' : '') + '">' + t + '</button>').join('') + '</nav><div class="settings-sections">' + body + '</div></div>';
}

/* ---------- Supplier page ---------- */
function renderSupplier() {
  const p = SUPPLIER_PROJECT, r = req(p, 'r2');
  if (S.sup.step === 'signin') {
    return '<div class="supplier-content"><section class="panel signin"><div class="pad"><h2 style="font-size:20px">Respond to Full proposal and budget</h2><p>Example Bio invited you to respond by ' + dayY(r.deadline) + '. Create a TrialAgents Outsourcing account to open the request. Returning users sign in with the same link.</p></div><form class="pad" style="padding-top:0" data-sup-signin><label class="field">Work email<input type="email" value="dana.whitfield@northbridge.example" readonly></label><label class="field">Password<input type="password" value="example-password"></label><div class="grid"><label class="field">Full name<input value="Dana Whitfield"></label><label class="field">Title<input value="Director, Proposals"></label></div><label class="field">Organization<input value="Northbridge Clinical Research"></label><div class="save" style="position:static;box-shadow:none"><button type="button" class="link" data-sup-existing>I already have an account</button><button type="submit" class="primary">Create account and open request</button></div></form></section></div>';
  }
  const vs = r.responses.o1, last = vs[vs.length - 1];
  const tabs = ['Request', 'Your response', 'Follow-ups', 'Versions'];
  const counts = {'Follow-ups': r.followups.filter(f => f.to.includes('o1')).length, Versions: vs.length};
  const bar = '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Project tables">' + tabs.map(t => '<button type="button" data-sup-tab="' + t + '"' + (S.sup.tab === t ? ' aria-current="page"' : '') + '>' + t + (counts[t] ? ' <span>' + counts[t] + '</span>' : '') + '</button>').join('') + '</nav><div class="workspace-table-tools"><button type="button">' + i15(I.download) + ' Download as PDF</button></div></div>';
  let body = '';
  if (S.sup.tab === 'Request') {
    const b = p.brief;
    body = panel('About the work', '<dl class="details" style="padding-top:4px"><dt>Scope</dt><dd>' + E(b.scope) + '</dd><dt>Deliverables</dt><dd>' + b.deliverables.map(E).join(' · ') + '</dd><dt>Geography</dt><dd>' + E(b.geography) + '</dd><dt>Timeline</dt><dd>' + E(b.timeline) + '</dd><dt>Vendor qualifications</dt><dd>' + b.qualifications.map(q => E(q.text) + ' (' + q.level.toLowerCase() + ')').join('<br>') + '</dd></dl>') + panel('Instructions and files', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px">' + E(r.instructions) + '</p>' + r.attachments.map(a => '<div class="contact-line"><span>' + E(a) + '</span><span><button class="link">Download</button></span></div>').join('') + '</div>');
  } else if (S.sup.tab === 'Your response') {
    const ans = r.answers.o1[last.v];
    const editing = S.sup.copy;
    const secs = [...new Set(r.questions.map(q => q.section))];
    const field = q => {
      const a = ans[q.id];
      if (q.type === 'Pricing') return p.brief.services.map(s => '<div class="price-block"><h3>' + E(s.name) + '</h3><div class="grid"><label class="field">Total (EUR)<input inputmode="decimal" value="' + (a[s.id][0] ?? '') + '"' + (editing ? '' : ' readonly') + '></label><label class="field">Attach budget file<input type="file"' + (editing ? '' : ' disabled') + '></label></div><label class="field">Cost breakdown<textarea' + (editing ? '' : ' readonly') + '>' + E(a[s.id][1]) + '</textarea></label></div>').join('') + '<p class="muted" style="font-size:14px">Total across services: <strong>' + money(p.brief.services.reduce((t, s) => t + (a[s.id][0] || 0), 0)) + '</strong></p>';
      return '<label class="field">' + E(q.text) + (q.type === 'Date' ? '<input value="' + E(a) + '"' : '<textarea') + (editing ? '' : ' readonly') + (q.type === 'Date' ? '>' : '>' + E(a) + '</textarea>') + '</label>' + (q.type === 'Text + files' ? '<label class="field">Files<input type="file" multiple' + (editing ? '' : ' disabled') + '></label>' : '');
    };
    body = (editing ? '<div class="banner info"><span>You are editing a copy of version ' + last.v + '. Version ' + last.v + ' stays on record until you submit version ' + (last.v + 1) + '.</span><button type="button" data-sup-copy="0">Discard copy</button></div>' : '<div class="banner info"><span>Version ' + last.v + ' submitted ' + dayY(last.date) + ' by ' + E(last.by) + '. Example Bio can see this version.</span><button type="button" class="primary" data-sup-copy="1">Edit a copy</button></div>') +
      secs.map(s => panel(E(s), '<div class="pad" style="padding-top:0">' + r.questions.filter(q => q.section === s).map(field).join('') + '</div>')).join('');
  } else if (S.sup.tab === 'Follow-ups') {
    body = r.followups.filter(f => f.to.includes('o1')).map(f => { const rp = f.replies.o1, q = r.questions.find(x => x.id === f.q); return panel('', '<div class="pad"><small>' + day(f.date) + ' · Example Bio' + (q ? ' · on “' + E(q.text) + '”' : '') + '</small><p style="margin:8px 0">' + E(f.text) + '</p>' + (rp ? '<div class="thread"><p>' + E(rp[0]) + '</p><small>' + E(rp[2]) + ' · ' + day(rp[1]) + '</small></div>' : '<label class="field">Your reply<textarea></textarea></label><button class="primary">Send reply</button>') + '</div>'); }).join('') + panel('Revision requests', '<div class="pad" style="padding-top:0">' + r.revisions.filter(x => x.to.includes('o1')).map(x => '<p>' + day(x.date) + ' · ' + E(x.message) + ' ' + tag(x.status.o1, 'good') + '</p>').join('') + '</div>');
  } else {
    body = panel('Submitted versions', table(['Version', 'Submitted', 'By', 'Changed answers', ''], vs.slice().reverse().map(v => '<tr><td>Version ' + v.v + (v === last ? ' ' + tag('Current', 'good') : '') + '</td><td>' + dayY(v.date) + '</td><td>' + E(v.by) + '</td><td>' + (v.changed ? v.changed.length + ' (Budget)' : '—') + '</td><td><button class="link">View</button></td></tr>')));
  }
  const dock = '<div class="workspace-access-dock"><div class="workspace-access workspace-access-docked"><p>' + (S.sup.copy ? 'Draft copy saved just now · Due ' + dayY(r.deadline) : 'Due ' + dayY(r.deadline) + ' · Version ' + last.v + ' submitted') + '</p><button type="button" data-sup-submit' + (S.sup.copy ? '' : ' disabled') + '>' + (S.sup.copy ? 'Submit version ' + (last.v + 1) : 'Submitted') + '</button></div></div>';
  return '<div class="intel-app root combined-workspace combined-extension-surface project-scope"><div class="supplier-content"><h2 class="combined-table-title">Full proposal and budget</h2><p class="supplier-meta">From Example Bio · EX-101 Phase I study · Invited ' + dayY('2026-11-12') + ' · Responding as Northbridge Clinical Research</p>' + bar + '<div style="margin-top:16px">' + body + '</div>' + dock + '</div></div>';
}

/* ---------- Drawers ---------- */
function drawer(title, body, actions) {
  const d = $('#drawer');
  d.innerHTML = '<div class="grip"></div><form id="editform"><div class="line"><h2>' + title + '</h2><button type="button" data-close aria-label="Close">✕</button></div>' + body + '<div class="save"><button type="button" class="cancel" data-close>Cancel</button>' + actions + '</div></form>';
  if (!d.open) d.showModal();
}
const closeDrawer = () => $('#drawer').open && $('#drawer').close();
function handoff(name, kind) {
  const p = proj();
  const prompts = {
    vendors: 'Using TrialAgents Intel, suggest CROs for “' + p.name + '”. Assess each against the project’s qualifications, cite the source for every assessment and mark gaps Unknown. Add them to the Vendors tab as candidates for my review.',
    brief: 'Review the brief for “' + p.name + '” and draft missing scope, deliverables and qualifications. Save the changes as a draft for my review.',
    compare: 'Summarize the differences between the latest responses to “Full proposal and budget”, by section, and list answers that need clarification. Do not change evaluations.',
    view: 'Create a custom view for “' + p.name + '” and save it to the project.',
    template: 'Draft a request template for clinical CRO services. Save it as a draft template for my approval.',
  };
  const text = prompts[kind] || 'Open TrialAgents Outsourcing.';
  drawer('Continue in ' + (name || 'an assistant'), '<p style="font-size:14px">' + (name || 'The assistant') + ' opens with this request. Anything it drafts — vendors, requests, follow-ups, views — comes back here for your review. Nothing is sent to vendors without your confirmation.</p><label class="field">Prepared request<textarea rows="6">' + E(text) + '</textarea></label>' + (name ? '' : assistants('Open in', kind)), name ? '<button type="button" data-copy>Copy</button><button type="button" class="primary" data-close data-done="Opening ' + E(name) + '…">Open ' + E(name) + '</button>' : '<button type="button" data-copy>Copy</button>');
}
function sendDrawer(rid, preselect) {
  const p = proj(), r = req(p, rid) || p.requests[p.requests.length - 1];
  const invited = new Set(r.batches.flatMap(b => b.to));
  const pre = new Set(preselect || p.vendors.filter(v => ['Finalist', 'Shortlisted'].includes(v.stage)).map(v => v.orgId));
  const rows = p.vendors.slice().sort((a, b) => a.rank - b.rank).map(v => org(v.orgId)).flatMap(o => o.departments.flatMap(d => d.contacts.map(c => ({o, d, c}))));
  const row = ({o, d, c}, already) => '<tr><td style="width:36px"><input type="checkbox" data-rcpt="' + c.id + '"' + (already ? ' disabled checked' : pre.has(o.id) ? ' checked' : '') + ' aria-label="Include ' + E(c.name) + '"></td><td><strong class="item-name">' + E(o.name) + '</strong><small class="row-sub">' + E(d.name) + '</small></td><td>' + E(c.name) + '<small class="row-sub">' + E(c.email) + '</small></td></tr>';
  const fresh = rows.filter(x => !invited.has(x.c.id)), done = rows.filter(x => invited.has(x.c.id));
  const list = fresh.map(x => row(x, false));
  const doneList = done.length ? '<details><summary>Already invited · ' + done.length + ' contacts</summary><div class="panel" style="margin:8px 0 0">' + table(['', 'Organization', 'Contact'], done.map(x => row(x, true)), 'recipient-table') + '</div></details>' : '';
  drawer('Invite vendors', '<p style="font-size:14px;margin:0 0 6px"><strong>' + E(r.name) + '</strong> ' + tag(r.label) + ' · due ' + dayY(r.deadline) + '</p><div class="privacy">' + icon(I.lock) + '<span>Recipients see the request, its questions and files, and the brief sections you shared. Budget, rankings and evaluations stay private.</span></div><h3 style="margin:16px 0 8px">Recipients</h3><div class="panel" style="margin:0">' + table(['', 'Organization', 'Contact'], list.length ? list : ['<tr><td colspan="3">Everyone on the vendor list has been invited.</td></tr>'], 'recipient-table') + '</div>' + doneList + '<p class="muted" style="font-size:14px" data-rcpt-summary></p><label class="field">Message (optional)<textarea>We would welcome your proposal for the EX-101 Phase I study.</textarea></label>', '<button type="button" data-copy-link>' + icon(I.link) + ' Copy share link</button><button type="button" class="primary" data-confirm-send>Send invitations</button>');
  updateRcpt();
}
function updateRcpt() {
  const boxes = [...document.querySelectorAll('[data-rcpt]:not(:disabled):checked')];
  const orgs = new Set(boxes.map(b => contact(b.dataset.rcpt).org.id));
  const s = $('[data-rcpt-summary]'); if (s) s.textContent = boxes.length + ' new contact' + (boxes.length === 1 ? '' : 's') + ' at ' + orgs.size + ' organization' + (orgs.size === 1 ? '' : 's') + ' will receive an invitation from TrialAgents Outsourcing.';
  const btn = $('[data-confirm-send]'); if (btn) btn.textContent = 'Send to ' + boxes.length + ' contact' + (boxes.length === 1 ? '' : 's');
}
function followupDrawer(kind, from) {
  const p = proj(), r = cmpRequest(p);
  const [oid, qid] = (from || '|').split('|');
  const all = Object.keys(r.responses), sel = all.filter(o => !S.cmp.hidden.has(o));
  const q = r.questions.find(x => x.id === qid);
  const scope = '<h3 style="margin:18px 0 6px">Send to</h3><div class="radio-cards">' + (oid ? '<label><input type="radio" name="to" checked><span><strong>' + E(org(oid).name) + ' only</strong>Appears beneath their answer</span></label>' : '') + '<label><input type="radio" name="to"' + (oid ? '' : ' checked') + '><span><strong>Selected vendors (' + sel.length + ')</strong>' + sel.map(o => E(org(o).name)).join(', ') + '</span></label><label><input type="radio" name="to"><span><strong>All vendors on this request (' + all.length + ')</strong>Vendors outside this group show “Not asked”</span></label></div>';
  if (kind === 'revision') {
    drawer('Request revision', '<p style="font-size:14px">Each vendor edits a copy of its latest submission and submits a new version. Compare switches to the new version, flags changed answers for re-review, and keeps earlier versions and their evaluations.</p><label class="field">Request<select><option>' + E(r.name) + '</option></select></label>' + scope + '<label class="field">Message (optional)<textarea>Please revise your budget to the updated sample count (1,850 samples).</textarea></label>', '<button type="button" class="primary" data-close data-done="Revision requested">Request revision</button>');
    return;
  }
  drawer('Ask follow-up', '<label class="field">Related question<select><option>' + (q ? E(q.text) : 'General — not linked to a question') + '</option>' + r.questions.filter(x => x !== q).map(x => '<option>' + E(x.text) + '</option>').join('') + '</select></label><label class="field">Question 1<textarea placeholder="What would you like to ask?"></textarea></label><button type="button" data-more-q>＋ Add another question</button>' + scope + '<h3 style="margin:18px 0 6px">Visibility</h3><div class="radio-cards"><label><input type="radio" name="vis" checked><span><strong>Private clarification</strong>Each vendor sees only its own question and reply</span></label><label><input type="radio" name="vis"><span><strong>Shared question</strong>Asked once; replies appear side by side in Compare. Vendors still see only their own reply.</span></label></div>', '<button type="button" data-handoff-prompt="compare">Draft with assistant</button><button type="button" class="primary" data-close data-done="Follow-up sent">Send follow-up</button>');
}
function awardDrawer() {
  const p = proj(), r = req(p, 'r2');
  const fin = Object.keys(r.responses);
  const notice = fin.map(o => { const c = org(o).departments[0].contacts[0]; return '<tr><td><input type="checkbox" checked></td><td>' + E(org(o).name) + '</td><td>' + E(c.name) + '<small class="row-sub">' + E(c.email) + '</small></td><td data-notice="' + o + '">' + (o === 'o1' ? tag('Award', 'good') : tag('Non-selection')) + '</td></tr>'; });
  drawer('Record award', '<div class="grid"><label class="field">Vendor<select data-award-vendor>' + fin.map(o => '<option value="' + o + '">' + E(org(o).name) + '</option>').join('') + '</select></label><label class="field">Response version<select data-award-version><option>v2 · 29 Nov · Tomas Reiner (latest)</option><option>v1 · 24 Nov · Dana Whitfield</option></select></label></div><label class="field">Rationale<textarea>Best-fit unit with in-house GLP bioanalysis; revised budget within range; strongest weighted score (4.6).</textarea></label><div class="grid"><label class="field">Approver<input value="Head of Clinical Operations"></label><label class="field">Decision date<input type="date" value="2026-12-01"></label></div><details open><summary>Notices to review</summary><p style="font-size:14px">Notices are drafted for review and sent only when you confirm.</p><div class="panel" style="margin:0">' + table(['', 'Organization', 'Contact', 'Notice'], notice, 'recipient-table') + '</div></details>', '<button type="button" class="primary" data-confirm-award>Record award</button>');
}
function briefDrawer() {
  const p = proj(), b = p.brief;
  drawer('Edit brief', '<label class="field">Project name *<input value="' + E(p.name) + '" class="plan-name"></label><label class="field">Description<textarea>' + E(p.description) + '</textarea></label><label class="field">Scope<textarea rows="4">' + E(b.scope) + '</textarea></label><label class="field">Deliverables (one per line)<textarea rows="5">' + E(b.deliverables.join('\n')) + '</textarea></label><div class="grid"><label class="field">Geography<input value="' + E(b.geography) + '"></label><label class="field">Owner<input value="' + E(p.owner) + '"></label></div><label class="field">Timeline<input value="' + E(b.timeline) + '"></label><details open><summary>Vendor qualifications</summary>' + b.qualifications.map(q => '<div class="hier-row"><input value="' + E(q.text) + '"><select><option' + (q.level === 'Required' ? ' selected' : '') + '>Required</option><option' + (q.level === 'Preferred' ? ' selected' : '') + '>Preferred</option></select></div>').join('') + '<button type="button">＋ Add qualification</button></details><details open><summary>' + icon(I.lock) + ' Internal only</summary><label class="field">Budget<input value="' + E(b.budget) + '"></label><label class="field">Assumptions<textarea>' + E(b.assumptions) + '</textarea></label></details>', '<button type="button" class="primary" data-close data-done="Saved">Save</button>');
}
function newRequestDrawer() {
  drawer('New request', '<p style="font-size:14px">Choose a starting point. You can edit every question, deliverable and file before anything is sent.</p><div class="newchoices"><button type="button" data-start="brief">' + icon(I.templates) + '<span>From the brief<small class="row-sub">Scope, deliverables, qualifications and pricing for ' + proj().brief.services.length + ' services</small></span></button><button type="button" data-start="template">' + icon(I.copy) + '<span>From a template<small class="row-sub">Clinical CRO, central lab, CMC, facility, or your saved templates</small></span></button><button type="button" data-start="blank">' + icon(I.plus) + '<span>Blank request<small class="row-sub">Start with no questions</small></span></button><button type="button" data-start="assistant">' + icon(I.assess) + '<span>Assistant draft<small class="row-sub">ChatGPT or Claude drafts it for your review</small></span></button></div>', '');
}
function newProjectDrawer() {
  drawer('New project', '<p style="font-size:14px">One project for each vendor selection decision. A name and description are enough to begin.</p><label class="field">Project name *<input class="plan-name" placeholder="Select a CRO for…" data-np-name></label><label class="field">Description<textarea data-np-desc></textarea></label>', '<button type="button" class="primary" data-create-project>Create project</button>');
}

/* ---------- Render and events ---------- */
function render() {
  document.body.classList.toggle('supplier', S.surface === 'supplier');
  renderHeader();
  if (S.surface === 'supplier') { $('#rail').innerHTML = ''; $('#app').innerHTML = renderSupplier(); syncProto(); return; }
  renderRail();
  const fn = {projects: renderProjects, project: renderProject, orgs: renderOrgs, templates: renderTemplates, activity: renderActivity, settings: renderSettings}[S.view];
  $('#app').innerHTML = fn();
  syncProto();
}
function syncProto() { const s = $('#proto select'); if (s) s.value = S.surface === 'supplier' ? 'supplier-' + S.sup.step : 'sponsor'; }
function go(patch) { Object.assign(S, patch); render(); $('#app').scrollTop = 0; }

document.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-select],[data-check],[data-onboard]');
  if (!t) return;
  const d = t.dataset;
  if (t.tagName === 'A' && d.handoff) e.preventDefault();
  if (d.nav) return go({view: d.nav, requestId: null, editing: null, templateId: null});
  if (d.openProject) return go({view: 'project', projectId: d.openProject, tab: D.projects.find(p => p.id === d.openProject).status === 'Awarded' ? 'Compare' : 'Brief', requestId: null, editing: null, viewId: null, cmp: {...S.cmp, requestId: D.projects.find(p => p.id === d.openProject).requests.slice(-1)[0]?.id}});
  if (d.ptab) return go({tab: d.ptab, requestId: null, editing: null, viewId: null});
  if (d.openRequest) return go({requestId: d.openRequest, editing: null});
  if (d.backRequests != null) return go({requestId: null});
  if (d.editRequest) { S.draft = null; return go({editing: d.editRequest}); }
  if (d.cancelEdit != null) { S.draft = null; return go({editing: null}); }
  if (d.start) { if (d.start === 'assistant') return handoff('', 'brief'); closeDrawer(); S.draft = null; return go({tab: 'Requests', requestId: null, editing: 'new'}); }
  if (d.newRequest != null) return newRequestDrawer();
  if (d.newProject != null) return newProjectDrawer();
  if (d.createProject != null) { const name = $('[data-np-name]').value.trim() || 'Untitled selection'; const id = 'p' + (D.projects.length + 1); D.projects.unshift({id, name, description: $('[data-np-desc]').value, owner: D.user.name, status: 'Brief', updated: D.today, brief: {scope: '', deliverables: [], geography: '', timeline: '', services: [], pricingMode: 'separate', budget: '', assumptions: '', qualifications: []}, vendors: [], requests: [], views: []}); closeDrawer(); notify('Project created'); return go({view: 'project', projectId: id, tab: 'Brief'}); }
  if (d.removeExamples != null) { drawer('Delete example projects', '<p style="font-size:14px">The two fictional EX-101 projects and their requests, responses and evaluations are removed. Your own projects are kept.</p>', '<button type="button" class="primary" data-confirm-remove>Delete examples</button>'); return; }
  if (d.confirmRemove != null) { D.projects = D.projects.filter(p => !p.example); closeDrawer(); notify('Examples removed.'); return go({view: 'projects'}); }
  if (d.editBrief != null) return briefDrawer();
  if (d.pricing) { proj().brief.pricingMode = d.pricing; notify(d.pricing === 'bundle' ? 'Vendors will enter one bundled total' : 'Vendors will enter a total for each service'); return render(); }
  if (d.handoff) return handoff(d.handoff, d.prompt);
  if (d.handoffPrompt) return handoff('', d.handoffPrompt);
  if (d.copy != null) { const text = $('#editform textarea')?.value || ''; navigator.clipboard?.writeText(text).then(() => notify('Request copied'), () => notify('Copy is not available here — select the text instead')); return; }
  if (d.done) { closeDrawer(); notify(d.done); return; }
  if (d.close != null) return closeDrawer();
  if (d.expand) { S.expanded[d.expand] = S.expanded[d.expand] === d.kind ? null : d.kind; return render(); }
  if (d.vfReset != null) { S.vf = {q: '', stage: '', fit: '', country: '', group: ''}; return render(); }
  if (d.bulkStage) { proj().vendors.forEach(v => { if (S.selected.has(v.orgId)) v.stage = d.bulkStage; }); notify('Moved ' + S.selected.size + ' to ' + d.bulkStage); return render(); }
  if (d.bulkGroup != null) { drawer('Save outreach group', '<p style="font-size:14px">' + S.selected.size + ' selected organizations. Earlier invitation batches keep their actual recipients.</p><label class="field">Group name<input id="group-name" value="Round 3"></label>', '<button type="button" class="primary" data-confirm-group>Save group</button>'); return; }
  if (d.confirmGroup != null) { const g = $('#group-name').value.trim() || 'Group'; proj().vendors.forEach(v => { if (S.selected.has(v.orgId)) v.group = g; }); closeDrawer(); notify('Saved group ' + g); return render(); }
  if (d.confirmOverall) { const [rid, o, v, m] = d.confirmOverall.split('|'); evalFor(req(proj(), rid), o, +v).overall = [m, $('#overall-comment').value.trim(), D.today]; closeDrawer(); notify('Assessment saved'); return render(); }
  if (d.clearSel != null) { S.selected.clear(); return render(); }
  if (d.sendSelected != null) return sendDrawer('r2', [...S.selected]);
  if (d.send) return sendDrawer(d.send);
  if (d.confirmSend != null) { closeDrawer(); notify('Prototype: invitations would be sent from TrialAgents Outsourcing'); return; }
  if (d.copyLink != null) { notify('Prototype: a share link would be created here. You review the organization match when it is used.'); return; }
  if (d.reviewSend != null) { S.draft = null; S.editing = null; render(); return sendDrawer('r2'); }
  if (d.saveDraft != null) { notify('Draft saved'); return; }
  if (d.saveTemplate != null || d.saveTpl != null) { notify('Template saved'); return; }
  if (d.qadd != null) { S.draft.questions.push({id: 'n' + Date.now(), section: 'General', text: '', type: 'Text', weight: 0}); return render(); }
  if (d.qdel) { S.draft.questions.splice(+d.qdel, 1); return render(); }
  if (d.qmove) { const [i, dir] = d.qmove.split(':').map(Number), qs = S.draft.questions, j = i + dir; if (j >= 0 && j < qs.length) [qs[i], qs[j]] = [qs[j], qs[i]]; return render(); }
  if (d.followup != null) return followupDrawer('followup', d.followup);
  if (d.revision != null) return followupDrawer('revision');
  if (d.award != null) return awardDrawer();
  if (d.confirmAward != null) { const p = proj(), o = $('[data-award-vendor]').value; p.award = {orgId: o, request: 'r2', v: latest(req(p, 'r2'), o).v, rationale: $('#editform textarea').value, approver: 'Head of Clinical Operations', date: D.today, notices: Object.fromEntries(Object.keys(req(p, 'r2').responses).map(x => [x, x === o ? 'Award notice ready to send' : 'Non-selection notice ready to send'])), onboarding: [['Award and non-selection notices sent', false, ''], ['Contract and work order executed', false, ''], ['Quality agreement signed', false, ''], ['Kick-off meeting', false, ''], ['Vendor set up in finance system', false, ''], ['Hand off to study team in TrialAgents Pipeline', false, '']]}; p.status = 'Awarded'; p.vendors.find(v => v.orgId === o).stage = 'Selected'; closeDrawer(); notify('Award recorded'); return render(); }
  if (d.remind) { notify('Reminder drafted for 2 contacts who have not responded — review before sending'); return; }
  if (d.previewSupplier != null) { S.surface = 'supplier'; S.sup.step = 'respond'; S.sup.tab = 'Request'; return render(); }
  if (d.cmpMode) { S.cmp.mode = d.cmpMode; return render(); }
  if (d.qi) { S.cmp.qi += +d.qi; return render(); }
  if (d.noteToggle) { S.expanded['note' + d.noteToggle] = !S.expanded['note' + d.noteToggle]; return render(); }
  if (d.openView) return go({viewId: d.openView});
  if (d.viewBack != null) return go({viewId: null});
  if (d.openTemplate) return go({view: 'templates', templateId: d.openTemplate});
  if (d.templateBack != null) return go({templateId: null});
  if (d.activity) return go({activityMode: d.activity});
  if (d.goto) { const [p, r] = d.goto.split('|'); return go({view: 'project', projectId: p, tab: 'Requests', requestId: r}); }
  if (d.settings) return go({settingsTab: d.settings});
  if (d.addOrg != null) { drawer('Add organization', '<label class="field">Organization name *<input class="plan-name" placeholder="Full legal name"></label><div class="grid"><label class="field">Country<input></label><label class="field">Services<input placeholder="e.g. Phase I clinical conduct"></label></div><details open><summary>Department and contact</summary><div class="grid"><label class="field">Department<input placeholder="Business development"></label><label class="field">Contact name<input></label><label class="field">Title<input></label><label class="field">Email<input type="email"></label></div></details>', '<button type="button" class="primary" data-close data-done="Organization added">Add to longlist</button>'); return; }
  if (d.addContact) { drawer('Add contact', '<label class="field">Department<input placeholder="e.g. Bioanalytical laboratory"></label><div class="grid"><label class="field">Name<input></label><label class="field">Title<input></label></div><label class="field">Email<input type="email"></label>', '<button type="button" class="primary" data-close data-done="Contact added">Save</button>'); return; }
  if (d.comment) { const inp = $('[data-comment-input="' + d.comment + '"]'); if (inp.value.trim()) { proj().vendors.find(v => v.orgId === d.comment).comments.push({date: D.today, author: D.user.name, text: inp.value.trim()}); render(); } return; }
  if (d.accept) { delete proj().vendors.find(v => v.orgId === d.accept).suggested; notify('Kept as candidate'); return render(); }
  if (d.dismiss) { const p = proj(); p.vendors = p.vendors.filter(v => v.orgId !== d.dismiss); notify('Removed from longlist'); return render(); }
  if (d.moreQ != null) { t.insertAdjacentHTML('beforebegin', '<label class="field">Another question<textarea></textarea></label>'); return; }
  if (d.supTab) { S.sup.tab = d.supTab; return render(); }
  if (d.supCopy) { S.sup.copy = d.supCopy === '1'; S.sup.tab = 'Your response'; return render(); }
  if (d.supSubmit != null) { S.sup.copy = false; notify('Prototype: version 3 would be submitted and Example Bio notified.'); return render(); }
  if (d.supExisting != null) { S.sup.step = 'respond'; return render(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset, p = S.surface === 'sponsor' && S.view === 'project' ? proj() : null;
  if (d.select) { t.checked ? S.selected.add(d.select) : S.selected.delete(d.select); return render(); }
  if (d.vf && t.tagName === 'SELECT') { S.vf[d.vf] = t.value; return render(); }
  if (d.stage) { p.vendors.find(v => v.orgId === d.stage).stage = t.value; notify('Stage updated'); return render(); }
  if (d.assess) { const [o, q] = d.assess.split(':'), v = p.vendors.find(x => x.orgId === o); v.a[q] = [t.value, 'User', 'Your assessment · ' + day(D.today)]; return render(); }
  if (d.check) { const [o, g, i] = d.check.split('|'); p.vendors.find(v => v.orgId === o).checklist[g][+i][1] = t.checked; return; }
  if (d.onboard) { p.award.onboarding[+d.onboard][1] = t.checked; return render(); }
  if (d.cmpRequest != null) { S.cmp.requestId = t.value; S.cmp.hidden.clear(); return render(); }
  if (d.cmpShow != null) { S.cmp.show = t.value; return render(); }
  if (d.cmpWeighted != null) { S.cmp.weighted = t.checked; return render(); }
  if (d.cmpBlind != null) { S.cmp.blind = t.checked; return render(); }
  if (d.cmpVendor) { t.checked ? S.cmp.hidden.delete(d.cmpVendor) : S.cmp.hidden.add(d.cmpVendor); return render(); }
  if (d.cmpVersion) { S.cmp.versions[d.cmpVersion] = +t.value; return render(); }
  if (d.amark) { const [rid, o, v, q] = d.amark.split('|'); const ev = evalFor(req(p, rid), o, +v); ev.answers[q] = [t.value, ev.answers[q]?.[1] || '']; return render(); }
  if (d.anote) { const [rid, o, v, q] = d.anote.split('|'); const ev = evalFor(req(p, rid), o, +v); ev.answers[q] = [ev.answers[q]?.[0] || '', t.value]; return; }
  if (d.omark) { const [rid, o, v] = d.omark.split('|'); const ev = evalFor(req(p, rid), o, +v); if (!t.value) { ev.overall = null; return render(); } drawer('Overall assessment · ' + E(org(o).name), '<p style="font-size:14px">' + tag(t.value, markClass(t.value)) + ' for version ' + v + '. This is separate from the shortlist stage and the award.</p><label class="field">Comment (dated)<textarea id="overall-comment">' + E(ev.overall?.[1] || '') + '</textarea></label>', '<button type="button" class="primary" data-confirm-overall="' + rid + '|' + o + '|' + v + '|' + E(t.value) + '">Save assessment</button>'); return; }
  if (d.score) { const [rid, o, v, s] = d.score.split('|'); const ev = evalFor(req(p, rid), o, +v); ev.scores = ev.scores || {}; ev.scores[s] = t.value ? +t.value : undefined; return render(); }
  if (d.qiSelect != null) { S.cmp.qi = +t.value; return render(); }
  if (d.q != null && S.draft) { S.draft.questions[+d.q][d.k] = d.k === 'weight' ? +t.value : t.value; return; }
  if (d.d && S.draft) { S.draft[d.d] = t.value; return; }
  if (d.share && S.draft) { S.draft.shared[d.share] = t.checked; return; }
  if (d.rcpt) return updateRcpt();
  if (d.awardVendor != null) { document.querySelectorAll('[data-notice]').forEach(c => c.innerHTML = c.dataset.notice === t.value ? tag('Award', 'good') : tag('Non-selection')); return; }
});
document.addEventListener('input', e => { if (e.target.dataset.vf === 'q') { S.vf.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-vf="q"]'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('submit', e => { if (e.target.matches('[data-sup-signin]')) { e.preventDefault(); S.sup.step = 'respond'; S.sup.tab = 'Request'; render(); } else e.preventDefault(); });
$('#drawer').addEventListener('click', e => { if (e.target === $('#drawer')) closeDrawer(); });

// Prototype-only screen switcher.
const proto = document.createElement('div');
proto.id = 'proto';
proto.innerHTML = '<span>Prototype</span><select aria-label="Prototype screen"><option value="sponsor">Sponsor app</option><option value="supplier-signin">Supplier · first sign-in</option><option value="supplier-respond">Supplier · response page</option></select>';
proto.querySelector('select').onchange = e => { const v = e.target.value; if (v === 'sponsor') S.surface = 'sponsor'; else { S.surface = 'supplier'; S.sup.step = v.split('-')[1]; S.sup.tab = 'Your response'; } render(); };
document.body.append(proto);

// Deep links for review and screenshots: #project/p1/Compare, #supplier/respond, #templates
function fromHash() {
  const [a, b, c, x] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (a === 'supplier') { S.surface = 'supplier'; S.sup.step = b || 'signin'; S.sup.tab = c || 'Your response'; if (x === 'copy') S.sup.copy = true; }
  else if (a === 'project') { S.surface = 'sponsor'; S.view = 'project'; S.projectId = b || 'p1'; S.tab = c || 'Brief'; S.cmp.requestId = proj().requests.slice(-1)[0]?.id; if (x) { if (c === 'Requests') S.requestId = x; if (c === 'Vendors') S.expanded[x.split(':')[0]] = x.split(':')[1] || 'assess'; if (c === 'Compare') S.cmp.mode = x; if (c === 'Custom views') S.viewId = x; if (x === 'edit') { S.requestId = null; S.editing = 'r2'; } } }
  else if (a) { S.surface = 'sponsor'; S.view = a; if (a === 'templates' && b) S.templateId = b; }
}
fromHash();
window.addEventListener('hashchange', () => { fromHash(); render(); });
window.outsourcing = {S, D, render, sendDrawer, followupDrawer, awardDrawer, handoff, newRequestDrawer, briefDrawer};
render();
})();
