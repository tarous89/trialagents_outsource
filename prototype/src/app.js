// TrialAgents Outsourcing — clickable interface prototype.
// Renders into the Pipeline shell (#rail, #app, #drawer, header shadow root) using
// Pipeline and Intel class names. State is in memory only.
// Overview counts, attention items and activity are computed from the records below;
// no assistant writes them.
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
  plus: 'M12 5v14M5 12h14', lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4', award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M8.2 13.9 7 22l5-3 5 3-1.2-8.1',
  copy: 'M8 8h12v12H8z M4 16V4h12', link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16', file: 'M6 3h9l4 4v14H6z M14 3v5h5', chevron: 'm6 9 6 6 6-6',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
};
const A = window.OUTSOURCE_MARKS || {ChatGPT: '', Claude: ''};
const PAGES = [['overview', 'Overview'], ['scope', 'Scope'], ['vendors', 'Vendors'], ['requests', 'Requests'], ['responses', 'Responses'], ['assessment', 'Assessment']];
const STAGES = ['Longlist', 'Shortlist', 'Finalist', 'On hold', 'Selected', 'Not selected'];
const RATINGS = ['Strong', 'Viable', 'Weak', 'Needs clarification'];
const TYPE_NAMES = {short_text: 'Short text', long_text: 'Long text', number: 'Number', scale: 'Scale', date: 'Date', single_choice: 'Choose one', multi_choice: 'Choose several', yes_no: 'Yes / No', file: 'File upload', pricing: 'Pricing'};
const S = {
  surface: 'sponsor', view: 'overview', projectId: 'p1', teamPlan: true,
  reqId: null, reqTab: 'overview', editing: null, draft: null, openStats: new Set(['r1']),
  respId: null, respFilter: '', atab: 'Table', atRequest: null, viewId: null,
  selected: new Set(), vf: {q: '', stage: '', request: ''}, settingsTab: 'Team',
  sup: {step: 'signin', tab: 'overview', submitted: false, declined: false},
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
const allQs = r => r.sections.flatMap(s => s.questions);
const liveQs = r => allQs(r).filter(live);
const member = name => D.team.find(m => m.name === name);
function reqStatus(p, vid) {
  const x = recipientOf(p, vid);
  if (!x) return {label: 'No request', cls: 'warn'};
  const {r, rec} = x, resp = respOf(p, vid);
  if (resp?.submitted) return {label: 'Submitted', cls: 'good', date: resp.submitted, r, rec};
  if (rec.declined) return {label: 'Vendor declined', cls: 'risk', date: rec.declined[0], note: rec.declined[1], r, rec};
  if (rec.deactivated) return {label: 'Deactivated', cls: '', date: rec.deactivated[0], r, rec};
  if (rec.sent && expiry(r, rec) < D.today) return {label: 'Expired', cls: '', date: expiry(r, rec), r, rec};
  if (resp) return {label: 'In progress', cls: 'info', date: resp.started, r, rec};
  if (rec.opened) return {label: 'Opened', cls: 'info', date: rec.opened, r, rec};
  if (rec.sent) return {label: 'Sent', cls: 'info', date: rec.sent, r, rec};
  return {label: 'Not sent', cls: '', r, rec};
}
const isOpen = s => ['Sent', 'Opened', 'In progress'].includes(s.label);
const crits = p => p.scope.criteria;
const assessOf = (p, resp) => p.assessments[resp.id] || (p.assessments[resp.id] = {});
const verdictOf = (p, resp) => p.verdicts[resp.id];
const unassessed = (p, resp) => crits(p).filter(c => !assessOf(p, resp)[c.id]?.[0]);
const needsAssessing = (p, resp) => unassessed(p, resp).length || !verdictOf(p, resp)?.[0];
const openVQ = p => p.responses.flatMap(r => r.vendorQuestions.filter(c => !c.a).map(c => [r, c]));
const openFollow = p => p.responses.flatMap(r => r.followups.filter(f => !f.a).map(f => [r, f]));
const submitted = (p, rid) => p.responses.filter(r => r.submitted && (!rid || r.requestId === rid));
function isAnswered(q, resp) {
  const v = resp.answers?.[q.id];
  if (q.type === 'file') return !!resp.files?.[q.id]?.length;
  if (q.type === 'pricing') return v && Object.values(v).some(([n]) => n != null);
  return Array.isArray(v) ? v.length > 0 : v != null && v !== '';
}
function completion(p, resp) {
  const qs = liveQs(R(p, resp.requestId)).filter(q => q.required);
  return {done: qs.filter(q => isAnswered(q, resp)).length, total: qs.length, missing: qs.filter(q => !isAnswered(q, resp))};
}
const pricingLines = (p, q) => q.per === 'total' ? [{id: 'all', text: 'All deliverables'}] : p.scope.deliverables.filter(d => !q.deliverables || q.deliverables.includes(d.id));

// Activity is derived from the records.
function events(p) {
  const ev = [], vn = id => V(p, id)?.name || 'A vendor';
  for (const r of p.requests) {
    for (const q of allQs(r)) if (q.change) ev.push([q.change[1], 'Question ' + q.change[0].toLowerCase(), q.change[2] + ' · ' + r.title + ': “' + q.text + '”']);
    for (const rec of r.recipients) {
      if (rec.sent) ev.push([rec.sent, rec.resent ? 'Request resent' : 'Request sent', r.title + ' to ' + vn(rec.vendorId)]);
      if (rec.opened && rec.opened !== rec.sent) ev.push([rec.opened, 'Request opened', vn(rec.vendorId) + ' opened ' + r.title]);
      if (rec.reminded) ev.push([rec.reminded, 'Reminder sent', vn(rec.vendorId)]);
      if (rec.declined) ev.push([rec.declined[0], 'Vendor declined', vn(rec.vendorId) + ': ' + rec.declined[1]]);
      if (rec.deactivated) ev.push([rec.deactivated[0], 'Request deactivated', r.title + ' for ' + vn(rec.vendorId)]);
    }
  }
  for (const s of p.responses) {
    for (const c of s.vendorQuestions) { ev.push([c.date, 'Vendor question', vn(s.vendorId) + ': ' + c.q]); if (c.a) ev.push([c.aDate, 'Question answered', c.aBy + ' answered ' + vn(s.vendorId)]); }
    if (s.submitted) ev.push([s.submitted, 'Response submitted', vn(s.vendorId) + ' submitted its response']);
    for (const f of s.followups) { if (!f.group || s === p.responses.find(x => x.followups.some(y => y.group === f.group))) ev.push([f.date, 'Follow-up sent', f.q]); if (f.a) ev.push([f.aDate, 'Follow-up answered', vn(s.vendorId) + ' answered a follow-up']); }
    const byDay = {};
    for (const a of Object.values(p.assessments[s.id] || {})) if (a[0]) { const k = a[3] + '|' + a[2]; byDay[k] = (byDay[k] || 0) + 1; }
    for (const [k, n] of Object.entries(byDay)) { const [d, by] = k.split('|'); ev.push([d, 'Assessment', by + ' rated ' + plural(n, 'criterion', 'criteria') + ' for ' + vn(s.vendorId)]); }
    const vd = p.verdicts[s.id]; if (vd?.[0]) ev.push([vd[3], 'Overall verdict', vd[2] + ': ' + vd[0] + ' for ' + vn(s.vendorId)]);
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
const fileChips = files => (files || []).length ? '<div class="files">' + files.map(f => '<a class="file-chip" href="#" data-file="' + E(f.name) + '">' + i15(I.file) + '<span>' + E(f.name) + '</span><small>' + E(f.size || '') + '</small></a>').join('') + '</div>' : '';
function notify(msg) { const n = $('#notice'); n.textContent = msg; clearTimeout(notify.t); notify.t = setTimeout(() => n.textContent = '', 2800); }
const assistantButton = (name, verb, kind) => '<button type="button" class="assistant-link" data-handoff="' + name + '" data-kind="' + E(kind || '') + '">' + (A[name] || '') + '<span>' + E(verb) + ' ' + name + '</span></button>';
const assistants = (verb, kind) => '<div class="assistant-actions">' + assistantButton('ChatGPT', verb, kind) + assistantButton('Claude', verb, kind) + '</div>';
const panel = (heading, body, cls = '') => '<section class="panel' + (cls ? ' ' + cls : '') + '">' + (heading ? '<h2>' + heading + '</h2>' : '') + body + '</section>';
const table = (heads, rows, cls = '') => '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const intel = html => '<div class="intel-app root combined-workspace combined-extension-surface project-scope">' + html + '</div>';
const title = (h, actions = '', sub = '', crumb = '') => '<div class="title"><div>' + (crumb || '<small class="title-project">' + E(P().name) + '</small>') + '<h1>' + h + (P().example ? '<small class="example-label">Example data</small>' : '') + '</h1>' + (sub ? '<small class="title-sub">' + sub + '</small>' : '') + '</div><div class="title-actions">' + actions + '</div></div>';
const teamNames = () => (S.teamPlan ? D.team : D.team.slice(0, 1)).map(m => m.name);
const ownerInput = (attrs, value) => '<input list="team-list" ' + attrs + ' value="' + E(value) + '" placeholder="Choose a team member or type a name"><datalist id="team-list">' + teamNames().map(n => '<option value="' + E(n) + '">').join('') + '</datalist>';
const tabStrip = (tabs, current, attr) => '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Sections">' + tabs.map(([k, label, n]) => '<button type="button" ' + attr + '="' + E(k) + '"' + (current === k ? ' aria-current="page"' : '') + '>' + E(label) + (n ? ' <span>' + n + '</span>' : '') + '</button>').join('') + '</nav></div>';
const changeNote = q => q.change ? '<span class="tag ' + (q.change[0] === 'Removed' ? 'risk' : 'warn') + '">' + E(q.change[0]) + ' by ' + E(q.change[2]) + ' · ' + day(q.change[1]) + '</span>' : '';

/* ---------- Question types: summary, vendor input and answer view ---------- */
function typeLine(p, q) {
  switch (q.type) {
    case 'number': return 'Number' + (q.min != null || q.max != null ? ' from ' + (q.min ?? '') + ' to ' + (q.max ?? '') : '') + (q.unit ? ' ' + q.unit : '');
    case 'scale': return 'Scale ' + q.min + '–' + q.max + (q.labels ? ' (' + q.labels.join(' → ') + ')' : '');
    case 'single_choice': return 'Choose one (' + (q.display === 'radio' ? 'list' : 'drop-down') + '): ' + q.options.join(' · ');
    case 'multi_choice': return 'Choose several: ' + q.options.join(' · ');
    case 'file': return q.multiple ? 'Upload one or more files' : 'Upload a file';
    case 'pricing': return q.per === 'total' ? 'One total and a breakdown' : 'A total and breakdown for ' + pricingLines(p, q).map(d => d.text).join(', ');
    default: return TYPE_NAMES[q.type];
  }
}
function inputFor(p, q, val, ro) {
  const dis = ro ? ' disabled' : '', name = 'v-' + q.id;
  switch (q.type) {
    case 'short_text': return '<input value="' + E(val || '') + '"' + dis + '>';
    case 'long_text': return '<textarea rows="3"' + dis + '>' + E(val || '') + '</textarea>';
    case 'number': return '<span class="unit-input"><input type="number"' + (q.min != null ? ' min="' + q.min + '"' : '') + (q.max != null ? ' max="' + q.max + '"' : '') + ' value="' + E(val ?? '') + '"' + dis + '>' + (q.unit ? '<span>' + E(q.unit) + '</span>' : '') + '</span><small class="hint">Between ' + q.min + ' and ' + q.max + '</small>';
    case 'date': return '<input type="date" value="' + E(val || '') + '"' + dis + '>';
    case 'yes_no': return '<div class="choice-row">' + ['Yes', 'No'].map(o => '<label><input type="radio" name="' + name + '"' + (val === o ? ' checked' : '') + dis + '> ' + o + '</label>').join('') + '</div>';
    case 'scale': { const out = []; for (let i = q.min; i <= q.max; i++) out.push('<label><input type="radio" name="' + name + '"' + (val === i ? ' checked' : '') + dis + '> ' + i + '</label>'); return '<div class="choice-row">' + out.join('') + '</div>'; }
    case 'single_choice': return q.display === 'radio' ? '<div class="choice-col">' + q.options.map(o => '<label><input type="radio" name="' + name + '"' + (val === o ? ' checked' : '') + dis + '> ' + E(o) + '</label>').join('') + '</div>' : '<select' + dis + '><option value="">Choose…</option>' + q.options.map(o => '<option' + (val === o ? ' selected' : '') + '>' + E(o) + '</option>').join('') + '</select>';
    case 'multi_choice': return '<div class="choice-col">' + q.options.map(o => '<label><input type="checkbox"' + ((val || []).includes(o) ? ' checked' : '') + dis + '> ' + E(o) + '</label>').join('') + '</div>';
    case 'file': return '<input type="file"' + (q.multiple ? ' multiple' : '') + dis + '>';
    case 'pricing': return pricingLines(p, q).map(d => '<div class="price-block"><h3>' + E(d.text) + (d.level ? ' ' + levelTag(d.level) : '') + '</h3><div class="grid"><label class="field">Total (EUR)<input inputmode="decimal"' + dis + '></label><label class="field">Budget file<input type="file"' + dis + '></label></div><label class="field">Cost breakdown<textarea' + dis + '></textarea></label></div>').join('');
  }
  return '';
}
function answerView(p, q, val, files) {
  let out;
  if (q.type === 'pricing') {
    const lines = Object.entries(val || {});
    if (!lines.length) out = '<p class="notasked">No answer</p>';
    else {
      const name = id => id === 'all' ? 'All deliverables' : p.scope.deliverables.find(d => d.id === id)?.text || id, lvl = id => p.scope.deliverables.find(d => d.id === id)?.level;
      const total = lines.reduce((t, [, [n]]) => t + (n || 0), 0), missing = lines.some(([id, [n]]) => n == null && lvl(id) === 'Required');
      out = '<table class="price-table"><tbody>' + lines.map(([id, [n, bd]]) => '<tr><td>' + E(name(id)) + (lvl(id) ? ' ' + levelTag(lvl(id)) : '') + '<small class="row-sub">' + E(bd) + '</small></td><td class="money">' + (n == null ? tag('Not offered', lvl(id) === 'Required' ? 'risk' : '') : money(n)) + '</td></tr>').join('') + (lines.length > 1 ? '<tr class="total"><td>Total' + (missing ? ' ' + tag('Excludes a required deliverable', 'warn') : '') + '</td><td class="money">' + money(total) + '</td></tr>' : '') + '</tbody></table>';
    }
  } else if (q.type === 'file') out = files?.length ? '' : '<p class="notasked">No file</p>';
  else if (val == null || val === '' || (Array.isArray(val) && !val.length)) out = '<p class="notasked">No answer</p>';
  else if (q.type === 'number') out = '<p class="answer"><strong class="num">' + E(val) + '</strong> ' + E(q.unit || '') + '</p>';
  else if (q.type === 'date') out = '<p class="answer"><strong class="num">' + dayY(val) + '</strong></p>';
  else if (q.type === 'multi_choice') out = '<p class="answer">' + val.map(x => '<span class="tag">' + E(x) + '</span>').join(' ') + '</p>';
  else if (['yes_no', 'single_choice', 'scale'].includes(q.type)) out = '<p class="answer"><strong class="num">' + E(val) + '</strong></p>';
  else out = '<p class="answer">' + E(val) + '</p>';
  return out + fileChips(files);
}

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
  const p = P(), badge = {responses: openVQ(p).length, assessment: submitted(p).filter(r => needsAssessing(p, r)).length};
  const btn = (k, t) => '<button data-tab="' + t + '" data-nav="' + k + '" class="' + (S.view === k ? 'active' : '') + '" aria-label="' + t + '" title="' + t + '">' + icon(I[k]) + '<span>' + t + '</span>' + (badge[k] ? '<b class="rail-count">' + badge[k] + '</b>' : '') + '</button>';
  $('#rail').innerHTML = '<nav class="rail-nav" aria-label="Workspace tabs">' + btn('projects', 'Projects') + '<div class="rail-sep"></div>' + PAGES.map(([k, t]) => btn(k, t)).join('') + '</nav>' +
    btn('settings', 'Settings') + '<div class="sidebar-identity" title="' + E(D.user.email) + '"><span class="account-initials" aria-hidden="true">' + D.user.initials + '</span><small>' + E(D.user.email) + '</small></div>';
}

/* ---------- Projects ---------- */
function renderProjects() {
  const rows = D.projects.map(p => {
    const subs = submitted(p).length, recs = p.requests.reduce((n, r) => n + r.recipients.length, 0);
    return '<tr' + (p.id === S.projectId ? ' class="selected-record"' : '') + '><td><button class="link" data-open-project="' + p.id + '">' + E(p.name) + '</button><small class="row-sub">' + E(p.description) + '</small></td><td>' + tag(p.status, projCls[p.status]) + '</td><td>' + (p.vendors.length || '—') + '</td><td>' + (recs ? subs + ' of ' + recs + ' vendors submitted' : '—') + '</td><td>' + E(p.owner) + '</td><td><button class="edit-action" data-open-project="' + p.id + '" aria-label="Open ' + E(p.name) + '">' + icon(I.expand) + '</button></td></tr>';
  });
  return '<div class="title"><div><h1>Projects</h1><small class="title-sub">One project for each vendor selection decision.</small></div><div class="title-actions"><button class="primary" data-new-project>＋ New project</button></div></div>' +
    panel('', table(['Project', 'Status', 'Vendors', 'Responses', 'Owner', ''], rows));
}

/* ---------- Overview (computed from records) ---------- */
function renderOverview(p) {
  const subs = submitted(p), toAssess = subs.filter(r => needsAssessing(p, r)), oc = openVQ(p), of = openFollow(p);
  const statuses = p.vendors.map(v => [v, reqStatus(p, v.id)]);
  const open = statuses.filter(([, s]) => isOpen(s));
  const nextExp = open.map(([, s]) => expiry(s.r, s.rec)).sort()[0];
  const cards = [['Responses to assess', toAssess.length, subs.length + ' of ' + statuses.filter(([, s]) => s.label !== 'No request').length + ' vendors submitted'], ['Vendor questions to answer', oc.length, plural(of.length, 'follow-up') + ' awaiting reply'], ['Requests open', open.length, nextExp ? 'First closes ' + day(nextExp) : 'None open']];
  const attention = [
    ...oc.map(([r, c]) => [c.date, V(p, r.vendorId).name, 'Asked a question', c.q, '<button type="button" data-open-resp="' + r.vendorId + '">Answer</button>']),
    ...toAssess.map(r => { const u = unassessed(p, r).length; return [r.submitted, V(p, r.vendorId).name, 'Response to assess', (u ? u + ' of ' + crits(p).length + ' criteria not rated' : 'All criteria rated') + (verdictOf(p, r)?.[0] ? '' : ' · no overall verdict'), '<button type="button" data-open-resp="' + r.vendorId + '">Assess</button>']; }),
    ...of.map(([r, f]) => [f.date, V(p, r.vendorId).name, 'Follow-up awaiting reply', f.q, '<button type="button" data-message="remind|' + r.requestId + '|' + r.vendorId + '">Remind</button>']),
    ...open.filter(([v]) => !respOf(p, v.id)?.submitted).map(([v, s]) => [s.date, v.name, 'No response yet', s.r.title + ' · ' + s.label.toLowerCase() + ' · closes ' + day(expiry(s.r, s.rec)), '<button type="button" data-message="remind|' + s.r.id + '|' + v.id + '">Remind</button>']),
    ...statuses.filter(([v, s]) => s.label === 'No request' && ['Shortlist', 'Finalist'].includes(v.stage)).map(([v]) => ['', v.name, 'No request sent', v.stage + ' without a request', '<button type="button" data-send-vendor="' + v.id + '">Send request</button>']),
  ];
  const stages = STAGES.map(st => [st, p.vendors.filter(v => v.stage === st)]).filter(([, vs]) => vs.length).map(([st, vs]) => '<tr><td>' + tag(st, stageCls[st]) + '</td><td>' + vs.length + '</td><td class="note">' + vs.map(v => E(v.name)).join(', ') + '</td></tr>');
  const reqRows = p.requests.map(r => { const n = r.recipients.length, sub = submitted(p, r.id).length; return '<tr><td><button class="link" data-open-request="' + r.id + '">' + E(r.title) + '</button></td><td>' + sub + ' of ' + plural(n, 'vendor') + '<div class="stage-track" style="width:' + Math.max(40, n * 16) + 'px">' + r.recipients.map(rec => { const s = reqStatus(p, rec.vendorId); return '<i class="' + (s.label === 'Submitted' ? 'past' : isOpen(s) ? 'current' : '') + '"></i>'; }).join('') + '</div></td></tr>'; });
  const ev = events(p).slice(0, 8).map(([d, k, t]) => '<tr><td>' + day(d) + '</td><td>' + E(k) + '</td><td class="note">' + E(t) + '</td></tr>');
  return title(E(p.name), tag(p.status, projCls[p.status]) + (p.award ? '' : '<button class="primary" data-new-request>＋ New request</button>'), E(p.description), ' ') +
    (p.award ? awardPanel(p) : '') +
    '<div class="strip">' + cards.map(([t, n, s], i) => '<div class="card" style="--c:' + ['#3354ac', '#8538a4', '#cd6835'][i] + '"><small>' + t + '</small><strong>' + n + '</strong><small>' + s + '</small></div>').join('') + '</div>' +
    '<div class="split"><div>' + panel('Needs your attention', attention.length ? table(['Vendor', 'What', ''], attention.map(([d, v, w, t, b]) => '<tr><td><span class="item-name">' + E(v) + '</span>' + (d ? '<small class="row-sub">Since ' + day(d) + '</small>' : '') + '</td><td class="note">' + E(w) + '<small class="row-sub">' + E(t) + '</small></td><td style="text-align:right">' + b + '</td></tr>')) : '<p class="pad">Nothing needs your attention.</p>') +
    panel('Recent activity', ev.length ? table(['Date', 'Event', 'Detail'], ev) + '<div class="subhead"><small>Recorded automatically from requests, responses, questions, assessments and notes.</small></div>' : '<p class="pad">No activity yet.</p>') + '</div><div>' +
    panel('Vendors by stage', stages.length ? table(['Stage', '', 'Vendors'], stages) : '<p class="pad">No vendors yet.</p>') +
    panel('Requests', reqRows.length ? table(['Request', 'Vendors submitted'], reqRows) : '<p class="pad">No requests yet.</p>') + '</div></div>';
}

/* ---------- Scope ---------- */
function renderScope(p) {
  const b = p.scope;
  if (!b.summary) return title('Scope') + '<section class="panel empty-panel"><div><h2>Write the scope</h2><p>Describe the work, the timeline, the deliverables and what qualifies a vendor, and set the criteria you will assess responses against. Requests take their overview from here.</p></div><div class="example-actions"><button class="primary" data-edit-scope>Write scope</button></div>' + assistants('Draft in', 'scope') + '</section>';
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  const meet = q => p.vendors.filter(v => v.fit?.[q.id]?.[0] === 'Meets').length;
  const left = panel('Work', '<dl class="details">' + dl('Summary', E(b.summary)) + dl('Geography', E(b.geography)) + '</dl>') +
    panel('Timeline', b.milestones.length ? table(['Milestone', 'Date'], b.milestones.map(m => '<tr><td>' + E(m.text) + '</td><td>' + dayY(m.date) + '</td></tr>')) : '<p class="pad">No milestones yet.</p>') +
    panel('Deliverables', '<div class="pad" style="padding-top:0"><div class="segmented" role="group" aria-label="Pricing"><button type="button" data-pricing="each" aria-pressed="' + (b.pricing === 'each') + '">A price for each deliverable</button><button type="button" data-pricing="one" aria-pressed="' + (b.pricing === 'one') + '">One price for everything</button></div></div>' +
      table(['Deliverable', ''], b.deliverables.map(d => '<tr><td class="note">' + E(d.text) + '</td><td>' + levelTag(d.level) + '</td></tr>'))) +
    panel('Vendor qualifications', table(['Qualification', '', 'Vendors that meet it'], b.qualifications.map(q => '<tr><td class="note">' + E(q.text) + '</td><td>' + levelTag(q.level) + '</td><td>' + meet(q) + ' of ' + p.vendors.length + '</td></tr>')));
  const notes = b.notes.map(n => '<div class="note-entry"><small><strong>' + E(n.by) + '</strong> · ' + dayY(n.date) + '</small><p>' + E(n.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No notes yet.</p>';
  const right = '<section class="panel internal"><h2>' + icon(I.lock) + ' Internal only</h2><div class="pad" style="padding-top:0"><p class="muted" style="margin:0 0 14px;font-size:14px">Never shown to vendors.</p>' +
    '<h3 class="sub-h">Assessment criteria</h3><ol class="criteria">' + b.criteria.map(c => '<li>' + E(c.text) + '</li>').join('') + '</ol>' +
    '<h3 class="sub-h">Assumptions</h3><p style="margin:0 0 16px;font-size:15px">' + E(b.assumptions || '—') + '</p>' +
    '<h3 class="sub-h">Internal notes</h3>' + notes + '<textarea class="note-input" rows="2" placeholder="Add a note" id="new-note"></textarea><div style="margin-top:8px"><button type="button" data-add-note>Add note</button></div></div></section>' +
    panel('Project', '<div class="pad" style="padding-top:0"><label class="field">Owner and contact for vendors' + ownerInput('data-owner', p.owner) + '</label><small class="muted">' + (S.teamPlan ? 'Pick a team member or type any name.' : 'Invite team members with the Team plan in Settings › Team, or type any name.') + '</small><dl class="details" style="padding:12px 0 0!important"><dt>Status</dt><dd>' + tag(p.status, projCls[p.status]) + '</dd><dt>Created</dt><dd>' + dayY(p.created) + (p.template ? ' from the ' + E(p.template) + ' template' : '') + '</dd></dl></div>');
  return title('Scope', '<button data-handoff-kind="scope">' + i15(I.spark) + ' Draft with assistant</button><button class="primary" data-edit-scope>Edit scope</button>') + '<div class="split"><div>' + left + '</div><div>' + right + '</div></div>';
}

/* ---------- Vendors ---------- */
const MARK = {Meets: 'm', 'Partly meets': 'p', 'Does not meet': 'n', Unknown: 'u'};
function fitSummary(p, v) {
  const qs = p.scope.qualifications, reqd = qs.filter(q => q.level === 'Required');
  return '<span class="fit">' + qs.map(q => '<i class="' + MARK[v.fit?.[q.id]?.[0] || 'Unknown'] + '" title="' + E(q.text + ': ' + (v.fit?.[q.id]?.[0] || 'Unknown')) + '"></i>').join('') + '</span><small class="row-sub">' + reqd.filter(q => v.fit?.[q.id]?.[0] === 'Meets').length + ' of ' + reqd.length + ' required met</small>';
}
function renderVendors(p) {
  const head = title('Vendors', '<button data-handoff-kind="vendors">' + i15(I.spark) + ' Find vendors with assistant</button><button class="primary" data-add-vendor>＋ Add vendor</button>');
  if (!p.vendors.length) return head + '<section class="panel empty-panel"><div><h2>Build a longlist</h2><p>Add vendors yourself, or ask an assistant to research them with TrialAgents Intel. Each check it makes cites a source; gaps stay Unknown.</p></div><div class="example-actions"><button class="primary" data-add-vendor>Add vendor</button></div>' + assistants('Find vendors in', 'vendors') + '</section>';
  const f = S.vf, multi = p.requests.length > 1;
  const sel = (k, label, vals) => '<label style="--control-width: 160px;">' + label + '<select data-vf="' + k + '"><option value="">All</option>' + vals.map(v => '<option' + (f[k] === v ? ' selected' : '') + '>' + E(v) + '</option>').join('') + '</select></label>';
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 180px;">Search<input type="search" data-vf="q" placeholder="Search vendors" value="' + E(f.q) + '"></label>' + sel('stage', 'Stage', STAGES) + sel('request', 'Request', ['No request', 'Sent', 'Opened', 'In progress', 'Submitted', 'Vendor declined', 'Expired', 'Deactivated']) + '<button type="button" data-vf-reset>Reset</button></div></div>';
  const list = p.vendors.filter(v => (!f.q || v.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.stage || v.stage === f.stage) && (!f.request || reqStatus(p, v.id).label === f.request)).sort((a, b) => a.rank - b.rank);
  const selIds = [...S.selected].filter(id => V(p, id));
  const bulk = selIds.length ? '<div class="bulkbar"><strong>' + selIds.length + ' selected</strong><label class="toggle">Move to <select data-bulk-stage class="stage-select"><option value="">Stage…</option>' + STAGES.slice(0, 4).map(s => '<option>' + s + '</option>').join('') + '</select></label><button type="button" class="primary" data-send-selected>Send request</button><button type="button" class="link" data-clear-sel>Clear</button></div>' : '';
  const cols = 'grid-template-columns: 24px 36px 52px minmax(220px, 2fr) minmax(120px, .9fr) 150px minmax(150px, 1fr) 44px;';
  const rows = list.map(v => {
    const s = reqStatus(p, v.id);
    return '<article class="SiteAgentWorkspace_resultRow combined-entity-row" style="' + cols + '"><span><input type="checkbox" data-select="' + v.id + '"' + (S.selected.has(v.id) ? ' checked' : '') + ' aria-label="Select ' + E(v.name) + '"></span><span class="combined-rank">' + v.rank + '</span><span class="combined-country-code" title="' + E(v.hq) + '">' + v.country + '</span><div class="SiteAgentWorkspace_identity"><button type="button" class="vendor-link" data-vendor="' + v.id + '">' + E(v.name) + '</button><small class="row-sub">' + E(v.services) + '</small>' + (v.suggested ? '<small class="row-sub"><span class="tag ai">Suggested by ' + E(v.suggested.by) + '</span></small>' : '') + '</div><span>' + fitSummary(p, v) + '</span><span><select class="stage-select" data-stage="' + v.id + '" aria-label="Stage for ' + E(v.name) + '">' + STAGES.map(st => '<option' + (v.stage === st ? ' selected' : '') + '>' + st + '</option>').join('') + '</select></span><span>' + statusTag(s) + (s.date ? '<small class="row-sub">' + day(s.date) + (multi && s.r ? ' · ' + E(s.r.title) : '') + '</small>' : '') + '</span><span><button class="edit-action" data-vendor="' + v.id + '" aria-label="Open ' + E(v.name) + '">' + icon(I.expand) + '</button></span></article>';
  });
  return head + filters + bulk + intel('<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport" tabindex="0" style="margin-top:0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width: 900px;"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '"><span></span><span>Rank</span><span>Country</span><span>Vendor</span><span>Qualifications</span><span>Stage</span><span>Request</span><span></span></div><div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">No vendors match these filters.</p>') + '</div></div></div>');
}
function vendorActions(p, s, vid) {
  if (!s.r) return '<button type="button" class="primary" data-send-vendor="' + vid + '">Send request</button>';
  if (s.label === 'Submitted') return '<button type="button" data-open-resp="' + vid + '">View response</button>';
  if (isOpen(s)) return '<button type="button" data-message="remind|' + s.r.id + '|' + vid + '">Remind</button><button type="button" data-message="deactivate|' + s.r.id + '|' + vid + '">Deactivate</button>';
  return '<button type="button" data-message="resend|' + s.r.id + '|' + vid + '">Resend</button>';
}
function vendorDrawer(vid) {
  const p = P(), v = V(p, vid), s = reqStatus(p, vid), resp = respOf(p, vid);
  const fitRows = p.scope.qualifications.map(q => { const [val, src] = v.fit?.[q.id] || ['Unknown', '']; return '<div class="assess-row"><span>' + E(q.text) + ' ' + levelTag(q.level) + '<small class="row-sub">' + (src ? E(src) : 'No source yet') + '</small></span><select class="mark mark-' + val.split(' ')[0] + '" data-fit="' + vid + ':' + q.id + '" aria-label="Qualification">' + ['Meets', 'Partly meets', 'Does not meet', 'Unknown'].map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'; }).join('');
  let reqBox = '<p style="margin:6px 0 10px">' + statusTag(s) + (s.r ? ' <button class="link" data-open-request="' + s.r.id + '">' + E(s.r.title) + '</button>' : ' No request sent in this project.') + '</p>';
  if (s.r) {
    const steps = [['Sent', s.rec.sent], ['Opened', s.rec.opened], resp?.submitted ? ['Submitted', resp.submitted] : s.rec.declined ? ['Declined', s.rec.declined[0]] : ['Submitted', '']];
    const c = resp?.submitted && completion(p, resp), vd = resp && verdictOf(p, resp);
    reqBox += '<div class="steps">' + steps.map(([t, d]) => '<span class="' + (d ? 'done' : '') + '">' + E(t) + (d ? ' · ' + day(d) : '') + '</span>').join('') + '</div>' + (s.note ? '<p class="muted" style="font-size:14px">“' + E(s.note) + '”</p>' : '') + (isOpen(s) ? '<p class="muted" style="font-size:14px">Open until ' + dayY(expiry(s.r, s.rec)) + '</p>' : '') +
      (c ? '<p style="font-size:14px">' + c.done + ' of ' + c.total + ' required questions answered · overall ' + (vd?.[0] ? ratingTag(vd[0]) : 'not decided') + '</p>' : '');
  }
  const comments = (v.comments || []).map(c => '<div class="note-entry"><small><strong>' + E(c.by) + '</strong> · ' + dayY(c.date) + '</small><p>' + E(c.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No comments yet.</p>';
  const checklist = v.checklist ? '<details open><summary>Finalist checklists</summary>' + Object.entries(v.checklist).map(([g, items]) => '<div class="checklist"><strong class="sub-h">' + g + '</strong>' + items.map(([t, done, d], i) => '<label><input type="checkbox" data-check="' + vid + '|' + g + '|' + i + '"' + (done ? ' checked' : '') + '>' + E(t) + '<small>' + (d ? day(d) : '') + '</small></label>').join('') + '</div>').join('') + '</details>' : '';
  drawer(E(v.name), (v.suggested ? '<div class="banner info"><span>' + E(v.suggested.by) + ' suggested this vendor from TrialAgents Intel on ' + day(v.suggested.date) + '. Check the cited qualifications.</span><span class="example-actions"><button type="button" class="primary" data-accept="' + vid + '">Keep</button><button type="button" data-dismiss="' + vid + '">Remove</button></span></div>' : '') +
    '<p class="muted" style="margin:0 0 14px">' + E(v.hq) + ' · ' + E(v.services) + '</p><label class="field">Stage<select data-stage="' + vid + '">' + STAGES.map(st => '<option' + (v.stage === st ? ' selected' : '') + '>' + st + '</option>').join('') + '</select></label>' +
    '<div class="risk-summary"><strong>Request</strong>' + reqBox + '<div class="example-actions">' + vendorActions(p, s, vid) + '</div></div>' +
    '<details open><summary>Qualifications</summary>' + fitRows + '</details>' +
    '<details open><summary>Contacts · ' + v.contacts.length + '</summary>' + v.contacts.map(c => '<div class="contact-line"><span>' + E(c.name) + '<small>' + E(c.title) + '</small></span><span>' + E(c.email) + '</span></div>').join('') + '<div class="inline-add"><button type="button" data-add-contact="' + vid + '">＋ Add contact</button></div></details>' +
    '<details open><summary>Comments</summary>' + comments + '<div class="inline-add"><input placeholder="Add a comment" id="new-comment"><button type="button" data-comment="' + vid + '">Add</button></div></details>' + checklist, '');
}

/* ---------- Requests ---------- */
function statsLine(p, r) {
  const counts = {};
  for (const rec of r.recipients) { const l = reqStatus(p, rec.vendorId).label; counts[l] = (counts[l] || 0) + 1; }
  return plural(r.recipients.length, 'vendor') + ' · ' + ['Submitted', 'In progress', 'Opened', 'Sent', 'Vendor declined', 'Expired', 'Deactivated'].filter(k => counts[k]).map(k => counts[k] + ' ' + k.toLowerCase()).join(' · ');
}
function recipientRow(p, r, rec) {
  const v = V(p, rec.vendorId), s = reqStatus(p, v.id);
  return '<tr><td><button type="button" class="vendor-link" data-vendor="' + v.id + '">' + E(v.name) + '</button><small class="row-sub">' + rec.to.map(cid => E(contact(p, cid).name)).join(', ') + '</small></td><td>' + day(rec.sent) + '</td><td>' + statusTag(s) + (s.date && s.label !== 'Sent' ? '<small class="row-sub">' + day(s.date) + (s.note ? ' · “' + E(s.note) + '”' : '') + '</small>' : '') + '</td><td>' + (isOpen(s) ? day(expiry(r, rec)) : '—') + '</td><td class="row-actions">' + vendorActions(p, s, v.id) + '</td></tr>';
}
function renderRequests(p) {
  if (S.editing) return renderEditor(p);
  if (S.reqId) return renderRequest(p, R(p, S.reqId));
  const head = title('Requests', '<button class="primary" data-new-request>＋ New request</button>');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>Prepare your first request</h2><p>A request has an overview taken from the scope, optional instructions and sections of questions. Send it to a group of vendors; each vendor receives one request in a project.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  return head + p.requests.map(r => {
    const open = S.openStats.has(r.id), nq = liveQs(r).length;
    return '<section class="panel"><div class="req-head"><div><button class="link req-title" data-open-request="' + r.id + '">' + E(r.title) + '</button><small class="row-sub">' + plural(r.sections.length, 'section') + ' · ' + plural(nq, 'question') + ' · open ' + r.weeks + ' weeks after sending' + (r.from ? ' · based on ' + E(r.from) : '') + '</small></div><div class="example-actions"><button type="button" data-duplicate="' + r.id + '">' + i15(I.copy) + ' Duplicate and edit</button><button type="button" data-send="' + r.id + '">＋ Send to more vendors</button></div></div>' +
      '<button type="button" class="stats-toggle" data-toggle-stats="' + r.id + '" aria-expanded="' + open + '"><span>' + E(statsLine(p, r)) + '</span>' + i15(I.chevron) + '</button>' +
      (open ? table(['Vendor', 'Sent', 'Status', 'Open until', ''], r.recipients.map(rec => recipientRow(p, r, rec)), 'recipient-table') : '') + '</section>';
  }).join('');
}
function overviewSection(p, r) {
  const b = p.scope, m = member(p.owner);
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  return '<dl class="details">' + dl('From', E(D.sponsor) + ' · ' + E(p.owner) + (m ? ' · <a href="#">' + E(m.email) + '</a>' : '')) + dl('Project', E(p.name) + '<br><span class="muted">' + E(p.description) + '</span>') + dl('Scope', E(b.summary)) + dl('Deliverables', b.deliverables.map(d => E(d.text) + ' ' + levelTag(d.level)).join('<br>') || '—') + dl('Geography', E(b.geography) || '—') +
    dl('Timeline', b.milestones.map(x => E(x.text) + ' · ' + dayY(x.date)).join('<br>') + (b.milestones.length ? '<br>' : '') + '<span class="muted">Responses are due ' + r.weeks + ' weeks after the request is sent.</span>') +
    dl('Vendor qualifications', b.qualifications.map(q => E(q.text) + ' ' + levelTag(q.level)).join('<br>') || '—') + dl('Files', fileChips(r.attachments) || '—') + '</dl>';
}
function questionsView(p, sec, offset) {
  let n = offset;
  return sec.questions.map(q => { const removed = !live(q); return '<div class="qa' + (removed ? ' removed' : '') + '"><div class="q"><span class="qn">' + (removed ? '—' : ++n) + '</span><span>' + E(q.text) + (q.required ? '' : ' <small class="muted">(optional)</small>') + ' ' + changeNote(q) + '<small class="type-line">' + E(typeLine(p, q)) + '</small></span></div></div>'; }).join('');
}
const offsetOf = (r, idx) => r.sections.slice(0, idx).reduce((n, s) => n + s.questions.filter(live).length, 0);
function renderRequest(p, r) {
  const tabs = [['overview', 'Overview'], ...(r.instructions ? [['instructions', 'Instructions']] : []), ...r.sections.map(s => [s.id, s.name, s.questions.filter(live).length])];
  if (!tabs.some(t => t[0] === S.reqTab)) S.reqTab = 'overview';
  const idx = r.sections.findIndex(s => s.id === S.reqTab);
  const body = S.reqTab === 'overview' ? panel('', '<p class="pad muted" style="padding-bottom:0;font-size:14px">Filled in from the project scope and contact. Change it in Scope.</p>' + overviewSection(p, r)) : S.reqTab === 'instructions' ? panel('', '<p class="pad">' + E(r.instructions) + '</p>') : panel('', questionsView(p, r.sections[idx], offsetOf(r, idx)));
  return title(E(r.title), '<button data-preview-supplier>Preview as vendor</button><button class="primary" data-edit-request="' + r.id + '">Edit request</button>', plural(r.sections.length, 'section') + ' · ' + plural(liveQs(r).length, 'question') + ' · ' + E(statsLine(p, r)), '<button class="link crumb" data-back-requests>Requests</button>') + intel(tabStrip(tabs, S.reqTab, 'data-req-tab') + '<div style="margin-top:16px">' + body + '</div>');
}
function questionEditor(q, si, qi, sent) {
  const removed = !live(q), k = si + ':' + qi, dis = removed ? ' disabled' : '';
  let cfg = '';
  if (!removed) {
    if (q.type === 'number') cfg = '<label>From<input type="number" value="' + E(q.min ?? '') + '" data-qc="' + k + '" data-k="min"></label><label>To<input type="number" value="' + E(q.max ?? '') + '" data-qc="' + k + '" data-k="max"></label><label>Unit<input value="' + E(q.unit || '') + '" data-qc="' + k + '" data-k="unit" placeholder="e.g. beds"></label>';
    if (q.type === 'scale') cfg = '<label>From<input type="number" value="' + E(q.min ?? 1) + '" data-qc="' + k + '" data-k="min"></label><label>To<input type="number" value="' + E(q.max ?? 5) + '" data-qc="' + k + '" data-k="max"></label>';
    if (q.type === 'single_choice' || q.type === 'multi_choice') cfg = '<label class="wide">Options, one per line<textarea rows="3" data-qc="' + k + '" data-k="options">' + E((q.options || []).join('\n')) + '</textarea></label>' + (q.type === 'single_choice' ? '<label>Show as<select data-qc="' + k + '" data-k="display"><option value="dropdown"' + (q.display !== 'radio' ? ' selected' : '') + '>Drop-down</option><option value="radio"' + (q.display === 'radio' ? ' selected' : '') + '>List</option></select></label>' : '');
    if (q.type === 'file') cfg = '<label class="check"><input type="checkbox" data-qc="' + k + '" data-k="multiple"' + (q.multiple ? ' checked' : '') + '> Allow several files</label>';
    if (q.type === 'pricing') cfg = '<label>Vendors enter<select data-qc="' + k + '" data-k="per"><option value="deliverable"' + (q.per !== 'total' ? ' selected' : '') + '>A total for each deliverable</option><option value="total"' + (q.per === 'total' ? ' selected' : '') + '>One total</option></select></label>';
  }
  return '<div class="q-edit' + (removed ? ' removed' : '') + '"><div class="q-edit-main"><input value="' + E(q.text) + '" data-qc="' + k + '" data-k="text" aria-label="Question" placeholder="Question"' + dis + '><select data-qc="' + k + '" data-k="type" aria-label="Answer type"' + dis + '>' + Object.entries(TYPE_NAMES).map(([t, n]) => '<option value="' + t + '"' + (q.type === t ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><label class="check"><input type="checkbox" data-qc="' + k + '" data-k="required"' + (q.required ? ' checked' : '') + dis + '> Required</label><span class="move">' + (removed ? '<button type="button" data-qrestore="' + k + '">Restore</button>' : '<button type="button" data-qmove="' + k + ':-1" aria-label="Move up">↑</button><button type="button" data-qmove="' + k + ':1" aria-label="Move down">↓</button><button type="button" data-qdel="' + k + '" aria-label="Remove question">✕</button>') + '</span></div>' + (cfg ? '<div class="q-cfg">' + cfg + '</div>' : '') + (q.change ? '<small class="change-note">' + E(q.change[0]) + ' by ' + E(q.change[2]) + ' on ' + dayY(q.change[1]) + (sent ? ' · shown to vendors who have not submitted' : '') + '</small>' : '') + '</div>';
}
function renderEditor(p) {
  const [mode, rid] = S.editing.split(':');
  if (!S.draft) {
    const src = rid ? R(p, rid) : null;
    S.draft = mode === 'edit' ? structuredClone(src) : {id: 'draft', title: src ? src.title + ' (copy)' : 'New request', weeks: src ? src.weeks : 4, instructions: src ? src.instructions : '', attachments: src ? [...src.attachments] : [], from: src?.title, recipients: [],
      sections: src ? src.sections.map(s => ({id: s.id, name: s.name, questions: s.questions.filter(live).map(q => { const c = structuredClone(q); delete c.change; c.id = 'n' + q.id; return c; })})) : [{id: 's1', name: 'Pricing', questions: [{id: 'n1', type: 'pricing', text: 'Price for each deliverable, with a cost breakdown.', per: p.scope.pricing === 'one' ? 'total' : 'deliverable', required: true}]}]};
  }
  const d = S.draft, sent = mode === 'edit' && d.recipients.length, subs = mode === 'edit' ? submitted(p, d.id).length : 0;
  const crumb = '<button class="link crumb" data-cancel-edit>' + (mode === 'edit' ? E(d.title) : 'Requests') + '</button>';
  return title(mode === 'edit' ? 'Edit request' : mode === 'dup' ? 'Duplicate and edit' : 'New request', '', mode === 'dup' ? 'A new request based on ' + E(d.from) + ', for vendors who do not have a request in this project yet.' : '', crumb) +
    (sent ? '<div class="banner info"><span>Sent to ' + plural(d.recipients.length, 'vendor') + '. Vendors who have not submitted see each change marked with your name and the date.' + (subs ? ' ' + plural(subs, 'vendor') + ' already submitted and keep the questions they answered; ask them follow-up questions instead.' : '') + '</span></div>' : '') +
    panel('Request', '<div class="pad" style="padding-top:0"><div class="grid"><label class="field">Name<input data-d="title" value="' + E(d.title) + '"></label><label class="field">Open for<select data-d="weeks">' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === d.weeks ? ' selected' : '') + '>' + w + ' weeks after sending</option>').join('') + '</select></label></div></div>') +
    panel('Overview <span class="tag">Filled in automatically</span>', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px;font-size:14px">Built from Scope: the project, contact (' + E(p.owner) + '), summary, ' + plural(p.scope.deliverables.length, 'deliverable') + ', ' + plural(p.scope.milestones.length, 'milestone') + ', geography and ' + plural(p.scope.qualifications.length, 'qualification') + '. <button type="button" class="link" data-nav="scope">Edit in Scope</button></p><h3 class="sub-h">Files for vendors</h3>' + fileChips(d.attachments) + '<label class="field">Add files<input type="file" multiple></label></div>') +
    (d.instructions != null && d.instructions !== false && (d.instructions || S.showInstructions) ? panel('Instructions <span class="tag">Optional</span>', '<div class="pad" style="padding-top:0"><textarea class="note-input" rows="3" data-d="instructions" placeholder="How to respond, deadlines for questions, format, confidentiality">' + E(d.instructions) + '</textarea><div style="margin-top:8px"><button type="button" class="link" data-remove-instructions>Remove instructions</button></div></div>') : '<div class="add-row"><button type="button" data-add-instructions>＋ Add instructions</button><small class="muted">Optional: how to respond, question deadline, format, confidentiality.</small></div>') +
    d.sections.map((s, si) => '<section class="panel section-edit"><div class="section-head"><span class="muted">Section ' + (si + 1) + '</span><input value="' + E(s.name) + '" data-sec="' + si + '" aria-label="Section name"><button type="button" class="link" data-sec-del="' + si + '">Remove section</button></div><div class="pad" style="padding-top:0">' + s.questions.map((q, qi) => questionEditor(q, si, qi, sent)).join('') + '<button type="button" data-qadd="' + si + '">＋ Add question</button></div></section>').join('') +
    '<div class="add-row"><button type="button" data-sec-add>＋ Add section</button></div>' +
    '<div class="save" style="position:sticky;bottom:0"><button type="button" class="cancel" data-cancel-edit>Cancel</button><button type="button" data-preview-supplier>Preview as vendor</button>' + (mode === 'edit' ? '<button type="button" class="primary" data-save-request>Save changes</button>' : '<button type="button" class="primary" data-send="draft">Choose vendors and send</button>') + '</div>';
}

/* ---------- Responses ---------- */
function renderResponses(p) {
  if (S.respId) return renderResponse(p, S.respId);
  const head = title('Responses', p.requests.length > 1 ? '<label class="toggle">Request <select class="stage-select" data-resp-filter><option value="">All requests</option>' + p.requests.map(r => '<option value="' + r.id + '"' + (S.respFilter === r.id ? ' selected' : '') + '>' + E(r.title) + '</option>').join('') + '</select></label>' : '');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>No responses yet</h2><p>Each vendor answers the request you send them. Their answers, their questions and your follow-ups appear here, with your assessment beside them.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  const rows = p.requests.filter(r => !S.respFilter || r.id === S.respFilter).flatMap(r => r.recipients.map(rec => {
    const v = V(p, rec.vendorId), s = reqStatus(p, v.id), resp = respOf(p, v.id), c = resp?.submitted && completion(p, resp), vd = resp && verdictOf(p, resp), oq = resp ? resp.vendorQuestions.filter(x => !x.a).length : 0, clickable = resp || s.label === 'Vendor declined';
    return '<tr><td>' + (clickable ? '<button class="link" data-open-resp="' + v.id + '">' + E(v.name) + '</button>' : E(v.name)) + '<small class="row-sub">' + E(r.title) + '</small></td><td>' + statusTag(s) + (s.date ? '<small class="row-sub">' + day(s.date) + '</small>' : '') + '</td><td>' + (c ? c.done + ' of ' + c.total + '<div class="stage-track" style="width:90px"><i class="past" style="flex:' + c.done + '"></i><i style="flex:' + (c.total - c.done || 0.0001) + '"></i></div>' : '—') + '</td><td>' + (resp?.submitted ? ratingTag(vd?.[0]) : '—') + '</td><td>' + (oq ? tag(plural(oq, 'question') + ' to answer', 'warn') : '—') + '</td><td>' + (clickable ? '<button class="edit-action" data-open-resp="' + v.id + '" aria-label="Open">' + icon(I.expand) + '</button>' : '') + '</td></tr>';
  }));
  return head + panel('', table(['Vendor', 'Status', 'Required answered', 'Overall verdict', 'Vendor questions', ''], rows));
}
function qaBlock(label, q, by, date, files, a, aBy, aDate, aFiles, composer) {
  return '<div class="qa"><div class="q"><span class="qn">' + label + '</span><span>' + E(q) + '<small class="type-line">' + E(by) + ' · ' + day(date) + '</small>' + fileChips(files) + '</span></div><div class="a">' + (a ? '<p class="answer">' + E(a) + '</p><small class="type-line">' + E(aBy) + ' · ' + day(aDate) + '</small>' + fileChips(aFiles) : composer || '<p class="notasked">Awaiting reply</p>') + '</div></div>';
}
function renderResponse(p, vid) {
  const v = V(p, vid), resp = respOf(p, vid), s = reqStatus(p, vid), r = s.r;
  const list = p.requests.flatMap(x => x.recipients.map(rec => rec.vendorId)).filter(id => respOf(p, id) || reqStatus(p, id).label === 'Vendor declined'), i = list.indexOf(vid);
  const nav = (i > 0 ? '<button data-open-resp="' + list[i - 1] + '">← Previous</button>' : '') + (i < list.length - 1 ? '<button data-open-resp="' + list[i + 1] + '">Next →</button>' : '');
  const crumb = '<button class="link crumb" data-back-responses>Responses</button>';
  if (s.label === 'Vendor declined') return title(E(v.name), nav, E(r.title), crumb) + '<div class="banner warn"><span><strong>Declined on ' + dayY(s.date) + '.</strong> “' + E(s.note) + '”</span><button type="button" data-message="resend|' + r.id + '|' + vid + '">Resend</button></div>';
  const vqComposer = c => '<textarea class="note-input" rows="2" placeholder="Your answer" id="ans-' + c.id + '"></textarea><div class="composer-row"><input type="file" multiple aria-label="Attach files"><label class="toggle"><input type="checkbox" id="share-' + c.id + '"> Share with every vendor on this request, without their name</label><button type="button" class="primary" data-answer="' + vid + '|' + c.id + '">Send answer</button></div>';
  const vq = panel('Vendor questions' + (resp.vendorQuestions.length ? ' · ' + resp.vendorQuestions.length : ''), resp.vendorQuestions.length ? resp.vendorQuestions.map((c, k) => qaBlock('V' + (k + 1), c.q, c.by, c.date, c.files, c.a, c.aBy, c.aDate, c.files2, vqComposer(c))).join('') : '<p class="pad" style="padding-top:0">The vendor asked no questions.</p>');
  if (!resp.submitted) return title(E(v.name), nav, E(r.title) + ' · not submitted', crumb) + '<div class="banner info"><span><strong>Not submitted yet.</strong> Opened ' + day(s.rec.opened) + ', started ' + day(resp.started) + ', open until ' + dayY(expiry(r, s.rec)) + '. Answers appear here once ' + E(v.name) + ' submits.</span><button type="button" data-message="remind|' + r.id + '|' + vid + '">Remind</button></div>' + vq;
  let n = 0;
  const sections = r.sections.map(sec => panel(E(sec.name), sec.questions.map(q => {
    if (!live(q)) return '<div class="qa removed"><div class="q"><span class="qn">—</span><span>' + E(q.text) + ' ' + changeNote(q) + '</span></div></div>';
    return '<div class="qa"><div class="q"><span class="qn">' + (++n) + '</span><span>' + E(q.text) + (q.change ? ' ' + changeNote(q) : '') + '</span></div><div class="a">' + answerView(p, q, resp.answers[q.id], resp.files?.[q.id]) + '</div></div>';
  }).join(''))).join('');
  const others = submitted(p, r.id).filter(x => x !== resp);
  const fu = panel('Follow-up questions' + (resp.followups.length ? ' · ' + resp.followups.length : ''), resp.followups.map((f, k) => qaBlock('F' + (k + 1), f.q, f.by + (f.group ? ' · also asked of other vendors' : ''), f.date, f.files, f.a, f.aBy, f.aDate, f.aFiles)).join('') +
    '<div class="pad" id="followups"><label class="field">Ask ' + E(v.name) + ' a follow-up question<textarea id="new-followup" placeholder="Your question"></textarea></label><div class="composer-row"><input type="file" multiple aria-label="Attach files">' + (others.length ? '<label class="toggle"><input type="checkbox" id="followup-all"> Also ask the ' + plural(others.length, 'other vendor') + ' who submitted</label>' : '') + '<button type="button" class="primary" data-followup="' + vid + '">Send follow-up</button></div></div>');
  const allFiles = [...liveQs(r).flatMap(q => (resp.files?.[q.id] || []).map(f => [f, 'Answer'])), ...(resp.files?.extra || []).map(f => [f, 'Additional file']), ...resp.followups.flatMap((f, k) => (f.aFiles || []).map(x => [x, 'Follow-up F' + (k + 1)])), ...resp.vendorQuestions.flatMap((c, k) => (c.files || []).map(x => [x, 'Vendor question V' + (k + 1)]))];
  const files = panel('Files · ' + allFiles.length, allFiles.length ? table(['File', 'From', ''], allFiles.map(([f, src]) => '<tr><td><a href="#" class="file-chip plain" data-file="' + E(f.name) + '">' + i15(I.file) + '<span>' + E(f.name) + '</span></a></td><td>' + E(src) + '</td><td>' + E(f.size || '') + '</td></tr>')) + '<div class="subhead"><button type="button" data-file="all">' + i15(I.download) + ' Download all</button></div>' : '<p class="pad" style="padding-top:0">No files.</p>');
  return title(E(v.name), nav, E(r.title) + ' · submitted ' + dayY(resp.submitted) + ' by ' + E(resp.by), crumb) + '<div class="resp-layout"><div class="resp-main">' + sections + vq + fu + files + '</div><div class="resp-side">' + assessmentSide(p, resp) + '</div></div>';
}
function assessmentSide(p, resp) {
  const a = assessOf(p, resp), c = completion(p, resp), vd = verdictOf(p, resp) || ['', '', '', ''];
  const sel = (attr, val) => '<select class="mark ' + (val ? 'mark-' + val.split(' ')[0] : 'mark-none') + '" ' + attr + '><option value="">Not assessed</option>' + RATINGS.map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>';
  return panel('Assessment', '<div class="pad" style="padding-top:0">' +
    '<div class="verdict"><div class="crit-name">Overall verdict</div><p class="muted" style="margin:0 0 6px;font-size:13px">' + c.done + ' of ' + c.total + ' required questions answered' + (c.missing.length ? ' · missing: ' + c.missing.map(q => E(q.text)).join('; ') : '') + '</p>' + sel('data-verdict="' + resp.id + '" aria-label="Overall verdict"', vd[0]) + '<textarea class="note-input" rows="2" placeholder="Comment" data-verdict-note="' + resp.id + '">' + E(vd[1]) + '</textarea>' + (vd[2] ? '<small class="crit-by">' + who(vd[2]) + ' · ' + day(vd[3]) + '</small>' : '') + '</div>' +
    (crits(p).length ? crits(p).map(cr => { const [rt, note, by, d] = a[cr.id] || ['', '', '', '']; return '<div class="crit"><div class="crit-name">' + E(cr.text) + '</div>' + sel('data-rate="' + resp.id + '|' + cr.id + '" aria-label="Rating for ' + E(cr.text) + '"', rt) + '<textarea class="note-input" rows="2" placeholder="Comment" data-rate-note="' + resp.id + '|' + cr.id + '">' + E(note) + '</textarea>' + (by ? '<small class="crit-by">' + who(by) + ' · ' + day(d) + '</small>' : '') + '</div>'; }).join('') : '<p class="muted">Add assessment criteria in Scope.</p>') +
    '<p style="margin:14px 0 0"><button type="button" class="link" data-handoff-kind="assess">' + i15(I.spark) + ' Ask an assistant to draft ratings</button></p></div>');
}

/* ---------- Assessment ---------- */
function renderAssessment(p) {
  const head = title('Assessment', p.award || !submitted(p).length ? '' : '<button class="primary" data-award>Record award</button>');
  if (!submitted(p).length) return head + '<section class="panel empty-panel"><div><h2>Nothing to assess yet</h2><p>Once vendors submit, rate their responses against the scope’s criteria on the Responses page. This page compares the ratings side by side.</p></div></section>';
  if (!R(p, S.atRequest)) S.atRequest = p.requests[0].id;
  const toggle = '<div class="view-toggle"><div class="segmented" role="group" aria-label="View"><button type="button" data-atab="Table" aria-pressed="' + (S.atab === 'Table') + '">Table</button><button type="button" data-atab="Custom views" aria-pressed="' + (S.atab === 'Custom views') + '">Custom views' + (p.views.length ? ' · ' + p.views.length : '') + '</button></div>' + (S.atab === 'Table' && p.requests.length > 1 ? '<label class="toggle">Request <select class="stage-select" data-at-request>' + p.requests.map(x => '<option value="' + x.id + '"' + (x.id === S.atRequest ? ' selected' : '') + '>' + E(x.title) + '</option>').join('') + '</select></label>' : '') + '</div>';
  return head + (p.award ? awardPanel(p) : '') + toggle + (S.atab === 'Table' ? assessmentTable(p) : renderViews(p));
}
function assessmentTable(p) {
  const r = R(p, S.atRequest), subs = submitted(p, r.id);
  if (!subs.length) return '<p class="pad">No submitted responses to this request yet.</p>';
  const pq = liveQs(r).find(q => q.type === 'pricing');
  const totals = subs.map(s => { const a = pq && s.answers[pq.id]; if (!a) return null; const lines = Object.entries(a); return {t: lines.reduce((x, [, [n]]) => x + (n || 0), 0), miss: lines.some(([id, [n]]) => n == null && p.scope.deliverables.find(d => d.id === id)?.level === 'Required')}; });
  const low = Math.min(...totals.filter(t => t && !t.miss).map(t => t.t));
  const cell = (s, inner) => '<td class="cell-link" data-open-resp="' + s.vendorId + '">' + inner + '</td>';
  const rows = ['<tr class="resp"><td>Completion</td>' + subs.map(s => { const c = completion(p, s); return cell(s, c.done + ' of ' + c.total + ' required answered' + (c.missing.length ? '<small class="row-sub">Missing: ' + c.missing.map(q => E(q.text)).join('; ') + '</small>' : '')); }).join('') + '</tr>'];
  if (pq) rows.push('<tr class="resp"><td>Price<small class="row-sub">From the pricing answers</small></td>' + subs.map((s, i) => { const t = totals[i]; return cell(s, t ? '<span class="money' + (!t.miss && t.t === low ? ' lowest' : '') + '">' + money(t.t) + '</span>' + (!t.miss && t.t === low ? ' ' + tag('Lowest', 'good') : '') + (t.miss ? '<br>' + tag('Excludes a required deliverable', 'warn') : '') : '—'); }).join('') + '</tr>');
  for (const c of crits(p)) rows.push('<tr><td><span class="qtext">' + E(c.text) + '</span></td>' + subs.map(s => { const [rt, note, by, d] = assessOf(p, s)[c.id] || []; return cell(s, ratingTag(rt) + (note ? '<p class="answer" style="margin:6px 0 0;font-size:13px">' + E(note) + '</p>' : '') + (by ? '<small class="crit-by">' + who(by) + ' · ' + day(d) + '</small>' : '')); }).join('') + '</tr>');
  rows.push('<tr class="resp verdict-row"><td>Overall verdict</td>' + subs.map(s => { const vd = verdictOf(p, s) || []; return cell(s, ratingTag(vd[0]) + (vd[1] ? '<p class="answer" style="margin:6px 0 0;font-size:13px">' + E(vd[1]) + '</p>' : '') + (vd[2] ? '<small class="crit-by">' + who(vd[2]) + ' · ' + day(vd[3]) + '</small>' : '')); }).join('') + '</tr>');
  return '<section class="panel" style="margin-top:0"><div class="scroll"><table class="cmp" style="--cols:' + subs.length + '"><thead><tr><th>Criterion</th>' + subs.map(s => '<th class="vhead"><button type="button" class="link" data-open-resp="' + s.vendorId + '">' + E(V(p, s.vendorId).name) + '</button><small class="row-sub" style="text-transform:none;letter-spacing:0">Submitted ' + day(s.submitted) + '</small></th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div></section><p class="muted" style="font-size:13px">Select a cell to open that response and change its rating.</p>';
}
function awardPanel(p) {
  const a = p.award, done = a.onboarding.filter(x => x[1]).length;
  return '<section class="panel award"><div class="pad"><div class="line"><h2>' + icon(I.award) + ' Awarded to ' + E(V(p, a.vendorId).name) + '</h2>' + tag('Selected', 'good') + '</div><dl class="grid3"><div><dt>Decided</dt><dd>' + dayY(a.date) + ' · ' + E(a.approver) + '</dd></div><div><dt>Response</dt><dd>Submitted ' + day(respById(p, a.responseId).submitted) + '</dd></div><div><dt>Notices</dt><dd>' + Object.entries(a.notices).map(([o, [k, d]]) => E(V(p, o).name) + ': ' + E(k) + (d ? ' sent ' + day(d) : ' ready to review')).join('<br>') + '</dd></div></dl><p style="margin-top:12px"><strong>Rationale.</strong> ' + E(a.rationale) + '</p></div><h2 style="border-top:1px solid #e1e6ec">Onboarding · ' + done + ' of ' + a.onboarding.length + ' done</h2><div class="pad checklist" style="padding-top:0">' + a.onboarding.map(([t, d, dt], i) => '<label><input type="checkbox" data-onboard="' + i + '"' + (d ? ' checked' : '') + '>' + E(t) + '<small>' + (dt ? day(dt) : '') + '</small></label>').join('') + '</div></section>';
}
function renderViews(p) {
  if (S.viewId) {
    const v = p.views.find(x => x.id === S.viewId);
    return '<div style="margin:0 0 12px"><button class="link crumb" data-view-back>All custom views</button><h2 style="font-size:20px;margin:0">' + E(v.title) + '</h2><small>' + E(v.kind) + ' · created by ' + E(v.by) + ' · data as of ' + dayY(v.date) + '</small></div>' + panel('', '<div class="view-frame">' + viewBody(p, v) + '</div>');
  }
  const rows = p.views.map(v => '<tr><td><button class="link" data-open-view="' + v.id + '">' + E(v.title) + '</button><small class="row-sub">' + E(v.summary) + '</small></td><td>' + E(v.kind) + '</td><td>' + who(v.by) + '</td><td>' + day(v.date) + '</td></tr>');
  return panel('', (rows.length ? table(['View', 'Type', 'Creator', 'Created'], rows) : '<p class="pad">No saved views yet.</p>') + '<div class="subhead"><p style="margin:0 0 10px;font-size:14px">Ask an assistant for any view of this project, such as a CDA tracker, a bid-defence scorecard or a price chart, and save it here.</p>' + assistants('Create with', 'view') + '</div>');
}
function viewBody(p, v) {
  const subs = submitted(p, 'r1');
  if (v.id === 'v1') return p.scope.deliverables.map((d, i) => { const vals = subs.map(s => [V(p, s.vendorId).name, s.answers.k12?.[d.id]?.[0]]); const max = Math.max(...vals.map(x => x[1] || 0)); return '<h3 style="margin:16px 0 6px">' + E(d.text) + '</h3>' + vals.map(([n, x]) => '<div class="hbar"><span>' + E(n) + '</span><span class="track2"><i style="--c:' + ['#3354ac', '#8538a4', '#cd6835', '#14644e'][i % 4] + ';width:' + ((x || 0) / max * 100) + '%"></i></span><strong style="font-weight:500;text-align:right">' + money(x) + '</strong></div>').join(''); }).join('');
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
  else if (S.settingsTab === 'Assistants') body = '<div class="assistant-settings-cards">' + ['ChatGPT', 'Claude'].map(n => panel(n, '<div class="pad"><p>Connect to use Outsourcing inside ' + n + '. With your permission, ' + n + ' can draft scopes, requests and follow-ups, research vendors with TrialAgents Intel, draft ratings for you to review and save custom views. You review anything sent to vendors.</p>' + assistantButton(n, 'Connect to') + '</div>')).join('') + '</div>';
  else body = panel('Account', '<div class="pad">Name, email and password are managed by your TrialAgents account.</div>');
  return '<div class="title"><h1>Settings</h1></div><div class="settings-page pipeline-settings"><nav class="settings-tabs">' + tabs.map(t => '<button type="button" data-settings="' + t + '" class="' + (S.settingsTab === t ? 'active' : '') + '">' + t + '</button>').join('') + '</nav><div class="settings-sections">' + body + '</div></div>';
}

/* ---------- Vendor page (Lumen Clinical, response in progress) ---------- */
function renderSupplier() {
  const p = SUP, r = R(p, 'r1'), rec = r.recipients.find(x => x.vendorId === 'o5'), resp = respOf(p, 'o5'), close = expiry(r, rec);
  if (S.sup.step === 'signin') return '<div class="supplier-content"><section class="panel signin"><div class="pad"><h2 style="font-size:20px">Respond to ' + E(r.title) + '</h2><p>' + D.sponsor + ' invited Lumen Clinical to respond by ' + dayY(close) + '. Create a TrialAgents Outsourcing account to open the request. Returning users sign in with the same link.</p></div><form class="pad" style="padding-top:0" data-sup-signin><label class="field">Work email<input type="email" value="lucia.ferrer@lumen.example" readonly></label><label class="field">Password<input type="password" value="example-password"></label><div class="grid"><label class="field">Full name<input value="Lucía Ferrer"></label><label class="field">Title<input value="BD Manager"></label></div><label class="field">Organization<input value="Lumen Clinical"></label><div class="save" style="position:static;box-shadow:none"><button type="button" class="link" data-sup-existing>I already have an account</button><button type="submit" class="primary">Create account and open request</button></div></form></section></div>';
  const done = S.sup.submitted, declined = S.sup.declined;
  const tabs = [['overview', 'Overview'], ...(r.instructions ? [['instructions', 'Instructions']] : []), ...r.sections.map(s => [s.id, s.name]), ['questions', 'Questions', resp.vendorQuestions.length || '']];
  let body = '';
  if (declined) body = '<div class="banner warn"><span>You declined this request on ' + dayY(D.today) + '. ' + D.sponsor + ' has been told.</span></div>';
  else if (S.sup.tab === 'overview') body = panel('', overviewSection(p, r)) + (done ? '' : panel('Not able to respond?', '<div class="pad" style="padding-top:0"><label class="field">Reason, shared with ' + D.sponsor + '<textarea id="decline-reason"></textarea></label><button type="button" data-sup-decline>Decline this request</button></div>'));
  else if (S.sup.tab === 'instructions') body = panel('', '<p class="pad">' + E(r.instructions) + '</p>');
  else if (S.sup.tab === 'questions') body = (done ? '' : panel('Ask ' + D.sponsor + ' a question', '<div class="pad" style="padding-top:0"><label class="field">Your question<textarea placeholder="Ask about the scope, a question or the format"></textarea></label><div class="composer-row"><input type="file" multiple aria-label="Attach files"><button class="primary" data-done="Prototype: your question would be sent to ' + D.sponsor + '">Send question</button></div><p class="muted" style="font-size:13px">You can ask questions until you submit. After that, ' + D.sponsor + ' may send you follow-up questions.</p></div>')) +
    panel('Your questions', resp.vendorQuestions.map((c, k) => qaBlock('V' + (k + 1), c.q, c.by, c.date, c.files, c.a, D.sponsor, c.aDate, [])).join('') || '<p class="pad">None yet.</p>') + (done ? panel('Follow-up questions from ' + D.sponsor, '<p class="pad" style="padding-top:0">None yet.</p>') : '');
  else {
    const sec = r.sections.find(s => s.id === S.sup.tab);
    body = panel('', sec.questions.map(q => {
      if (!live(q)) return '<div class="qa removed"><p>' + E(q.text) + '</p><small>Removed by ' + D.sponsor + ' (' + E(q.change[2]) + ') on ' + dayY(q.change[1]) + ' — no answer needed.</small></div>';
      return '<div class="qa"><label class="field">' + E(q.text) + (q.required ? '' : ' <small class="muted">(optional)</small>') + (q.change ? '<small class="change-note">' + E(q.change[0]) + ' by ' + D.sponsor + ' (' + E(q.change[2]) + ') on ' + dayY(q.change[1]) + '</small>' : '') + '</label>' + inputFor(p, q, resp.draft?.[q.id], done) + (q.type !== 'file' ? '<details class="attach"><summary>Attach files</summary><input type="file" multiple' + (done ? ' disabled' : '') + '></details>' : '') + '</div>';
    }).join(''));
  }
  const dock = declined ? '' : '<div class="workspace-access-dock"><div class="workspace-access workspace-access-docked"><p>' + (done ? 'Submitted ' + dayY(D.today) : 'Draft saved · open until ' + dayY(close)) + '</p><button type="button" data-sup-submit' + (done ? ' disabled' : '') + '>' + (done ? 'Submitted' : 'Submit response') + '</button></div></div>';
  return intel('<div class="supplier-content"><h2 class="combined-table-title">' + E(r.title) + '</h2><p class="supplier-meta">From ' + D.sponsor + ' · ' + E(p.name) + ' · Responding as Lumen Clinical</p>' + tabStrip(tabs, S.sup.tab, 'data-sup-tab') + '<div style="margin-top:16px">' + (done && !declined ? '<div class="banner good"><span><strong>Submitted ' + dayY(D.today) + '.</strong> ' + D.sponsor + ' can now see your answers and may send follow-up questions.</span></div>' : '') + body + '</div>' + dock + '</div>');
}

/* ---------- Drawers ---------- */
function drawer(heading, body, actions) {
  const d = $('#drawer');
  d.innerHTML = '<div class="grip"></div><form id="editform"><div class="line"><h2>' + heading + '</h2><button type="button" data-close aria-label="Close">✕</button></div>' + body + (actions ? '<div class="save"><button type="button" class="cancel" data-close>Cancel</button>' + actions + '</div>' : '') + '</form>';
  if (!d.open) d.showModal();
}
const closeDrawer = () => $('#drawer').open && $('#drawer').close();
function messageDrawer(kind, rid, vid) {
  const p = P(), r = R(p, rid), rec = r.recipients.find(x => x.vendorId === vid), v = V(p, vid), first = contact(p, rec.to[0]).name.split(' ')[0];
  const sign = '\n\nKind regards,\n' + D.user.name + '\n' + D.sponsor;
  const t = {
    remind: ['Send reminder', 'Reminder: ' + r.title, 'Dear ' + first + ',\n\nThis is a reminder that our ' + r.title + ' is open until ' + dayY(expiry(r, rec)) + '. You can answer and ask us questions through the link in your invitation.' + sign, 'Send reminder'],
    deactivate: ['Deactivate request', r.title + ' closed', 'Dear ' + first + ',\n\nWe have closed our ' + r.title + ' for ' + v.name + '. Thank you for your time and interest.' + sign, 'Deactivate and send'],
    resend: ['Resend request', r.title + ' from ' + D.sponsor, 'Dear ' + first + ',\n\nWe are sending our ' + r.title + ' to ' + v.name + ' again. It is open for ' + r.weeks + ' weeks, until ' + dayY(addDays(D.today, r.weeks * 7)) + '. You can answer and ask us questions through the link below.' + sign, 'Resend'],
  }[kind];
  drawer(t[0] + ' · ' + E(v.name), (kind === 'deactivate' ? '<p style="font-size:14px">' + E(v.name) + ' will no longer be able to open the request. You can resend it later.</p>' : kind === 'resend' ? '<p style="font-size:14px">The same request, with its current questions, opens again for ' + r.weeks + ' weeks.</p>' : '') +
    '<h3 class="sub-h">To</h3>' + v.contacts.map(c => '<label class="send-contact" style="margin-left:0"><input type="checkbox"' + (rec.to.includes(c.id) ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') +
    '<label class="field">Subject<input value="' + E(t[1]) + '"></label><label class="field">Message<textarea rows="9" id="msg-body">' + E(t[2]) + '</textarea></label>', '<button type="button" class="primary" data-send-message="' + kind + '|' + rid + '|' + vid + '">' + t[3] + '</button>');
}
function handoff(name, kind) {
  const p = P();
  const prompts = {
    vendors: 'Using TrialAgents Intel, suggest vendors for “' + p.name + '”. Check each against the scope’s qualifications, cite the source for every check and mark gaps Unknown. Add them to Vendors on the longlist for my review.',
    scope: 'Review the scope for “' + p.name + '” and draft missing milestones, deliverables, qualifications and assessment criteria. Save it as a draft for my review.',
    assess: 'Draft ratings for the submitted responses in “' + p.name + '” against the scope’s criteria, each with a one-line comment. Leave ratings I have already made unchanged; I will review yours.',
    view: 'Create a custom view for “' + p.name + '” and save it to the project.',
    request: 'Draft a request for “' + p.name + '” using the request schema: sections of typed questions (text, number with range, date, choose one or several, yes/no, file, pricing). Save it as a draft for my review; do not send it.',
  };
  drawer('Continue in ' + (name || 'an assistant'), '<p style="font-size:14px">' + (name || 'The assistant') + ' opens with this request. What it drafts or rates comes back here under its name for your review. Nothing is sent to vendors without your confirmation.</p><label class="field">Prepared request<textarea rows="6">' + E(prompts[kind] || 'Open TrialAgents Outsourcing for “' + p.name + '”.') + '</textarea></label>' + (name ? '' : assistants('Open in', kind)), '<button type="button" data-copy>Copy</button>' + (name ? '<button type="button" class="primary" data-done="Prototype: ' + E(name) + ' would open here">Open ' + E(name) + '</button>' : ''));
}
function sendDrawer(rid, pre) {
  const p = P(), r = rid === 'draft' ? S.draft : R(p, rid), preset = new Set(pre || []);
  const free = p.vendors.filter(v => !recipientOf(p, v.id)).sort((a, b) => a.rank - b.rank), taken = p.vendors.filter(v => recipientOf(p, v.id));
  const row = v => '<div class="send-vendor"><label class="toggle send-name"><input type="checkbox" data-send-v="' + v.id + '"' + (preset.has(v.id) ? ' checked' : '') + '> ' + E(v.name) + ' ' + tag(v.stage, stageCls[v.stage]) + '</label>' + v.contacts.map((c, i) => '<label class="send-contact"><input type="checkbox" data-send-c="' + c.id + '" data-of="' + v.id + '"' + (i === 0 ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') + '</div>';
  drawer('Send ' + E(r.title), '<div class="privacy">' + icon(I.lock) + '<span>Each vendor receives one request in a project. Vendors see the overview, instructions and questions, never other vendors, criteria, ratings or internal notes.</span></div><label class="field">Open for<select data-send-weeks>' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === r.weeks ? ' selected' : '') + '>' + w + ' weeks</option>').join('') + '</select></label><h3 class="sub-h">Vendors without a request</h3>' + (free.map(row).join('') || '<p class="muted">Every vendor in this project already has a request.</p>') +
    (taken.length ? '<details><summary>Already have a request · ' + taken.length + '</summary>' + taken.map(v => { const s = reqStatus(p, v.id); return '<p style="margin:6px 0;font-size:14px">' + E(v.name) + ' · ' + E(s.r.title) + ' ' + statusTag(s) + '</p>'; }).join('') + '</details>' : '') +
    '<p class="muted" style="font-size:14px" data-send-summary></p><label class="field">Message<textarea rows="5">We would welcome your response to our ' + E(r.title) + '. It is open for ' + r.weeks + ' weeks from today.\n\nKind regards,\n' + E(D.user.name) + '</textarea></label>', '<button type="button" data-copy-link>' + icon(I.link) + ' Copy share link</button><button type="button" class="primary" data-confirm-send="' + E(rid) + '">Send</button>');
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
  drawer('Record award', '<label class="field">Vendor<select data-award-vendor>' + subs.map(s => '<option value="' + s.id + '">' + E(V(p, s.vendorId).name) + ' · overall ' + (verdictOf(p, s)?.[0] || 'not decided') + '</option>').join('') + '</select></label><label class="field">Rationale<textarea id="award-why">' + E(verdictOf(p, subs[0])?.[1] || '') + '</textarea></label><div class="grid"><label class="field">Approver' + ownerInput('id="award-approver"', 'Head of Clinical Operations') + '</label><label class="field">Decision date<input type="date" value="' + D.today + '"></label></div><details open><summary>Notices to review</summary><p style="font-size:14px">Drafted for review and sent only when you confirm.</p><div class="panel" style="margin:0">' + table(['', 'Vendor', 'Notice'], notice, 'recipient-table') + '</div></details>', '<button type="button" class="primary" data-confirm-award>Record award</button>');
}
const LEVELS = {del: ['Required', 'Optional'], qual: ['Required', 'Preferred']};
const rowInput = (kind, text, level) => '<div class="row-input ' + kind + '"><input value="' + E(text) + '" aria-label="Text">' + (LEVELS[kind] ? '<select aria-label="Level">' + LEVELS[kind].map(l => '<option' + (l === level ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' : kind === 'mile' ? '<input type="date" value="' + E(level || '') + '" aria-label="Date">' : '') + '<button type="button" data-row-remove aria-label="Remove">✕</button></div>';
function scopeDrawer() {
  const p = P(), b = p.scope;
  drawer(b.summary ? 'Edit scope' : 'Write scope', '<label class="field">Project name *<input id="s-name" value="' + E(p.name) + '" class="plan-name"></label><label class="field">Description<textarea id="s-desc">' + E(p.description) + '</textarea></label><label class="field">Owner and contact for vendors' + ownerInput('id="s-owner"', p.owner) + '</label>' +
    '<details open><summary>Work</summary><label class="field">Summary<textarea id="s-summary" rows="4">' + E(b.summary) + '</textarea></label><label class="field">Geography<input id="s-geo" value="' + E(b.geography) + '"></label></details>' +
    '<details open><summary>Timeline</summary><div data-rows="mile">' + b.milestones.map(m => rowInput('mile', m.text, m.date)).join('') + '</div><button type="button" data-row-add="mile">＋ Add milestone</button></details>' +
    '<details open><summary>Deliverables</summary><div data-rows="del">' + b.deliverables.map(d => rowInput('del', d.text, d.level)).join('') + '</div><button type="button" data-row-add="del">＋ Add deliverable</button><div class="radio-cards"><label><input type="radio" name="pricing" value="each"' + (b.pricing === 'each' ? ' checked' : '') + '><span><strong>A price for each deliverable</strong>Vendors enter a total and a breakdown for every deliverable</span></label><label><input type="radio" name="pricing" value="one"' + (b.pricing === 'one' ? ' checked' : '') + '><span><strong>One price for everything</strong>Vendors enter one total and one breakdown</span></label></div></details>' +
    '<details open><summary>Vendor qualifications</summary><div data-rows="qual">' + b.qualifications.map(q => rowInput('qual', q.text, q.level)).join('') + '</div><button type="button" data-row-add="qual">＋ Add qualification</button></details>' +
    '<details open><summary>' + icon(I.lock) + ' Internal only</summary><h3 class="sub-h">Assessment criteria</h3><div data-rows="crit">' + b.criteria.map(c => rowInput('crit', c.text)).join('') + '</div><button type="button" data-row-add="crit">＋ Add criterion</button><label class="field">Assumptions<textarea id="s-assume">' + E(b.assumptions) + '</textarea></label><small class="muted">Add internal notes on the Scope page; each is saved with your name and the date.</small></details>',
    '<button type="button" class="primary" data-save-scope>Save</button>');
}
function newRequestDrawer() {
  const p = P();
  drawer('New request', '<p style="font-size:14px">A request has an overview filled in from the scope, optional instructions, and sections of questions. Each vendor receives one request in a project.</p><div class="newchoices"><button type="button" data-start="new">' + icon(I.scope) + '<span>Start a new request<small class="row-sub">Begins with a pricing section for the scope’s ' + plural(p.scope.deliverables.length, 'deliverable') + '</small></span></button>' + p.requests.map(r => '<button type="button" data-start="dup:' + r.id + '">' + icon(I.copy) + '<span>Duplicate ' + E(r.title) + '<small class="row-sub">' + plural(r.sections.length, 'section') + ', ' + plural(liveQs(r).length, 'question') + ', then edit for another group of vendors</small></span></button>').join('') + '<button type="button" data-start="assistant">' + icon(I.spark) + '<span>Assistant draft<small class="row-sub">ChatGPT or Claude builds the sections and questions for your review</small></span></button></div>', '');
}
function newProjectDrawer() {
  drawer('New project', '<p style="font-size:14px">One project for each vendor selection decision.</p><label class="field">Project name *<input class="plan-name" placeholder="Select a CRO for…" id="np-name"></label><label class="field">Description<textarea id="np-desc"></textarea></label><label class="field">Owner' + ownerInput('id="np-owner"', D.user.name) + '</label><h3 class="sub-h">Start from</h3><div class="radio-cards">' + D.templates.map((t, i) => '<label><input type="radio" name="tpl" value="' + t.id + '"' + (i === 1 ? ' checked' : '') + '><span><strong>' + E(t.name) + '</strong>' + E(t.description) + '</span></label>').join('') + '</div><p class="muted" style="font-size:13px">A template fills in the scope, criteria and a first request. After that you edit them directly.</p>', '<button type="button" class="primary" data-create-project>Create project</button>');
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
const draftQ = k => { const [si, qi] = k.split(':').map(Number); return [S.draft.sections[si], qi]; };

document.addEventListener('click', e => {
  const t = e.target.closest('button,a,td.cell-link'); if (!t) return;
  const d = t.dataset, p = P();
  if (t.tagName === 'A') e.preventDefault();
  if (d.file) { notify(d.file === 'all' ? 'Prototype: all files would download as a ZIP' : 'Prototype: ' + d.file + ' would download'); return; }
  if (d.nav) { closeDrawer(); return go({view: d.nav, reqId: null, editing: null, draft: null, respId: null, viewId: null}); }
  if (d.openProject) return go({projectId: d.openProject, view: 'overview', reqId: null, editing: null, draft: null, respId: null, viewId: null, atRequest: null, selected: new Set()});
  if (d.newProject != null) return newProjectDrawer();
  if (d.createProject != null) {
    const tpl = $('[name=tpl]:checked').value, id = 'p' + Date.now() % 100000, cro = tpl === 't1';
    D.projects.unshift({id, created: D.today, name: $('#np-name').value.trim() || 'Untitled selection', description: $('#np-desc').value, owner: $('#np-owner').value || D.user.name, status: 'Scoping', template: tpl === 'blank' ? '' : D.templates.find(x => x.id === tpl).name,
      scope: tpl === 'blank' ? {summary: '', geography: '', milestones: [], pricing: 'each', deliverables: [], qualifications: [], criteria: [], assumptions: '', notes: []} : {summary: cro ? 'Full-service conduct of a clinical study.' : 'Describe the work.', geography: '', milestones: [{text: 'Vendor selected', date: addDays(D.today, 60)}], pricing: 'each', deliverables: (cro ? ['Regulatory and ethics submissions', 'Clinical conduct', 'Data management', 'Clinical study report'] : ['Main service']).map((x, i) => ({id: 'd' + i, text: x, level: i ? 'Required' : 'Optional'})), qualifications: [{id: 'q1', text: cro ? 'Relevant phase and indication experience' : 'Relevant experience', level: 'Required'}], criteria: ['Approach', 'Team', 'Timeline', 'Quality record', 'Price'].map((x, i) => ({id: 'c' + i, text: x})), assumptions: '', notes: []},
      vendors: [], requests: [], responses: [], assessments: {}, verdicts: {}, views: []});
    closeDrawer(); notify('Project created'); return go({projectId: id, view: 'scope', selected: new Set()});
  }
  if (d.editScope != null) return scopeDrawer();
  if (d.rowAdd) { $('[data-rows="' + d.rowAdd + '"]').insertAdjacentHTML('beforeend', rowInput(d.rowAdd, '', LEVELS[d.rowAdd]?.[0])); $('[data-rows="' + d.rowAdd + '"] .row-input:last-child input').focus(); return; }
  if (d.rowRemove != null) { t.closest('.row-input').remove(); return; }
  if (d.saveScope != null) {
    const rows = k => $$('[data-rows="' + k + '"] .row-input').map((r, i) => { const inputs = r.querySelectorAll('input'); return {id: k[0] + i + Date.now() % 1000, text: inputs[0].value.trim(), level: r.querySelector('select')?.value, date: inputs[1]?.value}; }).filter(x => x.text);
    const b = p.scope, keep = (arr, x) => arr.find(o => o.text === x.text)?.id || x.id;
    Object.assign(p, {name: $('#s-name').value.trim() || p.name, description: $('#s-desc').value, owner: $('#s-owner').value.trim() || p.owner});
    Object.assign(b, {summary: $('#s-summary').value, geography: $('#s-geo').value, pricing: $('[name=pricing]:checked').value, assumptions: $('#s-assume').value,
      milestones: rows('mile').map(x => ({text: x.text, date: x.date})).sort((x, y) => (x.date || '').localeCompare(y.date || '')),
      deliverables: rows('del').map(x => ({id: keep(b.deliverables, x), text: x.text, level: x.level})), qualifications: rows('qual').map(x => ({id: keep(b.qualifications, x), text: x.text, level: x.level})), criteria: rows('crit').map(x => ({id: keep(b.criteria, x), text: x.text}))});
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
  if (d.sendSelected != null) { if (!p.requests.length) return newRequestDrawer(); return sendDrawer(p.requests[p.requests.length - 1].id, [...S.selected].filter(id => !recipientOf(p, id))); }
  if (d.sendVendor) { closeDrawer(); if (!p.requests.length) return newRequestDrawer(); return sendDrawer(p.requests[p.requests.length - 1].id, [d.sendVendor]); }
  if (d.send) return sendDrawer(d.send);
  if (d.confirmSend != null) {
    const vs = $$('[data-send-v]:checked').map(b => b.dataset.sendV).filter(id => $('[data-of="' + id + '"]:checked')), weeks = +$('[data-send-weeks]').value;
    const recs = vs.map(id => ({vendorId: id, to: $$('[data-of="' + id + '"]:checked').map(c => c.dataset.sendC), sent: D.today}));
    let r = R(p, d.confirmSend);
    if (d.confirmSend === 'draft') { r = {...S.draft, id: 'r' + (p.requests.length + 1) + Date.now() % 1000, created: D.today, weeks, recipients: []}; p.requests.push(r); }
    r.weeks = weeks; r.recipients.push(...recs); S.openStats.add(r.id); closeDrawer(); notify('Prototype: sent to ' + plural(recs.length, 'vendor')); return go({view: 'requests', editing: null, draft: null, reqId: null});
  }
  if (d.copyLink != null) { notify('Prototype: a share link would be created. You confirm which vendor it belongs to when it is used.'); return; }
  if (d.message) { const [k, rid, vid] = d.message.split('|'); return messageDrawer(k, rid, vid); }
  if (d.sendMessage) {
    const [k, rid, vid] = d.sendMessage.split('|'), rec = R(p, rid).recipients.find(x => x.vendorId === vid);
    if (k === 'remind') rec.reminded = D.today;
    if (k === 'deactivate') rec.deactivated = [D.today, $('#msg-body').value];
    if (k === 'resend') { Object.assign(rec, {sent: D.today, opened: '', resent: true}); delete rec.declined; delete rec.deactivated; }
    closeDrawer(); notify({remind: 'Reminder sent', deactivate: 'Request deactivated and the vendor told', resend: 'Request resent'}[k] + ' to ' + V(p, vid).name); render(); return;
  }
  if (d.toggleStats) { S.openStats.has(d.toggleStats) ? S.openStats.delete(d.toggleStats) : S.openStats.add(d.toggleStats); return render(); }
  if (d.openRequest) { closeDrawer(); return go({view: 'requests', reqId: d.openRequest, reqTab: 'overview', editing: null, draft: null}); }
  if (d.reqTab) return go({reqTab: d.reqTab});
  if (d.backRequests != null) return go({reqId: null});
  if (d.newRequest != null) return newRequestDrawer();
  if (d.start) { if (d.start === 'assistant') return handoff('', 'request'); closeDrawer(); return go({view: 'requests', reqId: null, editing: d.start, draft: null}); }
  if (d.editRequest) return go({view: 'requests', editing: 'edit:' + d.editRequest, draft: null});
  if (d.duplicate) return go({view: 'requests', editing: 'dup:' + d.duplicate, draft: null});
  if (d.cancelEdit != null) return go({editing: null, draft: null});
  if (d.addInstructions != null) { S.showInstructions = true; S.draft.instructions = S.draft.instructions || ''; return render(); }
  if (d.removeInstructions != null) { S.showInstructions = false; S.draft.instructions = ''; return render(); }
  if (d.secAdd != null) { S.draft.sections.push({id: 's' + Date.now(), name: 'New section', questions: [{id: 'n' + Date.now(), type: 'long_text', text: '', required: true, added: true}]}); return render(); }
  if (d.secDel) { const s = S.draft.sections[+d.secDel]; if (S.editing.startsWith('edit') && s.questions.some(q => !q.added)) { s.questions.forEach(q => { if (!q.added) q.change = ['Removed', D.today, D.user.name]; }); s.questions = s.questions.filter(q => !q.added); } else S.draft.sections.splice(+d.secDel, 1); return render(); }
  if (d.qadd) { S.draft.sections[+d.qadd].questions.push({id: 'n' + Date.now(), type: 'long_text', text: '', required: true, added: true}); return render(); }
  if (d.qdel) { const [s, qi] = draftQ(d.qdel), q = s.questions[qi]; if (S.editing.startsWith('edit') && !q.added) q.change = ['Removed', D.today, D.user.name]; else s.questions.splice(qi, 1); return render(); }
  if (d.qrestore) { const [s, qi] = draftQ(d.qrestore); delete s.questions[qi].change; return render(); }
  if (d.qmove) { const [si, qi, dir] = d.qmove.split(':').map(Number), qs = S.draft.sections[si].questions, j = qi + dir; if (j >= 0 && j < qs.length) [qs[qi], qs[j]] = [qs[j], qs[qi]]; return render(); }
  if (d.saveRequest != null) {
    const r = R(p, S.draft.id), old = Object.fromEntries(allQs(r).map(q => [q.id, JSON.stringify({...q, change: undefined})]));
    S.draft.sections.forEach(s => { s.questions = s.questions.filter(q => q.text || q.change); s.questions.forEach(q => { if (q.added) { q.change = ['Added', D.today, D.user.name]; delete q.added; } else if (live(q) && old[q.id] && old[q.id] !== JSON.stringify({...q, change: undefined})) q.change = ['Edited', D.today, D.user.name]; }); });
    Object.assign(r, S.draft); notify('Saved. Vendors who have not submitted see the changes.'); return go({editing: null, draft: null, reqId: r.id});
  }
  if (d.previewSupplier != null) { S.surface = 'supplier'; S.sup.step = 'respond'; S.sup.tab = 'overview'; return render(); }
  if (d.openResp) { closeDrawer(); return go({view: 'responses', respId: d.openResp}); }
  if (d.backResponses != null) return go({respId: null});
  if (d.answer) { const [vid, cid] = d.answer.split('|'), c = respOf(p, vid).vendorQuestions.find(x => x.id === cid), v = $('#ans-' + cid).value.trim(); if (!v) return notify('Write an answer first'); Object.assign(c, {a: v, aBy: D.user.name, aDate: D.today, shared: $('#share-' + cid).checked}); notify('Answer sent'); return render(); }
  if (d.followup) { const text = $('#new-followup').value.trim(); if (!text) return notify('Write a question first'); const all = $('#followup-all')?.checked, g = all ? 'g' + Date.now() : undefined; const own = respOf(p, d.followup), targets = all ? submitted(p, own.requestId) : [own]; targets.forEach(s => s.followups.push({id: 'f' + Date.now() + s.id, group: g, q: text, by: D.user.name, date: D.today, files: []})); notify('Follow-up sent to ' + plural(targets.length, 'vendor')); return render(); }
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
  if (d.supSubmit != null) { S.sup.submitted = true; notify('Prototype: response submitted; ' + D.sponsor + ' is notified'); return render(); }
  if (d.supDecline != null) { S.sup.declined = true; notify('Prototype: ' + D.sponsor + ' would see Vendor declined with your reason'); return render(); }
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
  if (d.respFilter != null) { S.respFilter = t.value; return render(); }
  if (d.atRequest != null) { S.atRequest = t.value; return render(); }
  if (d.rate) { const [sid, cid] = d.rate.split('|'), a = assessOf(p, respById(p, sid)); a[cid] = [t.value, a[cid]?.[1] || '', t.value ? D.user.name : '', t.value ? D.today : '']; return render(); }
  if (d.rateNote) { const [sid, cid] = d.rateNote.split('|'), a = assessOf(p, respById(p, sid)); a[cid] = [a[cid]?.[0] || '', t.value, D.user.name, D.today]; return render(); }
  if (d.verdict) { const v = p.verdicts[d.verdict] || ['', '', '', '']; p.verdicts[d.verdict] = [t.value, v[1], D.user.name, D.today]; return render(); }
  if (d.verdictNote) { const v = p.verdicts[d.verdictNote] || ['', '', '', '']; p.verdicts[d.verdictNote] = [v[0], t.value, D.user.name, D.today]; return render(); }
  if (d.qc && S.draft) { const [s, qi] = draftQ(d.qc), q = s.questions[qi], k = d.k; q[k] = k === 'required' || k === 'multiple' ? t.checked : k === 'options' ? t.value.split('\n').map(x => x.trim()).filter(Boolean) : k === 'min' || k === 'max' ? (t.value === '' ? null : +t.value) : t.value; if (k === 'type') { if (/choice/.test(q.type) && !q.options) q.options = ['Option 1', 'Option 2']; if (q.type === 'number' && q.min == null) Object.assign(q, {min: 0, max: 100}); if (q.type === 'scale') Object.assign(q, {min: 1, max: 5}); if (q.type === 'pricing') q.per = q.per || 'deliverable'; return render(); } return; }
  if (d.sec != null && S.draft) { S.draft.sections[+d.sec].name = t.value; return; }
  if (d.d && S.draft) { S.draft[d.d] = d.d === 'weeks' ? +t.value : t.value; return; }
  if (d.sendV || d.sendC) return updateSend();
  if (d.awardVendor != null) { const s = respById(p, t.value); $('#award-why').value = verdictOf(p, s)?.[1] || ''; $$('[data-notice]').forEach(c => c.innerHTML = c.dataset.notice === s.vendorId ? tag('Award', 'good') : tag('Non-selection')); return; }
});
document.addEventListener('input', e => { if (e.target.dataset.vf === 'q') { S.vf.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-vf="q"]'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-sup-signin]')) { S.sup.step = 'respond'; S.sup.tab = 'overview'; render(); } if (e.target.matches('[data-invite]')) notify('Prototype: invitation would be sent'); });
$('#drawer').addEventListener('click', e => { if (e.target === $('#drawer')) closeDrawer(); });

// Prototype-only screen switcher.
const proto = document.createElement('div');
proto.id = 'proto';
proto.innerHTML = '<span>Prototype</span><select aria-label="Prototype screen"><option value="sponsor">Sponsor · Team plan</option><option value="sponsor-free">Sponsor · no Team plan</option><option value="supplier-signin">Vendor · first sign-in</option><option value="supplier-respond">Vendor · response page</option></select>';
proto.querySelector('select').onchange = e => { const v = e.target.value; if (v.startsWith('sponsor')) { S.surface = 'sponsor'; S.teamPlan = v === 'sponsor'; } else { S.surface = 'supplier'; S.sup.step = v.split('-')[1]; S.sup.tab = 'overview'; } render(); };
document.body.append(proto);

// Deep links for review and screenshots, e.g. #p1/overview, #p1/vendors/o1, #p1/requests/r1/sb, #p1/requests/edit:r1,
// #p1/responses, #p1/responses/o1, #p1/assessment, #p1/assessment/views/v1, #projects, #settings/Team, #supplier/respond/sb
function fromHash() {
  const [a, b, c, x] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!a) return;
  closeDrawer();
  if (a === 'supplier') { S.surface = 'supplier'; S.sup.step = b || 'signin'; S.sup.tab = c || 'overview'; return; }
  S.surface = 'sponsor';
  if (a === 'projects') { S.view = a; return; }
  if (a === 'settings') { S.view = a; if (b) S.settingsTab = b; return; }
  Object.assign(S, {projectId: a, view: b || 'overview', reqId: null, editing: null, draft: null, respId: null, viewId: null, atab: 'Table', atRequest: null});
  if (S.view === 'requests' && c) { if (c.includes(':') || c === 'new') S.editing = c; else { S.reqId = c; S.reqTab = x || 'overview'; } }
  if (S.view === 'responses' && c) S.respId = c;
  if (S.view === 'assessment' && c === 'views') { S.atab = 'Custom views'; S.viewId = x || null; }
  if (S.view === 'vendors' && c) setTimeout(() => vendorDrawer(c));
}
fromHash();
window.addEventListener('hashchange', () => { fromHash(); render(); });
window.outsourcing = {S, D, render, sendDrawer, awardDrawer, handoff, newRequestDrawer, scopeDrawer, vendorDrawer, newProjectDrawer, messageDrawer, events};
render();
})();
