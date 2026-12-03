// TrialAgents Outsource — clickable interface prototype.
// Renders into the Pipeline shell (#rail, #app, #drawer, header shadow root) using
// Pipeline and Intel class names. State is in memory only.
// Every count, status, attention item and log line is computed from the records below.
// Assistants may create records (a suggested vendor, a draft rating), but never write
// these summaries.
(() => {
const D = structuredClone(window.OUTSOURCE_FIXTURE);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = d => d ? (+d.slice(8, 10)) + ' ' + MON[+d.slice(5, 7) - 1] : '—';
const dayY = d => d ? day(d) + ' ' + d.slice(0, 4) : '—';
const when = d => d && d.slice(0, 4) !== '2026' ? dayY(d) : day(d);
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const money = n => n == null ? '—' : '€' + Math.round(n).toLocaleString('en-GB');
const plural = (n, w, ws) => n + ' ' + (n === 1 ? w : (ws || w + 's'));
const icon = (d, sw) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.7) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg>';
const i15 = d => '<svg aria-hidden="true" fill="none" height="15" viewBox="0 0 24 24" width="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + d + '"></path></svg>';
const I = {
  projects: 'M3 6h6l2 2h10v11H3z', overview: 'M3 4h7v16H3z M14 4h7v6h-7z M14 14h7v6h-7z', scope: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7m-7 4h5',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  vendors: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 10h1m4 0h1M9 14h1m4 0h1', requests: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z',
  responses: 'M3 13h5l2 3h4l2-3h5 M5 5h14l2 8v6H3v-6z', assessment: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  settings: 'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2 M11 3v6M7 9v6m8 0v6', dots: 'M5 12h.01M12 12h.01M19 12h.01',
  lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4', award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M8.2 13.9 7 22l5-3 5 3-1.2-8.1',
  copy: 'M8 8h12v12H8z M4 16V4h12', link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16', file: 'M6 3h9l4 4v14H6z M14 3v5h5',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  question: 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z M9.5 9.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.3 1.9-2.3 3.5 M12 17h.01',
  followup: 'M9 14 4 9l5-5 M4 9h11a5 5 0 0 1 0 10h-3', note: 'M4 4h16v12H8l-4 4z',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z M9 12l2 2 4-4', decline: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15 9l-6 6M9 9l6 6',
  flag: 'M5 21V4 M5 4h12l-2 4 2 4H5', calendar: 'M4 5h16v16H4z M4 10h16 M9 3v4 M15 3v4',
  comment: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  clip: 'm21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', back: 'M19 12H5 M11 6l-6 6 6 6',
};
// One colour and icon per kind of event, used on Overview, Vendors and the vendor panel.
const KIND = {request: ['#3354ac', 'requests'], response: ['#14644e', 'responses'], question: ['#8538a4', 'question'], followup: ['#cd6835', 'followup'],
  assessment: ['#1f7a8c', 'assessment'], qualification: ['#5f7d2a', 'shield'], decline: ['#c8553f', 'decline'], note: ['#536478', 'note'],
  award: ['#14644e', 'award'], milestone: ['#536478', 'flag'], meeting: ['#536478', 'calendar'], vendor: ['#536478', 'vendors']};
const SEG_COLOR = {Longlist: '#a3b1bf', Shortlist: '#6f95c9', 'Finalist': '#3354ac', 'On hold': '#e0a72e', Selected: '#2f8a64', 'Not selected': '#c8553f'};
const A = window.OUTSOURCE_MARKS || {ChatGPT: '', Claude: ''};
const PAGES = [['overview', 'Overview'], ['scope', 'Scope'], ['vendors', 'Vendors'], ['requests', 'Requests'], ['assessment', 'Assessment']];
const SEGMENTS = ['Longlist', 'Shortlist', 'Finalist', 'On hold', 'Selected', 'Not selected'];
const RATINGS = ['Strong', 'Viable', 'Weak', 'Needs clarification'];
const TYPE_NAMES = {short_text: 'Short text', long_text: 'Long text', number: 'Number', scale: 'Scale', date: 'Date', single_choice: 'Choose one', multi_choice: 'Choose several', yes_no: 'Yes / No', file: 'File upload', pricing: 'Pricing'};
const S = {
  surface: 'sponsor', view: 'overview', projectId: 'p1', returnTo: null, logQ: '',
  reqId: null, reqTab: 'overview', building: null, draft: null,
  respId: null, atab: 'Table', atRequest: null, atHighlight: null, viewId: null,
  vf: {q: '', segment: '', qual: '', request: '', response: '', assessment: ''}, af: {segment: '', show: '', verdict: ''}, settingsTab: 'Personal',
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
const allQs = r => r.sections.flatMap(s => s.questions);
const member = name => D.team.find(m => m.name === name);
const clarifyTargets = (p, vid) => { const x = recipientOf(p, vid); return x ? x.r.recipients.filter(rc => rc.vendorId !== vid && !['Vendor declined', 'Deactivated', 'Expired'].includes(reqStatus(p, rc.vendorId).label)) : []; };
const teamPlan = () => D.plan === 'Business';
const org = () => (D.sponsor || '').trim() || D.user.name;
const canSend = () => D.plan !== 'Free';
const daysTo = d => Math.round((Date.parse(d) - Date.parse(D.today)) / 864e5);
function reqStatus(p, vid) {
  const x = recipientOf(p, vid);
  if (!x) return {label: 'No request', cls: 'warn'};
  const {r, rec} = x, resp = respOf(p, vid);
  if (resp?.submitted) return {label: 'Response received', cls: 'good', date: resp.submitted, r, rec};
  if (rec.declined) return {label: 'Vendor declined', cls: 'risk', date: rec.declined[0], note: rec.declined[1], r, rec};
  if (rec.deactivated) return {label: 'Deactivated', cls: '', date: rec.deactivated[0], r, rec};
  if (expiry(r, rec) < D.today) return {label: 'Expired', cls: '', date: expiry(r, rec), r, rec};
  if (resp) return {label: 'In progress', cls: 'info', date: resp.started, r, rec};
  if (rec.opened) return {label: 'Opened', cls: 'info', date: rec.opened, r, rec};
  return {label: 'Sent', cls: 'info', date: rec.sent, r, rec};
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
  const qs = allQs(R(p, resp.requestId)).filter(q => q.required);
  return {done: qs.filter(q => isAnswered(q, resp)).length, total: qs.length, missing: qs.filter(q => !isAnswered(q, resp))};
}
const pricingLines = (p, q) => q.per === 'total' ? [{id: 'all', text: 'All deliverables'}] : p.scope.deliverables.filter(d => !q.deliverables || q.deliverables.includes(d.id));
const fitOf = (v, q) => v.fit?.[q.id]?.[0] || 'Unknown';
function qualSummary(p, v) {
  const req = p.scope.qualifications.filter(q => q.level === 'Required'), met = req.filter(q => fitOf(v, q) === 'Meets').length;
  const part = req.filter(q => fitOf(v, q) === 'Partly meets').length, not = req.filter(q => fitOf(v, q) === 'Does not meet').length;
  return {met, total: req.length, part, not, all: met === req.length};
}
function assessSummary(p, resp) {
  if (!resp?.submitted) return null;
  const a = assessOf(p, resp), rated = crits(p).filter(c => a[c.id]?.[0]).length;
  return {rated, total: crits(p).length, verdict: verdictOf(p, resp)?.[0] || '', state: !rated && !verdictOf(p, resp)?.[0] ? 'Not started' : needsAssessing(p, resp) ? 'In progress' : 'Complete'};
}

// Activity, derived from records. Each event: [date, kind, text, vendorId, vendorName].
function events(p, onlyVendor) {
  const ev = [], vn = id => V(p, id)?.name || 'A vendor', want = id => !onlyVendor || id === onlyVendor;
  for (const r of p.requests) for (const rec of r.recipients) {
    if (!want(rec.vendorId)) continue;
    ev.push([rec.sent, 'request', (rec.resent ? 'Request resent: ' : 'Request sent: ') + r.title, rec.vendorId]);
    if (rec.opened && rec.opened !== rec.sent) ev.push([rec.opened, 'request', 'Request opened', rec.vendorId]);
    if (rec.reminded) ev.push([rec.reminded, 'request', 'Reminder sent', rec.vendorId]);
    if (rec.declined) ev.push([rec.declined[0], 'decline', 'Declined: “' + rec.declined[1] + '”', rec.vendorId]);
    if (rec.deactivated) ev.push([rec.deactivated[0], 'request', 'Request deactivated', rec.vendorId]);
  }
  for (const s of p.responses) {
    if (!want(s.vendorId)) continue;
    for (const c of s.vendorQuestions) { ev.push([c.date, 'question', 'Vendor question: ' + c.q, s.vendorId]); if (c.a) ev.push([c.aDate, 'question', 'Answer to vendor question sent', s.vendorId]); }
    if (s.submitted) ev.push([s.submitted, 'response', 'Response received', s.vendorId]);
    for (const f of s.followups) { ev.push([f.date, 'followup', 'Follow-up sent: ' + f.q, s.vendorId]); if (f.a) ev.push([f.aDate, 'followup', 'Follow-up reply received', s.vendorId]); }
    if (!onlyVendor) {
      const byDay = {};
      for (const a of Object.values(p.assessments[s.id] || {})) if (a[0]) { const k = a[3] + '|' + a[2]; byDay[k] = (byDay[k] || 0) + 1; }
      for (const [k, n] of Object.entries(byDay)) { const [d, by] = k.split('|'); ev.push([d, 'assessment', by + ' rated ' + plural(n, 'criterion', 'criteria'), s.vendorId]); }
      const vd = p.verdicts[s.id]; if (vd?.[0]) ev.push([vd[3], 'assessment', vd[2] + ' gave an overall verdict: ' + vd[0], s.vendorId]);
    }
  }
  if (!onlyVendor) {
    for (const n of p.scope.notes) ev.push([n.date, 'note', n.by + ' added an internal note', '']);
    for (const v of p.vendors) if (v.suggested) ev.push([v.suggested.date, 'vendor', v.suggested.by + ' suggested the vendor', v.id]);
    if (p.award) ev.push([p.award.date, 'award', 'Selected', p.award.vendorId]);
  }
  if (p.award) for (const [o, [k, d]] of Object.entries(p.award.notices)) if (d && want(o)) ev.push([d, 'award', k + ' notice sent', o]);
  return ev.filter(e => e[0]).sort((a, b) => b[0].localeCompare(a[0])).map(e => [...e, vn(e[3])]);
}
// Actionable updates for one vendor, newest first: [date, kind, text, by]. Opening a request and
// segment changes are not actionable and are left out.
function vendorEvents(p, vid) {
  const ev = [], x = recipientOf(p, vid), resp = respOf(p, vid), v = V(p, vid);
  if (v.qualDone) ev.push([v.qualDone.date, 'qualification', 'Qualifications checked', v.qualDone.by]);
  if (x) {
    const {rec} = x;
    ev.push([rec.sent, 'request', rec.resent ? 'Request resent' : 'Request sent', D.user.name]);
    if (rec.reminded) ev.push([rec.reminded, 'request', 'Reminder sent', D.user.name]);
    if (rec.declined) ev.push([rec.declined[0], 'decline', 'Vendor declined', contact(p, rec.to[0]).name]);
    if (rec.deactivated) ev.push([rec.deactivated[0], 'request', 'Request deactivated', D.user.name]);
  }
  if (resp) {
    for (const c of resp.vendorQuestions) { ev.push([c.date, 'question', 'Vendor question received', c.by]); if (c.a) ev.push([c.aDate, 'question', 'Vendor question answered', c.aBy]); }
    if (resp.submitted) ev.push([resp.submitted, 'response', 'Response received', resp.by]);
    for (const f of resp.followups) { ev.push([f.date, 'followup', 'Follow-up sent', f.by]); if (f.a) ev.push([f.aDate, 'followup', 'Follow-up reply received', f.aBy]); }
    if (assessSummary(p, resp)?.state === 'Complete') {
      const last = [...Object.values(assessOf(p, resp)), verdictOf(p, resp)].filter(a => a?.[3]).sort((a, b) => b[3].localeCompare(a[3]))[0];
      ev.push([last[3], 'assessment', 'Assessment completed', last[2]]);
    }
  }
  const n = p.award?.notices[vid]; if (n?.[1]) ev.push([n[1], 'award', n[0] + ' notice sent', D.user.name]);
  return ev.map((e, i) => [...e, i]).filter(e => e[0]).sort((a, b) => b[0].localeCompare(a[0]) || b[4] - a[4]);
}

/* ---------- Small UI pieces ---------- */
const tag = (t, cls = '') => '<span class="tag ' + cls + '">' + E(t) + '</span>';
const ratingCls = {Strong: 'good', Viable: 'info', Weak: 'risk', 'Needs clarification': 'warn'};
const ratingTag = r => r ? tag(r, ratingCls[r]) : '<span class="tag muted-tag">Not assessed</span>';
const levelTag = l => tag(l, l === 'Required' ? 'good' : '');
const projCls = {Scoping: '', Evaluating: 'warn', Awarded: 'good'};
const hue = n => Math.abs([...n].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 360;
const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
// One label for who and when, used everywhere.
const meta = (name, date, extra) => '<span class="meta">' + (A[name] ? '<i class="av ai">' + A[name] + '</i>' : '<i class="av" style="--h:' + hue(name || '?') + '">' + E(initials(name || '?')) + '</i>') + '<span>' + E(name) + (date ? ' · ' + when(date) : '') + (extra ? ' · ' + E(extra) : '') + '</span></span>';
const fileChips = files => (files || []).length ? '<div class="files">' + files.map(f => '<a class="file-chip" href="#" data-file="' + E(f.name) + '">' + i15(I.file) + '<span>' + E(f.name) + '</span><small>' + E(f.size || '') + '</small></a>').join('') + '</div>' : '';
const stack = (parts, titleText) => '<span class="stack" title="' + E(titleText) + '">' + parts.filter(([n]) => n).map(([n, c]) => '<i class="' + c + '" style="flex:' + n + '"></i>').join('') + '</span>';
const kindIcon = (k, cls) => '<span class="kind' + (cls ? ' ' + cls : '') + '" style="--k:' + KIND[k][0] + '">' + icon(I[KIND[k][1]], 1.9) + '</span>';
const segDot = sg => '<i class="seg-dot" style="--s:' + SEG_COLOR[sg] + '"></i>';
const segSelect = (v, attr) => '<select class="stage-select seg" style="--s:' + SEG_COLOR[v.segment] + '" ' + attr + '="' + v.id + '" aria-label="Segment for ' + E(v.name) + '">' + SEGMENTS.map(sg => '<option' + (v.segment === sg ? ' selected' : '') + '>' + sg + '</option>').join('') + '</select>';
const meter = (pct, color) => '<span class="meter"><i style="width:' + Math.round(pct) + '%' + (color ? ';background:' + color : '') + '"></i></span>';
function notify(msg) { const n = $('#notice'); n.textContent = msg; clearTimeout(notify.t); notify.t = setTimeout(() => n.textContent = '', 2800); }
const assistantButton = (name, verb, kind) => '<button type="button" class="assistant-link" data-handoff="' + name + '" data-kind="' + E(kind || '') + '">' + (A[name] || '') + '<span>' + E(verb) + ' ' + name + '</span></button>';
const assistants = (verb, kind) => '<div class="assistant-actions">' + assistantButton('ChatGPT', verb, kind) + assistantButton('Claude', verb, kind) + '</div>';
const panel = (heading, body, cls = '') => '<section class="panel' + (cls ? ' ' + cls : '') + '">' + (heading ? '<h2>' + heading + '</h2>' : '') + body + '</section>';
const table = (heads, rows, cls = '') => '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const intel = html => '<div class="intel-app root combined-workspace combined-extension-surface project-scope">' + html + '</div>';
const list = (cols, heads, rows, min, cls) => intel('<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport' + (cls ? ' ' + cls : '') + '" tabindex="0" style="margin-top:0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="min-width:' + min + 'px"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '">' + heads.map(h => '<span>' + h + '</span>').join('') + '</div><div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">Nothing matches.</p>') + '</div></div></div>');
const row = (cols, cells, cls = '') => '<article class="SiteAgentWorkspace_resultRow combined-entity-row ' + cls + '" style="' + cols + '">' + cells.map(c => '<div class="cell">' + c + '</div>').join('') + '</article>';
const vendorName = (p, id) => '<button type="button" class="vendor-link" data-vendor="' + id + '">' + E(V(p, id).name) + '</button>';
const title = (h, actions = '', sub = '', crumb = '') => '<div class="title"><div>' + (crumb || '<small class="title-project">' + E(P().name) + '</small>') + '<h1>' + h + (P().example ? '<small class="example-label">Example data</small>' : '') + '</h1>' + (sub ? '<small class="title-sub">' + sub + '</small>' : '') + '</div><div class="title-actions">' + actions + '</div></div>';
const teamNames = () => (teamPlan() ? D.team : D.team.slice(0, 1)).map(m => m.name);
const ownerInput = (attrs, value) => '<input list="team-list" ' + attrs + ' value="' + E(value) + '" placeholder="Choose a team member or type a name"><datalist id="team-list">' + teamNames().map(n => '<option value="' + E(n) + '">').join('') + '</datalist>';
const tabStrip = (tabs, current, attr) => '<div class="workspace-table-bar"><nav class="SiteAgentWorkspace_resultTabs" aria-label="Sections">' + tabs.map(([k, label, n]) => '<button type="button" ' + attr + '="' + E(k) + '"' + (current === k ? ' aria-current="page"' : '') + '>' + E(label) + (n ? ' <span>' + n + '</span>' : '') + '</button>').join('') + '</nav></div>';

/* ---------- Status cells shared by Vendors and the vendor panel ---------- */
function qualCell(p, v) {
  const qs = p.scope.qualifications, c = k => qs.filter(q => fitOf(v, q) === k).length, s = qualSummary(p, v);
  return stack([[c('Meets'), 'm'], [c('Partly meets'), 'p'], [c('Does not meet'), 'n'], [c('Unknown'), 'u']], qs.map(q => q.text + ': ' + fitOf(v, q)).join('\n')) +
    '<small class="row-sub">Required ' + s.met + ' of ' + s.total + ' met' + (s.part ? ' · ' + s.part + ' partly' : '') + (s.not ? ' · ' + s.not + ' not met' : '') + (c('Unknown') ? ' · ' + c('Unknown') + ' unknown' : '') + '</small>';
}
// Contextual actions for one vendor, most useful first. Each is a visible button or link.
function vendorActions(p, v) {
  const s = reqStatus(p, v.id), resp = respOf(p, v.id), out = [], msg = k => 'data-message="' + k + '|' + s.r.id + '|' + v.id + '"';
  if (resp?.vendorQuestions.some(c => !c.a)) out.push(['Answer question', 'data-open-resp="' + v.id + '" data-focus="vendor-questions"']);
  if (!s.r) {
    if (p.scope.qualifications.some(q => fitOf(v, q) === 'Unknown')) out.push(['Check qualifications', 'data-vendor="' + v.id + '"']);
    if (!p.award && p.requests.length) out.push(['Send request', 'data-send-vendor="' + v.id + '"']);
  } else if (isOpen(s)) out.push(['Remind', msg('remind')], ['Deactivate', msg('deactivate')]);
  else if (s.label === 'Response received') {
    if (needsAssessing(p, resp)) out.push(['Assess', 'data-open-assess="' + v.id + '"']);
    out.push(['Send follow-up', 'data-open-resp="' + v.id + '" data-focus="followups"']);
  } else if (!p.award) out.push(['Resend', msg('resend')]);
  return out;
}
function actionsCell(p, v) {
  const a = vendorActions(p, v);
  return a.length ? '<span class="actions">' + a.map(([l, attrs], i) => '<button type="button" class="' + (i ? 'text-link' : 'act') + '" ' + attrs + '>' + E(l) + '</button>').join('') + '</span>' : '<small class="muted">Nothing to do</small>';
}
function latestCell(p, v) {
  const e = vendorEvents(p, v.id)[0];
  return e ? '<span class="latest">' + kindIcon(e[1], 'sm') + '<span>' + E(e[2]) + '<span class="meta-line">' + meta(e[3], e[0]) + '</span></span></span>' : '<small class="muted">Nothing yet</small>';
}
function requestCell(p, v) {
  const s = reqStatus(p, v.id);
  if (!s.r) return '<small class="muted">No request</small>';
  const state = {Expired: ['Expired ' + day(s.date), ''], Deactivated: ['Deactivated ' + day(s.date), '']}[s.label];
  return '<span class="cell-line wrap"><span class="item-name">' + E(s.r.title) + '</span><button type="button" class="text-link" data-open-request="' + s.r.id + '">View request</button></span>' +
    '<small class="row-sub">Sent ' + day(s.rec.sent) + (state ? '' : s.rec.opened ? ' · opened ' + day(s.rec.opened) : ' · not opened') + '</small>' + (state ? tag(state[0], state[1]) : '');
}
function responseCell(p, v) {
  const resp = respOf(p, v.id), s = reqStatus(p, v.id);
  if (s.label === 'Vendor declined') return tag('Declined', 'risk') + '<small class="row-sub">' + dayY(s.date) + (s.note ? ' · “' + E(s.note) + '”' : '') + '</small>';
  if (!resp) return s.r && isOpen(s) ? tag('Awaiting') + '<small class="row-sub">Closes ' + day(expiry(s.r, s.rec)) + '</small>' : '<small class="muted">—</small>';
  const link = '<button type="button" class="text-link" data-open-resp="' + v.id + '">View response</button>';
  if (!resp.submitted) return '<span class="cell-line wrap">' + tag('In progress', 'info') + link + '</span><small class="row-sub">Started ' + day(resp.started) + (s.r ? ' · closes ' + day(expiry(s.r, s.rec)) : '') + '</small>';
  const of = resp.followups.filter(f => !f.a).length;
  return '<span class="cell-line wrap">' + tag('Received', 'good') + link + '</span><small class="row-sub">' + dayY(resp.submitted) + (of ? ' · ' + plural(of, 'follow-up') + ' awaiting reply' : '') + '</small>';
}
function assessCell(p, v) {
  const resp = respOf(p, v.id), a = assessSummary(p, resp);
  if (!a) return '<small class="muted">—</small>';
  const as = assessOf(p, resp), c = k => crits(p).filter(cr => as[cr.id]?.[0] === k).length;
  return stack([[c('Strong'), 'm'], [c('Viable'), 'v'], [c('Needs clarification'), 'p'], [c('Weak'), 'n'], [a.total - a.rated, 'u']], crits(p).map(cr => cr.text + ': ' + (as[cr.id]?.[0] || 'Not assessed')).join('\n')) +
    '<span class="score-line"><small>' + a.rated + ' of ' + a.total + ' rated' + (a.verdict ? ' · ' + E(a.verdict) : '') + '</small><button type="button" class="text-link" data-open-assessment="' + v.id + '">View assessment</button></span>';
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
  const p = P();
  const on = k => S.view === k || (k === 'vendors' && S.view === 'responses');
  const btn = (k, t) => '<button data-tab="' + t + '" data-nav="' + k + '" class="' + (on(k) ? 'active' : '') + '" aria-label="' + t + '" title="' + t + '">' + icon(I[k]) + '<span>' + t + '</span></button>';
  $('#rail').innerHTML = '<nav class="rail-nav" aria-label="Workspace tabs">' + btn('projects', 'Projects') + '<div class="rail-sep"></div>' + PAGES.map(([k, t]) => btn(k, t)).join('') + '</nav>' +
    btn('settings', 'Settings') + '<div class="sidebar-identity" title="' + E(D.user.email) + '"><span class="account-initials" aria-hidden="true">' + D.user.initials + '</span><small>' + E(D.user.email) + '</small></div>';
}

/* ---------- Projects ---------- */
function renderProjects() {
  const cols = 'grid-template-columns: minmax(260px, 2.4fr) 130px 110px minmax(150px, 1fr) minmax(140px, 1fr);';
  const rows = D.projects.map(p => { const recs = p.requests.reduce((n, r) => n + r.recipients.length, 0); return row(cols, ['<button type="button" class="item-link" data-open-project="' + p.id + '">' + E(p.name) + '</button><small class="row-sub">' + E(p.description) + '</small>', tag(p.status, projCls[p.status]), String(p.vendors.length || '—'), recs ? submitted(p).length + ' of ' + recs + ' received' : '—', meta(p.owner)], p.id === S.projectId ? 'current' : ''); });
  return '<div class="title"><div><h1>Projects</h1><small class="title-sub">One project for each vendor selection decision.</small></div><div class="title-actions"><button class="primary" data-new-project>＋ New project</button></div></div>' + list(cols, ['Project', 'Status', 'Vendors', 'Responses', 'Owner'], rows, 820);
}

/* ---------- Overview: assembled from records only ---------- */
function reqBar(p, r) {
  const n = k => r.recipients.filter(rec => reqStatus(p, rec.vendorId).label === k).length;
  return stack([[n('Response received'), 'm'], [n('In progress'), 'v'], [n('Opened'), 'o'], [n('Sent'), 'u'], [n('Vendor declined'), 'n'], [n('Expired') + n('Deactivated'), 'x']], '');
}
function renderOverview(p) {
  const subs = submitted(p), toAssess = subs.filter(r => needsAssessing(p, r)), oc = openVQ(p), of = openFollow(p);
  const statuses = p.vendors.map(v => [v, reqStatus(p, v.id)]), withReq = statuses.filter(([, s]) => s.r);
  const open = statuses.filter(([, s]) => isOpen(s)), nextExp = open.map(([, s]) => expiry(s.r, s.rec)).sort()[0];
  const assessed = subs.length - toAssess.length, nextMs = p.scope.milestones.find(m => m.date >= D.today);
  const kpi = (k, label, value, sub, pct) => '<div class="kpi" style="--k:' + KIND[k][0] + '"><div class="kpi-head">' + kindIcon(k) + '<small>' + label + '</small></div><strong>' + value + '</strong>' + (pct != null ? meter(pct, KIND[k][0]) : '') + '<small class="kpi-sub">' + sub + '</small></div>';
  const kpis = '<div class="kpis">' +
    kpi('response', 'Responses received', subs.length + '<span> of ' + withReq.length + '</span>', open.length ? plural(open.length, 'request') + ' open · first closes ' + day(nextExp) : 'No requests open', withReq.length ? subs.length / withReq.length * 100 : 0) +
    kpi('assessment', 'Responses assessed', assessed + '<span> of ' + subs.length + '</span>', toAssess.length ? toAssess.length + ' to assess' : subs.length ? 'All assessed' : 'Nothing to assess yet', subs.length ? assessed / subs.length * 100 : 0) +
    kpi('question', 'Vendor questions to answer', oc.length, of.length ? plural(of.length, 'follow-up') + ' awaiting a vendor reply' : 'No follow-ups awaiting a reply') +
    kpi('milestone', 'Next milestone', nextMs ? daysTo(nextMs.date) + '<span> days</span>' : '—', nextMs ? E(nextMs.text) + ' · ' + dayY(nextMs.date) : 'No upcoming milestones') + '</div>';
  const link = (label, attrs) => '<button type="button" class="text-link" ' + attrs + '>' + label + '</button>';
  const attention = [
    ...oc.map(([r, c]) => ['question', c.date, r.vendorId, 'Vendor question', c.q, link('Answer', 'data-open-resp="' + r.vendorId + '" data-focus="vendor-questions"')]),
    ...toAssess.map(r => { const u = unassessed(p, r).length; return ['assessment', r.submitted, r.vendorId, 'Response to assess', (u ? u + ' of ' + crits(p).length + ' criteria not rated' : 'All criteria rated') + (verdictOf(p, r)?.[0] ? '' : ' · no overall verdict'), link('Assess', 'data-open-assess="' + r.vendorId + '"')]; }),
    ...of.map(([r, f]) => ['followup', f.date, r.vendorId, 'Follow-up awaiting reply', f.q, link('View', 'data-open-resp="' + r.vendorId + '" data-focus="followups"')]),
    ...open.filter(([v]) => !respOf(p, v.id)?.submitted).map(([v, s]) => ['request', s.date, v.id, 'No response yet', s.r.title + ' · ' + s.label.toLowerCase() + ' · closes ' + day(expiry(s.r, s.rec)), link('Remind', 'data-message="remind|' + s.r.id + '|' + v.id + '"')]),
    ...statuses.filter(([v, s]) => !s.r && ['Shortlist', 'Finalist'].includes(v.segment) && !p.award).map(([v]) => ['request', '', v.id, 'No request sent', 'In the ' + v.segment.toLowerCase(), link('Send request', 'data-send-vendor="' + v.id + '"')]),
  ];
  const attRows = attention.map(([k, d, vid, w, t, b]) => '<div class="feed-row">' + kindIcon(k) + '<div><span class="feed-title">' + vendorName(p, vid) + ' <span class="muted">·</span> ' + E(w) + '</span><small class="row-sub">' + E(t) + '</small></div><div class="feed-end">' + (d ? '<small class="muted">' + day(d) + '</small>' : '') + b + '</div></div>').join('');
  const segs = SEGMENTS.map(sg => [sg, p.vendors.filter(v => v.segment === sg)]).filter(([, vs]) => vs.length);
  const segPanel = segs.length ? '<div class="pad" style="padding-top:0"><span class="seg-bar">' + segs.map(([sg, vs]) => '<i style="flex:' + vs.length + ';background:' + SEG_COLOR[sg] + '" title="' + sg + ': ' + vs.length + '"></i>').join('') + '</span>' +
    segs.map(([sg, vs]) => '<div class="seg-row">' + segDot(sg) + '<span class="seg-name">' + E(sg) + '</span><span class="seg-n">' + vs.length + '</span><span class="seg-vendors">' + vs.map(v => vendorName(p, v.id)).join(', ') + '</span></div>').join('') + '</div>' : '<p class="pad">No vendors yet.</p>';
  const reqPanel = p.requests.length ? p.requests.map(r => '<div class="req-row"><div class="req-row-head"><button class="item-link" data-open-request="' + r.id + '">' + E(r.title) + '</button><small class="muted">' + (r.recipients.length ? submitted(p, r.id).length + ' of ' + r.recipients.length + ' received' : 'Draft') + '</small></div>' + (r.recipients.length ? reqBar(p, r) : '') + statChips(p, r) + '</div>').join('') : '<p class="pad">No requests yet.</p>';
  const ms = p.scope.milestones, msPanel = ms.length ? '<ol class="ms-track">' + ms.map(m => { const st = m.date < D.today ? 'done' : m === nextMs ? 'next' : ''; return '<li class="' + st + '"><i></i><span>' + E(m.text) + '</span><small>' + dayY(m.date) + (st === 'next' ? ' · in ' + plural(daysTo(m.date), 'day') : '') + '</small></li>'; }).join('') + '</ol>' : '<p class="pad">No milestones yet. Add them in Scope.</p>';
  const ev = events(p).slice(0, 8).map(([d, k, t, , vn]) => '<div class="feed-row compact">' + kindIcon(k, 'sm') + '<div>' + (vn && vn !== 'A vendor' ? '<span class="item-name">' + E(vn) + '</span> <span class="muted">·</span> ' : '') + E(t) + '</div><div class="feed-end"><small class="muted">' + day(d) + '</small></div></div>').join('');
  return title(E(p.name), tag(p.status, projCls[p.status]) + (p.award ? '' : '<button class="primary" data-new-request>＋ New request</button>'), E(p.description), ' ') +
    (p.award ? awardPanel(p) : '') + kpis +
    '<div class="split"><div>' + panel('Needs your attention' + (attention.length ? ' <span class="count">' + attention.length + '</span>' : ''), attention.length ? '<div class="feed">' + attRows + '</div>' : '<p class="pad">Nothing needs your attention.</p>') +
    panel('Recent activity', ev ? '<div class="feed">' + ev + '</div>' : '<p class="pad">No activity yet.</p>') + '<p class="muted small-note">Everything on this page is calculated from what happens in the project: requests, responses, questions, ratings and notes.</p></div><div>' +
    panel('Vendors by segment', segPanel) + panel('Requests', '<div class="pad" style="padding-top:0">' + reqPanel + '</div>') + panel('Timeline', '<div class="pad" style="padding-top:0">' + msPanel + '</div>') + '</div></div>';
}

/* ---------- Scope ---------- */
function renderScope(p) {
  const b = p.scope;
  if (!b.summary) return title('Scope') + '<section class="panel empty-panel"><div><h2>Write the scope</h2><p>Describe the work, the timeline, the deliverables and what qualifies a vendor, and set the criteria you will assess responses against. Requests take their overview from here.</p></div><div class="example-actions"><button class="primary" data-edit-scope>Write scope</button></div>' + assistants('Draft in', 'scope') + '</section>';
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  const left = panel('Work', '<dl class="details">' + dl('Summary', E(b.summary)) + dl('Geography', E(b.geography)) + '</dl>') +
    panel('Timeline', b.milestones.length ? table(['Milestone', 'Date'], b.milestones.map(m => '<tr><td>' + E(m.text) + '</td><td>' + dayY(m.date) + '</td></tr>')) : '<p class="pad">No milestones yet.</p>') +
    panel('Deliverables', table(['Deliverable', ''], b.deliverables.map(d => '<tr><td class="note">' + E(d.text) + '</td><td>' + levelTag(d.level) + '</td></tr>'))) +
    panel('Vendor qualifications', '<p class="pad muted panel-lead">Checked before a request is sent, to decide the shortlist.</p>' + table(['Qualification', '', 'Vendors that meet it'], b.qualifications.map(q => '<tr><td class="note">' + E(q.text) + '</td><td>' + levelTag(q.level) + '</td><td>' + p.vendors.filter(v => fitOf(v, q) === 'Meets').length + ' of ' + p.vendors.length + '</td></tr>')));
  const notes = b.notes.map(n => '<div class="note-entry">' + meta(n.by, n.date) + '<p>' + E(n.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No notes yet.</p>';
  const right = '<section class="panel internal"><h2><span class="lock-chip">' + icon(I.lock) + '</span>Internal only<small>Never shown to vendors</small></h2><div class="pad" style="padding-top:0">' +
    '<h3 class="sub-h">Assumptions</h3><p class="body-text">' + E(b.assumptions || '—') + '</p>' +
    '<h3 class="sub-h">Assessment criteria</h3><ol class="criteria">' + b.criteria.map(c => '<li>' + E(c.text) + '</li>').join('') + '</ol>' +
    '<h3 class="sub-h">Internal notes</h3>' + notes + '<textarea class="note-input" rows="2" placeholder="Add a note" id="new-note"></textarea><div style="margin-top:8px"><button type="button" data-add-note>Add note</button></div></div></section>' +
    panel('Project', '<div class="pad" style="padding-top:0"><label class="field">Owner and contact for vendors' + ownerInput('data-owner', p.owner) + '</label><small class="muted">' + (teamPlan() ? 'Pick a team member or type any name.' : 'Invite team members with the Business plan in Settings › Billing, or type any name.') + '</small><dl class="details" style="padding:12px 0 0!important"><dt>Status</dt><dd>' + tag(p.status, projCls[p.status]) + '</dd><dt>Created</dt><dd>' + dayY(p.created) + (p.template ? ' from the ' + E(p.template) + ' template' : '') + '</dd></dl></div>');
  return title('Scope', '<button class="primary" data-edit-scope>Edit scope</button>') + '<div class="split"><div>' + left + '</div><div>' + right + '</div></div>';
}

/* ---------- Vendors: the one place to manage vendors and their responses ---------- */
function renderVendors(p) {
  const head = title('Vendors', '<button class="primary" data-add-vendor>＋ Add vendor</button>');
  if (!p.vendors.length) return head + '<section class="panel empty-panel"><div><h2>Build a longlist</h2><p>Add vendors yourself, or ask an assistant to find them with TrialAgents Intel. Each qualification it checks cites a source; gaps stay Unknown.</p></div><div class="example-actions"><button class="primary" data-add-vendor>Add vendor</button></div>' + assistants('Find vendors with', 'vendors') + '</section>';
  const f = S.vf, opt = (k, label, vals) => '<label style="--control-width: 150px;">' + label + '<select data-vf="' + k + '"><option value="">All</option>' + vals.map(v => '<option' + (f[k] === v ? ' selected' : '') + '>' + E(v) + '</option>').join('') + '</select></label>';
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 170px;">Search<input type="search" data-vf="q" placeholder="Search vendors" value="' + E(f.q) + '"></label>' + opt('segment', 'Segment', SEGMENTS) + opt('qual', 'Qualifications', ['All required met', 'Not all required met']) + opt('request', 'Request', ['No request', 'Sent', 'Opened', 'In progress', 'Response received', 'Vendor declined', 'Expired', 'Deactivated']) + opt('response', 'Response', ['Received', 'In progress', 'None']) + opt('assessment', 'Assessment', ['Complete', 'In progress', 'Not started']) + '<button type="button" data-vf-reset>Reset</button></div></div>';
  const match = v => {
    const s = reqStatus(p, v.id), resp = respOf(p, v.id), a = assessSummary(p, resp);
    return (!f.q || v.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.segment || v.segment === f.segment) && (!f.qual || (f.qual === 'All required met') === qualSummary(p, v).all) && (!f.request || s.label === f.request) &&
      (!f.response || f.response === (resp?.submitted ? 'Received' : resp ? 'In progress' : 'None')) && (!f.assessment || a?.state === f.assessment);
  };
  const cols = 'grid-template-columns: 48px 230px 150px 240px 230px 200px 240px 210px 270px;';
  const rows = p.vendors.filter(match).sort((a, b) => a.rank - b.rank).map(v => row(cols, ['<span class="combined-rank">' + v.rank + '</span>', vendorName(p, v.id) + '<small class="row-sub">' + E(v.hq) + '</small>' + (v.suggested ? '<small class="row-sub"><span class="tag ai">Suggested by ' + E(v.suggested.by) + '</span></small>' : ''),
    segSelect(v, 'data-segment'), latestCell(p, v), actionsCell(p, v), qualCell(p, v), requestCell(p, v), responseCell(p, v), assessCell(p, v)]));
  return head + filters + list(cols, ['Rank', 'Vendor', 'Segment', 'Latest update', 'Actions', 'Qualifications', 'Request', 'Response', 'Assessment'], rows, 1870, 'vendor-table') +
    '<p class="muted small-note">Scroll sideways for qualifications, request, response and assessment; rank and vendor stay in view. Latest update shows the newest event that may need an action.</p>';
}
function vendorDrawer(vid) {
  const p = P(), v = V(p, vid), s = reqStatus(p, vid);
  const fitRows = p.scope.qualifications.map(q => { const [val, src] = v.fit?.[q.id] || ['Unknown', '']; return '<div class="assess-row"><span>' + E(q.text) + ' ' + levelTag(q.level) + '<small class="row-sub">' + (src ? E(src) : 'No source yet') + '</small></span><select class="mark mark-' + val.split(' ')[0] + '" data-fit="' + vid + ':' + q.id + '" aria-label="Qualification">' + ['Meets', 'Partly meets', 'Does not meet', 'Unknown'].map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'; }).join('');
  const progress = '<div class="progress-grid"><span class="label">Latest update</span><span>' + latestCell(p, v) + '</span><span class="label">Actions</span><span>' + actionsCell(p, v) + '</span>' +
    '<span class="label">Request</span><span>' + requestCell(p, v) + (isOpen(s) ? '<small class="row-sub">Open until ' + dayY(expiry(s.r, s.rec)) + '</small>' : '') + '</span><span class="label">Response</span><span>' + responseCell(p, v) + '</span><span class="label">Assessment</span><span>' + assessCell(p, v) + '</span></div>';
  const comments = (v.comments || []).map(c => '<div class="note-entry">' + meta(c.by, c.date) + '<p>' + E(c.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No comments yet.</p>';
  const logKind = k => ({Scheduled: 'meeting', Meeting: 'meeting', Sent: 'request', Received: 'response'}[k] || k);
  const log = [...events(p, vid).map(([d, k, t]) => [d, k, t, '']), ...(v.log || []).map(l => [l.date, logKind(l.kind), l.text, l.by])].sort((a, b) => b[0].localeCompare(a[0]));
  const logRows = log.map(([d, k, t, by]) => '<div class="log-row' + (d > D.today ? ' future' : '') + '"><span class="log-date">' + dayY(d) + '</span><span class="latest">' + kindIcon(k, 'sm') + '<span>' + (d > D.today ? tag('Scheduled', 'info') + ' ' : '') + E(t) + (by ? ' ' + meta(by) : '') + '</span></span></div>').join('');
  drawer(E(v.name), (v.suggested ? '<div class="banner info"><span>' + E(v.suggested.by) + ' suggested this vendor from TrialAgents Intel on ' + day(v.suggested.date) + '. Check the cited qualifications.</span><span class="example-actions"><button type="button" class="primary" data-accept="' + vid + '">Keep</button><button type="button" data-dismiss="' + vid + '">Remove</button></span></div>' : '') +
    '<p class="muted" style="margin:0 0 14px">' + E(v.hq) + ' · ' + E(v.services) + '</p><label class="field">Segment' + segSelect(v, 'data-segment') + '</label>' +
    '<div class="risk-summary">' + progress + '</div>' +
    '<details open><summary>Qualifications</summary><p class="muted" style="font-size:13px;margin:0 0 6px">Checked before sending a request, to decide the shortlist.' + (v.qualDone ? ' All checked by ' + E(v.qualDone.by) + ' on ' + day(v.qualDone.date) + '.' : '') + '</p>' + fitRows + '</details>' +
    '<details open><summary>Contacts · ' + v.contacts.length + '</summary>' + v.contacts.map(c => '<div class="contact-line"><span>' + E(c.name) + '<small>' + E(c.title) + '</small></span><span>' + E(c.email) + '</span></div>').join('') + '<div class="inline-add"><button type="button" data-add-contact="' + vid + '">＋ Add contact</button></div></details>' +
    '<details open><summary>Comments</summary>' + comments + '<div class="inline-add"><input placeholder="Add a comment" id="new-comment"><button type="button" data-comment="' + vid + '">Add</button></div></details>' +
    '<details open><summary>Communication log</summary>' + (logRows || '<p class="muted">Nothing yet.</p>') + '<div class="inline-add log-add"><input type="date" id="log-date" value="' + D.today + '" aria-label="Date"><select id="log-kind" aria-label="Kind"><option>Scheduled</option><option>Meeting</option><option>Sent</option><option>Received</option></select><input id="log-text" placeholder="e.g. Bid defence meeting"><button type="button" data-log="' + vid + '">Add</button></div></details>', '');
}

/* ---------- Requests: a list of requests (vendors are managed on Vendors) ---------- */
function statChips(p, r) {
  if (!r.recipients.length) return tag('Draft, not sent');
  const n = k => r.recipients.filter(rec => reqStatus(p, rec.vendorId).label === k).length;
  const parts = [['Response received', 'received', 'good'], ['In progress', 'in progress', 'info'], ['Opened', 'opened', 'info'], ['Sent', 'not opened', ''], ['Vendor declined', 'declined', 'risk'], ['Expired', 'expired', ''], ['Deactivated', 'deactivated', '']].filter(([k]) => n(k));
  return '<span class="chips"><span class="chip-stat total">' + plural(r.recipients.length, 'vendor') + '</span>' + parts.map(([k, l, c]) => '<span class="chip-stat ' + c + '"><i></i>' + n(k) + ' ' + l + '</span>').join('') + '</span>';
}
function renderRequests(p) {
  if (S.building) return renderBuilder(p);
  if (S.reqId) return renderRequest(p, R(p, S.reqId));
  const head = title('Requests', '<button class="primary" data-new-request>＋ New request</button>') + (canSend() ? '' : '<div class="banner info"><span>You are on the Free plan. Draft and preview requests freely; sending them to vendors needs Premium or Business.</span><button type="button" data-settings-go="Billing">See plans</button></div>');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>Prepare your first request</h2><p>A request has an overview taken from the scope, optional instructions and sections of questions. Send it to a group of vendors; each vendor receives one request in a project.</p></div><div class="example-actions"><button class="primary" data-new-request>New request</button></div></section>';
  const cols = 'grid-template-columns: minmax(240px, 1.6fr) minmax(280px, 2fr) 110px 200px;';
  const rows = p.requests.map(r => row(cols, ['<button type="button" class="item-link" data-open-request="' + r.id + '">' + E(r.title) + '</button><small class="row-sub">' + plural(r.sections.length, 'section') + ' · ' + plural(allQs(r).length, 'question') + ' · open ' + r.weeks + ' weeks' + (r.from ? ' · copy of ' + E(r.from) : '') + '</small>', statChips(p, r), when(r.created), '<span class="inline-actions">' + (r.recipients.length ? '<button type="button" class="text-link" data-duplicate="' + r.id + '">Duplicate</button><button type="button" class="text-link" data-send="' + r.id + '">Send to more vendors</button>' : '<button type="button" class="text-link" data-build="' + r.id + '">Edit</button><button type="button" class="text-link" data-send="' + r.id + '">Send</button>') + '</span>']));
  return head + list(cols, ['Request', 'Vendors', 'Created', ''], rows, 860) + '<p class="muted small-note">Remind, resend or deactivate a request for one vendor, and open responses, from Vendors.</p>';
}
function overviewSection(p, r) {
  const b = p.scope, m = member(p.owner), dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  return '<dl class="details">' + dl('From', E(org()) + ' · ' + E(p.owner) + (m ? ' · <a href="#">' + E(m.email) + '</a>' : '')) + dl('Project', E(p.name) + '<br><span class="muted">' + E(p.description) + '</span>') + dl('Scope', E(b.summary)) + dl('Deliverables', b.deliverables.map(d => E(d.text) + ' ' + levelTag(d.level)).join('<br>') || '—') + dl('Geography', E(b.geography) || '—') +
    dl('Timeline', b.milestones.map(x => E(x.text) + ' · ' + dayY(x.date)).join('<br>') + (b.milestones.length ? '<br>' : '') + '<span class="muted">Responses are due ' + r.weeks + ' weeks after the request is sent.</span>') +
    dl('Vendor qualifications', b.qualifications.map(q => E(q.text) + ' ' + levelTag(q.level)).join('<br>') || '—') + dl('Files', fileChips(r.attachments) || '—') + '</dl>';
}
function typeLine(p, q) {
  switch (q.type) {
    case 'number': return 'Number from ' + (q.min ?? '') + ' to ' + (q.max ?? '') + (q.unit ? ' ' + q.unit : '');
    case 'scale': return 'Scale ' + q.min + '–' + q.max;
    case 'single_choice': return 'Choose one (' + (q.display === 'radio' ? 'list' : 'drop-down') + '): ' + q.options.join(' · ');
    case 'multi_choice': return 'Choose several: ' + q.options.join(' · ');
    case 'file': return q.multiple ? 'Upload one or more files' : 'Upload a file';
    case 'pricing': return q.per === 'total' ? 'One total and a breakdown' : 'A total and breakdown for ' + pricingLines(p, q).map(d => d.text).join(', ');
    default: return TYPE_NAMES[q.type];
  }
}
function renderRequest(p, r) {
  const tabs = [['overview', 'Overview'], ...(r.instructions ? [['instructions', 'Instructions']] : []), ...r.sections.map(s => [s.id, s.name, s.questions.length])];
  if (!tabs.some(t => t[0] === S.reqTab)) S.reqTab = 'overview';
  const idx = r.sections.findIndex(s => s.id === S.reqTab), offset = r.sections.slice(0, Math.max(idx, 0)).reduce((n, s) => n + s.questions.length, 0);
  const body = S.reqTab === 'overview' ? panel('', '<p class="pad muted" style="padding-bottom:0;font-size:14px">Filled in from the project scope and contact.</p>' + overviewSection(p, r)) : S.reqTab === 'instructions' ? panel('', '<p class="pad">' + E(r.instructions) + '</p>') : panel('', r.sections[idx].questions.map((q, i) => '<div class="qa"><div class="q"><span class="qn">' + (offset + i + 1) + '</span><span>' + E(q.text) + (q.required ? '' : ' <small class="muted">(optional)</small>') + '<small class="type-line">' + E(typeLine(p, q)) + '</small></span></div></div>').join(''));
  const sent = r.recipients.length;
  const actions = '<button data-preview-supplier>Preview as vendor</button>' + (sent ? '<button data-duplicate="' + r.id + '">Duplicate</button><button class="primary" data-send="' + r.id + '">Send to more vendors</button>' : '<button data-build="' + r.id + '">Edit</button><button class="primary" data-send="' + r.id + '">Send</button>');
  return title(E(r.title), actions, plural(r.sections.length, 'section') + ' · ' + plural(allQs(r).length, 'question') + ' · open ' + r.weeks + ' weeks after sending', '<button class="link crumb" data-back-requests>Requests</button>') + '<div class="sub-chips">' + statChips(p, r) + '</div>' + intel(tabStrip(tabs, S.reqTab, 'data-req-tab') + '<div style="margin-top:16px">' + body + '</div>') + (sent ? '<p class="muted small-note">A sent request is not changed. Ask vendors further questions with follow-ups on their response.</p>' : '');
}
function questionEditor(q, si, qi) {
  const k = si + ':' + qi;
  let cfg = '';
  if (q.type === 'number') cfg = '<label>From<input type="number" value="' + E(q.min ?? '') + '" data-qc="' + k + '" data-k="min"></label><label>To<input type="number" value="' + E(q.max ?? '') + '" data-qc="' + k + '" data-k="max"></label><label>Unit<input value="' + E(q.unit || '') + '" data-qc="' + k + '" data-k="unit" placeholder="e.g. beds"></label>';
  if (q.type === 'scale') cfg = '<label>From<input type="number" value="' + E(q.min ?? 1) + '" data-qc="' + k + '" data-k="min"></label><label>To<input type="number" value="' + E(q.max ?? 5) + '" data-qc="' + k + '" data-k="max"></label>';
  if (q.type === 'single_choice' || q.type === 'multi_choice') cfg = '<label class="wide">Options, one per line<textarea rows="3" data-qc="' + k + '" data-k="options">' + E((q.options || []).join('\n')) + '</textarea></label>' + (q.type === 'single_choice' ? '<label>Show as<select data-qc="' + k + '" data-k="display"><option value="dropdown"' + (q.display !== 'radio' ? ' selected' : '') + '>Drop-down</option><option value="radio"' + (q.display === 'radio' ? ' selected' : '') + '>List</option></select></label>' : '');
  if (q.type === 'file') cfg = '<label class="check"><input type="checkbox" data-qc="' + k + '" data-k="multiple"' + (q.multiple ? ' checked' : '') + '> Allow several files</label>';
  if (q.type === 'pricing') cfg = '<label>Vendors enter<select data-qc="' + k + '" data-k="per"><option value="deliverable"' + (q.per !== 'total' ? ' selected' : '') + '>A total for each deliverable</option><option value="total"' + (q.per === 'total' ? ' selected' : '') + '>One total</option></select></label>';
  return '<div class="q-edit"><div class="q-edit-main"><input value="' + E(q.text) + '" data-qc="' + k + '" data-k="text" aria-label="Question" placeholder="Question"><select data-qc="' + k + '" data-k="type" aria-label="Answer type">' + Object.entries(TYPE_NAMES).map(([t, n]) => '<option value="' + t + '"' + (q.type === t ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><label class="check"><input type="checkbox" data-qc="' + k + '" data-k="required"' + (q.required ? ' checked' : '') + '> Required</label><span class="move"><button type="button" data-qmove="' + k + ':-1" aria-label="Move up">↑</button><button type="button" data-qmove="' + k + ':1" aria-label="Move down">↓</button><button type="button" data-qdel="' + k + '" aria-label="Remove question">✕</button></span></div>' + (cfg ? '<div class="q-cfg">' + cfg + '</div>' : '') + '</div>';
}
function renderBuilder(p) {
  const [mode, rid] = S.building.split(':');
  if (!S.draft) {
    const src = rid ? R(p, rid) : null;
    S.draft = mode === 'edit' ? structuredClone(src) : {id: 'draft', title: src ? src.title + ' (copy)' : 'New request', weeks: src ? src.weeks : 4, instructions: src ? src.instructions : '', attachments: src ? [...src.attachments] : [], from: src?.title, recipients: [],
      sections: src ? structuredClone(src.sections) : [{id: 's1', name: 'Pricing', questions: [{id: 'n1', type: 'pricing', text: 'Price for each deliverable, with a cost breakdown.', per: 'deliverable', required: true}]}]};
  }
  const d = S.draft;
  return title(mode === 'edit' ? 'Edit draft request' : mode === 'dup' ? 'Duplicate request' : 'New request', '', mode === 'dup' ? 'A new request based on ' + E(d.from) + ', for vendors who do not have a request in this project yet.' : 'Nothing is sent until you choose vendors.', '<button class="link crumb" data-cancel-build>Requests</button>') +
    panel('Request', '<div class="pad" style="padding-top:0"><div class="grid"><label class="field">Name<input data-d="title" value="' + E(d.title) + '"></label><label class="field">Open for<select data-d="weeks">' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === d.weeks ? ' selected' : '') + '>' + w + ' weeks after sending</option>').join('') + '</select></label></div></div>') +
    panel('Overview <span class="tag">Filled in automatically</span>', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px;font-size:14px">Built from Scope: the project, contact (' + E(p.owner) + '), summary, ' + plural(p.scope.deliverables.length, 'deliverable') + ', ' + plural(p.scope.milestones.length, 'milestone') + ', geography and ' + plural(p.scope.qualifications.length, 'qualification') + '. <button type="button" class="text-link" data-nav="scope">Edit in Scope</button></p><h3 class="sub-h">Files for vendors</h3>' + fileChips(d.attachments) + '<label class="field">Add files<input type="file" multiple></label></div>') +
    (d.instructions || S.showInstructions ? panel('Instructions <span class="tag">Optional</span>', '<div class="pad" style="padding-top:0"><textarea class="note-input" rows="3" data-d="instructions" placeholder="How to respond, deadline for questions, format, confidentiality">' + E(d.instructions) + '</textarea><div style="margin-top:8px"><button type="button" class="text-link" data-remove-instructions>Remove instructions</button></div></div>') : '<div class="add-row"><button type="button" data-add-instructions>＋ Add instructions</button><small class="muted">Optional: how to respond, question deadline, format, confidentiality.</small></div>') +
    d.sections.map((s, si) => '<section class="panel section-edit"><div class="section-head"><span class="muted">Section ' + (si + 1) + '</span><input value="' + E(s.name) + '" data-sec="' + si + '" aria-label="Section name"><button type="button" class="text-link" data-sec-del="' + si + '">Remove section</button></div><div class="pad" style="padding-top:0">' + s.questions.map((q, qi) => questionEditor(q, si, qi)).join('') + '<button type="button" data-qadd="' + si + '">＋ Add question</button></div></section>').join('') +
    '<div class="add-row"><button type="button" data-sec-add>＋ Add section</button></div>' +
    '<div class="save" style="position:sticky;bottom:0"><button type="button" class="cancel" data-cancel-build>Cancel</button><button type="button" data-preview-supplier>Preview as vendor</button><button type="button" data-save-draft>Save as draft</button><button type="button" class="primary" data-send="draft">Choose vendors and send</button></div>';
}

/* ---------- Response page (opened from Vendors) ---------- */
function inputFor(p, q, val, ro) {
  const dis = ro ? ' disabled' : '', name = 'v-' + q.id;
  switch (q.type) {
    case 'short_text': return '<input value="' + E(val || '') + '"' + dis + '>';
    case 'long_text': return '<textarea rows="3"' + dis + '>' + E(val || '') + '</textarea>';
    case 'number': return '<span class="unit-input"><input type="number" min="' + q.min + '" max="' + q.max + '" value="' + E(val ?? '') + '"' + dis + '>' + (q.unit ? '<span>' + E(q.unit) + '</span>' : '') + '</span><small class="hint">Between ' + q.min + ' and ' + q.max + '</small>';
    case 'date': return '<input type="date" value="' + E(val || '') + '"' + dis + '>';
    case 'yes_no': return '<div class="choice-row">' + ['Yes', 'No'].map(o => '<label><input type="radio" name="' + name + '"' + (val === o ? ' checked' : '') + dis + '> ' + o + '</label>').join('') + '</div>';
    case 'scale': { const out = []; for (let i = q.min; i <= q.max; i++) out.push('<label><input type="radio" name="' + name + '"' + dis + '> ' + i + '</label>'); return '<div class="choice-row">' + out.join('') + '</div>'; }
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
  else if (q.type === 'number') out = '<p class="answer"><span class="num">' + E(val) + '</span> ' + E(q.unit || '') + '</p>';
  else if (q.type === 'date') out = '<p class="answer"><span class="num">' + dayY(val) + '</span></p>';
  else if (q.type === 'multi_choice') out = '<p class="answer">' + val.map(x => '<span class="tag">' + E(x) + '</span>').join(' ') + '</p>';
  else if (['yes_no', 'single_choice', 'scale'].includes(q.type)) out = '<p class="answer"><span class="num">' + E(val) + '</span></p>';
  else out = '<p class="answer">' + E(val) + '</p>';
  return out + fileChips(files);
}
const vendorComment = (text, by) => text ? '<div class="vcomment">' + i15(I.comment) + '<span><span class="label">Comment from ' + E(by) + '</span>' + E(text) + '</span></div>' : '';
function qaBlock(label, q, by, date, files, a, aBy, aDate, aFiles, composer) {
  return '<div class="qa"><div class="q"><span class="qn">' + label + '</span><span>' + E(q) + '<span class="meta-line">' + meta(by, date) + '</span>' + fileChips(files) + '</span></div><div class="a">' + (a ? '<p class="answer">' + E(a) + '</p><span class="meta-line">' + meta(aBy, aDate) + '</span>' + fileChips(aFiles) : composer || '<p class="notasked">Awaiting reply</p>') + '</div></div>';
}
function renderResponse(p, vid) {
  const v = V(p, vid), resp = respOf(p, vid), s = reqStatus(p, vid), r = R(p, resp.requestId);
  const ids = p.responses.map(x => x.vendorId), i = ids.indexOf(vid);
  const nav = '<button data-vendor="' + vid + '">Vendor details</button>' + (i > 0 ? '<button data-open-resp="' + ids[i - 1] + '">← Previous</button>' : '') + (i < ids.length - 1 ? '<button data-open-resp="' + ids[i + 1] + '">Next →</button>' : '');
  const crumb = '<button class="link crumb" data-nav="vendors">Vendors</button>';
  const reqLink = '<button type="button" class="text-link" data-open-request="' + r.id + '">' + E(r.title) + '</button>';
  const vqComposer = c => '<textarea class="note-input" rows="2" placeholder="Your answer" id="ans-' + c.id + '"></textarea><div class="composer-row"><input type="file" multiple aria-label="Attach files"><label class="toggle"><input type="checkbox" id="share-' + c.id + '" data-fanout="ans-btn-' + c.id + '" data-n="' + (clarifyTargets(p, vid).length + 1) + '"> Share with the ' + plural(clarifyTargets(p, vid).length, 'other vendor') + ' on this request, without ' + E(v.name) + '’s name</label>' + emailPreviewLink('vendorAnswer', ' data-email-vendor="' + vid + '"') + '<button type="button" class="primary" id="ans-btn-' + c.id + '" data-label="Send answer" data-answer="' + vid + '|' + c.id + '">Send answer</button></div>';
  const vq = '<div id="vendor-questions">' + panel('Vendor questions' + (resp.vendorQuestions.length ? ' · ' + resp.vendorQuestions.length : ''), resp.vendorQuestions.length ? resp.vendorQuestions.map((c, k) => qaBlock('V' + (k + 1), c.q, c.by, c.date, c.files, c.a, c.aBy, c.aDate, [], vqComposer(c))).join('') : '<p class="pad" style="padding-top:0">The vendor asked no questions.</p>') + '</div>';
  if (!resp.submitted) return title('Response from ' + E(v.name), nav, reqLink + ' · in progress', crumb) + '<div class="banner info"><span><strong>Not submitted yet.</strong> Opened ' + day(s.rec.opened) + ', started ' + day(resp.started) + ', open until ' + dayY(expiry(r, s.rec)) + '. Answers appear here once ' + E(v.name) + ' submits.</span></div>' + vq;
  let n = 0;
  const sections = r.sections.map(sec => panel(E(sec.name), sec.questions.map(q => '<div class="qa"><div class="q"><span class="qn">' + (++n) + '</span><span>' + E(q.text) + '</span></div><div class="a">' + answerView(p, q, resp.answers[q.id], resp.files?.[q.id]) + vendorComment(resp.comments?.[q.id], v.name) + '</div></div>').join(''))).join('');
  const others = submitted(p, r.id).filter(x => x !== resp);
  const fu = '<div id="followups">' + panel('Follow-ups' + (resp.followups.length ? ' · ' + resp.followups.length : ''), resp.followups.map((f, k) => qaBlock('F' + (k + 1), f.q, f.by, f.date, f.files, f.a, f.aBy, f.aDate, f.aFiles)).join('') +
    '<div class="pad"><label class="field">Send ' + E(v.name) + ' a follow-up<textarea id="new-followup" placeholder="A question, clarification or request for more information"></textarea></label><div class="composer-row"><input type="file" multiple aria-label="Attach files">' + (others.length ? '<label class="toggle"><input type="checkbox" id="followup-all" data-fanout="followup-btn" data-n="' + (others.length + 1) + '"> Also send to the ' + plural(others.length, 'other vendor') + ' who responded</label>' : '') + '' + emailPreviewLink('vendorFollowUp', ' data-email-vendor="' + vid + '"') + '<button type="button" class="primary" id="followup-btn" data-label="Send follow-up" data-followup="' + vid + '">Send follow-up</button></div></div>') + '</div>';
  const allFiles = [...allQs(r).flatMap(q => (resp.files?.[q.id] || []).map(f => [f, 'Answer'])), ...(resp.files?.extra || []).map(f => [f, 'Additional file']), ...resp.followups.flatMap((f, k) => (f.aFiles || []).map(x => [x, 'Follow-up F' + (k + 1)])), ...resp.vendorQuestions.flatMap((c, k) => (c.files || []).map(x => [x, 'Vendor question V' + (k + 1)]))];
  const files = panel('Files · ' + allFiles.length, allFiles.length ? table(['File', 'From', ''], allFiles.map(([f, src]) => '<tr><td><a href="#" class="file-chip plain" data-file="' + E(f.name) + '">' + i15(I.file) + '<span>' + E(f.name) + '</span></a></td><td>' + E(src) + '</td><td>' + E(f.size || '') + '</td></tr>')) + '<div class="subhead"><button type="button" data-file="all">' + i15(I.download) + ' Download all</button></div>' : '<p class="pad" style="padding-top:0">No files.</p>');
  return title('Response from ' + E(v.name), nav, reqLink + ' · received ' + dayY(resp.submitted) + ' from ' + E(resp.by), crumb) + '<div class="resp-layout"><div class="resp-main">' + sections + vq + fu + files + '</div><div class="resp-side" id="assessment">' + assessmentSide(p, resp) + '</div></div>';
}
function assessmentSide(p, resp) {
  const a = assessOf(p, resp), c = completion(p, resp), vd = verdictOf(p, resp) || ['', '', '', ''];
  const sel = (attr, val) => '<select class="mark ' + (val ? 'mark-' + val.split(' ')[0] : 'mark-none') + '" ' + attr + '><option value="">Not assessed</option>' + RATINGS.map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>';
  return panel('Assessment', '<div class="pad" style="padding-top:0">' +
    '<div class="verdict"><div class="crit-name">Overall verdict</div><p class="muted" style="margin:0 0 6px;font-size:13px">' + c.done + ' of ' + c.total + ' required questions answered' + (c.missing.length ? ' · missing: ' + c.missing.map(q => E(q.text)).join('; ') : '') + '</p>' + sel('data-verdict="' + resp.id + '" aria-label="Overall verdict"', vd[0]) + '<textarea class="note-input" rows="2" placeholder="Comment" data-verdict-note="' + resp.id + '">' + E(vd[1]) + '</textarea>' + (vd[2] ? meta(vd[2], vd[3]) : '') + '</div>' +
    (crits(p).length ? crits(p).map(cr => { const [rt, note, by, d] = a[cr.id] || ['', '', '', '']; return '<div class="crit"><div class="crit-name">' + E(cr.text) + '</div>' + sel('data-rate="' + resp.id + '|' + cr.id + '" aria-label="Rating for ' + E(cr.text) + '"', rt) + '<textarea class="note-input" rows="2" placeholder="Comment" data-rate-note="' + resp.id + '|' + cr.id + '">' + E(note) + '</textarea>' + (by ? meta(by, d) : '') + '</div>'; }).join('') : '<p class="muted">Add assessment criteria in Scope.</p>') +
    '<p style="margin:14px 0 0"><button type="button" class="text-link" data-handoff-kind="assess">' + i15(I.spark) + ' Ask an assistant to draft ratings</button></p></div>');
}

/* ---------- Assessment ---------- */
function renderAssessment(p) {
  const head = title('Assessment', p.award || !submitted(p).length ? '' : '<button class="primary" data-award>Record award</button>');
  if (!submitted(p).length) return head + '<section class="panel empty-panel"><div><h2>Nothing to assess yet</h2><p>Once vendors respond, rate their responses against the scope’s criteria from the response page. This page compares the ratings side by side.</p></div></section>';
  if (!R(p, S.atRequest)) S.atRequest = p.requests[0].id;
  const toggle = '<div class="view-toggle"><div class="segmented" role="group" aria-label="View"><button type="button" data-atab="Table" aria-pressed="' + (S.atab === 'Table') + '">Table</button><button type="button" data-atab="Custom views" aria-pressed="' + (S.atab === 'Custom views') + '">Custom views' + (p.views.length ? ' · ' + p.views.length : '') + '</button></div></div>';
  const f = S.af, opt = (k, label, vals, attr = 'data-af') => '<label style="--control-width: 160px;">' + label + '<select ' + attr + '="' + k + '">' + (k === 'request' ? '' : '<option value="">All</option>') + vals.map(([v, l]) => '<option value="' + E(v) + '"' + ((k === 'request' ? S.atRequest : f[k]) === v ? ' selected' : '') + '>' + E(l) + '</option>').join('') + '</select></label>';
  const pair = a => a.map(x => [x, x]);
  const filters = '<div class="filters adaptive-bar"><div class="filter-line">' + (p.requests.length > 1 ? opt('request', 'Request', p.requests.filter(r => r.recipients.length).map(r => [r.id, r.title])) : '') +
    opt('segment', 'Segment', pair(SEGMENTS.filter(sg => submitted(p).some(r => V(p, r.vendorId).segment === sg)))) + opt('show', 'Assessment', [['complete', 'Fully assessed'], ['open', 'Not fully assessed']]) + opt('verdict', 'Overall verdict', pair([...RATINGS, 'Not assessed'])) + '<button type="button" data-af-reset>Reset</button></div></div>';
  return head + (p.award ? awardPanel(p) : '') + toggle + (S.atab === 'Table' ? filters + assessmentTable(p) : renderViews(p));
}
function assessmentTable(p) {
  const r = R(p, S.atRequest), f = S.af;
  const subs = submitted(p, r.id).filter(s => (!f.segment || V(p, s.vendorId).segment === f.segment) && (!f.show || (f.show === 'complete') === !needsAssessing(p, s)) && (!f.verdict || (verdictOf(p, s)?.[0] || 'Not assessed') === f.verdict));
  if (!subs.length) return '<section class="panel"><p class="pad">' + (submitted(p, r.id).length ? 'No responses match these filters.' : 'No responses to this request yet.') + '</p></section>';
  const pq = allQs(r).find(q => q.type === 'pricing');
  const totals = subs.map(s => { const a = pq && s.answers[pq.id]; if (!a) return null; const lines = Object.entries(a); return {t: lines.reduce((x, [, [n]]) => x + (n || 0), 0), miss: lines.some(([id, [n]]) => n == null && p.scope.deliverables.find(d => d.id === id)?.level === 'Required')}; });
  const low = Math.min(...totals.filter(t => t && !t.miss).map(t => t.t));
  const hl = s => s.vendorId === S.atHighlight ? ' class="hl"' : '';
  const rows = ['<tr class="resp"><td>Completion</td>' + subs.map(s => { const c = completion(p, s); return '<td' + hl(s) + '>' + c.done + ' of ' + c.total + ' required answered' + (c.missing.length ? '<small class="row-sub">Missing: ' + c.missing.map(q => E(q.text)).join('; ') + '</small>' : '') + '</td>'; }).join('') + '</tr>'];
  if (pq) rows.push('<tr class="resp"><td>Price<small class="row-sub">From the pricing answers</small></td>' + subs.map((s, i) => { const t = totals[i]; return '<td' + hl(s) + '>' + (t ? '<span class="money' + (!t.miss && t.t === low ? ' lowest' : '') + '">' + money(t.t) + '</span>' + (!t.miss && t.t === low ? ' ' + tag('Lowest', 'good') : '') + (t.miss ? '<br>' + tag('Excludes a required deliverable', 'warn') : '') : '—') + '</td>'; }).join('') + '</tr>');
  for (const c of crits(p)) rows.push('<tr><td>' + E(c.text) + '</td>' + subs.map(s => { const [rt, note, by, d] = assessOf(p, s)[c.id] || []; return '<td' + hl(s) + '>' + ratingTag(rt) + (note ? '<p class="answer" style="margin:6px 0 0;font-size:13px">' + E(note) + '</p>' : '') + (by ? meta(by, d) : '') + '</td>'; }).join('') + '</tr>');
  rows.push('<tr class="resp verdict-row"><td>Overall verdict</td>' + subs.map(s => { const vd = verdictOf(p, s) || []; return '<td' + hl(s) + '>' + ratingTag(vd[0]) + (vd[1] ? '<p class="answer" style="margin:6px 0 0;font-size:13px">' + E(vd[1]) + '</p>' : '') + (vd[2] ? meta(vd[2], vd[3]) : '') + '</td>'; }).join('') + '</tr>');
  return '<section class="panel" style="margin-top:0"><div class="scroll"><table class="cmp" style="--cols:' + subs.length + '"><thead><tr><th>Criterion</th>' + subs.map(s => '<th class="vhead' + (s.vendorId === S.atHighlight ? ' hl' : '') + '">' + vendorName(p, s.vendorId) + '<small class="row-sub" style="text-transform:none;letter-spacing:0">Received ' + day(s.submitted) + '</small><button type="button" class="text-link" data-open-assess="' + s.vendorId + '">Edit assessment</button></th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div></section>';
}
function awardPanel(p) {
  const a = p.award, done = a.onboarding.filter(x => x[1]).length;
  return '<section class="panel award"><div class="pad"><div class="line"><h2>' + icon(I.award) + ' Awarded to ' + E(V(p, a.vendorId).name) + '</h2>' + tag('Selected', 'good') + '</div><dl class="grid3"><div><dt>Decided</dt><dd>' + dayY(a.date) + ' · ' + E(a.approver) + '</dd></div><div><dt>Response</dt><dd>Received ' + day(respById(p, a.responseId).submitted) + '</dd></div><div><dt>Notices</dt><dd>' + Object.entries(a.notices).map(([o, [k, d]]) => E(V(p, o).name) + ': ' + E(k) + (d ? ' sent ' + day(d) : ' not sent · <button type="button" class="text-link" data-send-notice="' + o + '">Send notice</button>')).join('<br>') + '</dd></div></dl><p style="margin-top:12px"><strong>Rationale.</strong> ' + E(a.rationale) + '</p></div><h2 style="border-top:1px solid #e1e6ec">Onboarding · ' + done + ' of ' + a.onboarding.length + ' done</h2><div class="pad checklist" style="padding-top:0">' + a.onboarding.map(([t, d, dt], i) => '<label><input type="checkbox" data-onboard="' + i + '"' + (d ? ' checked' : '') + '>' + E(t) + '<small>' + (dt ? day(dt) : '') + '</small></label>').join('') + '</div></section>';
}
function renderViews(p) {
  if (S.viewId) {
    const v = p.views.find(x => x.id === S.viewId);
    return '<div style="margin:0 0 12px"><button class="link crumb" data-view-back>All custom views</button><h2 style="font-size:20px;margin:0">' + E(v.title) + '</h2>' + meta(v.by, v.date, 'data as of ' + dayY(v.date)) + '</div>' + panel('', '<div class="view-frame">' + viewBody(p, v) + '</div>');
  }
  const cols = 'grid-template-columns: minmax(240px, 2fr) 110px minmax(160px, 1fr);';
  return list(cols, ['View', 'Type', 'Created'], p.views.map(v => row(cols, ['<button type="button" class="item-link" data-open-view="' + v.id + '">' + E(v.title) + '</button><small class="row-sub">' + E(v.summary) + '</small>', E(v.kind), meta(v.by, v.date)])), 600) +
    '<section class="panel" style="margin-top:16px"><div class="pad"><p style="margin:0 0 10px;font-size:14px">Ask an assistant for any view of this project, such as a CDA tracker, a bid-defence scorecard or a price chart, and save it here.</p>' + assistants('Create with', 'view') + '</div></section>';
}
function viewBody(p, v) {
  const subs = submitted(p, 'r1');
  if (v.id === 'v1') return p.scope.deliverables.map((d, i) => { const vals = subs.map(s => [V(p, s.vendorId).name, s.answers.k12?.[d.id]?.[0]]); const max = Math.max(...vals.map(x => x[1] || 0)); return '<h3 style="margin:16px 0 6px">' + E(d.text) + '</h3>' + vals.map(([n, x]) => '<div class="hbar"><span>' + E(n) + '</span><span class="track2"><i style="--c:' + ['#3354ac', '#8538a4', '#cd6835', '#14644e'][i % 4] + ';width:' + ((x || 0) / max * 100) + '%"></i></span><span style="text-align:right">' + money(x) + '</span></div>').join(''); }).join('');
  if (v.id === 'v2') return table(['Vendor', 'CDA sent', 'CDA signed', 'Status'], p.vendors.map((x, i) => '<tr><td>' + E(x.name) + '</td><td>' + day('2026-10-1' + (i % 9)) + '</td><td>' + (i < 6 ? day('2026-10-2' + i) : '—') + '</td><td>' + (i < 6 ? tag('Signed', 'good') : tag('Pending', 'warn')) + '</td></tr>'));
  return table(['Criterion', 'Weight', 'Northbridge', 'Aster', 'Kestrel'], [['Team presentation', '25%'], ['Answers to sponsor questions', '25%'], ['Recruitment plan', '20%'], ['Risk mitigation', '15%'], ['Cultural fit', '15%']].map(([c, w]) => '<tr><td>' + c + '</td><td>' + w + '</td><td>–</td><td>–</td><td>–</td></tr>'));
}

/* ---------- Settings: the same sections, markup and icons as TrialAgents Pipeline ---------- */
const SETTINGS = ['Personal', 'App', 'Team', 'Logs', 'Billing', 'Notifications', 'Support'];
const SETTINGS_ICONS = {"Personal": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><path d=\"M3 21h18\"></path><path d=\"M6 21V7l6-4 6 4v14\"></path><path d=\"M9 9h1\"></path><path d=\"M14 9h1\"></path><path d=\"M9 13h1\"></path><path d=\"M14 13h1\"></path><path d=\"M10 21v-4h4v4\"></path></svg>", "App": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><circle cx=\"12\" cy=\"12\" r=\"3\"></circle><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z\"></path></svg>", "Team": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><circle cx=\"9\" cy=\"8\" r=\"3\"></circle><path d=\"M3.5 20a5.5 5.5 0 0 1 11 0\"></path><path d=\"M16 5.5a3 3 0 0 1 0 5.8\"></path><path d=\"M18 20a5 5 0 0 0-3.2-4.7\"></path></svg>", "Logs": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><path d=\"M3 12h4l2-7 4 14 2-7h6\"></path></svg>", "Billing": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"></rect><path d=\"M3 10h18\"></path><path d=\"M7 15h3\"></path></svg>", "Notifications": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><path d=\"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9\"></path><path d=\"M10 21h4\"></path></svg>", "Support": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M9.5 9a2.7 2.7 0 0 1 5.2 1c0 2-2.7 2.2-2.7 4\"></path><path d=\"M12 18h.01\"></path></svg>"};
const field = (label, input) => '<label class="field">' + label + input + '</label>';
const opts = (arr, v) => arr.map(([k, l]) => '<option value="' + E(k) + '"' + (k === v ? ' selected' : '') + '>' + E(l) + '</option>').join('');
const PLAN_ORDER = ['Free', 'Premium', 'Business'];
function planCard(pl) {
  const cur = pl.name === D.plan, up = PLAN_ORDER.indexOf(pl.name) > PLAN_ORDER.indexOf(D.plan);
  return '<div class="plan-card' + (cur ? ' current' : '') + '"><span class="combined-premium-eyebrow">' + E(pl.name) + '</span><strong>' + E(pl.price) + ' <small>/ month</small></strong><p>' + E(pl.note) + '</p><ul>' + pl.features.map(x => '<li>' + E(x) + '</li>').join('') + '</ul>' +
    (cur ? '<span class="tag good">Current plan</span>' : '<button type="button"' + (up ? ' class="primary"' : '') + ' data-plan="' + pl.name + '">' + (up ? 'Upgrade to ' : 'Switch to ') + pl.name + '</button>') + '</div>';
}
// Audit history, built from the records: who did what, from the app or through an assistant.
function auditLog() {
  const out = [], add = (d, by, action, target, details) => d && out.push({d, member: A[by] ? D.user.name : by, source: A[by] ? by : 'App', action, target, details});
  for (const p of D.projects) {
    const vn = id => V(p, id)?.name || id;
    for (const r of p.requests) for (const rec of r.recipients) {
      add(rec.sent, D.user.name, rec.resent ? 'Resent request' : 'Sent request', r.title + ' · ' + vn(rec.vendorId), {project: p.name, request: r.title, vendor: vn(rec.vendorId), weeks: r.weeks});
      add(rec.reminded, D.user.name, 'Sent reminder', r.title + ' · ' + vn(rec.vendorId), {vendor: vn(rec.vendorId)});
      if (rec.deactivated) add(rec.deactivated[0], D.user.name, 'Deactivated request', r.title + ' · ' + vn(rec.vendorId), {vendor: vn(rec.vendorId)});
    }
    for (const sp of p.responses) {
      for (const c of sp.vendorQuestions) if (c.a) add(c.aDate, c.aBy, 'Answered vendor question', vn(sp.vendorId), {question: c.q, shared: !!c.shared});
      for (const f of sp.followups) add(f.date, f.by, 'Sent follow-up', vn(sp.vendorId), {followUp: f.q});
      for (const [cid, a] of Object.entries(p.assessments[sp.id] || {})) if (a[0]) add(a[3], a[2], 'Rated criterion', vn(sp.vendorId) + ' · ' + (p.scope.criteria.find(c => c.id === cid)?.text || cid), {rating: a[0], comment: a[1]});
      const vd = p.verdicts[sp.id]; if (vd?.[0]) add(vd[3], vd[2], 'Gave overall verdict', vn(sp.vendorId), {verdict: vd[0], comment: vd[1]});
    }
    for (const n of p.scope.notes) add(n.date, n.by, 'Added internal note', p.name, {note: n.text});
    for (const v of p.vendors) { if (v.suggested) add(v.suggested.date, v.suggested.by, 'Suggested vendor', v.name, {source: 'TrialAgents Intel'}); for (const c of v.comments || []) add(c.date, c.by, 'Commented on vendor', v.name, {comment: c.text}); }
    if (p.award) add(p.award.date, D.user.name, 'Recorded award', p.name + ' · ' + vn(p.award.vendorId), {approver: p.award.approver, rationale: p.award.rationale});
  }
  return out.sort((a, b) => b.d.localeCompare(a.d));
}
function renderSettings() {
  const tab = S.settingsTab;
  const menu = '<div class="pipeline-settings"><nav class="settings-tabs" aria-label="Settings sections">' + SETTINGS.map(n => '<button type="button" data-settings-section="' + n + '" aria-pressed="' + (tab === n) + '" class="' + (tab === n ? 'active' : '') + '">' + SETTINGS_ICONS[n] + n + '</button>').join('') + '</nav></div>';
  let body = '';
  if (tab === 'Personal' || tab === 'Support') body = '<div class="acct">' + (window.OUTSOURCE_ACCOUNT?.[tab] || '') + '</div>';
  if (tab === 'App') body = panel('Sender name', '<form class="pad gearform" data-save-sender>' + field('Organization name', '<input name="org" data-org-name value="' + E(D.sponsor || '') + '" placeholder="' + E(D.user.name) + '">') + '<p class="muted mail-from" data-from-line>Emails come from <strong>' + E(MAIL().senderName(D.sponsor, D.user.name)) + '</strong> &lt;' + MAIL().ADDRESS + '&gt;. Without an organization name, your name is used.</p><button class="primary">Save sender name</button></form>') + panel('Request defaults', '<form class="pad gearform" data-save-settings>' + field('Currency', '<select>' + opts(['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'AUD', 'JPY'].map(x => [x, x]), 'EUR') + '</select>') + field('Date format', '<select>' + opts([['short', '23 Nov'], ['dmy', 'DD/MM/YYYY'], ['mdy', 'MM/DD/YYYY'], ['iso', 'YYYY-MM-DD']], 'short') + '</select>') +
      field('Requests open for (weeks)', '<input type="number" min="1" value="4">') + field('Remind vendors before a request closes (days)', '<input type="number" min="0" value="2">') + '<button class="primary">Save settings</button></form>') +
    '<div class="assistant-settings-cards">' + ['ChatGPT', 'Claude'].map(n => panel(n, '<div class="pad"><p>Connect to use Outsource inside ' + n + '. With your permission, ' + n + ' can draft scopes, requests and follow-ups, find vendors with TrialAgents Intel, draft ratings for you to review and save custom views. You review anything sent to vendors.</p>' + assistantButton(n, 'Connect to') + '</div>')).join('') + '</div>';
  if (tab === 'Team') {
    const invite = teamPlan() ? '<form class="pad gearform" data-invite>' + field('Email', '<input type="email" required>') + field('Access', '<select><option>Editor</option><option>Read only</option></select>') + '<div class="composer-row">' + emailPreviewLink('teamInvite') + '<button class="primary">Send invitation</button></div></form>'
      : '<div class="pad"><p>Invite unlimited team members with Business, ' + D.plans[2].price + ' per month.</p><button class="primary team-upgrade" data-plan="Business">Upgrade · ' + D.plans[2].price + ' / month</button></div>';
    const roster = teamPlan() ? D.team : D.team.slice(0, 1);
    body = panel('Members', table(['Member', 'Access'], roster.map(m => '<tr><td>' + meta(m.name) + '<small class="row-sub">' + E(m.email) + '</small></td><td>' + (m.role === 'Owner' ? 'Owner' : '<select class="stage-select">' + opts([['Editor', 'Editor'], ['Read only', 'Read only'], ['remove', 'Remove member']], m.role) + '</select>') + '</td></tr>'))) +
      panel('Invite team members', invite) + panel('Pending invitations', teamPlan() && D.invitations.length ? table(['Recipient', 'Role', ''], D.invitations.map(i => '<tr><td>' + E(i.email) + '<small class="row-sub">Sent ' + day(i.sent) + '</small></td><td>' + E(i.role) + '</td><td><button type="button">Revoke</button></td></tr>')) : '<p class="pad">No pending invitations.</p>');
  }
  if (tab === 'Logs') {
    const q = S.logQ.toLowerCase(), rows = auditLog().filter(e => !q || [e.member, e.source, e.action, e.target].join(' ').toLowerCase().includes(q));
    body = '<form class="filters" data-filter-logs><label>Search activity<input name="query" value="' + E(S.logQ) + '" placeholder="Member, action or record"></label><button>Search</button></form>' +
      panel('Audit history', rows.length ? table(['Time', 'Member', 'Source', 'Action', 'Details'], rows.map(e => '<tr><td>' + dayY(e.d) + '</td><td>' + E(e.member) + '</td><td>' + E(e.source) + '</td><td>' + E(e.action) + '</td><td><details><summary>' + E(e.target) + '</summary><pre>' + E(JSON.stringify(e.details, null, 2)) + '</pre></details></td></tr>')) : '<p class="pad">No activity matches.</p>');
  }
  if (tab === 'Billing') {
    const cur = D.plans.find(x => x.name === D.plan);
    body = (D.plan === 'Free'
      ? '<section class="combined-premium-banner pipeline-team-offer" aria-label="Outsource plans"><div class="combined-premium-pitch"><span class="combined-premium-eyebrow">Outsource Premium and Business</span><h2>Send requests to vendors.</h2><p>Planning is free. Sending needs a paid plan.</p><ul><li>Send requests, reminders and follow-ups</li><li>Collect responses, vendor questions and files</li><li>Business adds unlimited team members</li></ul></div><div class="combined-premium-offers"><p class="combined-offers-heading">Monthly subscription</p>' +
        D.plans.slice(1).map(pl => '<button type="button" data-plan="' + pl.name + '"><span>' + pl.name + '</span><strong>' + pl.price + ' <small>/ month</small></strong><span class="combined-offer-action">Upgrade to ' + pl.name + '</span></button>').join('') + '<p>Projects, scope and draft requests stay free. Plans renew monthly and can be canceled in Billing.</p></div></section>'
      : '<section class="combined-billing-card"><div><strong>Outsource ' + cur.name + ' · Monthly subscription</strong><p>' + cur.price + ' per month · ' + (cur.name === 'Business' ? 'unlimited team members' : 'one user') + '</p><p>Renews ' + dayY(D.renews) + '</p></div><button type="button" data-done="Prototype: the billing portal would open">Manage billing</button></section>') +
      panel('Plans', '<p class="pad muted panel-lead">Sending requests, reminders and follow-ups needs Premium or Business. In this prototype, choosing a plan switches to it at once so you can see each version.</p><div class="plan-grid">' + D.plans.map(planCard).join('') + '</div>');
  }
  if (tab === 'Notifications') {
    const T = MAIL().T, row = (key, ctrl) => '<div class="mail-pref"><span><strong>' + E(T[key].label || T[key].subject(mailCtx(key)).replace(/:.*/, '')) + '</strong><small>' + E(T[key].when) + '</small></span><span class="mail-ctrl">' + emailPreviewLink(key, '', 'Preview') + ctrl + '</span></div>';
    const names = {vendorInvite: 'Request invitation', vendorReminder: 'Reminder', vendorResend: 'Request reopened', vendorDeactivated: 'Request closed', vendorAnswer: 'Answer to a question', vendorClarification: 'Clarification for all vendors', vendorFollowUp: 'Follow-up', vendorReceipt: 'Response receipt', vendorAward: 'Award notice', vendorNonSelection: 'Outcome notice', teamInvite: 'Team invitation'};
    const fixed = key => row(key, '<small class="mail-always">Always sent</small>').replace(/<strong>[^<]*<\/strong>/, '<strong>' + names[key] + '</strong>');
    body = '<section class="panel"><p class="pad mail-sender">' + icon(I.mail || I.requests) + '<span>Every email comes from <strong>' + E(MAIL().senderName(D.sponsor, D.user.name)) + '</strong> &lt;' + MAIL().ADDRESS + '&gt;. Emails to vendors reply to the person who sent them. <button type="button" class="text-link" data-settings-section="App">Change the sender name</button></span></p></section>' +
      panel('Email me when', '<form class="pad gearform" data-save-prefs>' + PREFS.map(([k, key]) => row(key, '<input type="checkbox" role="switch" data-pref="' + k + '"' + (D.prefs[k] ? ' checked' : '') + ' aria-label="' + E(T[key].label) + '">')).join('') + '<button type="submit" class="primary">Save preferences</button></form>') +
      panel('Emails to vendors', '<p class="pad muted panel-lead">Sent when you or a vendor act, never on their own. You see the message before anything is sent.</p><div class="pad gearform mail-list">' + VENDOR_MAILS.map(fixed).join('') + '</div>') +
      panel('Emails to your team', '<div class="pad gearform mail-list">' + fixed('teamInvite') + '</div>');
  }
  return '<div class="title"><h1>Settings</h1></div><div class="settings-page">' + menu + '<div class="settings-sections">' + body + '</div></div>';
}

/* ---------- Vendor page (Lumen Clinical, response in progress) ---------- */
function renderSupplier() {
  const p = SUP, r = R(p, 'r1'), rec = r.recipients.find(x => x.vendorId === 'o5'), resp = respOf(p, 'o5'), close = expiry(r, rec);
  const bar = '<div class="preview-bar">' + i15(I.eye) + '<span>Vendor preview: what Lumen Clinical sees' + (S.sup.step === 'signin' ? ' the first time it opens the link' : '') + '.</span>' + (S.sup.step === 'signin' ? '' : '<button type="button" class="text-link" data-sup-first>Show first sign-in</button>') + '<button type="button" class="primary" data-return-app>' + i15(I.back) + ' Return to app</button></div>';
  if (S.sup.step === 'signin') return bar + '<div class="supplier-content"><section class="panel signin"><div class="pad"><h2 style="font-size:20px">Respond to ' + E(r.title) + '</h2><p>' + org() + ' invited Lumen Clinical to respond by ' + dayY(close) + '. Create a TrialAgents Outsource account to open the request. Returning users sign in with the same link.</p></div><form class="pad" style="padding-top:0" data-sup-signin><label class="field">Work email<input type="email" value="lucia.ferrer@lumen.example" readonly></label><label class="field">Password<input type="password" value="example-password"></label><div class="grid"><label class="field">Full name<input value="Lucía Ferrer"></label><label class="field">Title<input value="BD Manager"></label></div><label class="field">Organization<input value="Lumen Clinical"></label><div class="save" style="position:static;box-shadow:none"><button type="button" class="text-link" data-sup-existing>I already have an account</button><button type="submit" class="primary">Create account and open request</button></div></form></section></div>';
  const done = S.sup.submitted, declined = S.sup.declined;
  const tabs = [['overview', 'Overview'], ...(r.instructions ? [['instructions', 'Instructions']] : []), ...r.sections.map(s => [s.id, s.name]), ['questions', 'Questions', resp.vendorQuestions.length || '']];
  let body = '';
  if (declined) body = '<div class="banner warn"><span>You declined this request on ' + dayY(D.today) + '. ' + org() + ' has been told.</span></div>';
  else if (S.sup.tab === 'overview') body = panel('', overviewSection(p, r)) + (done ? '' : panel('Not able to respond?', '<div class="pad" style="padding-top:0"><label class="field">Reason, shared with ' + org() + '<textarea id="decline-reason"></textarea></label><button type="button" data-sup-decline>Decline this request</button></div>'));
  else if (S.sup.tab === 'instructions') body = panel('', '<p class="pad">' + E(r.instructions) + '</p>');
  else if (S.sup.tab === 'questions') body = (done ? '' : panel('Ask ' + org() + ' a question', '<div class="pad" style="padding-top:0"><label class="field">Your question<textarea placeholder="Ask about the scope, a question or the format"></textarea></label><div class="composer-row"><input type="file" multiple aria-label="Attach files"><button class="primary" data-done="Prototype: your question would be sent to ' + org() + (D.prefs.question ? '; ' + D.user.name + ' is emailed' : '') + '">Send question</button></div><p class="muted" style="font-size:13px">You can ask questions until you submit. After that, ' + org() + ' may send you follow-ups.</p></div>')) +
    panel('Your questions', resp.vendorQuestions.map((c, k) => qaBlock('V' + (k + 1), c.q, c.by, c.date, c.files, c.a, org(), c.aDate, [])).join('') || '<p class="pad">None yet.</p>') + (done ? panel('Follow-ups from ' + org(), '<p class="pad" style="padding-top:0">None yet.</p>') : '');
  else {
    const idx = r.sections.findIndex(s => s.id === S.sup.tab), sec = r.sections[idx], offset = r.sections.slice(0, idx).reduce((n, x) => n + x.questions.length, 0), dis = done ? ' disabled' : '';
    body = panel('', sec.questions.map((q, i) => { const cm = resp.comments?.[q.id] || '';
      return '<div class="qa vq"><div class="vq-head"><span class="qn">' + (offset + i + 1) + '</span><span class="vq-text">' + E(q.text) + (q.required ? '' : ' <small class="muted">(optional)</small>') + (q.help ? '<small class="type-line">' + E(q.help) + '</small>' : '') + '</span><span class="vq-tools">' +
        (q.type !== 'file' ? '<label class="icon-btn" title="Attach files"><input type="file" multiple hidden data-q-attach="' + q.id + '"' + dis + '>' + icon(I.clip) + '<span class="sr">Attach files</span></label>' : '') +
        '<button type="button" class="icon-btn' + (cm ? ' on' : '') + '" title="Add a comment" aria-expanded="' + !!cm + '" data-q-comment="' + q.id + '"' + dis + '>' + icon(I.comment) + '<span class="sr">Add a comment</span></button></span></div>' +
        '<div class="vq-input">' + inputFor(p, q, resp.draft?.[q.id], done) + '<div class="q-files" id="qf-' + q.id + '"></div><label class="q-comment" id="qc-' + q.id + '"' + (cm ? '' : ' hidden') + '><span class="label">Comment</span><textarea rows="2" placeholder="Add context for ' + E(org()) + ', for example an assumption behind your answer"' + dis + '>' + E(cm) + '</textarea></label></div></div>'; }).join(''));
  }
  const dock = declined ? '' : '<div class="workspace-access-dock"><div class="workspace-access workspace-access-docked"><p>' + (done ? 'Submitted ' + dayY(D.today) : 'Draft saved · open until ' + dayY(close)) + '</p><button type="button" data-sup-submit' + (done ? ' disabled' : '') + '>' + (done ? 'Submitted' : 'Submit response') + '</button></div></div>';
  return bar + intel('<div class="supplier-content"><h2 class="combined-table-title">' + E(r.title) + '</h2><p class="supplier-meta">From ' + org() + ' · ' + E(p.name) + ' · Responding as Lumen Clinical</p>' + tabStrip(tabs, S.sup.tab, 'data-sup-tab') + '<div style="margin-top:16px">' + (done && !declined ? '<div class="banner good"><span><strong>Submitted ' + dayY(D.today) + '.</strong> ' + org() + ' can now see your answers and may send follow-ups.</span></div>' : '') + body + '</div>' + dock + '</div>');
}

/* ---------- Emails (templates in emails.js; the prototype previews them, it sends nothing) ---------- */
const MAIL = () => window.OUTSOURCE_EMAILS;
const PREFS = [['response', 'teamResponse'], ['question', 'teamQuestion'], ['followup', 'teamFollowUpReply'], ['declined', 'teamDeclined'], ['closing', 'teamClosing'], ['weekly', 'teamWeekly'], ['owner', 'teamOwner']];
const VENDOR_MAILS = ['vendorInvite', 'vendorReminder', 'vendorResend', 'vendorDeactivated', 'vendorAnswer', 'vendorClarification', 'vendorFollowUp', 'vendorReceipt', 'vendorAward', 'vendorNonSelection'];
const emailPreviewLink = (key, extra = '', label = 'Preview email') => '<button type="button" class="text-link mail-link" data-email-preview="' + key + '"' + extra + '>' + icon(I.mail || I.requests) + ' ' + label + '</button>';
// Context for a template: the open project, a vendor and request where known, and the text being edited.
function mailCtx(key, vid, rid) {
  const p = P(), x = vid && recipientOf(p, vid), r = (rid && R(p, rid)) || x?.r || p.requests[0] || {title: 'Proposal request', weeks: 4, sections: []};
  const v = vid ? V(p, vid) : p.vendors.find(o => o.contacts?.length) || {name: 'Lumen Clinical', contacts: [{name: 'Lucía Ferrer'}]};
  const resp = vid && respOf(p, vid), rec = x?.rec, vq = resp?.vendorQuestions?.[0], fu = resp?.followups?.find(f => f.a) || resp?.followups?.[0];
  const close = rec?.sent ? expiry(r, rec) : addDays(D.today, (r.weeks || 4) * 7), subs = p.requests.flatMap(q => q.recipients).length;
  const msgBox = $('#drawer[open] #msg-body') || $('#drawer[open] #send-msg');
  return {org: (D.sponsor || '').trim(), user: D.user.name, userEmail: D.user.email, vendor: v.name, contact: (v.contacts?.[0]?.name || '').split(' ')[0], project: p.name, request: r.title,
    openUntil: dayY(close), link: 'https://outsource.trialagents.com/r/' + (r.id || 'r1'), message: msgBox ? msgBox.value : '', started: !!resp, automatic: !msgBox && key === 'vendorReminder',
    question: (key === 'vendorFollowUp' || key === 'teamFollowUpReply') ? (($('#new-followup')?.value || '').trim() || fu?.q || 'Please confirm the bed capacity for a repeated cohort.') : (vq?.q || 'Can the bioanalysis report be delivered in two parts?'),
    answer: key === 'teamFollowUpReply' ? (fu?.a || 'Yes, two further beds are available as overflow.') : (vq && $('#ans-' + vq.id)?.value.trim()) || vq?.a || 'Yes. Please describe both parts in your timeline.',
    asked: vq?.by || v.contacts?.[0]?.name || '', reason: rec?.declined?.[1] || 'Our unit is fully booked until Q3 2027.', date: dayY(resp?.submitted || D.today), by: resp?.by || v.contacts?.[0]?.name || '',
    answers: r.sections ? allQs(r).length + ' of ' + allQs(r).length : '', files: resp ? plural((resp.files || []).length, 'file') : '', progress: submitted(p).length + ' of ' + plural(subs, 'vendor'),
    role: $('[data-invite] select')?.value || 'Editor', expires: dayY(addDays(D.today, 14)), items: [[p.name, [['Responses to assess', String(submitted(p).filter(q => needsAssessing(p, q)).length)], ['Open vendor questions', String(openVQ(p).length)], ['Requests closing this week', String(p.requests.flatMap(q => q.recipients.map(rc => [q, rc])).filter(([q, rc]) => isOpen(reqStatus(p, rc.vendorId)) && daysTo(expiry(q, rc)) <= 7).length)]]]]};
}
function emailPreview(key, vid, rid, toVid) {
  const c = mailCtx(key, vid, rid);
  if (toVid) { const tv = V(P(), toVid); Object.assign(c, {vendor: tv.name, contact: (tv.contacts[0]?.name || '').split(' ')[0]}); }
  const m = MAIL().render(key, c, $('link[rel=icon]')?.href || ''), t = MAIL().T[key];
  let dlg = $('#mailpreview');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'mailpreview'; dlg.className = 'mail-preview'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-mail-close]')) dlg.close(); }); }
  const to = t.audience === 'vendor' ? (V(P(), toVid || vid)?.contacts?.[0] || {name: 'Lucía Ferrer', email: 'lucia.ferrer@lumen.example'}) : key === 'teamInvite' ? {name: '', email: $('[data-invite] input[type=email]')?.value || 'sam@example.com'} : D.user;
  dlg.innerHTML = '<div class="mail-head"><div class="line"><h2>' + E(m.subject) + '</h2><button type="button" data-mail-close aria-label="Close">✕</button></div><dl class="mail-meta"><dt>From</dt><dd>' + E(m.from.replace(/"/g, '')) + '</dd>' + (m.replyTo ? '<dt>Reply to</dt><dd>' + E(m.replyTo) + '</dd>' : '') + '<dt>To</dt><dd>' + E((to.name ? to.name + ' <' : '') + to.email + (to.name ? '>' : '')) + '</dd><dt>Sent</dt><dd>' + E(t.when) + '</dd></dl></div><iframe title="Email preview" sandbox=""></iframe>';
  dlg.querySelector('iframe').srcdoc = m.html;
  if (!dlg.open) dlg.showModal();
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
  const sign = '\n\nKind regards,\n' + D.user.name + '\n' + org();
  const t = {
    remind: ['Send reminder', 'Reminder: ' + r.title, 'Dear ' + first + ',\n\nThis is a reminder that our ' + r.title + ' is open until ' + dayY(expiry(r, rec)) + '. You can answer and ask us questions through the link in your invitation.' + sign, 'Send reminder'],
    deactivate: ['Deactivate request', r.title + ' closed', 'Dear ' + first + ',\n\nWe have closed our ' + r.title + ' for ' + v.name + '. Thank you for your time and interest.' + sign, 'Deactivate and send'],
    resend: ['Resend request', r.title + ' from ' + org(), 'Dear ' + first + ',\n\nWe are sending our ' + r.title + ' to ' + v.name + ' again. It is open for ' + r.weeks + ' weeks, until ' + dayY(addDays(D.today, r.weeks * 7)) + '. You can answer and ask us questions through the link below.' + sign, 'Resend'],
  }[kind];
  drawer(t[0] + ' · ' + E(v.name), (kind === 'deactivate' ? '<p style="font-size:14px">' + E(v.name) + ' will no longer be able to open the request. You can resend it later.</p>' : kind === 'resend' ? '<p style="font-size:14px">The same request opens again for ' + r.weeks + ' weeks.</p>' : '') +
    '<h3 class="sub-h">To</h3>' + v.contacts.map(c => '<label class="send-contact" style="margin-left:0"><input type="checkbox"' + (rec.to.includes(c.id) ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') +
    '<label class="field">Message<textarea rows="9" id="msg-body">' + E(t[2]) + '</textarea></label>' + emailPreviewLink({remind: 'vendorReminder', deactivate: 'vendorDeactivated', resend: 'vendorResend'}[kind], ' data-email-vendor="' + vid + '" data-email-request="' + rid + '"') + '<p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p>', '<button type="button" class="primary" data-send-message="' + kind + '|' + rid + '|' + vid + '">' + t[3] + '</button>');
}
// Selected / Not selected from Vendors or the vendor panel. The email is off until the user ticks it.
function outcomeDrawer(vid, seg, noticeOnly) {
  const p = P(), v = V(p, vid), x = recipientOf(p, vid), first = contact(p, x.rec.to[0]).name.split(' ')[0], sel = seg === 'Selected';
  const sign = '\n\nKind regards,\n' + D.user.name + '\n' + org();
  const text = sel ? 'Dear ' + first + ',\n\nWe are pleased to tell you that ' + org() + ' has selected ' + v.name + ' for ' + p.name + '. We will contact you shortly about the contract and kick-off.' + sign
    : 'Dear ' + first + ',\n\nThank you for responding to our ' + x.r.title + '. After careful review, we have decided not to continue with ' + v.name + ' for ' + p.name + '. We appreciate the time your team put into the response.' + sign;
  const label = noticeOnly ? 'Send ' + (sel ? 'award' : 'non-selection') + ' notice' : 'Mark as ' + seg;
  drawer(E(label) + ' · ' + E(v.name), (noticeOnly ? '<input type="checkbox" data-outcome-email checked hidden>' : '<p style="font-size:14px">' + E(v.name) + ' moves to ' + segDot(seg) + ' ' + E(seg) + '. ' + (sel ? 'This does not record an award; use <em>Record award</em> on Assessment for the decision and its approver.' : 'Its response stays available to you.') + '</p>' +
    '<label class="toggle outcome-opt"><input type="checkbox" data-outcome-email> Email ' + E(v.name) + ' that it has ' + (sel ? 'been selected' : 'not been selected') + '</label>') +
    '<div data-outcome-part' + (noticeOnly ? '' : ' hidden') + '><h3 class="sub-h">To</h3>' + v.contacts.map(c => '<label class="send-contact" style="margin-left:0"><input type="checkbox"' + (x.rec.to.includes(c.id) ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') +
    '<label class="field">Message<textarea rows="10" id="msg-body">' + E(text) + '</textarea></label>' + emailPreviewLink(sel ? 'vendorAward' : 'vendorNonSelection', ' data-email-vendor="' + vid + '"') + '<p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p></div>',
    '<button type="button" class="primary" data-confirm-outcome="' + vid + '|' + seg + (noticeOnly ? '|notice' : '') + '" data-label="' + label + '">' + label + '</button>');
}
// Confirmation before one message goes to several vendors: who receives what, and a preview of each email.
function fanoutDrawer(kind, vid, cid, text) {
  const p = P(), v = V(p, vid), people = id => V(p, id).contacts.filter(c => recipientOf(p, id).rec.to.includes(c.id));
  const line = (id, what) => '<div class="fan-row"><span><span class="item-name">' + E(V(p, id).name) + '</span>' + people(id).map(c => '<span class="fan-c">' + E(c.name) + ' <small>' + E(c.email) + '</small></span>').join('') + '</span><span class="fan-what">' + what + '</span></div>';
  let rows, n, heading, preview, btn;
  if (kind === 'followup') {
    const own = respOf(p, vid), targets = submitted(p, own.requestId); n = targets.length;
    heading = 'Send this follow-up to ' + plural(n, 'vendor'); rows = targets.map(s => line(s.vendorId, 'Follow-up')).join('');
    preview = emailPreviewLink('vendorFollowUp', ' data-email-vendor="' + vid + '"'); btn = '<button type="button" class="primary" data-followup="' + vid + '" data-confirmed>Send to ' + plural(n, 'vendor') + '</button>';
  } else {
    const others = clarifyTargets(p, vid); n = others.length + 1;
    heading = 'Send this answer to ' + plural(n, 'vendor'); rows = line(vid, 'Answer to their question') + others.map(rc => line(rc.vendorId, 'Clarification · asker not named')).join('');
    preview = emailPreviewLink('vendorAnswer', ' data-email-vendor="' + vid + '"', 'Preview the answer') + ' ' + emailPreviewLink('vendorClarification', ' data-email-vendor="' + vid + '"' + (others[0] ? ' data-email-to="' + others[0].vendorId + '"' : ''), 'Preview the clarification');
    btn = '<button type="button" class="primary" data-answer="' + vid + '|' + cid + '" data-confirmed>Send to ' + plural(n, 'vendor') + '</button>';
  }
  drawer(E(heading), '<p style="font-size:14px">Each vendor gets its own email. Vendors do not see who else received it.</p><blockquote class="fan-text">' + E(text).replace(/\n/g, '<br>') + '</blockquote><h3 class="sub-h">Recipients · ' + plural(n, 'vendor') + '</h3><div class="fan-list">' + rows + '</div><div class="fan-preview">' + preview + '</div><p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p>', btn);
}
function planGate(what) {
  drawer('Sending needs a paid plan', '<p style="font-size:14px">' + what + ' Projects, scope, vendor lists and draft requests stay free; you can also preview any request as a vendor.</p><div class="plan-grid compact">' + D.plans.slice(1).map(planCard).join('') + '</div>', '<button type="button" data-settings-go="Billing">See plans in Billing</button>');
}
function handoff(name, kind) {
  const p = P();
  const prompts = {
    vendors: 'Using TrialAgents Intel, suggest vendors for “' + p.name + '”. Check each against the scope’s qualifications, cite the source for every check and mark gaps Unknown. Add them to Vendors on the longlist for my review.',
    scope: 'Review the scope for “' + p.name + '” and draft missing milestones, deliverables, qualifications and assessment criteria. Save it as a draft for my review.',
    assess: 'Draft ratings for the responses in “' + p.name + '” against the scope’s criteria, each with a one-line comment. Leave ratings I have already made unchanged; I will review yours.',
    view: 'Create a custom view for “' + p.name + '” and save it to the project.',
    request: 'Draft a request for “' + p.name + '” using the request schema: sections of typed questions (text, number with range, date, choose one or several, yes/no, file, pricing). Save it as a draft for my review; do not send it.',
  };
  drawer('Continue in ' + (name || 'an assistant'), '<p style="font-size:14px">' + (name || 'The assistant') + ' opens with this request. What it drafts or rates comes back here under its name for your review. Nothing is sent to vendors without your confirmation.</p><label class="field">Prepared request<textarea rows="6">' + E(prompts[kind] || 'Open TrialAgents Outsource for “' + p.name + '”.') + '</textarea></label>' + (name ? '' : assistants('Open in', kind)), '<button type="button" data-copy>Copy</button>' + (name ? '<button type="button" class="primary" data-done="Prototype: ' + E(name) + ' would open here">Open ' + E(name) + '</button>' : ''));
}
// From a request: choose vendors. From a vendor (only): choose which request to send it.
function sendDrawer(rid, pre, only) {
  const p = P(), preset = new Set(pre || []);
  if (only) rid = rid || (p.requests.find(x => x.recipients.length) || p.requests[0]).id;
  const r = rid === 'draft' ? S.draft : R(p, rid);
  const free = p.vendors.filter(v => !recipientOf(p, v.id) && (!only || v.id === only)).sort((a, b) => a.rank - b.rank), taken = only ? [] : p.vendors.filter(v => recipientOf(p, v.id));
  const pick = only ? '<fieldset class="req-pick"><legend>Request to send</legend>' + p.requests.map(x => '<label class="req-choice"><input type="radio" name="send-req" data-send-pick="' + x.id + '"' + (x.id === rid ? ' checked' : '') + '><span><span class="item-name">' + E(x.title) + '</span><small class="row-sub">' + plural(allQs(x).length, 'question') + ' · ' + (x.recipients.length ? 'sent to ' + plural(x.recipients.length, 'vendor') : 'not sent yet') + '</small></span></label>').join('') + '</fieldset>' : '';
  const vrow = v => '<div class="send-vendor"><label class="toggle send-name"><input type="checkbox" data-send-v="' + v.id + '"' + (preset.has(v.id) ? ' checked' : '') + '> <span class="item-name">' + E(v.name) + '</span> <small class="muted">' + E(v.segment) + '</small></label>' + v.contacts.map((c, i) => '<label class="send-contact"><input type="checkbox" data-send-c="' + c.id + '" data-of="' + v.id + '"' + (i === 0 ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') + '</div>';
  drawer(only ? 'Send a request to ' + E(V(p, only).name) : 'Send ' + E(r.title), pick + '<div class="privacy">' + icon(I.lock) + '<span>Each vendor receives one request in a project. Vendors see the overview, instructions and questions, never other vendors, criteria, ratings or internal notes.</span></div><label class="field">Open for<select data-send-weeks>' + [2, 3, 4, 6, 8].map(w => '<option value="' + w + '"' + (w === r.weeks ? ' selected' : '') + '>' + w + ' weeks</option>').join('') + '</select></label><h3 class="sub-h">' + (only ? 'Contacts' : 'Vendors without a request') + '</h3>' + (free.map(vrow).join('') || '<p class="muted">Every vendor in this project already has a request.</p>') +
    (taken.length ? '<details><summary>Already have a request · ' + taken.length + '</summary>' + taken.map(v => '<p style="margin:6px 0;font-size:14px">' + E(v.name) + ' · ' + E(reqStatus(p, v.id).r.title) + '</p>').join('') + '</details>' : '') +
    '<p class="muted" style="font-size:14px" data-send-summary></p><label class="field">Message<textarea rows="5" id="send-msg">We would welcome your response to our ' + E(r.title) + '. It is open for ' + r.weeks + ' weeks from today.\n\nKind regards,\n' + E(D.user.name) + '</textarea></label>' + emailPreviewLink('vendorInvite', ' data-email-request="' + E(rid) + '"' + (only ? ' data-email-vendor="' + only + '"' : '')) + '<p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p>', '<button type="button" data-copy-link>' + icon(I.link) + ' Copy share link</button><button type="button" class="primary" data-confirm-send="' + E(rid) + '">Send</button>');
  updateSend();
}
function updateSend() {
  $$('[data-send-v]').forEach(b => $$('[data-of="' + b.dataset.sendV + '"]').forEach(c => { c.disabled = !b.checked; }));
  const vs = $$('[data-send-v]:checked').filter(b => $('[data-of="' + b.dataset.sendV + '"]:checked')), cs = $$('[data-send-c]:checked:not(:disabled)');
  const s = $('[data-send-summary]'); if (s) s.textContent = plural(vs.length, 'vendor') + ', ' + plural(cs.length, 'contact') + '. Each contact gets an invitation email with a personal link.';
  const btn = $('[data-confirm-send]'); if (btn) { btn.textContent = 'Send to ' + plural(vs.length, 'vendor'); btn.disabled = !vs.length; }
}
function awardDrawer() {
  const p = P(), subs = submitted(p);
  const notice = p.requests.flatMap(r => r.recipients).map(rec => { const v = V(p, rec.vendorId), c = contact(p, rec.to[0]); return '<tr><td><input type="checkbox" data-notice-send="' + v.id + '" aria-label="Email ' + E(v.name) + '"></td><td><span class="item-name">' + E(v.name) + '</span><small class="row-sub">' + E(c.email) + '</small></td><td data-notice="' + v.id + '">' + (v.id === subs[0].vendorId ? tag('Award', 'good') : tag('Non-selection')) + ' ' + emailPreviewLink(v.id === subs[0].vendorId ? 'vendorAward' : 'vendorNonSelection', ' data-email-vendor="' + v.id + '"', 'Preview') + '</td></tr>'; });
  drawer('Record award', '<label class="field">Vendor<select data-award-vendor>' + subs.map(s => '<option value="' + s.id + '">' + E(V(p, s.vendorId).name) + ' · overall ' + (verdictOf(p, s)?.[0] || 'not decided') + '</option>').join('') + '</select></label><label class="field">Rationale<textarea id="award-why">' + E(verdictOf(p, subs[0])?.[1] || '') + '</textarea></label><div class="grid"><label class="field">Approver' + ownerInput('id="award-approver"', 'Head of Clinical Operations') + '</label><label class="field">Decision date<input type="date" value="' + D.today + '"></label></div><details open><summary>Notify vendors</summary><p style="font-size:14px">Optional. Tick the vendors to email; preview each notice first. Nothing is emailed unless you tick it, and you can send notices later from the project overview.</p><div class="panel" style="margin:0">' + table(['Email', 'Vendor', 'Notice'], notice, 'recipient-table') + '</div></details>', '<button type="button" class="primary" data-confirm-award>Record award</button>');
}
const LEVELS = {del: ['Required', 'Optional'], qual: ['Required', 'Preferred']};
const rowInput = (kind, text, level) => '<div class="row-input k-' + kind + '"><input value="' + E(text) + '" aria-label="Text">' + (LEVELS[kind] ? '<select aria-label="Level">' + LEVELS[kind].map(l => '<option' + (l === level ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' : kind === 'mile' ? '<input type="date" value="' + E(level || '') + '" aria-label="Date">' : '') + '<button type="button" data-row-remove aria-label="Remove">✕</button></div>';
function scopeDrawer() {
  const p = P(), b = p.scope;
  drawer(b.summary ? 'Edit scope' : 'Write scope', '<label class="field">Project name *<input id="s-name" value="' + E(p.name) + '" class="plan-name"></label><label class="field">Description<textarea id="s-desc">' + E(p.description) + '</textarea></label><label class="field">Owner and contact for vendors' + ownerInput('id="s-owner"', p.owner) + '</label>' +
    '<details open><summary>Work</summary><label class="field">Summary<textarea id="s-summary" rows="4">' + E(b.summary) + '</textarea></label><label class="field">Geography<input id="s-geo" value="' + E(b.geography) + '"></label></details>' +
    '<details open><summary>Timeline</summary><div data-rows="mile">' + b.milestones.map(m => rowInput('mile', m.text, m.date)).join('') + '</div><button type="button" data-row-add="mile">＋ Add milestone</button></details>' +
    '<details open><summary>Deliverables</summary><div data-rows="del">' + b.deliverables.map(d => rowInput('del', d.text, d.level)).join('') + '</div><button type="button" data-row-add="del">＋ Add deliverable</button></details>' +
    '<details open><summary>Vendor qualifications</summary><div data-rows="qual">' + b.qualifications.map(q => rowInput('qual', q.text, q.level)).join('') + '</div><button type="button" data-row-add="qual">＋ Add qualification</button></details>' +
    '<details open><summary>' + icon(I.lock) + ' Internal only</summary><label class="field">Assumptions<textarea id="s-assume">' + E(b.assumptions) + '</textarea></label><div class="field">Assessment criteria<div data-rows="crit" class="rows-under-label">' + b.criteria.map(c => rowInput('crit', c.text)).join('') + '</div></div><button type="button" data-row-add="crit">＋ Add criterion</button><p class="muted" style="font-size:13px">Add internal notes on the Scope page; each is saved with your name and the date.</p></details>',
    '<button type="button" class="primary" data-save-scope>Save</button>');
}
function newRequestDrawer() {
  const p = P();
  drawer('New request', '<p style="font-size:14px">A request has an overview filled in from the scope, optional instructions, and sections of questions. Each vendor receives one request in a project.</p><div class="newchoices"><button type="button" data-start="new">' + icon(I.scope) + '<span>Start a new request<small class="row-sub">Begins with a pricing section for the scope’s ' + plural(p.scope.deliverables.length, 'deliverable') + '</small></span></button>' + p.requests.map(r => '<button type="button" data-start="dup:' + r.id + '">' + icon(I.copy) + '<span>Duplicate ' + E(r.title) + '<small class="row-sub">' + plural(r.sections.length, 'section') + ', ' + plural(allQs(r).length, 'question') + ', for another group of vendors</small></span></button>').join('') + '<button type="button" data-start="assistant">' + icon(I.spark) + '<span>Assistant draft<small class="row-sub">ChatGPT or Claude builds the sections and questions for your review</small></span></button></div>', '');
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
  if (S.surface === 'supplier') { $('#rail').innerHTML = ''; $('#app').innerHTML = renderSupplier(); return; }
  renderRail();
  const p = P();
  $('#app').innerHTML = {projects: renderProjects, overview: () => renderOverview(p), scope: () => renderScope(p), vendors: () => renderVendors(p), requests: () => renderRequests(p), responses: () => S.respId && respOf(p, S.respId) ? renderResponse(p, S.respId) : renderVendors(p), assessment: () => renderAssessment(p), settings: renderSettings}[S.view]();
}
function go(patch) { Object.assign(S, patch); render(); $('#app').scrollTop = 0; }
const draftQ = k => { const [si, qi] = k.split(':').map(Number); return [S.draft.sections[si], qi]; };

document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset, p = P();
  if (t.tagName === 'A') e.preventDefault();
  // Anything that emails a vendor needs Premium or Business.
  const gate = {sendVendor: 'Requests are sent', send: 'Requests are sent', message: 'Reminders, resends and deactivation notices are emailed to vendors, so they are sent', followup: 'Follow-ups are sent', answer: 'Answers to vendor questions are sent', confirmSend: 'Requests are sent', sendNotice: 'Award and outcome notices are sent'};
  const gated = Object.keys(gate).find(k => d[k] != null);
  if (gated && !canSend()) return planGate(gate[gated] + ' from Premium or Business.');
  if (d.file) { notify(d.file === 'all' ? 'Prototype: all files would download as a ZIP' : 'Prototype: ' + d.file + ' would download'); return; }
  if (d.nav) { closeDrawer(); return go({view: d.nav, reqId: null, building: null, draft: null, respId: null, viewId: null, atHighlight: null}); }
  if (d.openProject) return go({projectId: d.openProject, view: 'overview', reqId: null, building: null, draft: null, respId: null, viewId: null, atRequest: null});
  if (d.newProject != null) return newProjectDrawer();
  if (d.createProject != null) {
    const tpl = $('[name=tpl]:checked').value, id = 'p' + Date.now() % 100000, cro = tpl === 't1';
    D.projects.unshift({id, created: D.today, name: $('#np-name').value.trim() || 'Untitled selection', description: $('#np-desc').value, owner: $('#np-owner').value || D.user.name, status: 'Scoping', template: tpl === 'blank' ? '' : D.templates.find(x => x.id === tpl).name,
      scope: tpl === 'blank' ? {summary: '', geography: '', milestones: [], deliverables: [], qualifications: [], criteria: [], assumptions: '', notes: []} : {summary: cro ? 'Full-service conduct of a clinical study.' : 'Describe the work.', geography: '', milestones: [{text: 'Vendor selected', date: addDays(D.today, 60)}], deliverables: (cro ? ['Regulatory and ethics submissions', 'Clinical conduct', 'Data management', 'Clinical study report'] : ['Main service']).map((x, i) => ({id: 'd' + i, text: x, level: i ? 'Required' : 'Optional'})), qualifications: [{id: 'q1', text: cro ? 'Relevant phase and indication experience' : 'Relevant experience', level: 'Required'}], criteria: ['Approach', 'Team', 'Timeline', 'Quality record', 'Price'].map((x, i) => ({id: 'c' + i, text: x})), assumptions: '', notes: []},
      vendors: [], requests: [], responses: [], assessments: {}, verdicts: {}, views: []});
    closeDrawer(); notify('Project created'); return go({projectId: id, view: 'scope'});
  }
  if (d.editScope != null) return scopeDrawer();
  if (d.rowAdd) { $('[data-rows="' + d.rowAdd + '"]').insertAdjacentHTML('beforeend', rowInput(d.rowAdd, '', LEVELS[d.rowAdd]?.[0])); $('[data-rows="' + d.rowAdd + '"] .row-input:last-child input').focus(); return; }
  if (d.rowRemove != null) { t.closest('.row-input').remove(); return; }
  if (d.saveScope != null) {
    const rows = k => $$('[data-rows="' + k + '"] .row-input').map((r, i) => { const inputs = r.querySelectorAll('input'); return {id: k[0] + i + Date.now() % 1000, text: inputs[0].value.trim(), level: r.querySelector('select')?.value, date: inputs[1]?.value}; }).filter(x => x.text);
    const b = p.scope, keep = (arr, x) => arr.find(o => o.text === x.text)?.id || x.id;
    Object.assign(p, {name: $('#s-name').value.trim() || p.name, description: $('#s-desc').value, owner: $('#s-owner').value.trim() || p.owner});
    Object.assign(b, {summary: $('#s-summary').value, geography: $('#s-geo').value, assumptions: $('#s-assume').value,
      milestones: rows('mile').map(x => ({text: x.text, date: x.date})).sort((x, y) => (x.date || '').localeCompare(y.date || '')),
      deliverables: rows('del').map(x => ({id: keep(b.deliverables, x), text: x.text, level: x.level})), qualifications: rows('qual').map(x => ({id: keep(b.qualifications, x), text: x.text, level: x.level})), criteria: rows('crit').map(x => ({id: keep(b.criteria, x), text: x.text}))});
    closeDrawer(); notify('Scope saved'); return render();
  }
  if (d.addNote != null) { const v = $('#new-note').value.trim(); if (!v) return notify('Write a note first'); p.scope.notes.push({by: D.user.name, date: D.today, text: v}); notify('Note added'); return render(); }
  if (d.handoff) return handoff(d.handoff, d.kind);
  if (d.handoffKind) return handoff('', d.handoffKind);
  if (d.copy != null) { navigator.clipboard?.writeText($('#editform textarea')?.value || '').then(() => notify('Copied'), () => notify('Copy is not available here — select the text instead')); return; }
  if (d.done) { closeDrawer(); notify(d.done); return; }
  if (d.close != null) return closeDrawer();
  if (d.vendor) return vendorDrawer(d.vendor);
  if (d.vfReset != null) { S.vf = {q: '', segment: '', qual: '', request: '', response: '', assessment: ''}; return render(); }
  if (d.afReset != null) { S.af = {segment: '', show: '', verdict: ''}; return render(); }
  if (d.settingsSection) return go({settingsTab: d.settingsSection});
  if (d.settingsGo) { closeDrawer(); return go({view: 'settings', settingsTab: d.settingsGo}); }
  if (d.plan) { D.plan = d.plan; closeDrawer(); notify('Prototype: checkout would open. Switched to ' + d.plan + ' for this preview.'); return render(); }
  if (d.returnApp != null) { const back = S.returnTo || {view: 'requests', reqId: 'r1', reqTab: 'overview'}; S.surface = 'sponsor'; S.returnTo = null; if (location.hash.startsWith('#supplier')) history.replaceState(null, '', '#' + S.projectId + '/' + back.view); return go(back); }
  if (d.supFirst != null) { S.sup.step = 'signin'; return render(); }
  if (d.qComment) { const box = $('#qc-' + d.qComment), open = box.hidden; box.hidden = !open; t.setAttribute('aria-expanded', open); t.classList.toggle('on', open || !!box.querySelector('textarea').value); if (open) box.querySelector('textarea').focus(); return; }
  if (d.emailPreview) return emailPreview(d.emailPreview, d.emailVendor, d.emailRequest, d.emailTo);
  if (d.sendVendor) { closeDrawer(); if (recipientOf(p, d.sendVendor)) return notify(V(p, d.sendVendor).name + ' already has a request in this project'); if (!p.requests.length) return newRequestDrawer(); return sendDrawer(null, [d.sendVendor], d.sendVendor); }
  if (d.send) return sendDrawer(d.send);
  if (d.confirmSend != null) {
    const vs = $$('[data-send-v]:checked').map(b => b.dataset.sendV).filter(id => $('[data-of="' + id + '"]:checked')), weeks = +$('[data-send-weeks]').value;
    const recs = vs.map(id => ({vendorId: id, to: $$('[data-of="' + id + '"]:checked').map(c => c.dataset.sendC), sent: D.today}));
    let r = R(p, d.confirmSend);
    if (d.confirmSend === 'draft') { r = R(p, S.draft.id) || {...S.draft, id: 'r' + (p.requests.length + 1) + Date.now() % 1000, created: D.today, recipients: []}; Object.assign(r, {...S.draft, id: r.id, recipients: r.recipients || []}); if (!R(p, r.id)) p.requests.push(r); }
    r.weeks = weeks; r.recipients.push(...recs); closeDrawer(); notify('Prototype: sent to ' + plural(recs.length, 'vendor')); return go({view: 'requests', building: null, draft: null, reqId: null});
  }
  if (d.copyLink != null) { notify('Prototype: a share link would be created. You confirm which vendor it belongs to when it is used.'); return; }
  if (d.message) { const [k, rid, vid] = d.message.split('|'); return messageDrawer(k, rid, vid); }
  if (d.sendMessage) {
    const [k, rid, vid] = d.sendMessage.split('|'), rec = R(p, rid).recipients.find(x => x.vendorId === vid);
    if (k === 'remind') rec.reminded = D.today;
    if (k === 'deactivate') rec.deactivated = [D.today, $('#msg-body').value];
    if (k === 'resend') { Object.assign(rec, {sent: D.today, opened: '', resent: true}); delete rec.declined; delete rec.deactivated; }
    closeDrawer(); notify({remind: 'Reminder sent', deactivate: 'Request deactivated and the vendor told', resend: 'Request resent'}[k] + ' to ' + V(p, vid).name); return render();
  }
  if (d.openRequest) { closeDrawer(); return go({view: 'requests', reqId: d.openRequest, reqTab: 'overview', building: null, draft: null}); }
  if (d.reqTab) return go({reqTab: d.reqTab});
  if (d.backRequests != null) return go({reqId: null});
  if (d.newRequest != null) return newRequestDrawer();
  if (d.start) { if (d.start === 'assistant') return handoff('', 'request'); closeDrawer(); return go({view: 'requests', reqId: null, building: d.start, draft: null, showInstructions: false}); }
  if (d.duplicate) return go({view: 'requests', building: 'dup:' + d.duplicate, draft: null});
  if (d.build) return go({view: 'requests', building: 'edit:' + d.build, draft: null});
  if (d.cancelBuild != null) return go({building: null, draft: null});
  if (d.saveDraft != null) { const r = R(p, S.draft.id); if (r) Object.assign(r, S.draft); else p.requests.push({...S.draft, id: 'r' + (p.requests.length + 1) + Date.now() % 1000, created: D.today, recipients: []}); notify('Draft saved. It is not sent to anyone yet.'); return go({building: null, draft: null, reqId: null}); }
  if (d.addInstructions != null) { S.showInstructions = true; return render(); }
  if (d.removeInstructions != null) { S.showInstructions = false; S.draft.instructions = ''; return render(); }
  if (d.secAdd != null) { S.draft.sections.push({id: 's' + Date.now(), name: 'New section', questions: [{id: 'n' + Date.now(), type: 'long_text', text: '', required: true}]}); return render(); }
  if (d.secDel) { S.draft.sections.splice(+d.secDel, 1); return render(); }
  if (d.qadd) { S.draft.sections[+d.qadd].questions.push({id: 'n' + Date.now(), type: 'long_text', text: '', required: true}); return render(); }
  if (d.qdel) { const [s, qi] = draftQ(d.qdel); s.questions.splice(qi, 1); return render(); }
  if (d.qmove) { const [si, qi, dir] = d.qmove.split(':').map(Number), qs = S.draft.sections[si].questions, j = qi + dir; if (j >= 0 && j < qs.length) [qs[qi], qs[j]] = [qs[j], qs[qi]]; return render(); }
  if (d.previewSupplier != null) { S.returnTo = {view: S.view, reqId: S.reqId, reqTab: S.reqTab, building: S.building, draft: S.draft}; S.surface = 'supplier'; S.sup.step = 'respond'; S.sup.tab = 'overview'; render(); $('#app').scrollTop = 0; return; }
  if (d.openResp) { closeDrawer(); go({view: 'responses', respId: d.openResp}); if (d.focus) requestAnimationFrame(() => $('#' + d.focus)?.scrollIntoView({block: 'start'})); return; }
  if (d.openAssess) { closeDrawer(); go({view: 'responses', respId: d.openAssess}); requestAnimationFrame(() => $('#assessment')?.scrollIntoView({block: 'start'})); return; }
  if (d.openAssessment) { closeDrawer(); return go({view: 'assessment', atab: 'Table', atRequest: recipientOf(p, d.openAssessment)?.r.id, atHighlight: d.openAssessment}); }
  if (d.answer) {
    const [vid, cid] = d.answer.split('|'), c = respOf(p, vid).vendorQuestions.find(x => x.id === cid), v = $('#ans-' + cid).value.trim(), share = $('#share-' + cid).checked;
    if (!v) return notify('Write an answer first');
    if (share && d.confirmed == null) return fanoutDrawer('answer', vid, cid, v);
    Object.assign(c, {a: v, aBy: D.user.name, aDate: D.today, shared: share}); closeDrawer(); notify(share ? 'Answer sent to ' + V(p, vid).name + ' and shared with ' + plural(clarifyTargets(p, vid).length, 'other vendor') : 'Answer sent'); return render();
  }
  if (d.followup) { const text = $('#new-followup').value.trim(); if (!text) return notify('Write a follow-up first'); const all = $('#followup-all')?.checked, g = all ? 'g' + Date.now() : undefined; if (all && d.confirmed == null) return fanoutDrawer('followup', d.followup, '', text); closeDrawer(); const own = respOf(p, d.followup), targets = all ? submitted(p, own.requestId) : [own]; targets.forEach(s => s.followups.push({id: 'f' + Date.now() + s.id, group: g, q: text, by: D.user.name, date: D.today, files: []})); notify('Follow-up sent to ' + plural(targets.length, 'vendor')); return render(); }
  if (d.atab) return go({atab: d.atab, viewId: null});
  if (d.award != null) return awardDrawer();
  if (d.sendNotice) return outcomeDrawer(d.sendNotice, p.award.notices[d.sendNotice][0] === 'Award' ? 'Selected' : 'Not selected', true);
  if (d.confirmOutcome) {
    const [vid, seg, only] = d.confirmOutcome.split('|'), v = V(p, vid), mail = $('[data-outcome-email]').checked;
    if (mail && !canSend()) return planGate('Award and outcome notices are sent from Premium or Business. You can still change the segment without emailing.');
    if (only) { p.award.notices[vid][1] = D.today; closeDrawer(); notify((seg === 'Selected' ? 'Award' : 'Non-selection') + ' notice sent to ' + v.name); return render(); }
    v.segment = seg;
    if (mail) (v.log = v.log || []).push({date: D.today, kind: 'Sent', text: (seg === 'Selected' ? 'Selection' : 'Non-selection') + ' notice emailed', by: D.user.name});
    closeDrawer(); notify(v.name + ' marked ' + seg + (mail ? '; email sent' : '; no email sent')); return render();
  }
  if (d.confirmAward != null) { const s = respById(p, $('[data-award-vendor]').value); p.award = {vendorId: s.vendorId, responseId: s.id, rationale: $('#award-why').value, approver: $('#award-approver').value, date: D.today, notices: Object.fromEntries(p.requests.flatMap(r => r.recipients).map(x => [x.vendorId, [x.vendorId === s.vendorId ? 'Award' : 'Non-selection', $('[data-notice-send="' + x.vendorId + '"]')?.checked ? D.today : '']])), onboarding: [['Award and non-selection notices sent', false, ''], ['Contract and work order executed', false, ''], ['Quality agreement signed', false, ''], ['Kick-off meeting', false, ''], ['Vendor set up in finance system', false, ''], ['Hand off to the study team in TrialAgents Pipeline', false, '']]}; p.status = 'Awarded'; p.vendors.forEach(v => { if (v.id === s.vendorId) v.segment = 'Selected'; else if (respOf(p, v.id)?.submitted) v.segment = 'Not selected'; }); closeDrawer(); notify('Award recorded'); return render(); }
  if (d.openView) return go({viewId: d.openView});
  if (d.viewBack != null) return go({viewId: null});
  if (d.addVendor != null) return addVendorDrawer();
  if (d.addContact) return drawer('Add contact', '<div class="grid"><label class="field">Name<input></label><label class="field">Title<input></label></div><label class="field">Email<input type="email"></label>', '<button type="button" class="primary" data-done="Prototype: contact would be added">Save</button>');
  if (d.comment) { const v = $('#new-comment').value.trim(); if (!v) return; V(p, d.comment).comments.push({date: D.today, by: D.user.name, text: v}); return vendorDrawer(d.comment); }
  if (d.log) { const text = $('#log-text').value.trim(); if (!text) return notify('Describe the entry first'); const v = V(p, d.log); (v.log = v.log || []).push({date: $('#log-date').value || D.today, kind: $('#log-kind').value, text, by: D.user.name}); return vendorDrawer(d.log); }
  if (d.accept) { delete V(p, d.accept).suggested; notify('Kept on the longlist'); render(); return vendorDrawer(d.accept); }
  if (d.dismiss) { p.vendors = p.vendors.filter(v => v.id !== d.dismiss); closeDrawer(); notify('Removed'); return render(); }
  if (d.supTab) { S.sup.tab = d.supTab; return render(); }
  if (d.supSubmit != null) { S.sup.submitted = true; notify('Prototype: response submitted. Lumen gets a receipt' + (D.prefs.response ? '; ' + D.user.name + ' gets “Lumen Clinical responded”' : '') + '.'); return render(); }
  if (d.supDecline != null) { S.sup.declined = true; notify('Prototype: ' + org() + ' sees Vendor declined with your reason' + (D.prefs.declined ? '; ' + D.user.name + ' is emailed' : '') + '.'); return render(); }
  if (d.supExisting != null) { S.sup.step = 'respond'; return render(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset, p = S.surface === 'sponsor' ? P() : null;
  if (d.vf && t.tagName === 'SELECT') { S.vf[d.vf] = t.value; return render(); }
  if (d.segment) {
    const v = V(p, d.segment), target = t.value;
    if (['Selected', 'Not selected'].includes(target) && recipientOf(p, v.id)) { t.value = v.segment; return outcomeDrawer(v.id, target); }
    v.segment = target; notify('Segment updated'); render(); if ($('#drawer').open) vendorDrawer(d.segment); return;
  }
  if (d.fanout) { const b = $('#' + d.fanout); b.textContent = b.dataset.label + (t.checked ? ' to ' + plural(+d.n, 'vendor') : ''); return; }
  if (d.outcomeEmail != null) { const on = t.checked, b = $('[data-confirm-outcome]'); $$('[data-outcome-part]').forEach(x => { x.hidden = !on; }); b.textContent = b.dataset.label + (on ? ' and email' : ''); return; }
  if (d.fit) { const [o, q] = d.fit.split(':'), v = V(p, o); v.fit[q] = [t.value, D.user.name + ' · ' + day(D.today)]; if (p.scope.qualifications.every(x => fitOf(v, x) !== 'Unknown')) v.qualDone = v.qualDone || {by: D.user.name, date: D.today}; else delete v.qualDone; render(); return vendorDrawer(o); }
  if (d.af) { if (d.af === 'request') S.atRequest = t.value; else S.af[d.af] = t.value; return render(); }
  if (d.qAttach) { $('#qf-' + d.qAttach).innerHTML = fileChips([...t.files].map(f => ({name: f.name, size: Math.max(1, Math.round(f.size / 1024)) + ' KB'}))); return; }
  if (d.onboard) { p.award.onboarding[+d.onboard][1] = t.checked; return render(); }
  if (d.owner != null) { p.owner = t.value.trim() || p.owner; notify('Owner set to ' + p.owner); return render(); }
  if (d.rate) { const [sid, cid] = d.rate.split('|'), a = assessOf(p, respById(p, sid)); a[cid] = [t.value, a[cid]?.[1] || '', t.value ? D.user.name : '', t.value ? D.today : '']; return render(); }
  if (d.rateNote) { const [sid, cid] = d.rateNote.split('|'), a = assessOf(p, respById(p, sid)); a[cid] = [a[cid]?.[0] || '', t.value, D.user.name, D.today]; return render(); }
  if (d.verdict) { const v = p.verdicts[d.verdict] || ['', '', '', '']; p.verdicts[d.verdict] = [t.value, v[1], D.user.name, D.today]; return render(); }
  if (d.verdictNote) { const v = p.verdicts[d.verdictNote] || ['', '', '', '']; p.verdicts[d.verdictNote] = [v[0], t.value, D.user.name, D.today]; return render(); }
  if (d.qc && S.draft) { const [s, qi] = draftQ(d.qc), q = s.questions[qi], k = d.k; q[k] = k === 'required' || k === 'multiple' ? t.checked : k === 'options' ? t.value.split('\n').map(x => x.trim()).filter(Boolean) : k === 'min' || k === 'max' ? (t.value === '' ? null : +t.value) : t.value; if (k === 'type') { if (/choice/.test(q.type) && !q.options) q.options = ['Option 1', 'Option 2']; if (q.type === 'number' && q.min == null) Object.assign(q, {min: 0, max: 100}); if (q.type === 'scale') Object.assign(q, {min: 1, max: 5}); if (q.type === 'pricing') q.per = q.per || 'deliverable'; return render(); } return; }
  if (d.sec != null && S.draft) { S.draft.sections[+d.sec].name = t.value; return; }
  if (d.d && S.draft) { S.draft[d.d] = d.d === 'weeks' ? +t.value : t.value; return; }
  if (d.sendV || d.sendC) return updateSend();
  if (d.sendPick) { const btn = $('[data-confirm-send]'), r = R(p, d.sendPick), m = $('#send-msg'); btn.dataset.confirmSend = d.sendPick; $('[data-email-preview="vendorInvite"]').dataset.emailRequest = d.sendPick; m.value = m.value.replace(/our .+?\. It is open/, 'our ' + r.title + '. It is open'); return; }
  if (d.awardVendor != null) { const s = respById(p, t.value); $('#award-why').value = verdictOf(p, s)?.[1] || ''; $$('[data-notice]').forEach(c => { const win = c.dataset.notice === s.vendorId; c.innerHTML = (win ? tag('Award', 'good') : tag('Non-selection')) + ' ' + emailPreviewLink(win ? 'vendorAward' : 'vendorNonSelection', ' data-email-vendor="' + c.dataset.notice + '"', 'Preview'); }); return; }
});
document.addEventListener('input', e => { if (e.target.dataset.vf === 'q') { S.vf.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-vf="q"]'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.matches('[data-sup-signin]')) { S.sup.step = 'respond'; S.sup.tab = 'overview'; render(); }
  if (f.matches('[data-invite]')) notify(teamPlan() ? 'Prototype: invitation would be sent' : 'Team members need the Business plan');
  if (f.matches('[data-filter-logs]')) { S.logQ = f.query.value; render(); }
  if (f.matches('[data-save-settings]')) notify('Settings saved');
  if (f.matches('[data-save-prefs]')) { $$('[data-pref]', f).forEach(x => { D.prefs[x.dataset.pref] = x.checked; }); notify('Preferences saved'); }
  if (f.matches('[data-save-sender]')) { D.sponsor = f.org.value.trim(); notify('Sender name saved'); render(); }
  if (f.closest('.acct')) notify('Prototype: your TrialAgents account would be updated');
});
$('#drawer').addEventListener('click', e => { if (e.target === $('#drawer')) closeDrawer(); });

// Deep links for review and screenshots, e.g. #p1/overview, #p1/vendors/o1, #p1/requests/r1/sb, #p1/requests/new,
// #p1/responses/o1 (a response, opened from Vendors), #p1/assessment, #p1/assessment/views/v1, #projects,
// #settings/Billing, #supplier/respond/sb
function fromHash() {
  const [a, b, c, x] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!a) return;
  closeDrawer();
  if (a === 'supplier') { S.surface = 'supplier'; S.sup.step = b || 'signin'; S.sup.tab = c || 'overview'; S.returnTo = {view: 'requests', reqId: 'r1', reqTab: 'overview', building: null, draft: null}; return; }
  S.surface = 'sponsor';
  if (a === 'projects') { S.view = a; return; }
  if (a === 'settings') { S.view = a; if (b) S.settingsTab = b; return; }
  Object.assign(S, {projectId: a, view: b || 'overview', reqId: null, building: null, draft: null, respId: null, viewId: null, atab: 'Table', atRequest: null, atHighlight: null});
  if (S.view === 'requests' && c) { if (c.includes(':') || c === 'new') S.building = c; else { S.reqId = c; S.reqTab = x || 'overview'; } }
  if (S.view === 'responses') { if (c) S.respId = c; else S.view = 'vendors'; }
  if (S.view === 'assessment' && c === 'views') { S.atab = 'Custom views'; S.viewId = x || null; }
  if (S.view === 'vendors' && c) setTimeout(() => vendorDrawer(c));
}
fromHash();
window.addEventListener('hashchange', () => { fromHash(); render(); });
window.outsourcing = {S, D, render, planGate, emailPreview, sendDrawer, awardDrawer, handoff, newRequestDrawer, scopeDrawer, vendorDrawer, newProjectDrawer, messageDrawer, events};
render();
})();
