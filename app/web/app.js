// TrialAgents Outsource web app: the interface reviewed in prototype/ (revision 10), reading
// from and writing to the server through client.js (window.OUTSOURCE_CLIENT).
// Every count, status, attention item and log line is computed from the server's records, as in
// the prototype. Assistants may create records (a suggested vendor, a draft rating), but never
// write these summaries. Nothing is kept in the browser beyond the current page.
(async () => {
const C = window.OUTSOURCE_CLIENT;
let D = null;            // sponsor: workspace, team, settings and projects (client.js load)
let VX = null, TOKEN = '';  // vendor page: the request as respond.mjs `open` returns it, and its link token
const FAIL = Symbol('failed');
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
  external: 'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6', projects: 'M3 6h6l2 2h10v11H3z', overview: 'M3 4h7v16H3z M14 4h7v6h-7z M14 14h7v6h-7z', scope: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7m-7 4h5',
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
// The assistants this page offers, set by scripts/build.mjs: both on the website, only the host's own inside an
// assistant's panel, so a panel never names another assistant. Their marks, and each published listing
// (app/web/listings.json; until one is set, the website prepares a request to copy instead).
const ASSISTANTS = window.OUTSOURCE_ASSISTANTS || [];
const A = window.OUTSOURCE_MARKS || {};
const LISTINGS = window.OUTSOURCE_LISTINGS || {};
// Inside an assistant's panel (app/web/claude.js or chatgpt.js sets this): one Open app link instead of the assistant
// links, Ask <assistant> sends a message into the chat, and the billing portal and other workspaces open through the host.
const HOST = window.outsourceHost || null;
const PAGES = [['overview', 'Overview'], ['scope', 'Scope'], ['vendors', 'Vendors'], ['requests', 'Requests'], ['assessment', 'Assessment']];
const SEGMENTS = ['Longlist', 'Shortlist', 'Finalist', 'On hold', 'Selected', 'Not selected'];
const RATINGS = ['Strong', 'Viable', 'Weak', 'Needs clarification'];
const TYPE_NAMES = {short_text: 'Short text', long_text: 'Long text', number: 'Number', scale: 'Scale', date: 'Date', single_choice: 'Choose one', multi_choice: 'Choose several', yes_no: 'Yes / No', file: 'File upload', pricing: 'Pricing'};
const emptyVendorFilters = () => ({q:'', country:'', segment:'', qual:'', request:'', response:'', assessment:''});
const S = {
  surface: 'sponsor', preview: false, view: 'overview', projectId: null, returnTo: null, logQ: '', logs: null, logsMore: false, teamLoaded: false, busy: false,
  reqId: null, reqTab: 'overview', building: null, draft: null,
  respId: null, atab: 'Table', atRequest: null, atHighlight: null, viewId: null,
  vf: emptyVendorFilters(), af: {segment: '', show: '', verdict: ''}, settingsTab: 'Personal',
  sup: {tab: 'overview', pending: {}},
};

/* ---------- Model helpers ---------- */
const P = () => D.projects.find(p => p.id === S.projectId) || D.projects[0];
const V = (p, id) => p.vendors.find(v => v.id === id);
const contact = (p, cid) => { for (const v of p.vendors) { const c = v.contacts.find(x => x.id === cid); if (c) return {...c, vendor: v}; } return {name: '—', email: ''}; };
const R = (p, id) => p.requests.find(r => r.id === id);
const recipientOf = (p, vid) => { for (const r of p.requests) { const rec = r.recipients.find(x => x.vendorId === vid); if (rec) return {r, rec}; } return null; };
const respOf = (p, vid) => p.responses.find(x => x.vendorId === vid);
const respById = (p, id) => p.responses.find(x => x.id === id);
const expiry = (r, rec) => rec.due || (rec.sent ? addDays(rec.sent, r.weeks * 7) : '');
const allQs = r => r.sections.flatMap(s => s.questions);
const member = id => D.team.find(m => m.id === id);
const teamPlan = () => D.plan === 'Team';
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
const pricingLines = (p, q) => q.per === 'total' || !p.scope.deliverables.length ? [{id: 'all', text: 'All deliverables'}] : p.scope.deliverables.filter(d => !q.deliverables || q.deliverables.includes(d.id));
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
    for (const v of p.vendors) if (v.suggested) ev.push([v.suggested.date, 'vendor', v.suggested.by + ' added the vendor', v.id]);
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
    ev.push([rec.sent, 'request', rec.resent ? 'Request resent' : 'Request sent', rec.by || D.user.name]);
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
const fileChips = files => (files || []).length ? '<div class="files">' + files.map(f => '<a class="file-chip" href="#" data-file="' + E(f.id || '') + '">' + i15(I.file) + '<span>' + E(f.name) + '</span><small>' + E(f.size || '') + '</small></a>').join('') + '</div>' : '';
const stack = (parts, titleText) => '<span class="stack" title="' + E(titleText) + '">' + parts.filter(([n]) => n).map(([n, c]) => '<i class="' + c + '" style="flex:' + n + '"></i>').join('') + '</span>';
const kindIcon = (k, cls) => '<span class="kind' + (cls ? ' ' + cls : '') + '" style="--k:' + KIND[k][0] + '">' + icon(I[KIND[k][1]], 1.9) + '</span>';
const segDot = sg => '<i class="seg-dot" style="--s:' + SEG_COLOR[sg] + '"></i>';
const segSelect = (v, attr) => '<select class="stage-select seg" style="--s:' + SEG_COLOR[v.segment] + '" ' + attr + '="' + v.id + '" aria-label="Segment for ' + E(v.name) + '">' + SEGMENTS.map(sg => '<option' + (v.segment === sg ? ' selected' : '') + '>' + sg + '</option>').join('') + '</select>';
const meter = (pct, color) => '<span class="meter"><i style="width:' + Math.round(pct) + '%' + (color ? ';background:' + color : '') + '"></i></span>';
function notify(msg) { const n = $('#notice'); n.textContent = msg; clearTimeout(notify.t); notify.t = setTimeout(() => n.textContent = '', 2800); }
const assistantButton = (name, verb, kind, hostVerb) => HOST ? '<button type="button" class="assistant-link" data-handoff="' + HOST.assistant + '" data-kind="' + E(kind || '') + '">' + (A[HOST.assistant] || '') + '<span>' + E(hostVerb || 'Ask') + ' ' + HOST.assistant + '</span></button>' : '<button type="button" class="assistant-link" data-handoff="' + name + '" data-kind="' + E(kind || '') + '">' + (A[name] || '') + '<span>' + E(verb) + ' ' + name + '</span></button>';
const assistants = (verb, kind) => '<div class="assistant-actions">' + (HOST ? assistantButton(HOST.assistant, 'Ask', kind) : ASSISTANTS.map(n => assistantButton(n, verb, kind)).join('')) + '</div>';
// An empty page's actions in one row: the assistant drafts it (in the panel: "Draft with <assistant>"), or the user adds it.
const startRow = (verb, hostVerb, kind, own) => '<div class="example-actions start-row">' + (HOST ? assistantButton(HOST.assistant, verb, kind, hostVerb) : ASSISTANTS.map(n => assistantButton(n, verb, kind)).join('')) + own + '</div>';
const panel = (heading, body, cls = '') => '<section class="panel' + (cls ? ' ' + cls : '') + '">' + (heading ? '<h2>' + heading + '</h2>' : '') + body + '</section>';
const table = (heads, rows, cls = '') => '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : '') + '><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const intel = html => '<div class="intel-app root combined-workspace combined-extension-surface project-scope">' + html + '</div>';
// The canvas is at least as wide as its columns' minimums, gaps and padding, so rows (and their hover and
// highlight) span the whole table when it scrolls sideways.
const tableWidth = (cols, min) => { const px = (cols.match(/(\d+)px/g) || []).map(parseFloat); return Math.max(min, px.reduce((a, b) => a + b, 0) + Math.max(px.length - 1, 0) * 16 + 32); };
const list = (cols, heads, rows, min, cls) => intel('<div class="SiteAgentWorkspace_tableViewport combined-entity-viewport' + (cls ? ' ' + cls : '') + '" tabindex="0" style="margin-top:0"><div class="SiteAgentWorkspace_tableCanvas combined-entity-canvas" style="--combined-table-width:' + tableWidth(cols, min) + 'px;min-width:' + tableWidth(cols, min) + 'px"><div class="SiteAgentWorkspace_listHeader combined-entity-header" style="' + cols + '">' + heads.map(h => '<span>' + h + '</span>').join('') + '</div><div class="SiteAgentWorkspace_resultList">' + (rows.join('') || '<p class="pad">Nothing matches.</p>') + '</div></div></div>');
const row = (cols, cells, cls = '') => '<article class="SiteAgentWorkspace_resultRow combined-entity-row ' + cls + '" style="' + cols + '">' + cells.map(c => '<div class="cell">' + c + '</div>').join('') + '</article>';
const vendorName = (p, id) => '<button type="button" class="vendor-link" data-vendor="' + id + '">' + E(V(p, id).name) + '</button>';
const title = (h, actions = '', sub = '', crumb = '') => '<div class="title"><div>' + (crumb || '<small class="title-project">' + E(P().name) + '</small>') + '<h1>' + h + (P().example ? '<small class="example-label">Example data</small>' : '') + (P().archived ? '<small class="example-label archived-label">Archived</small>' : '') + '</h1>' + (sub ? '<small class="title-sub">' + sub + '</small>' : '') + '</div><div class="title-actions">' + actions + '</div></div>';
// Project owners are members who can edit; the approver of an award is free text.
const editors = () => D.team.filter(m => m.key !== 'reader');
const ownerSelect = (attrs, id) => '<select ' + attrs + '>' + editors().map(m => '<option value="' + E(m.id) + '"' + (m.id === id ? ' selected' : '') + '>' + E(m.name) + '</option>').join('') + '</select>';
const approverInput = (attrs, value) => '<input list="team-list" ' + attrs + ' value="' + E(value) + '" placeholder="Name and role"><datalist id="team-list">' + D.team.map(m => '<option value="' + E(m.name) + '">').join('') + '</datalist>';
const weekOptions = cur => [...new Set([2, 3, 4, 6, 8, cur])].sort((a, b) => a - b);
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
    if (!p.award) out.push(p.requests.length ? ['Send request', 'data-send-vendor="' + v.id + '"'] : ['Add request', 'data-new-request']);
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
  const root = $('#pipeline-header')?.shadowRoot; if (!root) return;
  const nav = root.querySelector('.assistant-actions');
  nav.innerHTML = S.surface === 'supplier'
    ? (S.preview ? '' : (VX ? '<span style="color:#d8e6dd;font-size:14px">' + E(VX.contact.name) + ' · ' + E(VX.vendor) + '</span>' : '') + '<button type="button" class="assistant-link" data-sup-signout>Sign out</button>')
    : HOST ? '<a class="assistant-link" href="#" data-open-app style="white-space:nowrap">' + icon(I.external, 2).replace('<svg ', '<svg class="assistant-mark" width="18" height="18" ') + '<span>Open app</span></a>'
    : ASSISTANTS.map(n => '<a class="assistant-link" href="#" data-handoff="' + n + '">' + (A[n] || '') + '<span>Open in ' + n + '</span></a>').join('');
  nav.onclick = e => { const b = e.target.closest('[data-handoff],[data-sup-signout],[data-open-app]'); if (!b) return; e.preventDefault(); if (b.dataset.openApp != null) HOST.openLink(appUrl()); else if (b.dataset.supSignout != null) C.signOut(); else handoff(b.dataset.handoff, ''); };
}
// The screen as an in-app link (see fromHash), so Open app lands where the user is.
function currentHash() {
  if (S.view === 'settings') return 'settings/' + S.settingsTab;
  if (S.view === 'projects' || !S.projectId) return 'projects';
  const tail = S.view === 'requests' ? S.reqId || S.building : S.view === 'responses' ? S.respId : S.view === 'assessment' && S.atab === 'Custom views' ? 'views' + (S.viewId ? '/' + S.viewId : '') : '';
  return [S.projectId, S.view, tail].filter(Boolean).join('/');
}
function appUrl() { return webUrl(currentHash()); }
function webUrl(hash) { return 'https://outsource.trialagents.com/?workspace=' + encodeURIComponent(D.workspace) + '#' + hash; }
function renderRail() {
  const p = P();
  const on = k => S.view === k || (k === 'vendors' && S.view === 'responses');
  const btn = (k, t) => '<button data-tab="' + t + '" data-nav="' + k + '" class="' + (on(k) ? 'active' : '') + '" aria-label="' + t + '" title="' + t + '">' + icon(I[k]) + '<span>' + t + '</span></button>';
  const create = D.role === 'reader' ? '' : '<button type="button" class="rail-create" data-tab="New project" data-new-project aria-label="New project" title="New project">' + icon('M12 5v14M5 12h14',2) + '<span>New project</span></button>';
  $('#rail').innerHTML = '<nav class="rail-nav" aria-label="Workspace tabs">' + create + btn('projects', 'Projects') + '<div class="rail-sep"></div>' + PAGES.map(([k, t]) => btn(k, t)).join('') + '</nav>' +
    btn('settings', 'Settings') + '<div class="sidebar-identity" title="' + E(D.user.email) + '"><span class="account-initials" aria-hidden="true">' + D.user.initials + '</span><small>' + E(D.user.email) + '</small></div>';
}

/* ---------- Projects ---------- */
function renderProjects() {
  const cols = 'grid-template-columns: minmax(260px, 2.4fr) 130px 110px minmax(150px, 1fr) minmax(140px, 1fr);';
  const archived = D.projects.filter(p => p.archived), shown = D.projects.filter(p => !p.archived === !S.archivedList);
  const rows = shown.map(p => {
    const recs = p.requests.reduce((n, r) => n + r.recipients.length, 0);
    const archive = !p.archived && canArchive(p) ? '<button type="button" class="project-archive" title="Archive project" aria-label="Archive ' + E(p.name) + '" data-archive-project="' + p.id + '">' +
      icon('M3 4h18v4H3z M5 8v12h14V8 M10 12h4') + '</button>' : '';
    return row(cols, [
      '<button type="button" class="item-link" data-open-project="' + p.id + '">' + E(p.name) + '</button><small class="row-sub">' + E(p.description) + '</small>',
      tag(p.status, projCls[p.status]), String(p.vendors.length || '—'), recs ? submitted(p).length + ' of ' + recs + ' received' : '—',
      '<div class="project-owner">' + meta(p.owner) + archive + '</div>'
    ], 'project-card' + (p.id === S.projectId ? ' current' : ''));
  });
  const ws = D.workspaces.length > 1 ? '<label class="field" style="margin:0">Workspace<select data-workspace>' + D.workspaces.map(w => '<option value="' + E(w.id) + '"' + (w.id === D.workspace ? ' selected' : '') + '>' + E(w.title) + '</option>').join('') + '</select></label>' : '';
  const toggle = S.archivedList ? '<button data-show-archived="0">Active projects</button>' : archived.length ? '<button data-show-archived="1">Archived (' + archived.length + ')</button>' : '';
  if (S.archivedList) return '<div class="title"><div><h1>Archived projects</h1><small class="title-sub">Read-only. Restore a project to change it.</small></div><div class="title-actions">' + ws + toggle + '</div></div>' +
    (rows.length ? list(cols, ['Project', 'Status', 'Vendors', 'Responses', 'Owner'], rows, 820) : '<section class="panel empty-panel"><div><h2>No archived projects</h2></div></section>');
  const head = '<div class="title"><div><h1>Projects</h1><small class="title-sub">One project for each vendor selection decision.</small></div><div class="title-actions">' + ws + toggle + (shown.length && shown.every(p => p.example) ? deleteExampleButton(shown[0]) + '<button data-new-project>＋ New project</button>' : '<button class="primary" data-new-project>＋ New project</button>') + '</div></div>';
  if (!shown.length) return head + '<section class="panel empty-panel"><div><h2>Start your first project</h2><p>A project holds one vendor selection: its scope, the vendors you consider, the requests you send them, their responses and your assessment.</p></div><div class="example-actions"><button class="primary" data-new-project>New project</button></div></section>';
  return head + list(cols, ['Project', 'Status', 'Vendors', 'Responses', 'Owner'], rows, 820);
}

/* ---------- Overview: assembled from records only ---------- */
function reqBar(p, r) {
  const n = k => r.recipients.filter(rec => reqStatus(p, rec.vendorId).label === k).length;
  return stack([[n('Response received'), 'm'], [n('In progress'), 'v'], [n('Opened'), 'o'], [n('Sent'), 'u'], [n('Vendor declined'), 'n'], [n('Expired') + n('Deactivated'), 'x']], '');
}
// The example project seeded into new workspaces: explore it, delete it, then create your own.
const deleteExampleButton = p => '<button class="primary" data-delete-example="' + p.id + '">Delete example project</button>';
// Archiving: the project owner or the workspace owner. Archiving closes the requests still open for vendors.
const canArchive = p => D.role === 'owner' || p.ownerId === D.user.id;
const openRequests = p => (p.raw?.recipients || []).filter(r => r.state === 'open').length;
const firstActive = () => D.projects.find(p => !p.archived)?.id || null;
const restoreButton = p => canArchive(p) ? '<button class="primary" data-restore-project="' + p.id + '">Restore project</button>' : '';
function exampleGate(p) {
  drawer('Emails are off in the example project', '<p class="drawer-lead">The example project never emails vendors. Delete it and create your own project to send requests, reminders, answers and notices.</p>', deleteExampleButton(p), {modal: true});
}
function overviewAction(p, subs, toAssess) {
  if (p.archived) return restoreButton(p);
  if (p.example) return deleteExampleButton(p);
  if (p.award || p.status === 'Closed') return '';
  const button = (text, action) => '<button type="button" class="primary" ' + action + '>' + text + '</button>';
  if (toAssess.length) return button('Assess responses', 'data-nav="assessment"');
  if (subs.length) return button('Compare responses', 'data-nav="assessment"');
  if (p.requests.some(r => r.recipients.length)) return button('Track requests', 'data-nav="requests"');
  if (p.requests.length) return button('Review draft', 'data-open-request="' + p.requests[0].id + '"');
  if (!scopeServices(p.scope).length && !p.scope.summary.trim() && !p.scope.deliverables.length)
    return button('Add scope', 'data-nav="scope"');
  if (p.vendors.some(v => ['Shortlist','Finalist'].includes(v.segment))) return button('＋ New request', 'data-new-request');
  return button('Review vendors', 'data-nav="vendors"');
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
  // An archived project is read-only, so it offers nothing to act on.
  const attention = p.archived ? [] : [
    ...oc.map(([r, c]) => ['question', c.date, r.vendorId, 'Vendor question', c.q, link('Answer', 'data-open-resp="' + r.vendorId + '" data-focus="vendor-questions"')]),
    ...toAssess.map(r => { const u = unassessed(p, r).length; return ['assessment', r.submitted, r.vendorId, 'Response to assess', (u ? u + ' of ' + crits(p).length + ' criteria not rated' : 'All criteria rated') + (verdictOf(p, r)?.[0] ? '' : ' · no overall verdict'), link('Assess', 'data-open-assess="' + r.vendorId + '"')]; }),
    ...of.map(([r, f]) => ['followup', f.date, r.vendorId, 'Follow-up awaiting reply', f.q, link('View', 'data-open-resp="' + r.vendorId + '" data-focus="followups"')]),
    ...open.filter(([v]) => !respOf(p, v.id)?.submitted).map(([v, s]) => ['request', s.date, v.id, 'No response yet', s.r.title + ' · ' + s.label.toLowerCase() + ' · closes ' + day(expiry(s.r, s.rec)), link('Remind', 'data-message="remind|' + s.r.id + '|' + v.id + '"')]),
    ...statuses.filter(([v, s]) => !s.r && ['Shortlist', 'Finalist'].includes(v.segment) && !p.award).map(([v]) => ['request', '', v.id, 'No request sent', 'In the ' + v.segment.toLowerCase(), p.requests.length ? link('Send request', 'data-send-vendor="' + v.id + '"') : link('Add request', 'data-new-request')]),
  ];
  const attRows = attention.map(([k, d, vid, w, t, b]) => '<div class="feed-row">' + kindIcon(k) + '<div><span class="feed-title">' + vendorName(p, vid) + ' <span class="muted">·</span> ' + E(w) + '</span><small class="row-sub">' + E(t) + '</small></div><div class="feed-end">' + (d ? '<small class="muted">' + day(d) + '</small>' : '') + b + '</div></div>').join('');
  const segs = SEGMENTS.map(sg => [sg, p.vendors.filter(v => v.segment === sg)]).filter(([, vs]) => vs.length);
  const segPanel = segs.length ? '<div class="pad" style="padding-top:0"><span class="seg-bar">' + segs.map(([sg, vs]) => '<i style="flex:' + vs.length + ';background:' + SEG_COLOR[sg] + '" title="' + sg + ': ' + vs.length + '"></i>').join('') + '</span>' +
    segs.map(([sg, vs]) => '<div class="seg-row">' + segDot(sg) + '<span class="seg-name">' + E(sg) + '</span><span class="seg-n">' + vs.length + '</span><span class="seg-vendors">' + vs.map(v => vendorName(p, v.id)).join(', ') + '</span></div>').join('') + '</div>' : '<p class="pad">No vendors yet.</p>';
  const reqPanel = p.requests.length ? p.requests.map(r => '<div class="req-row"><div class="req-row-head"><button class="item-link" data-open-request="' + r.id + '">' + E(r.title) + '</button><small class="muted">' + (r.recipients.length ? submitted(p, r.id).length + ' of ' + r.recipients.length + ' received' : 'Draft') + '</small></div>' + (r.recipients.length ? reqBar(p, r) : '') + statChips(p, r) + '</div>').join('') : '<p class="pad">No requests yet.</p>';
  const ms = p.scope.milestones, msPanel = ms.length ? '<ol class="ms-track">' + ms.map(m => { const st = m.date < D.today ? 'done' : m === nextMs ? 'next' : ''; return '<li class="' + st + '"><i></i><span>' + E(m.text) + '</span><small>' + dayY(m.date) + (st === 'next' ? ' · in ' + plural(daysTo(m.date), 'day') : '') + '</small></li>'; }).join('') + '</ol>' : '<p class="pad">No milestones yet. Add them in Scope.</p>';
  const ev = events(p).slice(0, 8).map(([d, k, t, , vn]) => '<div class="feed-row compact">' + kindIcon(k, 'sm') + '<div>' + (vn && vn !== 'A vendor' ? '<span class="item-name">' + E(vn) + '</span> <span class="muted">·</span> ' : '') + E(t) + '</div><div class="feed-end"><small class="muted">' + day(d) + '</small></div></div>').join('');
  return title(E(p.name), tag(p.status, projCls[p.status]) + overviewAction(p, subs, toAssess), E(p.description), ' ') +
    (p.award ? awardPanel(p) : '') + kpis +
    '<div class="split"><div>' + panel('Needs your attention' + (attention.length ? ' <span class="count">' + attention.length + '</span>' : ''), attention.length ? '<div class="feed">' + attRows + '</div>' : '<p class="pad">' + (p.archived ? 'Archived. Restore the project to act on it.' : 'Nothing needs your attention.') + '</p>') +
    panel('Recent activity', ev ? '<div class="feed">' + ev + '</div>' : '<p class="pad">No activity yet.</p>') + '<p class="muted small-note">Everything on this page is calculated from what happens in the project: requests, responses, questions, ratings and notes.</p></div><div>' +
    panel('Vendors by segment', segPanel) + panel('Requests', '<div class="pad" style="padding-top:0">' + reqPanel + '</div>') + panel('Timeline', '<div class="pad" style="padding-top:0">' + msPanel + '</div>') + '</div></div>';
}

/* ---------- Scope ---------- */
const serviceStages = window.OUTSOURCE_SERVICES || [];
function servicePath(id) {
  for (const stage of serviceStages) for (const category of stage.categories) {
    if (category.id === id) return stage.label + ' › ' + category.label;
    const service = category.services.find(item => item.id === id);
    if (service) return category.label + ' › ' + service.label;
  }
  return id;
}
const scopeServices = b => b.serviceIds ?? (b.serviceId ? [b.serviceId] : []);
const pickedServices = () => $$('#drawer [data-service-id]:checked').map(el => el.value);
function servicePicker(b) {
  const ids = scopeServices(b);
  const option = (item, category=false) => '<label class="svc-item' + (category ? ' svc-category' : '') + '"><input type="checkbox" data-service-id value="' +
    E(item.id) + '"' + (ids.includes(item.id) ? ' checked' : '') + '><span>' + E(item.label) + '</span></label>';
  return '<div class="svc-picker"><strong>Services</strong><details><summary><span data-service-caption>' +
    E(ids.length ? ids.map(servicePath).join(' · ') : 'Choose categories or services') + '</span></summary>' +
    '<div class="svc-controls"><input type="search" aria-label="Filter services" placeholder="Filter services" data-filter-services><button type="button" data-clear-services>Clear</button></div>' +
    '<div class="svc-list">' + serviceStages.map(stage => '<div data-stage><h4>' + E(stage.label) + '</h4>' +
      stage.categories.map(cat => '<div data-category>' + option(cat,true) + cat.services.map(s => option(s)).join('') + '</div>').join('') + '</div>').join('') +
    '<p hidden data-service-empty>No matching services</p></div><button type="button" data-services-done>Done</button></details>' +
    '<small class="muted">A category includes all services below it. Saving adds matches for any selection and removes outdated automatic matches. Contacted and manually added vendors stay.</small></div>';
}
function refreshPicker() {
  const ids = pickedServices();
  $('[data-service-caption]').textContent = ids.length ? ids.map(servicePath).join(' · ') : 'Choose categories or services';
}
function filterPicker(value) {
  const term = value.trim().toLowerCase();
  for (const stage of $$('#drawer [data-stage]')) {
    const stageMatch = stage.querySelector('h4').textContent.toLowerCase().includes(term);
    for (const group of stage.querySelectorAll('[data-category]')) {
      const match = stageMatch || group.querySelector('.svc-category').textContent.toLowerCase().includes(term);
      for (const row of group.querySelectorAll('.svc-item:not(.svc-category)')) row.hidden = !match && !row.textContent.toLowerCase().includes(term);
      group.hidden = !match && !group.querySelector('.svc-item:not(.svc-category):not([hidden])');
    }
    stage.hidden = !stage.querySelector('[data-category]:not([hidden])');
  }
  $('[data-service-empty]').hidden = !!$('#drawer [data-stage]:not([hidden])');
}
function renderScope(p) {
  const b = p.scope;
  if (!b.summary && !b.serviceId) return title('Scope') + '<section class="panel empty-panel"><div><h2>Write the scope</h2><p>The work, timeline, deliverables, the qualifications a vendor needs for this project and the criteria you will assess responses against. An assistant drafts them from what you tell it about the project; you review and edit. Requests take their overview from here.</p></div>' + startRow('Draft in', 'Draft with', 'scope', '<button type="button" data-edit-scope>Add scope</button>') + '</section>';
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>';
  const left = panel('Work', '<dl class="details">' + (b.serviceId ? dl('Services', scopeServices(b).map(id => E(servicePath(id))).join('<br>')) : '') + dl('Summary', E(b.summary)) + dl('Geography', E(b.geography)) + '</dl>') +
    panel('Timeline', b.milestones.length ? table(['Milestone', 'Date'], b.milestones.map(m => '<tr><td>' + E(m.text) + '</td><td>' + dayY(m.date) + '</td></tr>')) : '<p class="pad">No milestones yet.</p>') +
    panel('Deliverables', table(['Deliverable', ''], b.deliverables.map(d => '<tr><td class="note">' + E(d.text) + '</td><td>' + levelTag(d.level) + '</td></tr>'))) +
    panel('Vendor qualifications', '<p class="pad muted panel-lead">Checked before a request is sent, to decide the shortlist.</p>' + table(['Qualification', '', 'Vendors that meet it'], b.qualifications.map(q => '<tr><td class="note">' + E(q.text) + '</td><td>' + levelTag(q.level) + '</td><td>' + p.vendors.filter(v => fitOf(v, q) === 'Meets').length + ' of ' + p.vendors.length + '</td></tr>')));
  const notes = b.notes.map(n => '<div class="note-entry">' + meta(n.by, n.date) + '<p>' + E(n.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No notes yet.</p>';
  const right = '<section class="panel internal"><h2><span class="lock-chip">' + icon(I.lock) + '</span>Internal only<small>Never shown to vendors</small></h2><div class="pad" style="padding-top:0">' +
    '<h3 class="sub-h">Assumptions</h3><p class="body-text">' + E(b.assumptions || '—') + '</p>' +
    '<h3 class="sub-h">Assessment criteria</h3><ol class="criteria">' + b.criteria.map(c => '<li>' + E(c.text) + '</li>').join('') + '</ol>' +
    '<h3 class="sub-h">Internal notes</h3>' + notes + '<textarea class="note-input" rows="2" placeholder="Add a note" id="new-note"></textarea><div style="margin-top:8px"><button type="button" data-add-note>Add note</button></div></div></section>' +
    panel('Project', '<div class="pad" style="padding-top:0"><label class="field">Owner and contact for vendors' + ownerSelect('data-owner', p.ownerId) + '</label><small class="muted">The owner is the vendors’ contact and receives the project’s notifications.' + (teamPlan() || HOST ? '' : ' Add team members with the Team plan in Settings › Billing.') + '</small><dl class="details" style="padding:12px 0 0!important"><dt>Status</dt><dd>' + tag(p.status, projCls[p.status]) + '</dd><dt>Created</dt><dd>' + dayY(p.created) + (p.template ? ' from the ' + E(p.template) + ' template' : '') + '</dd></dl></div>');
  return title('Scope', '<button class="primary" data-edit-scope>Edit scope</button>') + '<div class="split"><div>' + left + '</div><div>' + right + '</div></div>';
}

/* ---------- Vendors: the one place to manage vendors and their responses ---------- */
function vendorsAfterScope() {
  S.vf = emptyVendorFilters();
  go({view:'vendors',reqId:null,respId:null,viewId:null,atRequest:null,atHighlight:null});
}
// Recognize country names in the free-text HQ field with the same English
// names used for structured locations. Never infer a country from a trial.
const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('en',{type:'region',fallback:'none'}) : null;
const countryNames = new Map();
if (regions) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of alphabet) for (const b of alphabet) {
    const name = regions.of(a+b);
    if (name && a+b !== 'ZZ') countryNames.set(name.toLowerCase(),name);
  }
}
function countryName(code) {
  const key = String(code || '').trim().toUpperCase();
  if (key && key !== 'ZZ' && /^[A-Z]{2}$/.test(key)) return regions ? regions.of(key) : key;
}
function vendorCountries(v) {
  const hq = (v.hq || '').split(',').pop().trim().toLowerCase();
  const home = countryName(v.country) || countryNames.get(hq) ||
    countryName(hq === 'usa' ? 'US' : !v.hq?.includes(',') || hq === 'us' || hq === 'uk' ? hq : '');
  return [...new Set([home,...(v.office_countries || []).map(countryName)].filter(Boolean))];
}
function vendorLocation(v, full = false, countries = vendorCountries(v)) {
  if (!countries.length) return '';
  const selected = S.vf.country;
  const labels = selected && countries.includes(selected) ? [selected,...countries.filter(c => c !== selected)] : countries;
  const all = labels.join(', ');
  const text = full || labels.length <= 2 ? all : labels.slice(0,2).join(', ') + ' +' + (labels.length-2);
  return '<small class="row-sub vendor-location" title="' + E(all) + '">' + E(text) + '</small>';
}
function providerLinks(v) {
  const links = new Map();
  for (const [url, label] of [[v.contact_url,'Contact page'],[v.website,'Website'],[v.business_email_source,'Email source']]) {
    if (!url) continue;
    try {
      const link = new URL(url);
      if (link.protocol === 'https:' && !link.username && !link.password && !links.has(link.href)) links.set(link.href,label);
    } catch { /* ignore malformed addresses */ }
  }
  return !links.size ? '' : '<div class="provider-links">' + [...links].map(([href,label]) =>
    '<button type="button" class="text-link" data-open-link="' + E(href) + '">' + label + ' ' + icon(I.external) + '</button>').join('') + '</div>';
}
function renderVendors(p) {
  const head = title('Vendors', '<button class="primary" data-add-vendor>＋ Add vendor</button>');
  if (!p.vendors.length) return head + '<section class="panel empty-panel"><div><h2>No vendors yet</h2><p>' +
    (scopeServices(p.scope).length ? 'No vendors matched the selected services. Try a broader category in Scope or add a vendor manually.' :
      'Choose services in Scope and save to add matching vendors automatically, or add a vendor manually.') + '</p></div></section>';
  const locations = new Map(p.vendors.map(v => [v.id, vendorCountries(v)]));
  const names = [...locations.values()];
  const countries = [...new Set(names.flat())].sort((a,b) => a.localeCompare(b,'en'));
  const unknown = 'Not listed';
  if (names.some(list => !list.length)) countries.push(unknown);
  if (!countries.includes(S.vf.country)) S.vf.country = '';
  const f = S.vf, opt = (k, label, vals) => '<label style="--control-width: 150px;">' + label + '<select data-vf="' + k + '"><option value="">All</option>' + vals.map(v => '<option' + (f[k] === v ? ' selected' : '') + '>' + E(v) + '</option>').join('') + '</select></label>';
  const filters = '<div class="filters adaptive-bar"><div class="filter-line"><label style="--control-width: 170px;">Search<input type="search" data-vf="q" placeholder="Search vendors" value="' + E(f.q) + '"></label>' + opt('country', 'Country', countries) + opt('segment', 'Segment', SEGMENTS) + opt('qual', 'Qualifications', ['All required met', 'Not all required met']) + opt('request', 'Request', ['No request', 'Sent', 'Opened', 'In progress', 'Response received', 'Vendor declined', 'Expired', 'Deactivated']) + opt('response', 'Response', ['Received', 'In progress', 'None']) + opt('assessment', 'Assessment', ['Complete', 'In progress', 'Not started']) + '<button type="button" data-vf-reset>Reset</button></div></div>';
  const match = v => {
    const places = locations.get(v.id);
    if (f.country && !(f.country === unknown ? !places.length : places.includes(f.country))) return false;
    const s = reqStatus(p, v.id), resp = respOf(p, v.id), a = assessSummary(p, resp);
    return (!f.q || v.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.segment || v.segment === f.segment) && (!f.qual || (f.qual === 'All required met') === qualSummary(p, v).all) && (!f.request || s.label === f.request) &&
      (!f.response || f.response === (resp?.submitted ? 'Received' : resp ? 'In progress' : 'None')) && (!f.assessment || a?.state === f.assessment);
  };
  const cols = 'grid-template-columns: 48px 230px 150px 240px 230px 200px 240px 210px 270px;';
  const rows = p.vendors.filter(match).sort((a, b) => a.rank - b.rank).map(v => row(cols, ['<span class="combined-rank">' + v.rank + '</span>', vendorName(p, v.id) + vendorLocation(v, false, locations.get(v.id)),
    segSelect(v, 'data-segment'), latestCell(p, v), actionsCell(p, v), qualCell(p, v), requestCell(p, v), responseCell(p, v), assessCell(p, v)]));
  if (!rows.length) return head + filters + '<p class="muted small-note">No vendors match these filters. Reset the filters to see all vendors.</p>';
  return head + filters + list(cols, ['Rank', 'Vendor', 'Segment', 'Latest update', 'Actions', 'Qualifications', 'Request', 'Response', 'Assessment'], rows, 1870, 'vendor-table') +
    '<p class="muted small-note">Scroll sideways for qualifications, request, response and assessment; rank and vendor stay in view. Latest update shows the newest event that may need an action.</p>';
}
function vendorDrawer(vid) {
  const p = P(), v = V(p, vid), s = reqStatus(p, vid);
  const fitRows = p.scope.qualifications.map(q => { const [val, src] = v.fit?.[q.id] || ['Unknown', '']; return '<div class="assess-row"><span>' + E(q.text) + ' ' + levelTag(q.level) + '<small class="row-sub">' + (src ? E(src) : 'No source yet') + '</small></span><select class="mark mark-' + val.split(' ')[0] + '" data-fit="' + vid + ':' + q.id + '" aria-label="Qualification">' + ['Meets', 'Partly meets', 'Does not meet', 'Unknown'].map(x => '<option' + (x === val ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'; }).join('');
  const progress = '<div class="progress-grid"><span class="label">Latest update</span><span>' + latestCell(p, v) + '</span><span class="label">Actions</span><span>' + actionsCell(p, v) + '</span>' +
    '<span class="label">Request</span><span>' + requestCell(p, v) + (isOpen(s) ? '<small class="row-sub">Open until ' + dayY(expiry(s.r, s.rec)) + '</small>' : '') + '</span><span class="label">Response</span><span>' + responseCell(p, v) + '</span><span class="label">Assessment</span><span>' + assessCell(p, v) + '</span></div>';
  const comments = (v.comments || []).map(c => '<div class="note-entry">' + meta(c.by, c.date) + '<p>' + E(c.text) + '</p></div>').join('') || '<p class="muted" style="font-size:14px">No comments yet.</p>';
  const logKind = k => ({Scheduled: 'meeting', Meeting: 'meeting', Call: 'meeting', Note: 'note', Sent: 'request', Received: 'response'}[k] || 'note');
  const log = [...events(p, vid).map(([d, k, t]) => [d, k, t, '']), ...(v.log || []).map(l => [l.date, logKind(l.kind), l.text, l.by])].sort((a, b) => b[0].localeCompare(a[0]));
  const logRows = log.map(([d, k, t, by]) => '<div class="log-row' + (d > D.today ? ' future' : '') + '"><span class="log-date">' + dayY(d) + '</span><span class="latest">' + kindIcon(k, 'sm') + '<span>' + (d > D.today ? tag('Scheduled', 'info') + ' ' : '') + E(t) + (by ? ' ' + meta(by) : '') + '</span></span></div>').join('');
  drawer(E(v.name), vendorLocation(v,true) + '<div class="risk-summary">' + progress + '</div>' + '<label class="field drawer-segment">Segment' + segSelect(v, 'data-segment') + '</label>' +
    '<details open><summary>Qualifications</summary><p class="muted" style="font-size:13px;margin:0 0 6px">Checked before sending a request, to decide the shortlist.' + (v.qualDone ? ' All checked by ' + E(v.qualDone.by) + ' on ' + day(v.qualDone.date) + '.' : '') + '</p>' + fitRows + '</details>' +
    '<details open><summary>Contacts · ' + v.contacts.length + '</summary>' + providerLinks(v) + (!v.contacts.length ? '<p class="muted">No contact email on file.</p>' : '') + v.contacts.map(c => '<div class="contact-line"><span>' + E(c.name) + '<small>' + E(c.title) + '</small></span><span>' + E(c.email) + '</span></div>').join('') + '<div class="inline-add"><button type="button" data-add-contact="' + vid + '">＋ Add contact</button></div></details>' +
    '<details open><summary>Comments</summary>' + comments + '<div class="inline-add"><input placeholder="Add a comment" id="new-comment"><button type="button" data-comment="' + vid + '">Add</button></div></details>' +
    '<details open><summary>Communication log</summary>' + (logRows || '<p class="muted">Nothing yet.</p>') + '<div class="inline-add log-add"><input type="date" id="log-date" value="' + D.today + '" aria-label="Date"><select id="log-kind" aria-label="Kind"><option>Scheduled</option><option>Meeting</option><option>Call</option><option>Received</option><option>Note</option></select><input id="log-text" placeholder="e.g. Bid defence meeting"><button type="button" data-log="' + vid + '">Add</button></div></details>', '');
  $('#drawer').dataset.vendor = vid;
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
  const head = title('Requests', '<button class="primary" data-new-request>＋ New request</button>');
  if (!p.requests.length) return head + '<section class="panel empty-panel"><div><h2>Prepare your first request</h2><p>A request has an overview taken from the scope, optional instructions and sections of questions. Send it to a group of vendors; each vendor receives one request in a project.</p></div>' + startRow('Draft in', 'Draft with', 'request', '<button type="button" data-new-request>New request</button>') + '</section>';
  const cols = 'grid-template-columns: minmax(240px, 1.6fr) minmax(280px, 2fr) 110px 200px;';
  const rows = p.requests.map(r => row(cols, ['<button type="button" class="item-link" data-open-request="' + r.id + '">' + E(r.title) + '</button><small class="row-sub">' + plural(r.sections.length, 'section') + ' · ' + plural(allQs(r).length, 'question') + ' · open ' + r.weeks + ' weeks' + (r.from ? ' · copy of ' + E(r.from) : '') + '</small>', statChips(p, r), when(r.created), '<span class="inline-actions">' + (r.recipients.length ? '<button type="button" class="text-link" data-duplicate="' + r.id + '">Duplicate</button><button type="button" class="text-link" data-send="' + r.id + '">Send to more vendors</button>' : '<button type="button" class="text-link" data-build="' + r.id + '">Edit</button><button type="button" class="text-link" data-send="' + r.id + '">Send</button><button type="button" class="text-link" data-remove-request="' + r.id + '">Delete</button>') + '</span>']));
  return head + list(cols, ['Request', 'Vendors', 'Created', ''], rows, 860) + '<p class="muted small-note">Remind, resend or deactivate a request for one vendor, and open responses, from Vendors.</p>';
}
// The request overview vendors see: o is the vendor-facing part of the scope (scopeOverview for the
// sponsor's own view and the preview, respond.mjs `open` for the vendor page).
const scopeOverview = p => ({project: p.name, description: p.description, summary: p.scope.summary, geography: p.scope.geography, milestones: p.scope.milestones, deliverables: p.scope.deliverables, qualifications: p.scope.qualifications,
  contact: p.scope.contact || {name: p.owner, email: member(p.ownerId)?.email || ''}});
function overviewSection(o, r, from) {
  const dl = (k, v) => '<dt>' + k + '</dt><dd>' + v + '</dd>', c = o.contact;
  return '<dl class="details">' + dl('From', E(from) + (c ? ' · ' + E(c.name) + (c.email ? ' · <a href="mailto:' + E(c.email) + '">' + E(c.email) + '</a>' : '') : '')) + dl('Project', E(o.project) + '<br><span class="muted">' + E(o.description) + '</span>') + dl('Scope', E(o.summary)) + dl('Deliverables', o.deliverables.map(d => E(d.text) + ' ' + levelTag(d.level)).join('<br>') || '—') + dl('Geography', E(o.geography) || '—') +
    dl('Timeline', o.milestones.map(x => E(x.text) + ' · ' + dayY(x.date)).join('<br>') + (o.milestones.length ? '<br>' : '') + '<span class="muted">' + (r.due ? 'Responses are due by ' + dayY(r.due) + '.' : 'Responses are due ' + r.weeks + ' weeks after the request is sent.') + '</span>') +
    dl('Vendor qualifications', o.qualifications.map(q => E(q.text) + ' ' + levelTag(q.level)).join('<br>') || '—') + dl('Files', fileChips(r.attachments) || '—') + '</dl>';
}
function typeLine(p, q) {
  switch (q.type) {
    case 'number': return 'Number from ' + (q.min ?? '') + ' to ' + (q.max ?? '') + (q.unit ? ' ' + q.unit : '');
    case 'scale': return 'Scale ' + q.min + '–' + q.max;
    case 'single_choice': return 'Choose one (' + (q.display === 'radio' ? 'list' : 'drop-down') + '): ' + q.options.join(' · ');
    case 'multi_choice': return 'Choose several: ' + q.options.join(' · ');
    case 'file': return q.multiple ? 'Upload one or more files' : 'Upload a file';
    case 'pricing': return q.per === 'total' || !p.scope.deliverables.length ? 'One total and a breakdown' : 'A total and breakdown for ' + pricingLines(p, q).map(d => d.text).join(', ');
    default: return TYPE_NAMES[q.type];
  }
}
function renderRequest(p, r) {
  const tabs = [['overview', 'Overview'], ...(r.instructions ? [['instructions', 'Instructions']] : []), ...r.sections.map(s => [s.id, s.name, s.questions.length])];
  if (!tabs.some(t => t[0] === S.reqTab)) S.reqTab = 'overview';
  const idx = r.sections.findIndex(s => s.id === S.reqTab), offset = r.sections.slice(0, Math.max(idx, 0)).reduce((n, s) => n + s.questions.length, 0);
  const body = S.reqTab === 'overview' ? panel('', '<p class="pad muted" style="padding-bottom:0;font-size:14px">Filled in from the project scope and contact.</p>' + overviewSection(scopeOverview(p), r, org())) : S.reqTab === 'instructions' ? panel('', '<p class="pad">' + E(r.instructions) + '</p>') : panel('', r.sections[idx].questions.map((q, i) => '<div class="qa"><div class="q"><span class="qn">' + (offset + i + 1) + '</span><span>' + E(q.text) + (q.required ? '' : ' <small class="muted">(optional)</small>') + '<small class="type-line">' + E(typeLine(p, q)) + '</small></span></div></div>').join(''));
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
  if (q.type === 'pricing') cfg = '<small class="muted">' + (P().scope.deliverables.length ? 'Vendors price each deliverable in the scope, with a breakdown.' : 'Vendors give one total, with a breakdown. Add deliverables in Scope to price them one by one.') + '</small>';
  return '<div class="q-edit"><div class="q-edit-main"><input value="' + E(q.text) + '" data-qc="' + k + '" data-k="text" aria-label="Question" placeholder="Question"><select data-qc="' + k + '" data-k="type" aria-label="Answer type">' + Object.entries(TYPE_NAMES).map(([t, n]) => '<option value="' + t + '"' + (q.type === t ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><label class="check"><input type="checkbox" data-qc="' + k + '" data-k="required"' + (q.required ? ' checked' : '') + '> Required</label><span class="move"><button type="button" data-qmove="' + k + ':-1" aria-label="Move up">↑</button><button type="button" data-qmove="' + k + ':1" aria-label="Move down">↓</button><button type="button" data-qdel="' + k + '" aria-label="Remove question">✕</button></span></div>' + (cfg ? '<div class="q-cfg">' + cfg + '</div>' : '') + '</div>';
}
function renderBuilder(p) {
  const [mode, rid] = S.building.split(':');
  if (!S.draft) {
    const src = rid ? R(p, rid) : null;
    S.draft = mode === 'edit' ? structuredClone(src) : {id: 'draft', title: src ? src.title + ' (copy)' : 'New request', weeks: src ? src.weeks : D.settings.weeks, instructions: src ? src.instructions : '', attachments: src ? [...src.attachments] : [], from: src?.title, recipients: [],
      sections: src ? structuredClone(src.sections) : [{id: 's1', name: 'Section 1', questions: [{id: 'n1', type: 'long_text', text: '', required: true}]}]};
    S.draftStart = JSON.stringify(S.draft);
  }
  const d = S.draft;
  return title(mode === 'edit' ? 'Edit draft request' : mode === 'dup' ? 'Duplicate request' : 'New request', '', mode === 'dup' ? 'A new request based on ' + E(d.from) + ', for vendors who do not have a request in this project yet.' : 'Nothing is sent until you choose vendors.', '<button class="link crumb" data-cancel-build>Requests</button>') +
    panel('Request', '<div class="pad" style="padding-top:0"><div class="grid"><label class="field">Name<input data-d="title" value="' + E(d.title) + '"></label><label class="field">Open for<select data-d="weeks">' + weekOptions(d.weeks).map(w => '<option value="' + w + '"' + (w === d.weeks ? ' selected' : '') + '>' + w + ' weeks after sending</option>').join('') + '</select></label></div></div>') +
    panel('Overview <span class="tag">Filled in automatically</span>', '<div class="pad" style="padding-top:0"><p style="margin:0 0 10px;font-size:14px">Built from Scope: the project, contact (' + E(p.owner) + '), summary, ' + plural(p.scope.deliverables.length, 'deliverable') + ', ' + plural(p.scope.milestones.length, 'milestone') + ', geography and ' + plural(p.scope.qualifications.length, 'qualification') + '. <button type="button" class="text-link" data-nav="scope">Edit in Scope</button></p><h3 class="sub-h">Files for vendors</h3>' + fileChips(d.attachments) + '<label class="field">Add files<input type="file" multiple data-draft-files></label></div>') +
    (d.instructions || S.showInstructions ? panel('Instructions <span class="tag">Optional</span>', '<div class="pad" style="padding-top:0"><textarea class="note-input" rows="3" data-d="instructions" placeholder="How to respond, deadline for questions, format, confidentiality">' + E(d.instructions) + '</textarea><div style="margin-top:8px"><button type="button" class="text-link" data-remove-instructions>Remove instructions</button></div></div>') : '<div class="add-row"><button type="button" data-add-instructions>＋ Add instructions</button><small class="muted">Optional: how to respond, question deadline, format, confidentiality.</small></div>') +
    d.sections.map((s, si) => '<section class="panel section-edit"><div class="section-head"><span class="muted">Section ' + (si + 1) + '</span><input value="' + E(s.name) + '" data-sec="' + si + '" aria-label="Section name"><button type="button" class="text-link" data-sec-del="' + si + '">Remove section</button></div><div class="pad" style="padding-top:0">' + s.questions.map((q, qi) => questionEditor(q, si, qi)).join('') + '<button type="button" data-qadd="' + si + '">＋ Add question</button></div></section>').join('') +
    '<div class="add-row"><button type="button" data-sec-add>＋ Add section</button></div>' +
    '<div class="save" style="position:sticky;bottom:0"><button type="button" class="cancel" data-cancel-build>Cancel</button><button type="button" data-preview-supplier>Preview as vendor</button><button type="button" data-save-draft>Save as draft</button><button type="button" class="primary" data-send="draft">Choose vendors and send</button></div>';
}

/* ---------- Response page (opened from Vendors) ---------- */
// Inputs carry data-ans (or data-price for pricing lines) so the vendor page can read them back.
function inputFor(p, q, val, ro) {
  const dis = ro ? ' disabled' : '', name = 'v-' + q.id, a = ' data-ans="' + q.id + '"';
  const radio = (o, label) => '<label><input type="radio"' + a + ' name="' + name + '" value="' + E(o) + '"' + (val === o ? ' checked' : '') + dis + '> ' + E(label ?? o) + '</label>';
  switch (q.type) {
    case 'short_text': return '<input' + a + ' value="' + E(val || '') + '"' + dis + '>';
    case 'long_text': return '<textarea' + a + ' rows="3"' + dis + '>' + E(val || '') + '</textarea>';
    case 'number': return '<span class="unit-input"><input' + a + ' type="number" step="any"' + (q.min != null ? ' min="' + q.min + '"' : '') + (q.max != null ? ' max="' + q.max + '"' : '') + ' value="' + E(val ?? '') + '"' + dis + '>' + (q.unit ? '<span>' + E(q.unit) + '</span>' : '') + '</span>' + (q.min != null && q.max != null ? '<small class="hint">Between ' + q.min + ' and ' + q.max + '</small>' : '');
    case 'date': return '<input' + a + ' type="date" value="' + E(val || '') + '"' + dis + '>';
    case 'yes_no': return '<div class="choice-row">' + ['Yes', 'No'].map(o => radio(o)).join('') + '</div>';
    case 'scale': { const out = []; for (let i = q.min; i <= q.max; i++) out.push('<label><input type="radio"' + a + ' name="' + name + '" value="' + i + '"' + (val === i ? ' checked' : '') + dis + '> ' + i + '</label>'); return '<div class="choice-row">' + out.join('') + '</div>'; }
    case 'single_choice': return q.display === 'radio' ? '<div class="choice-col">' + q.options.map(o => radio(o)).join('') + '</div>' : '<select' + a + dis + '><option value="">Choose…</option>' + q.options.map(o => '<option value="' + E(o) + '"' + (val === o ? ' selected' : '') + '>' + E(o) + '</option>').join('') + '</select>';
    case 'multi_choice': return '<div class="choice-col">' + q.options.map(o => '<label><input type="checkbox"' + a + ' value="' + E(o) + '"' + ((val || []).includes(o) ? ' checked' : '') + dis + '> ' + E(o) + '</label>').join('') + '</div>';
    case 'file': return '<input type="file"' + (q.multiple ? ' multiple' : '') + ' data-q-attach="' + q.id + '"' + dis + '>';
    case 'pricing': return pricingLines(p, q).map(d => { const cur = (val || {})[d.id] || [];
      return '<div class="price-block"><h3>' + E(d.text) + (d.level ? ' ' + levelTag(d.level) : '') + '</h3><label class="field">Total (EUR)<input inputmode="decimal" data-price="' + q.id + '|' + d.id + '" value="' + E(cur[0] ?? '') + '"' + dis + '></label><label class="field">Cost breakdown<textarea data-price-note="' + q.id + '|' + d.id + '"' + dis + '>' + E(cur[1] || '') + '</textarea></label></div>'; }).join('');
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
  const vqComposer = c => '<textarea class="note-input" rows="2" placeholder="Your answer" id="ans-' + c.id + '"></textarea><div class="composer-row"><input type="file" multiple aria-label="Attach files">' + emailPreviewLink('vendorAnswer', ' data-email-vendor="' + vid + '"') + '<button type="button" class="primary" data-answer="' + vid + '|' + c.id + '">Send answer</button></div>';
  const vq = '<div id="vendor-questions">' + panel('Vendor questions' + (resp.vendorQuestions.length ? ' · ' + resp.vendorQuestions.length : ''), resp.vendorQuestions.length ? resp.vendorQuestions.map((c, k) => qaBlock('V' + (k + 1), c.q, c.by, c.date, c.files, c.a, c.aBy, c.aDate, [], vqComposer(c))).join('') : '<p class="pad" style="padding-top:0">The vendor asked no questions.</p>') + '</div>';
  if (!resp.submitted) return title('Response from ' + E(v.name), nav, reqLink + ' · in progress', crumb) + '<div class="banner info"><span><strong>Not submitted yet.</strong> Opened ' + day(s.rec.opened) + ', started ' + day(resp.started) + ', open until ' + dayY(expiry(r, s.rec)) + '. Answers appear here once ' + E(v.name) + ' submits.</span></div>' + vq;
  let n = 0;
  const sections = r.sections.map(sec => panel(E(sec.name), sec.questions.map(q => '<div class="qa"><div class="q"><span class="qn">' + (++n) + '</span><span>' + E(q.text) + '</span></div><div class="a">' + answerView(p, q, resp.answers[q.id], resp.files?.[q.id]) + vendorComment(resp.comments?.[q.id], v.name) + '</div></div>').join(''))).join('');
  const fu = '<div id="followups">' + panel('Follow-ups' + (resp.followups.length ? ' · ' + resp.followups.length : ''), resp.followups.map((f, k) => qaBlock('F' + (k + 1), f.q, f.by, f.date, f.files, f.a, f.aBy, f.aDate, f.aFiles)).join('') +
    '<div class="pad"><label class="field">Send ' + E(v.name) + ' a follow-up<textarea id="new-followup" placeholder="A question, clarification or request for more information"></textarea></label><div class="composer-row"><input type="file" multiple aria-label="Attach files">' + emailPreviewLink('vendorFollowUp', ' data-email-vendor="' + vid + '"') + '<button type="button" class="primary" data-followup="' + vid + '">Send follow-up</button></div></div>') + '</div>';
  const allFiles = [...allQs(r).flatMap(q => (resp.files?.[q.id] || []).map(f => [f, 'Answer'])), ...(resp.files?.extra || []).map(f => [f, 'Additional file']), ...resp.followups.flatMap((f, k) => (f.aFiles || []).map(x => [x, 'Follow-up F' + (k + 1)])), ...resp.vendorQuestions.flatMap((c, k) => (c.files || []).map(x => [x, 'Vendor question V' + (k + 1)]))];
  const files = panel('Files · ' + allFiles.length, allFiles.length ? table(['File', 'From', ''], allFiles.map(([f, src]) => '<tr><td><a href="#" class="file-chip plain" data-file="' + E(f.id || '') + '">' + i15(I.file) + '<span>' + E(f.name) + '</span></a></td><td>' + E(src) + '</td><td>' + E(f.size || '') + '</td></tr>')) + '<div class="subhead"><button type="button" data-file="all">' + i15(I.download) + ' Download all</button></div>' : '<p class="pad" style="padding-top:0">No files.</p>');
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
    if (!v) { S.viewId = null; return renderViews(p); }
    const mine = D.role === 'owner' || v.authorId === D.user.id || p.ownerId === D.user.id;
    return '<div class="view-head"><div><button class="link crumb" data-view-back>All custom views</button><h2 style="font-size:20px;margin:0">' + E(v.title) + '</h2>' + meta(v.by, v.date, v.renderer === 'live' ? 'live data' : 'data as of ' + dayY(v.date)) + '</div><div class="title-actions">' +
      (v.renderer === 'interactive' && D.role !== 'reader' ? '<button class="primary" data-view-state="' + v.id + '">Save values</button>' : '') + (mine && D.role !== 'reader' ? '<button data-view-remove="' + v.id + '">Delete view</button>' : '') + '</div></div>' +
      (v.summary ? '<p class="muted" style="margin:0 0 12px;font-size:14px">' + E(v.summary) + '</p>' : '') + panel('', '<div class="view-frame">' + viewBody(p, v) + '</div>');
  }
  const cols = 'grid-template-columns: minmax(240px, 2fr) 110px minmax(160px, 1fr);';
  if (!p.views.length) return '<section class="panel empty-panel"><div><h2>No custom views yet</h2><p>Ask an assistant for any view of this project, such as a CDA tracker, a bid-defence scorecard or a price chart. It is saved here for the team.</p></div>' + assistants('Create with', 'view') + '</section>';
  return list(cols, ['View', 'Type', 'Updated'], p.views.map(v => row(cols, ['<button type="button" class="item-link" data-open-view="' + v.id + '">' + E(v.title) + '</button><small class="row-sub">' + E(v.summary) + '</small>', E(v.kind), meta(v.by, v.date)])), 600) +
    '<section class="panel" style="margin-top:16px"><div class="pad"><p style="margin:0 0 10px;font-size:14px">Ask an assistant for any view of this project, such as a CDA tracker, a bid-defence scorecard or a price chart, and save it here.</p>' + assistants('Create with', 'view') + '</div></section>';
}
// Custom views come with the assistants (milestone 6); saved views render here.
// Live views render their query as a table, or as bars when grouped. Authored views (static and
// interactive) are sanitised and mounted in a shadow root by mountView() after each render.
const VIEWS = () => window.OUTSOURCE_VIEWS;
const cell = (k, x) => typeof x === 'number' ? (k === 'amount' || k === 'sum' ? money(x) : x.toLocaleString('en-GB')) : E(x ?? '');
function viewBody(p, v) {
  if (v.renderer !== 'live') return '<div class="view-host" data-view-host="' + v.id + '"></div>';
  let out;
  try { out = VIEWS().run(p.raw, v.query); } catch (e) { return '<p class="pad">This view’s query no longer works: ' + E(e.message) + '</p>'; }
  const label = k => E(k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()));
  if (out.groups) {
    const val = g => out.sum ? g.sum : g.count, max = Math.max(1, ...out.groups.map(val));
    return out.groups.length ? '<div class="pad view-bars">' + out.groups.map(g => '<div class="view-bar"><span>' + E(g.key || '—') + '</span>' + meter(val(g) / max * 100) + '<strong>' + cell(out.sum ? out.sum : 'count', val(g)) + '</strong></div>').join('') + '</div>' : '<p class="pad muted">No data yet.</p>';
  }
  return out.rows.length ? '<div class="scroll"><table class="cmp view-table"><thead><tr>' + out.fields.map(f => '<th>' + label(f) + '</th>').join('') + '</tr></thead><tbody>' +
    out.rows.map(r => '<tr>' + out.fields.map(f => '<td' + (typeof r[f] === 'number' ? ' class="num"' : '') + '>' + cell(f, r[f]) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '<p class="pad muted">No data yet.</p>';
}
function mountView() {
  const host = $('[data-view-host]'); if (!host) return;
  const v = P().views.find(x => x.id === host.dataset.viewHost); if (!v) return;
  const root = host.attachShadow({mode: 'open'});
  const style = document.createElement('style');
  style.textContent = ':host{display:block;font:14px/1.5 Inter,system-ui,sans-serif;color:#172638;padding:16px;overflow:auto}table{border-collapse:collapse}';
  root.append(style, VIEWS().sanitize(v.presentation, document));
  for (const el of root.querySelectorAll('input[id],select[id],textarea[id]')) {
    const x = v.state[el.id]; if (x === undefined) continue;
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = Boolean(x); else el.value = x;
  }
  if (v.renderer !== 'interactive' || D.role === 'reader') root.querySelectorAll('input,select,textarea').forEach(el => { el.disabled = v.renderer === 'interactive'; });
}
function viewValues() {
  const root = $('[data-view-host]')?.shadowRoot, out = {};
  for (const el of root ? root.querySelectorAll('input[id],select[id],textarea[id]') : []) out[el.id] = el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.type === 'number' && el.value !== '' ? Number(el.value) : el.value;
  return out;
}
/* ---------- Settings: the same sections, markup and icons as TrialAgents Pipeline ---------- */
const SETTINGS = ['Personal', 'App', 'Team', 'Logs', 'Billing', 'Notifications', 'Support'];
const SETTINGS_ICONS = {"Personal": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><path d=\"M3 21h18\"></path><path d=\"M6 21V7l6-4 6 4v14\"></path><path d=\"M9 9h1\"></path><path d=\"M14 9h1\"></path><path d=\"M9 13h1\"></path><path d=\"M14 13h1\"></path><path d=\"M10 21v-4h4v4\"></path></svg>", "App": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><circle cx=\"12\" cy=\"12\" r=\"3\"></circle><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z\"></path></svg>", "Team": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><circle cx=\"9\" cy=\"8\" r=\"3\"></circle><path d=\"M3.5 20a5.5 5.5 0 0 1 11 0\"></path><path d=\"M16 5.5a3 3 0 0 1 0 5.8\"></path><path d=\"M18 20a5 5 0 0 0-3.2-4.7\"></path></svg>", "Logs": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><path d=\"M3 12h4l2-7 4 14 2-7h6\"></path></svg>", "Billing": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"></rect><path d=\"M3 10h18\"></path><path d=\"M7 15h3\"></path></svg>", "Notifications": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><path d=\"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9\"></path><path d=\"M10 21h4\"></path></svg>", "Support": "<svg aria-hidden=\"true\" fill=\"none\" height=\"18\" viewBox=\"0 0 24 24\" width=\"18\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"><circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M9.5 9a2.7 2.7 0 0 1 5.2 1c0 2-2.7 2.2-2.7 4\"></path><path d=\"M12 18h.01\"></path></svg>"};
const field = (label, input) => '<label class="field">' + label + input + '</label>';
const opts = (arr, v) => arr.map(([k, l]) => '<option value="' + E(k) + '"' + (k === v ? ' selected' : '') + '>' + E(l) + '</option>').join('');
const PLAN_ORDER = ['Free', 'Premium', 'Team'];
const CHECK = '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';
// One package card (Billing, and the paid-plan prompt): name, who it is for, price, the action for this workspace, features.
function planCard(pl) {
  const cur = pl.name === D.plan, up = PLAN_ORDER.indexOf(pl.name) > PLAN_ORDER.indexOf(D.plan), featured = pl.id === 'premium';
  const action = cur ? '<span class="pkg-action pkg-current">Current plan</span>'
    : D.role !== 'owner' ? ''
    : pl.id === 'free' ? '<button type="button" class="pkg-action" data-billing-portal>Cancel in Manage billing</button>'
    : D.plan === 'Free' ? '<button type="button" class="pkg-action primary" data-plan="' + pl.id + '">Choose ' + E(pl.name) + '</button>'
    : '<button type="button" class="pkg-action' + (up ? ' primary' : '') + '" data-billing-portal>' + (up ? 'Upgrade to ' : 'Switch to ') + E(pl.name) + '</button>';
  return '<article class="pkg' + (cur ? ' is-current' : '') + (featured ? ' is-featured' : '') + '"><div class="pkg-top"><h3>' + E(pl.name) + '</h3>' + (featured ? '<span class="pkg-badge">Most popular</span>' : '') + '</div>' +
    '<p class="pkg-note">' + E(pl.note) + '</p><p class="pkg-price"><strong>' + E(pl.price) + '</strong><small>' + (pl.id === 'free' ? 'free for good' : 'per month') + '</small></p>' + action +
    '<ul class="pkg-features">' + pl.features.map(x => '<li>' + CHECK + '<span>' + E(x) + '</span></li>').join('') + '</ul></article>';
}
// Audit history comes from the server (Settings › Logs): who did what, from the app, an assistant,
// a vendor or the email worker.
const SOURCES = {web: 'App', vendor: 'Vendor', email: 'Email', system: 'System'};
async function loadLogs(more) {
  try {
    const before = more ? S.logs[S.logs.length - 1]?.id : undefined, {entries} = await C.query('logs', {search: S.logQ, ...(before ? {before} : {})});
    S.logs = more ? [...S.logs, ...entries] : entries; S.logsMore = entries.length === 50;
  } catch (e) { S.logs = []; notify(e.message); }
  if (S.view === 'settings') render();
}
const logTarget = e => [D.projects.find(p => p.id === e.project_id)?.name, e.details?.vendor || e.details?.title || e.details?.name || e.details?.email].filter(Boolean).join(' · ') || 'Details';
// Each assistant's connection to Outsource, on the website (Intel's /api/account/<assistant>?product=outsource):
// its status, and Disconnect, which revokes that assistant's access to Outsource only. Nothing shows if it cannot load.
const CONN = {};
function connection(n) {
  if (!(n in CONN)) {
    CONN[n] = null;
    fetch('/api/account/' + n.toLowerCase() + '?product=outsource', {credentials: 'same-origin'}).then(r => r.ok ? r.json() : null)
      .then(j => { CONN[n] = typeof j?.connected === 'boolean' ? j.connected : undefined; if (S.view === 'settings') render(); }, () => { CONN[n] = undefined; });
  }
  return CONN[n] === true ? '<p class="muted conn-line">Connected · <button type="button" class="text-link" data-disconnect="' + E(n) + '">Disconnect</button></p>'
    : CONN[n] === false ? '<p class="muted conn-line">Not connected</p>' : '';
}
async function disconnect(t, n) {
  if (!await askFirst('Disconnect ' + n + ' from Outsource? ' + n + ' will need your permission again before it can use your workspace.', 'Disconnect')) return;
  return act(t, async () => {
    const r = await fetch('/api/account/' + n.toLowerCase() + '?product=outsource', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({confirm: true})});
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Disconnection could not be completed. Try again.');
    CONN[n] = false; render();
  }, n + ' disconnected');
}
function personalPanel() {
  if (!S.account) { S.account = {loading: true}; C.query('account.read').then(a => { S.account = a; render(); }, e => { S.account = {error: e.message}; render(); }); }
  const a = S.account;
  if (a.loading) return panel('Your account', '<p class="pad">Loading…</p>');
  if (a.error) return panel('Your account', '<div class="pad"><p class="drawer-lead">' + E(a.error) + '</p><button type="button" data-open-app>Open on outsource.trialagents.com</button></div>');
  return panel('Email address', '<div class="pad account-email"><strong>' + E(a.email) + '</strong><small class="muted">Your sign-in and notification email</small></div>') +
    panel('Personal details', '<form class="pad gearform" data-save-account><div class="grid">' + field('First name', '<input name="firstName" value="' + E(a.firstName) + '" required maxlength="80">') + field('Last name', '<input name="lastName" value="' + E(a.lastName) + '" required maxlength="80">') + '</div>' +
      field('Organization', '<input name="organization" value="' + E(a.organization) + '" maxlength="160" placeholder="Company or institution">') + '<button type="submit" class="primary">Save details</button></form>') +
    panel('Password and sign-in', '<div class="pad"><p class="drawer-lead">Change your password or email on the website.</p><button type="button" data-open-app>Open on outsource.trialagents.com</button></div>');
}
function supportPanel() {
  const link = (url, label) => '<button type="button" data-open-link="' + E(url) + '">' + E(label) + '</button>';
  return panel('Contact support', S.supportSent ? '<div class="pad"><p class="drawer-lead"><strong>Message received.</strong> We will reply to ' + E(D.user.email) + '.</p><button type="button" data-support-again>Send another message</button></div>'
      : '<form class="pad gearform" data-support><label class="field">Your message<textarea name="message" rows="6" required maxlength="5000" placeholder="Tell us what you need help with"></textarea></label><p class="muted mail-from">We reply to ' + E(D.user.email) + '.</p><button type="submit" class="primary">Send message</button></form>') +
    panel('Legal', '<div class="pad"><p class="drawer-lead">TrialAgents policies for Outsource.</p><div class="example-actions">' + link('https://outsource.trialagents.com/privacy', 'Privacy Policy') + link('https://outsource.trialagents.com/terms', 'Terms of Service') + link('https://outsource.trialagents.com/support', 'Help and support') + link('mailto:contact@trialagents.com', 'contact@trialagents.com') + '</div></div>');
}
function renderSettings() {
  const tab = S.settingsTab;
  const menu = '<div class="pipeline-settings"><nav class="settings-tabs" aria-label="Settings sections">' + SETTINGS.map(n => '<button type="button" data-settings-section="' + n + '" aria-pressed="' + (tab === n) + '" class="' + (tab === n ? 'active' : '') + '">' + SETTINGS_ICONS[n] + n + '</button>').join('') + '</nav></div>';
  let body = '';
  // On the website these are the shared TrialAgents account pages; an assistant's panel cannot open them, so it shows its own.
  if ((tab === 'Personal' || tab === 'Support') && !HOST) body = '<iframe class="account-frame" title="' + tab + '" src="/pipeline-account?tab=' + (tab === 'Support' ? 'support' : 'account') + '"></iframe>';
  if (tab === 'Personal' && HOST) body = personalPanel();
  if (tab === 'Support' && HOST) body = supportPanel();
  if (tab === 'App') {
    const st = D.settings, owner = D.role === 'owner', dis = owner ? '' : ' disabled';
    body = (owner ? '' : '<div class="banner info"><span>Only the workspace owner changes these settings.</span></div>') +
      panel('Sender name', '<form class="pad gearform" data-save-sender>' + field('Organization name', '<input name="org" data-org-name value="' + E(D.sponsor || '') + '" placeholder="' + E(D.user.name) + '"' + dis + '>') + '<p class="muted mail-from" data-from-line>Emails come from <strong>' + E(MAIL().senderName(D.sponsor, D.user.name)) + '</strong> &lt;' + MAIL().ADDRESS + '&gt;. Without an organization name, your name is used.</p><button type="submit" class="primary"' + dis + '>Save sender name</button></form>') +
      panel('Request defaults', '<form class="pad gearform" data-save-settings>' + field('Currency', '<select name="currency"' + dis + '>' + opts(['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'AUD', 'JPY'].map(x => [x, x]), st.currency) + '</select>') + field('Date format', '<select name="dateFormat"' + dis + '>' + opts([['short', '23 Nov'], ['dmy', 'DD/MM/YYYY'], ['mdy', 'MM/DD/YYYY'], ['iso', 'YYYY-MM-DD']], st.dateFormat) + '</select>') +
        field('Requests open for (weeks)', '<input type="number" name="weeks" min="1" max="26" value="' + st.weeks + '"' + dis + '>') + field('Remind vendors before a request closes (days)', '<input type="number" name="remindDays" min="0" max="14" value="' + st.remindDays + '"' + dis + '>') + '<button type="submit" class="primary"' + dis + '>Save settings</button></form>') +
      '<div class="assistant-settings-cards">' + (HOST ? panel(HOST.assistant, '<div class="pad"><p>You are using Outsource inside ' + HOST.assistant + ', signed in as ' + E(D.user.email) + '. ' + HOST.assistant + ' works within your role in this workspace, and you review anything sent to vendors. Disconnect it in Settings › App on the website.</p><button type="button" data-open-app>Open on outsource.trialagents.com</button></div>')
        : ASSISTANTS.map(n => panel(n, '<div class="pad"><p>Use Outsource inside ' + n + '. With your permission, ' + n + ' can draft scopes, requests and follow-ups, find vendors in the TrialAgents CRO directory, draft ratings for you to review and save custom views. You review anything sent to vendors.</p>' + connection(n) + assistantButton(n, 'Open in') + '</div>')).join('')) + '</div>';
  }
  if (tab === 'Team') {
    const owner = D.role === 'owner';
    if (owner && !S.teamLoaded) { S.teamLoaded = true; C.team().then(render, e => notify(e.message)); }
    const invite = !owner ? '<p class="pad">Only the workspace owner invites members.</p>' : teamPlan() ? '<form class="pad gearform" data-invite>' + field('Email', '<input type="email" name="email" required>') + field('Access', '<select name="role"><option value="editor">Editor</option><option value="reader">Read only</option></select>') + '<div class="composer-row">' + emailPreviewLink('teamInvite') + '<button class="primary">Send invitation</button></div></form>'
      : HOST ? '<div class="pad team-offer"><p>Inviting editors and read-only members is not included in this workspace’s plan. ' + PLAN_OWNER + '</p></div>'
      : '<div class="pad team-offer"><p>Inviting editors and read-only members needs the Team plan.</p><button type="button" class="primary" data-settings-go="Billing">See plans</button></div>';
    body = panel('Members', table(['Member', 'Access'], D.team.map(m => '<tr><td>' + meta(m.name) + '<small class="row-sub">' + E(m.email) + '</small></td><td>' + (m.key === 'owner' || !owner ? E(m.role) : '<select class="stage-select" data-member="' + E(m.id) + '" aria-label="Access for ' + E(m.name) + '">' + opts([['editor', 'Editor'], ['reader', 'Read only'], ['remove', 'Remove member']], m.key) + '</select>') + '</td></tr>'))) +
      panel('Invite team members', invite) + (owner ? panel('Pending invitations', D.invitations.length ? table(['Recipient', 'Access', ''], D.invitations.map(i => '<tr><td>' + E(i.email) + '<small class="row-sub">Expires ' + dayY(i.expires) + '</small></td><td>' + E(i.role) + '</td><td><button type="button" data-revoke="' + E(i.id) + '">Revoke</button></td></tr>')) : '<p class="pad">No pending invitations.</p>') : '');
  }
  if (tab === 'Logs') {
    if (!S.logs) { S.logs = []; S.logsLoading = true; loadLogs().finally(() => { S.logsLoading = false; }); }
    const rows = S.logs, time = d => dayY(C.iso(d)) + ' ' + new Date(d).toTimeString().slice(0, 5);
    body = '<form class="filters" data-filter-logs><label>Search activity<input name="query" value="' + E(S.logQ) + '" placeholder="Member, action or record"></label><button>Search</button></form>' +
      panel('Audit history', S.logsLoading && !rows.length ? '<p class="pad">Loading…</p>' : rows.length ? table(['Time', 'Member', 'Source', 'Action', 'Details'], rows.map(e => '<tr><td>' + time(e.happened_at) + '</td><td>' + E(e.actor_name) + '</td><td>' + E(SOURCES[e.source] || e.source) + '</td><td>' + E(e.action) + '</td><td><details><summary>' + E(logTarget(e)) + '</summary><pre>' + E(JSON.stringify(e.details, null, 2)) + '</pre></details></td></tr>')) + (S.logsMore ? '<div class="subhead"><button type="button" data-logs-more>Older entries</button></div>' : '') : '<p class="pad">No activity matches.</p>');
  }
  // Inside an assistant the plan is stated, never sold: no plans, prices or plan buttons (they stay on the website).
  if (tab === 'Billing' && HOST) body = panel('Plan', '<div class="pad"><p class="drawer-lead">This workspace is on ' + E(D.plan) + '.</p><p>' + (canSend() ? 'Its plan includes sending email to vendors.' : 'Projects, scope, vendor lists, draft requests and ratings are available. Sending email to vendors is not included in this workspace’s plan.') + ' ' + PLAN_OWNER + '</p></div>');
  else if (tab === 'Billing') {
    const owner = D.role === 'owner', b = D.billing || {}, cur = D.plans.find(x => x.name === D.plan);
    const status = D.plan === 'Free' ? '' : '<div class="pkg-status"><span><strong>' + E(cur.name) + ' · ' + E(cur.price) + ' per month</strong>' + (D.renews ? '<small>Paid through ' + dayY(D.renews) + '</small>' : '') + '</span>' + (owner ? '<button type="button" data-billing-portal>Manage billing</button>' : '') + '</div>';
    body = (owner ? '' : '<div class="banner info"><span>You are on ' + E(D.plan) + '. Only the workspace owner manages billing.</span></div>') +
      (owner && b.suspended && b.customer ? '<div class="banner warn"><span>Your subscription is not active. Update the payment method or plan in Manage billing.</span><button type="button" data-billing-portal>Manage billing</button></div>' : '') +
      '<section class="pkg-section" aria-labelledby="pkg-title"><div class="pkg-head"><div><span class="pkg-eyebrow">Outsource plans</span><h2 id="pkg-title">Plan for free. Pay when you send.</h2>' +
      '<p>Projects, scope, vendor lists and draft requests are free. Sending requests, reminders and follow-ups to vendors needs Premium or Team. Monthly plans you can cancel any time; payments are handled by Stripe.</p></div>' + status + '</div>' +
      '<div class="pkg-grid">' + D.plans.map(planCard).join('') + '</div></section>';
  }
  if (tab === 'Notifications') {
    const T = MAIL().T, row = (key, ctrl) => '<div class="mail-pref"><span><strong>' + E(T[key].label || T[key].subject(mailCtx(key)).replace(/:.*/, '')) + '</strong><small>' + E(T[key].when) + '</small></span><span class="mail-ctrl">' + emailPreviewLink(key, '', 'Preview') + ctrl + '</span></div>';
    const names = {vendorInvite: 'Request invitation', vendorReminder: 'Reminder', vendorResend: 'Request reopened', vendorDeactivated: 'Request closed', vendorAnswer: 'Answer to a question', vendorFollowUp: 'Follow-up', vendorReceipt: 'Response receipt', vendorAward: 'Award notice', vendorNonSelection: 'Outcome notice', teamInvite: 'Team invitation'};
    const fixed = key => row(key, '<small class="mail-always">Always sent</small>').replace(/<strong>[^<]*<\/strong>/, '<strong>' + names[key] + '</strong>');
    body = '<section class="panel"><p class="pad mail-sender">' + icon(I.mail || I.requests) + '<span>Every email comes from <strong>' + E(MAIL().senderName(D.sponsor, D.user.name)) + '</strong> &lt;' + MAIL().ADDRESS + '&gt;. Emails to vendors reply to the person who sent them. <button type="button" class="text-link" data-settings-section="App">Change the sender name</button></span></p></section>' +
      panel('Email me when', '<form class="pad gearform" data-save-prefs>' + PREFS.map(([k, key]) => row(key, '<input type="checkbox" role="switch" data-pref="' + k + '"' + (D.prefs[k] ? ' checked' : '') + ' aria-label="' + E(T[key].label) + '">')).join('') + '<button type="submit" class="primary">Save preferences</button></form>') +
      panel('Emails to vendors', '<p class="pad muted panel-lead">Sent when you or a vendor act, never on their own. You see the message before anything is sent.</p><div class="pad gearform mail-list">' + VENDOR_MAILS.map(fixed).join('') + '</div>') +
      panel('Emails to your team', '<div class="pad gearform mail-list">' + fixed('teamInvite') + '</div>');
  }
  return '<div class="title"><h1>Settings</h1></div><div class="settings-page">' + menu + '<div class="settings-sections">' + body + '</div></div>';
}

/* ---------- Vendor page: /r/<token>, and Preview as vendor from a request ---------- */
// The vendor page renders VX, the request as respond.mjs `open` returns it. The preview builds the
// same shape from the request being viewed or edited, read-only, and saves nothing.
function previewContext() {
  const p = P(), r = S.draft || R(p, S.reqId) || p.requests[0];
  return {preview: true, org: org(), vendor: 'the vendor', contact: {name: ''}, state: 'open', openUntil: addDays(D.today, (r.weeks || D.settings.weeks) * 7), overview: scopeOverview(p),
    request: r, response: null, messages: [], uploads: [], declined: null};
}
const chips = list => (list || []).map(f => typeof f.size === 'number' ? C.chip(f) : f);
function renderSupplier() {
  const x = S.preview ? previewContext() : VX, r = x.request, o = x.overview, vp = {scope: {deliverables: o.deliverables}};
  const open = x.state === 'open', ro = x.preview || !open, done = x.state === 'submitted';
  const resp = x.response || {answers: {}, comments: {}, files: {}}, qs = x.messages.filter(m => m.kind === 'question'), fus = x.messages.filter(m => m.kind === 'followup');
  const due = C.iso(x.openUntil), iso = C.iso;
  const bar = x.preview ? '<div class="preview-bar">' + i15(I.eye) + '<span>Vendor preview: what a vendor sees when it opens this request. Nothing here is saved or sent.</span><button type="button" class="primary" data-return-app>' + i15(I.back) + ' Return to app</button></div>' : '';
  const tabs = [['overview', 'Overview'], ...(r.instructions ? [['instructions', 'Instructions']] : []), ...r.sections.map(s => [s.id, s.name]), ['questions', done ? 'Questions and follow-ups' : 'Questions', (qs.length + fus.length) || '']];
  if (!tabs.some(t => t[0] === S.sup.tab)) S.sup.tab = 'overview';
  const status = done ? '<div class="banner good"><span><strong>Submitted ' + dayY(iso(resp.submitted)) + (resp.submittedBy ? ' by ' + E(resp.submittedBy) : '') + '.</strong> ' + E(x.org) + ' can now see your answers and may send follow-ups.</span></div>'
    : x.state === 'declined' ? '<div class="banner warn"><span>You declined this request on ' + dayY(iso(x.declined?.date)) + '. ' + E(x.org) + ' has been told.</span></div>'
    : x.state === 'expired' ? '<div class="banner warn"><span>This request closed on ' + dayY(due) + '. Ask ' + E(x.org) + ' to reopen it if you still want to respond.</span></div>' : '';
  let body = '';
  if (S.sup.tab === 'overview') body = panel('', overviewSection(o, {...r, due, attachments: chips(r.attachments)}, x.org)) + (open && !x.preview ? panel('Not able to respond?', '<div class="pad" style="padding-top:0"><label class="field">Reason, shared with ' + E(x.org) + '<textarea id="decline-reason"></textarea></label><button type="button" data-sup-decline>Decline this request</button></div>') : '');
  else if (S.sup.tab === 'instructions') body = panel('', '<p class="pad">' + E(r.instructions) + '</p>');
  else if (S.sup.tab === 'questions') {
    const reply = f => x.preview ? '' : '<textarea class="note-input" rows="2" placeholder="Your reply" id="reply-' + f.id + '"></textarea><div class="composer-row"><input type="file" multiple aria-label="Attach files"><button type="button" class="primary" data-sup-reply="' + f.id + '">Send reply</button></div>';
    body = (open && !x.preview ? panel('Ask ' + E(x.org) + ' a question', '<div class="pad" style="padding-top:0"><label class="field">Your question<textarea id="ask-text" placeholder="Ask about the scope, a question or the format"></textarea></label><div class="composer-row"><input type="file" multiple aria-label="Attach files" id="ask-files"><button type="button" class="primary" data-sup-ask>Send question</button></div><p class="muted" style="font-size:13px">You can ask questions until you submit. After that, ' + E(x.org) + ' may send you follow-ups.</p></div>') : '') +
      panel('Your questions', qs.map((c, k) => qaBlock('V' + (k + 1), c.body, c.by_name, iso(c.at), chips(c.files), c.answer, c.answer_name ? x.org : '', iso(c.answer_at), chips(c.answer_files))).join('') || '<p class="pad">None yet.</p>') +
      (done ? panel('Follow-ups from ' + E(x.org), fus.map((f, k) => qaBlock('F' + (k + 1), f.body, f.by_name, iso(f.at), chips(f.files), f.answer, f.answer_name, iso(f.answer_at), chips(f.answer_files), reply(f))).join('') || '<p class="pad" style="padding-top:0">None yet.</p>') : '');
  } else {
    const idx = r.sections.findIndex(s => s.id === S.sup.tab), sec = r.sections[idx], offset = r.sections.slice(0, idx).reduce((n, s) => n + s.questions.length, 0), dis = ro ? ' disabled' : '';
    body = panel('', sec.questions.map((q, i) => { const cm = resp.comments?.[q.id] || '';
      return '<div class="qa vq"><div class="vq-head"><span class="qn">' + (offset + i + 1) + '</span><span class="vq-text">' + E(q.text) + (q.required === false ? ' <small class="muted">(optional)</small>' : '') + (q.help ? '<small class="type-line">' + E(q.help) + '</small>' : '') + '</span><span class="vq-tools">' +
        (q.type !== 'file' ? '<label class="icon-btn" title="Attach files"><input type="file" multiple hidden data-q-attach="' + q.id + '"' + dis + '>' + icon(I.clip) + '<span class="sr">Attach files</span></label>' : '') +
        '<button type="button" class="icon-btn' + (cm ? ' on' : '') + '" title="Add a comment" aria-expanded="' + !!cm + '" data-q-comment="' + q.id + '"' + dis + '>' + icon(I.comment) + '<span class="sr">Add a comment</span></button></span></div>' +
        '<div class="vq-input">' + inputFor(vp, q, resp.answers?.[q.id], ro) + '<div class="q-files" id="qf-' + q.id + '">' + fileChips([...chips(resp.files?.[q.id]), ...(S.sup.pending[q.id] || []).map(f => ({name: f.name, size: C.size(f.size)}))]) + '</div><label class="q-comment" id="qc-' + q.id + '"' + (cm ? '' : ' hidden') + '><span class="label">Comment</span><textarea rows="2" placeholder="Add context for ' + E(x.org) + ', for example an assumption behind your answer"' + dis + '>' + E(cm) + '</textarea></label></div></div>'; }).join(''));
  }
  const dock = x.preview || !open ? '' : '<div class="workspace-access-dock"><div class="workspace-access workspace-access-docked"><p>' + (x.response ? 'Draft saved' : 'Not started') + ' · open until ' + dayY(due) + '</p><button type="button" data-sup-save>Save draft</button><button type="button" data-sup-submit>Submit response</button></div></div>';
  return bar + intel('<div class="supplier-content"><h2 class="combined-table-title">' + E(r.title) + '</h2><p class="supplier-meta">From ' + E(x.org) + ' · ' + E(o.project) + (x.preview ? '' : ' · Responding as ' + E(x.vendor)) + '</p>' + tabStrip(tabs, S.sup.tab, 'data-sup-tab') + '<div style="margin-top:16px">' + status + body + '</div>' + dock + '</div>');
}
// Reads the answers and comments on the open section, in the shapes rules.mjs checks.
function readSection() {
  const sec = VX?.request.sections.find(s => s.id === S.sup.tab);
  if (!sec || VX.state !== 'open') return null;
  const answers = {}, comments = {};
  for (const q of sec.questions) {
    const els = $$('[data-ans="' + q.id + '"]');
    if (q.type === 'pricing') {
      const v = {};
      for (const i of $$('[data-price^="' + q.id + '|"]')) {
        const d = i.dataset.price.split('|')[1], n = i.value.replace(/[\s,€]/g, ''), note = $('[data-price-note="' + q.id + '|' + d + '"]').value.trim();
        if (n !== '' || note) v[d] = [n === '' ? null : Number(n), note];
      }
      answers[q.id] = Object.keys(v).length ? v : null;
    } else if (q.type === 'multi_choice') { const l = els.filter(e => e.checked).map(e => e.value); answers[q.id] = l.length ? l : null; }
    else if (['yes_no', 'scale'].includes(q.type) || (q.type === 'single_choice' && q.display === 'radio')) { const c = els.find(e => e.checked); answers[q.id] = c ? (q.type === 'scale' ? Number(c.value) : c.value) : null; }
    else if (q.type === 'number') answers[q.id] = els[0].value === '' ? null : Number(els[0].value);
    else if (q.type !== 'file') answers[q.id] = els[0]?.value.trim() || null;
    const cm = $('#qc-' + q.id + ' textarea'); if (cm) comments[q.id] = cm.value.trim();
  }
  return {answers, comments};
}
async function saveVendor() {
  const data = readSection() || {answers: {}, comments: {}}, files = {};
  for (const [qid, list] of Object.entries(S.sup.pending)) if (list.length)
    files[qid] = [...(VX.response?.files?.[qid] || []).map(f => ({id: f.id})), ...(await C.readFiles(list)).map(f => ({name: f.name, url: f.url}))];
  if (!Object.keys(data.answers).length && !Object.keys(data.comments).length && !Object.keys(files).length) return;
  await C.vendor('save', TOKEN, {...data, files}, true);
  S.sup.pending = {};
  VX = await C.vendor('open', TOKEN);
}
const reopen = async () => { VX = await C.vendor('open', TOKEN); render(); };
function renderVendorError(e) {
  document.body.classList.add('supplier'); $('#rail').innerHTML = '';
  $('#app').innerHTML = intel('<div class="supplier-content"><section class="panel signin"><div class="pad"><h2 style="font-size:20px">' + (e.status === 403 ? 'Sign in with the invited email' : 'This request is not available') + '</h2><p>' + E(e.message) + '</p>' +
    (e.status === 403 ? '<p>The request was sent to named contacts. Sign out and sign in, or create a TrialAgents account, with the email address the invitation reached.</p>' : '') + '<button type="button" class="primary" data-sup-signout>Sign out</button></div></section></div>');
}
/* ---------- Emails (templates in emails.js; the prototype previews them, it sends nothing) ---------- */
const MAIL = () => window.OUTSOURCE_EMAILS;
const PREFS = [['response', 'teamResponse'], ['question', 'teamQuestion'], ['followup', 'teamFollowUpReply'], ['declined', 'teamDeclined'], ['closing', 'teamClosing'], ['weekly', 'teamWeekly'], ['owner', 'teamOwner']];
const VENDOR_MAILS = ['vendorInvite', 'vendorReminder', 'vendorResend', 'vendorDeactivated', 'vendorAnswer', 'vendorFollowUp', 'vendorReceipt', 'vendorAward', 'vendorNonSelection'];
const emailPreviewLink = (key, extra = '', label = 'Preview email') => '<button type="button" class="text-link mail-link" data-email-preview="' + key + '"' + extra + '>' + icon(I.mail || I.requests) + ' ' + label + '</button>';
// Context for a template: the open project, a vendor and request where known, and the text being edited.
function mailCtx(key, vid, rid) {
  const p = P(), x = vid && recipientOf(p, vid), r = (rid && R(p, rid)) || x?.r || p.requests[0] || {title: 'Proposal request', weeks: 4, sections: []};
  const v = vid ? V(p, vid) : p.vendors.find(o => o.contacts?.length) || {name: 'Lumen Clinical', contacts: [{name: 'Lucía Ferrer'}]};
  const resp = vid && respOf(p, vid), rec = x?.rec, vq = resp?.vendorQuestions?.[0], fu = resp?.followups?.find(f => f.a) || resp?.followups?.[0];
  const close = rec?.sent ? expiry(r, rec) : addDays(D.today, (r.weeks || 4) * 7), subs = p.requests.flatMap(q => q.recipients).length;
  const msgBox = $('#drawer[open] #msg-body') || $('#drawer[open] #send-msg');
  return {org: (D.sponsor || '').trim(), user: D.user.name, userEmail: D.user.email, vendor: v.name, contact: v.contacts?.[0]?.name === 'General' ? 'team' : (v.contacts?.[0]?.name || '').split(' ')[0], project: p.name, request: r.title,
    openUntil: dayY(close), link: 'https://outsource.trialagents.com/r/' + (r.id || 'r1'), message: msgBox ? msgBox.value : '', started: !!resp, automatic: !msgBox && key === 'vendorReminder',
    question: (key === 'vendorFollowUp' || key === 'teamFollowUpReply') ? (($('#new-followup')?.value || '').trim() || fu?.q || 'Please confirm the bed capacity for a repeated cohort.') : (vq?.q || 'Can the bioanalysis report be delivered in two parts?'),
    answer: key === 'teamFollowUpReply' ? (fu?.a || 'Yes, two further beds are available as overflow.') : (vq && $('#ans-' + vq.id)?.value.trim()) || vq?.a || 'Yes. Please describe both parts in your timeline.',
    asked: vq?.by || v.contacts?.[0]?.name || '', reason: rec?.declined?.[1] || 'Our unit is fully booked until Q3 2027.', date: dayY(resp?.submitted || D.today), by: resp?.by || v.contacts?.[0]?.name || '',
    answers: r.sections ? allQs(r).length + ' of ' + allQs(r).length : '', files: resp ? plural((resp.files || []).length, 'file') : '', progress: submitted(p).length + ' of ' + plural(subs, 'vendor'),
    role: $('[data-invite] select')?.value || 'Editor', expires: dayY(addDays(D.today, 14)), items: [[p.name, [['Responses to assess', String(submitted(p).filter(q => needsAssessing(p, q)).length)], ['Open vendor questions', String(openVQ(p).length)], ['Requests closing this week', String(p.requests.flatMap(q => q.recipients.map(rc => [q, rc])).filter(([q, rc]) => isOpen(reqStatus(p, rc.vendorId)) && daysTo(expiry(q, rc)) <= 7).length)]]]]};
}
function emailPreview(key, vid, rid) {
  const c = mailCtx(key, vid, rid);
  const m = MAIL().render(key, c, $('link[rel=icon]')?.href || ''), t = MAIL().T[key];
  let dlg = $('#mailpreview');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'mailpreview'; dlg.className = 'mail-preview'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-mail-close]')) dlg.close(); }); }
  const to = t.audience === 'vendor' ? (V(P(), vid)?.contacts?.[0] || {name: 'Lucía Ferrer', email: 'lucia.ferrer@lumen.example'}) : key === 'teamInvite' ? {name: '', email: $('[data-invite] input[type=email]')?.value || 'sam@example.com'} : D.user;
  dlg.innerHTML = '<div class="mail-head"><div class="line"><h2>' + E(m.subject) + '</h2><button type="button" data-mail-close aria-label="Close">✕</button></div><dl class="mail-meta"><dt>From</dt><dd>' + E(m.from.replace(/"/g, '')) + '</dd>' + (m.replyTo ? '<dt>Reply to</dt><dd>' + E(m.replyTo) + '</dd>' : '') + '<dt>To</dt><dd>' + E((to.name ? to.name + ' <' : '') + to.email + (to.name ? '>' : '')) + '</dd><dt>Sent</dt><dd>' + E(t.when) + '</dd></dl></div><iframe title="Email preview" sandbox=""></iframe>';
  dlg.querySelector('iframe').srcdoc = m.html;
  if (!dlg.open) dlg.showModal();
}

/* ---------- Drawers ---------- */
function drawer(heading, body, actions, opts = {}) {
  const d = $('#drawer'); d.dataset.vendor = ''; d.classList.toggle('modal', !!opts.modal);
  d.innerHTML = '<div class="grip"></div><form id="editform"><div class="line"><h2>' + heading + '</h2><button type="button" data-close aria-label="Close">✕</button></div>' + body + (actions ? '<div class="save"><button type="button" class="cancel" data-close>Cancel</button>' + actions + '</div>' : '') + '</form>';
  if (!d.open) d.showModal();
}
const closeDrawer = () => $('#drawer').open && $('#drawer').close();
function messageDrawer(kind, rid, vid) {
  const p = P(), r = R(p, rid), rec = r.recipients.find(x => x.vendorId === vid), v = V(p, vid), first = firstOf(contact(p, rec.to[0]));
  const sign = '\n\nKind regards,\n' + D.user.name + '\n' + org();
  const t = {
    remind: ['Send reminder', 'Reminder: ' + r.title, 'Dear ' + first + ',\n\nThis is a reminder that our ' + r.title + ' is open until ' + dayY(expiry(r, rec)) + '. You can answer and ask us questions through the link in your invitation.' + sign, 'Send reminder'],
    deactivate: ['Deactivate request', r.title + ' closed', 'Dear ' + first + ',\n\nWe have closed our ' + r.title + ' for ' + v.name + '. Thank you for your time and interest.' + sign, 'Deactivate and send'],
    resend: ['Resend request', r.title + ' from ' + org(), 'Dear ' + first + ',\n\nWe are sending our ' + r.title + ' to ' + v.name + ' again. It is open for ' + r.weeks + ' weeks, until ' + dayY(addDays(D.today, r.weeks * 7)) + '. You can answer and ask us questions through the link below.' + sign, 'Resend'],
  }[kind];
  drawer(t[0] + ' · ' + E(v.name), (kind === 'deactivate' ? '<p style="font-size:14px">' + E(v.name) + ' will no longer be able to open the request. You can resend it later.</p>' : kind === 'resend' ? '<p style="font-size:14px">The same request opens again for ' + r.weeks + ' weeks.</p>' : '') +
    '<h3 class="sub-h">To</h3>' + v.contacts.filter(c => rec.to.includes(c.id)).map(c => '<label class="send-contact" style="margin-left:0"><input type="checkbox" checked disabled> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') +
    '<label class="field">Message<textarea rows="9" id="msg-body">' + E(t[2]) + '</textarea></label>' + emailPreviewLink({remind: 'vendorReminder', deactivate: 'vendorDeactivated', resend: 'vendorResend'}[kind], ' data-email-vendor="' + vid + '" data-email-request="' + rid + '"') + '<p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p>', '<button type="button" class="primary" data-send-message="' + kind + '|' + rid + '|' + vid + '">' + t[3] + '</button>');
}
// Selected / Not selected from Vendors or the vendor panel. The email is off until the user ticks it.
function outcomeDrawer(vid, seg, noticeOnly) {
  const p = P(), v = V(p, vid), x = recipientOf(p, vid), first = firstOf(contact(p, x.rec.to[0])), sel = seg === 'Selected';
  const sign = '\n\nKind regards,\n' + D.user.name + '\n' + org();
  const text = sel ? 'Dear ' + first + ',\n\nWe are pleased to tell you that ' + org() + ' has selected ' + v.name + ' for ' + p.name + '. We will contact you shortly about the contract and kick-off.' + sign
    : 'Dear ' + first + ',\n\nThank you for responding to our ' + x.r.title + '. After careful review, we have decided not to continue with ' + v.name + ' for ' + p.name + '. We appreciate the time your team put into the response.' + sign;
  const label = noticeOnly ? 'Send ' + (sel ? 'award' : 'non-selection') + ' notice' : 'Mark as ' + seg;
  drawer(E(label) + ' · ' + E(v.name), (noticeOnly ? '<input type="checkbox" data-outcome-email checked hidden>' : '<p style="font-size:14px">' + E(v.name) + ' moves to ' + segDot(seg) + ' ' + E(seg) + '. ' + (sel ? 'This does not record an award; use <em>Record award</em> on Assessment for the decision and its approver.' : 'Its response stays available to you.') + '</p>' +
    '<label class="toggle outcome-opt"><input type="checkbox" data-outcome-email> Email ' + E(v.name) + ' that it has ' + (sel ? 'been selected' : 'not been selected') + '</label>') +
    '<div data-outcome-part' + (noticeOnly ? '' : ' hidden') + '><h3 class="sub-h">To</h3>' + v.contacts.filter(c => x.rec.to.includes(c.id)).map(c => '<label class="send-contact" style="margin-left:0"><input type="checkbox" checked disabled> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') +
    '<label class="field">Message<textarea rows="10" id="msg-body">' + E(text) + '</textarea></label>' + emailPreviewLink(sel ? 'vendorAward' : 'vendorNonSelection', ' data-email-vendor="' + vid + '"') + '<p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p></div>',
    '<button type="button" class="primary" data-confirm-outcome="' + vid + '|' + seg + (noticeOnly ? '|notice' : '') + '" data-label="' + label + '">' + label + '</button>');
}
// what: 'Requests are sent'; rest: what the user can still do. Inside an assistant: a neutral statement, no plans or buttons.
const PLAN_OWNER = 'The workspace owner manages the plan in the Outsource web app.';
function planGate(what, rest = '') {
  if (HOST) return drawer('Sending is not included', '<p style="font-size:14px">This workspace’s plan does not include sending email to vendors. ' + (rest ? rest + ' ' : '') + 'Projects, scope, vendor lists, draft requests and ratings stay available, and you can preview any request as a vendor. ' + PLAN_OWNER + '</p>', '', {modal: true});
  drawer('Sending needs a paid plan', '<p style="font-size:14px">' + what + ' from Premium or Team.' + (rest ? ' ' + rest : '') + ' Projects, scope, vendor lists and draft requests stay free; you can also preview any request as a vendor.</p><div class="pkg-grid compact">' + D.plans.slice(1).map(planCard).join('') + '</div>', '<button type="button" data-settings-go="Billing">Compare plans in Billing</button>');
}
function handoff(name, kind) {
  // The header and Settings can open a published listing even in an empty workspace.
  const listing = LISTINGS[name];
  if (!HOST && listing) {
    window.open(listing, '_blank', 'noopener');
    if (!kind) return;
  }
  const p = P();
  const prompts = {
    vendors: 'Suggest vendors for “' + p.name + '”, using the TrialAgents CRO directory where it covers the scope and other sources for the rest. Check each against the scope’s qualifications, cite the source for every check and mark gaps Unknown. Add them to Vendors on the longlist for my review.',
    scope: p.scope.summary ? 'Review the scope for “' + p.name + '” and draft missing milestones, deliverables, qualifications and assessment criteria. Save it as a draft for my review.'
      : 'Draft the scope for “' + p.name + '”' + (p.description ? ' (' + p.description + ')' : '') + ': summary, geography, milestones, the deliverables, the qualifications a vendor needs for this specific project, and assessment criteria. Ask me what you need to know first, then save it for my review.',
    assess: 'Draft ratings for the responses in “' + p.name + '” against the scope’s criteria, each with a one-line comment. Leave ratings I have already made unchanged; I will review yours.',
    view: 'Create a custom view for “' + p.name + '” and save it to the project.',
    request: 'Draft a request for “' + p.name + '” from its scope: sections of typed questions (text, number with range, date, choose one or several, yes/no, file, pricing) that test the project’s deliverables and qualifications. Save it as a draft for my review; do not send it.',
  };
  // In a panel the request goes straight into the chat; if the host declines, it is offered to copy instead.
  if (HOST) { const text = prompts[kind] || 'Help me with “' + p.name + '” in TrialAgents Outsource.'; return HOST.ask(text).catch(() => copyDrawer(HOST.assistant, text)); }
  const text = prompts[kind] || 'Open TrialAgents Outsource for “' + p.name + '”.';
  // For a task, keep the request ready to paste into the new chat.
  if (listing) {
    navigator.clipboard?.writeText(text).then(() => notify('Request copied. Paste it into ' + name + '.'), () => copyDrawer(name, text));
    return;
  }
  copyDrawer(name, text);
}
function copyDrawer(name, text) {
  drawer('Continue in ' + (name || 'an assistant'), '<p style="font-size:14px">Copy this request into ' + (name || ASSISTANTS.join(' or ')) + ' with TrialAgents connected. What it drafts or rates comes back here under its name for your review. Nothing is sent to vendors without your confirmation.</p><label class="field">Prepared request<textarea rows="6">' + E(text) + '</textarea></label>', '<button type="button" class="primary" data-copy>Copy</button>', {modal: true});
}
// The one vendor email nobody reviews first: the scheduled reminder, at the lead time in Settings › App (0 turns it off).
const autoReminder = () => { const n = D.settings.remindDays; return '<p class="muted mail-auto" data-auto-reminder>' + (n ? 'Automatic reminders are on: Outsource also emails vendors that have not submitted ' + plural(n, 'day') + ' before the request closes, without showing you that email first. Change or turn this off in Settings › App.' : 'Automatic reminders are off; vendors are emailed only when you send something. Turn them on in Settings › App.') + '</p>'; };
// From a request: choose vendors. From a vendor (only): choose which request to send it.
function sendDrawer(rid, pre, only) {
  const p = P(), preset = new Set(pre || []);
  if (only) rid = rid || (p.requests.find(x => x.recipients.length) || p.requests[0]).id;
  const r = rid === 'draft' ? S.draft : R(p, rid);
  const free = p.vendors.filter(v => !recipientOf(p, v.id) && (!only || v.id === only)).sort((a, b) => a.rank - b.rank), taken = only ? [] : p.vendors.filter(v => recipientOf(p, v.id));
  const pick = only ? '<fieldset class="req-pick"><legend>Request to send</legend>' + p.requests.map(x => '<label class="req-choice"><input type="radio" name="send-req" data-send-pick="' + x.id + '"' + (x.id === rid ? ' checked' : '') + '><span><span class="item-name">' + E(x.title) + '</span><small class="row-sub">' + plural(allQs(x).length, 'question') + ' · ' + (x.recipients.length ? 'sent to ' + plural(x.recipients.length, 'vendor') : 'not sent yet') + '</small></span></label>').join('') + '</fieldset>' : '';
  const vrow = v => '<div class="send-vendor"><label class="toggle send-name"><input type="checkbox" data-send-v="' + v.id + '"' + (preset.has(v.id) ? ' checked' : '') + '> <span class="item-name">' + E(v.name) + '</span> <small class="muted">' + E(v.segment) + '</small></label>' + v.contacts.map((c, i) => '<label class="send-contact"><input type="checkbox" data-send-c="' + c.id + '" data-of="' + v.id + '"' + (i === 0 ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.email) + '</small></label>').join('') + '</div>';
  drawer(only ? 'Send a request to ' + E(V(p, only).name) : 'Send ' + E(r.title), pick + '<div class="privacy">' + icon(I.lock) + '<span>Each vendor receives one request in a project. Vendors see the overview, instructions and questions, never other vendors, criteria, ratings or internal notes.</span></div><label class="field">Open for<select data-send-weeks>' + weekOptions(r.weeks).map(w => '<option value="' + w + '"' + (w === r.weeks ? ' selected' : '') + '>' + w + ' weeks</option>').join('') + '</select></label><h3 class="sub-h">' + (only ? 'Contacts' : 'Vendors without a request') + '</h3>' + (free.map(vrow).join('') || '<p class="muted">Every vendor in this project already has a request.</p>') +
    (taken.length ? '<details><summary>Already have a request · ' + taken.length + '</summary>' + taken.map(v => '<p style="margin:6px 0;font-size:14px">' + E(v.name) + ' · ' + E(reqStatus(p, v.id).r.title) + '</p>').join('') + '</details>' : '') +
    '<p class="muted" style="font-size:14px" data-send-summary></p><label class="field">Message<textarea rows="5" id="send-msg">We would welcome your response to our ' + E(r.title) + '. It is open for ' + r.weeks + ' weeks from today.\n\nKind regards,\n' + E(D.user.name) + '</textarea></label>' + emailPreviewLink('vendorInvite', ' data-email-request="' + E(rid) + '"' + (only ? ' data-email-vendor="' + only + '"' : '')) + '<p class="muted mail-from">From ' + E(MAIL().senderName(D.sponsor, D.user.name)) + ' &lt;' + MAIL().ADDRESS + '&gt; · replies go to you</p>' + autoReminder(), '<button type="button" class="primary" data-confirm-send="' + E(rid) + '">Send</button>');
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
  drawer('Record award', '<label class="field">Vendor<select data-award-vendor>' + subs.map(s => '<option value="' + s.id + '">' + E(V(p, s.vendorId).name) + ' · overall ' + (verdictOf(p, s)?.[0] || 'not decided') + '</option>').join('') + '</select></label><label class="field">Rationale<textarea id="award-why">' + E(verdictOf(p, subs[0])?.[1] || '') + '</textarea></label><label class="field">Approver' + approverInput('id="award-approver"', '') + '</label><details open><summary>Notify vendors</summary><p style="font-size:14px">Optional. Tick the vendors to email; preview each notice first. Nothing is emailed unless you tick it, and you can send notices later from the project overview.</p><div class="panel" style="margin:0">' + table(['Email', 'Vendor', 'Notice'], notice, 'recipient-table') + '</div></details>', '<button type="button" class="primary" data-confirm-award>Record award</button>');
}
const LEVELS = {del: ['Required', 'Optional'], qual: ['Required', 'Preferred']};
const rowInput = (kind, text, level) => '<div class="row-input k-' + kind + '"><input value="' + E(text) + '" aria-label="Text">' + (LEVELS[kind] ? '<select aria-label="Level">' + LEVELS[kind].map(l => '<option' + (l === level ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' : kind === 'mile' ? '<input type="date" value="' + E(level || '') + '" aria-label="Date">' : '') + '<button type="button" data-row-remove aria-label="Remove">✕</button></div>';
function scopeDrawer() {
  const p = P(), b = p.scope;
  drawer(b.summary || b.serviceId ? 'Edit scope' : 'Write scope', '<label class="field">Project name *<input id="s-name" value="' + E(p.name) + '" class="plan-name"></label><label class="field">Description<textarea id="s-desc">' + E(p.description) + '</textarea></label><label class="field">Owner and contact for vendors' + ownerSelect('id="s-owner"', p.ownerId) + '</label>' +
    '<details open><summary>Work</summary>' + servicePicker(b) + '<label class="field">Summary<textarea id="s-summary" rows="4">' + E(b.summary) + '</textarea></label><label class="field">Geography<input id="s-geo" value="' + E(b.geography) + '"></label></details>' +
    '<details open><summary>Timeline</summary><div data-rows="mile">' + b.milestones.map(m => rowInput('mile', m.text, m.date)).join('') + '</div><button type="button" data-row-add="mile">＋ Add milestone</button></details>' +
    '<details open><summary>Deliverables</summary><div data-rows="del">' + b.deliverables.map(d => rowInput('del', d.text, d.level)).join('') + '</div><button type="button" data-row-add="del">＋ Add deliverable</button></details>' +
    '<details open><summary>Vendor qualifications</summary><div data-rows="qual">' + b.qualifications.map(q => rowInput('qual', q.text, q.level)).join('') + '</div><button type="button" data-row-add="qual">＋ Add qualification</button></details>' +
    '<details open><summary>' + icon(I.lock) + ' Internal only</summary><label class="field">Assumptions<textarea id="s-assume">' + E(b.assumptions) + '</textarea></label><div class="field">Assessment criteria<div data-rows="crit" class="rows-under-label">' + b.criteria.map(c => rowInput('crit', c.text)).join('') + '</div></div><button type="button" data-row-add="crit">＋ Add criterion</button><p class="muted" style="font-size:13px">Add internal notes on the Scope page; each is saved with your name and the date.</p></details>',
    '<button type="button" class="primary" data-save-scope>Save</button>');
}
function newRequestDrawer() {
  const p = P(), who = HOST ? HOST.assistant : ASSISTANTS.join(' or ');
  const choice = (attr, ic, label, sub) => '<button type="button" ' + attr + '>' + icon(ic) + '<span>' + label + '<small class="row-sub">' + sub + '</small></span></button>';
  drawer('New request', '<p class="drawer-lead">Vendors see an overview filled in from the scope, optional instructions and your sections of questions. Each vendor receives one request in a project.</p><div class="newchoices">' +
    choice('data-start="assistant"', I.spark, HOST ? 'Draft with ' + HOST.assistant : 'Assistant draft', who + ' drafts sections and questions from the scope for your review') +
    choice('data-start="new"', I.scope, 'Start from scratch', 'An empty request: add your own sections and questions') +
    p.requests.map(r => choice('data-start="dup:' + r.id + '"', I.copy, 'Duplicate ' + E(r.title), plural(r.sections.length, 'section') + ', ' + plural(allQs(r).length, 'question') + ', for another group of vendors')).join('') + '</div>', '', {modal: true});
}
function newProjectDrawer() {
  drawer('New project', '<p class="drawer-lead">One project for each vendor selection decision. Next, draft the scope with ' + (HOST ? HOST.assistant : 'an assistant') + ' or write it yourself.</p><label class="field">Project name *<input class="plan-name" placeholder="Select a CRO for…" id="np-name"></label><label class="field">Description<textarea id="np-desc" placeholder="The study or service, in a sentence or two"></textarea></label><label class="field">Owner' + ownerSelect('id="np-owner"', D.user.id) + '</label>', '<button type="button" class="primary" data-create-project>Create project</button>');
}
const contactRow = () => '<div class="contact-edit"><div class="grid"><label class="field">First name<input data-c="firstName" autocomplete="off"></label><label class="field">Last name<input data-c="lastName" autocomplete="off"></label></div><div class="grid"><label class="field">Title<input data-c="title"></label><label class="field">Email<input type="email" data-c="email"></label></div></div>';
const firstOf = c => c?.name === 'General' ? 'team' : c?.firstName || String(c?.name || '').split(' ')[0];
// Contacts typed in a drawer; rows left empty are skipped, half-filled ones are refused.
function readContacts(root) {
  const out = [];
  for (const row of root.querySelectorAll('.contact-edit')) {
    const v = k => row.querySelector('[data-c="' + k + '"]').value.trim(), c = {id: 'c' + Math.random().toString(36).slice(2, 10), firstName: v('firstName'), lastName: v('lastName'), title: v('title'), email: v('email').toLowerCase()};
    c.name = [c.firstName, c.lastName].filter(Boolean).join(' ');
    if (!c.name && !c.email && !c.title) continue;
    if (!c.firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) { notify('Each contact needs a first name and a valid email'); return null; }
    out.push(c);
  }
  return out;
}
function addVendorDrawer() {
  drawer('Add vendor', '<label class="field">Organization name *<input class="plan-name" id="av-name" placeholder="Full legal name"></label><div class="grid"><label class="field">Headquarters<input id="av-hq" placeholder="City, country"></label><label class="field">Services<input id="av-services" placeholder="e.g. Phase I clinical conduct"></label></div><details open><summary>Contacts</summary><div id="av-contacts">' + contactRow() + '</div><button type="button" data-add-contact-row>＋ Add another contact</button></details><p class="muted" style="font-size:13px">Requests are emailed to the contacts you choose when sending.</p>', '<button type="button" class="primary" data-create-vendor>Add to longlist</button>');
}
/* ---------- Render and events ---------- */
function render() {
  document.body.classList.toggle('supplier', S.surface === 'supplier');
  renderHeader();
  if (S.surface === 'supplier') { $('#rail').innerHTML = ''; $('#app').innerHTML = renderSupplier(); return; }
  renderRail();
  const p = P();
  if (S.filterProject !== p?.id) {
    S.filterProject = p?.id;
    S.vf = emptyVendorFilters();
  }
  if (!p && !['projects', 'settings'].includes(S.view)) S.view = 'projects';
  $('#app').innerHTML = {projects: renderProjects, overview: () => renderOverview(p), scope: () => renderScope(p), vendors: () => renderVendors(p), requests: () => renderRequests(p), responses: () => S.respId && respOf(p, S.respId) ? renderResponse(p, S.respId) : renderVendors(p), assessment: () => renderAssessment(p), settings: renderSettings}[S.view]();
  if (S.view === 'assessment' && S.atab === 'Custom views' && S.viewId) mountView();
}
function go(patch) { Object.assign(S, patch); render(); $('#app').scrollTop = 0; }
const draftQ = k => { const [si, qi] = k.split(':').map(Number); return [S.draft.sections[si], qi]; };

// Runs one server call at a time. On failure the error is shown and the page is left as it was
// (re-rendered from the last records when `reset`, so a changed select shows its saved value).
async function act(btn, fn, done, reset) {
  if (S.busy) return FAIL;
  S.busy = true; if (btn) btn.disabled = true;
  try { const out = await fn(); if (done) notify(typeof done === 'function' ? done(out) : done); return out; }
  catch (e) { notify(e.message); if (reset) render(); return FAIL; }
  finally { S.busy = false; if (btn?.isConnected) btn.disabled = false; }
}
const reload = async () => { await C.reload(S.projectId); };
// Writes to the open project, then rereads it.
const W = async (op, input, revision) => { const out = await C.write(op, {project: S.projectId, ...input}, revision); await reload(); return out; };
const vendorBody = (v, patch) => ({id: v.id, ...v.raw, ...patch});
const cleanQ = q => Object.fromEntries(Object.entries(q).filter(([, v]) => v !== null && v !== undefined && v !== ''));
// Saves the request being built (a new draft or an edited one) and keeps its ID and revision, so
// a retry or a send right after updates the same draft.
async function saveDraftRequest() {
  const d = S.draft, existing = R(P(), d.id);
  const body = {...(existing ? {id: d.id} : {}), title: d.title.trim() || 'Request', weeks: d.weeks, instructions: d.instructions || '',
    attachments: d.attachments.map(f => f.url ? {name: f.name, url: f.url} : {id: f.id}), sections: d.sections.map(s => ({id: s.id, name: s.name.trim() || 'Section', questions: s.questions.filter(q => q.text.trim()).map(cleanQ)}))};
  const res = await W('request.save', {request: body}, existing ? existing.revision : undefined);
  const fresh = R(P(), res.id);
  Object.assign(d, {id: res.id, revision: fresh.revision, attachments: fresh.attachments});
  S.draftStart = JSON.stringify(d);
  return res;
}
async function downloadAll() { for (const id of $$('[data-file]').map(a => a.dataset.file).filter(x => x && x !== 'all')) await C.download(id); }

document.addEventListener('click', e => {
  const t = e.target.closest('button,a') || e.target.closest('.project-card')?.querySelector('[data-open-project]');
  if (!t) return;
  if (t.tagName === 'A' && t.getAttribute('href') === '#') e.preventDefault();
  (S.surface === 'supplier' && !S.preview ? vendorClick(t, t.dataset) : onClick(t, t.dataset)).catch(err => notify(err.message));
});
// Asks in the page itself (an assistant's panel may not allow the browser's confirm). Resolves true for the second button.
function askFirst(text, ok = 'Continue') {
  let dlg = $('#confirm-dialog');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'confirm-dialog'; dlg.className = 'confirm-dialog'; document.body.append(dlg); }
  dlg.innerHTML = '<p>' + E(text) + '</p><div class="save"><button type="button" class="cancel" value="no">Cancel</button><button type="button" class="primary" value="yes">' + E(ok) + '</button></div>';
  return new Promise(done => {
    const end = yes => { dlg.onclick = dlg.oncancel = null; if (dlg.open) dlg.close(); done(yes); };
    dlg.onclick = e => { const b = e.target.closest('button'); if (b) end(b.value === 'yes'); else if (e.target === dlg) end(false); };
    dlg.oncancel = () => end(false);
    dlg.showModal();
  });
}
// True when the request being built has changes that are not saved and the user chose to stay.
const keepDraft = async () => S.building && S.draft && JSON.stringify(S.draft) !== S.draftStart && !await askFirst('Leave without saving this request? Your changes will be lost.', 'Leave without saving');
async function onClick(t, d) {
  const p = P();
  if ((d.nav || d.newProject != null || d.openProject || d.cancelBuild != null || d.settingsGo) && await keepDraft()) return;
  if (d.send === 'draft' && (p.example || !canSend())) return act(t, async () => { await saveDraftRequest(); p.example ? exampleGate(p) : planGate('Requests are sent', 'Your draft is saved.'); });
  // Anything that emails a vendor needs Premium or Team.
  const gate = {sendVendor: 'Requests are sent', send: 'Requests are sent', message: 'Reminders, resends and deactivation notices are emailed to vendors, so they are sent', followup: 'Follow-ups are sent', answer: 'Answers to vendor questions are sent', confirmSend: 'Requests are sent', sendMessage: 'Reminders, resends and deactivation notices are emailed to vendors, so they are sent', sendNotice: 'Award and outcome notices are sent'};
  const gated = Object.keys(gate).find(k => d[k] != null);
  if (gated && p?.archived) return notify('This project is archived. Restore it to change it.');
  if (gated && p?.example) return exampleGate(p);
  if (gated && !canSend()) return planGate(gate[gated]);
  if (d.showArchived != null) return go({archivedList: d.showArchived === '1', view: 'projects'});
  if (d.archiveProject) {
    const a = D.projects.find(x => x.id === d.archiveProject), n = openRequests(a), them = n === 1 ? 'it' : 'them', reqs = n + ' open request' + (n === 1 ? '' : 's');
    const text = n ? 'Archive “' + a.name + '”? It has ' + reqs + '. Archiving closes ' + them + ': vendors can no longer open or answer ' + them + ', and no reminders are sent. Vendors are not emailed. You can restore the project later; closed requests stay closed until you resend them.'
      : 'Archive “' + a.name + '”? It moves to Archived projects and becomes read-only. You can restore it any time.';
    if (!await askFirst(text, n ? 'Close ' + reqs + ' and archive' : 'Archive project')) return;
    return act(t, async () => {
      await C.write('project.archive', {project: a.id, closeRequests: n > 0});
      D = await C.load(D.workspace); closeDrawer();
      go({projectId: firstActive(), view: 'projects', archivedList: false, reqId: null, respId: null, viewId: null});
    }, n ? 'Project archived; ' + reqs + ' closed' : 'Project archived');
  }
  if (d.restoreProject) return act(t, async () => {
    await C.write('project.restore', {project: d.restoreProject});
    D = await C.load(D.workspace); closeDrawer();
    go({projectId: d.restoreProject, view: 'overview', archivedList: false, reqId: null, respId: null, viewId: null});
  }, 'Project restored');
  if (d.deleteExample) {
    if (!await askFirst('Delete the example project? This cannot be undone.', 'Delete example project')) return;
    return act(t, async () => {
      await C.write('project.remove', {project: d.deleteExample});
      D = await C.load(D.workspace); closeDrawer();
      go({projectId: firstActive(), view: firstActive() ? 'overview' : 'projects', reqId: null, respId: null, viewId: null});
    }, 'Example project deleted');
  }
  if (d.file) { if (d.file === 'all') return downloadAll(); return C.download(d.file); }
  if (d.file === '') return notify('Save the request first; new files download once saved.');
  if (d.nav) { closeDrawer(); return go({view: d.nav, reqId: null, building: null, draft: null, respId: null, viewId: null, atHighlight: null}); }
  if (d.openProject) return go({projectId: d.openProject, view: 'overview', reqId: null, building: null, draft: null, respId: null, viewId: null, atRequest: null});
  if (d.newProject != null) return newProjectDrawer();
  if (d.createProject != null) {
    const name = $('#np-name').value.trim(); if (!name) return notify('Name the project');
    const owner = $('#np-owner').value, description = $('#np-desc').value;
    return act(t, async () => {
      const {id, revision} = await C.write('project.create', {name, description});
      if (owner && owner !== D.user.id) await C.write('project.save', {project: id, name, description, status: 'Scoping', owner}, revision);
      await C.reload(id); closeDrawer(); go({projectId: id, view: 'scope', building:null, draft:null, reqId:null, respId:null, viewId:null, archivedList:false});
    }, 'Project created');
  }
  if (d.editScope != null) return scopeDrawer();
  if (d.rowAdd) { $('[data-rows="' + d.rowAdd + '"]').insertAdjacentHTML('beforeend', rowInput(d.rowAdd, '', LEVELS[d.rowAdd]?.[0])); $('[data-rows="' + d.rowAdd + '"] .row-input:last-child input').focus(); return; }
  if (d.rowRemove != null) { t.closest('.row-input').remove(); return; }
  if (d.saveScope != null) {
    const rows = k => $$('[data-rows="' + k + '"] .row-input').map(r => { const inputs = r.querySelectorAll('input'); return {id: k[0] + Math.random().toString(36).slice(2, 8), text: inputs[0].value.trim(), level: r.querySelector('select')?.value, date: inputs[1]?.value}; }).filter(x => x.text);
    const b = p.scope, keep = (arr, x) => arr.find(o => o.text === x.text)?.id || x.id;
    const scope = {serviceIds: pickedServices(), summary: $('#s-summary').value, geography: $('#s-geo').value, assumptions: $('#s-assume').value, ...(b.contact !== undefined ? {contact: b.contact} : {}),
      milestones: rows('mile').map(x => ({text: x.text, date: x.date})).sort((x, y) => (x.date || '').localeCompare(y.date || '')),
      deliverables: rows('del').map(x => ({id: keep(b.deliverables, x), text: x.text, level: x.level})), qualifications: rows('qual').map(x => ({id: keep(b.qualifications, x), text: x.text, level: x.level})), criteria: rows('crit').map(x => ({id: keep(b.criteria, x), text: x.text}))};
    return act(t, async () => {
      const result = await W('project.save', {name: $('#s-name').value.trim() || p.name, description: $('#s-desc').value, status: p.status, owner: $('#s-owner').value || p.ownerId, scope}, p.revision);
      closeDrawer();
      vendorsAfterScope();
      const change = result.vendorChanges;
      notify(change?.partial ? 'Limited directory available. Previous vendors kept. Save again to refresh.' :
        change ? 'Scope saved · ' + change.added + ' added · ' + change.removed + ' removed' : 'Scope saved');
    });
  }
  if (d.addNote != null) { const text = $('#new-note').value.trim(); if (!text) return notify('Write a note first'); return act(t, async () => { await W('project.note', {text}); render(); }, 'Note added'); }
  if (d.handoff) return handoff(d.handoff, d.kind);
  if (d.handoffKind) return handoff('', d.handoffKind);
  if (d.copy != null) { navigator.clipboard?.writeText($('#editform textarea')?.value || '').then(() => notify('Copied'), () => notify('Copy is not available here — select the text instead')); return; }
  if (d.done) { closeDrawer(); notify(d.done); return; }
  if (d.close != null) return closeDrawer();
  if (d.vendor) return vendorDrawer(d.vendor);
  if (d.vfReset != null) { S.vf = emptyVendorFilters(); return render(); }
  if (d.afReset != null) { S.af = {segment: '', show: '', verdict: ''}; return render(); }
  if (d.settingsSection) return go({settingsTab: d.settingsSection});
  if (d.disconnect) return disconnect(t, d.disconnect);
  if (d.settingsGo) { closeDrawer(); return go({view: 'settings', settingsTab: d.settingsGo}); }
  if (d.openApp != null && HOST) return HOST.openLink(appUrl());
  if (d.openLink) return HOST ? HOST.openLink(d.openLink) : window.open(d.openLink, '_blank', 'noopener');
  if (d.supportAgain != null) { S.supportSent = false; return render(); }
  if ((d.plan || d.billingPortal != null) && HOST?.billingOnWebsite) return HOST.openLink(webUrl('settings/Billing'));
  if (d.plan) { if (D.role !== 'owner') return notify('Only the workspace owner changes the plan'); return act(t, async () => { const {url} = await C.query('billing.checkout', {plan: d.plan.toLowerCase()}); HOST ? HOST.openLink(url) : location.assign(url); }); }
  if (d.billingPortal != null) return act(t, async () => { const {url} = await C.query('billing.portal'); HOST ? HOST.openLink(url) : location.assign(url); });
  if (d.logsMore != null) return loadLogs(true);
  if (d.revoke) return act(t, async () => { await C.write('team.revoke', {id: d.revoke}); await C.team(); render(); }, 'Invitation revoked');
  if (d.returnApp != null) { const back = S.returnTo || {view: 'requests'}; S.surface = 'sponsor'; S.preview = false; S.returnTo = null; return go(back); }
  if (d.supTab) { S.sup.tab = d.supTab; render(); $('#app').scrollTop = 0; return; }
  if (d.qComment) return toggleComment(t, d.qComment);
  if (d.emailPreview) return emailPreview(d.emailPreview, d.emailVendor, d.emailRequest);
  if (d.sendVendor) { closeDrawer(); if (recipientOf(p, d.sendVendor)) return notify(V(p, d.sendVendor).name + ' already has a request in this project'); if (!p.requests.length) return newRequestDrawer(); return sendDrawer(null, [d.sendVendor], d.sendVendor); }
  if (d.send) return sendDrawer(d.send);
  if (d.confirmSend != null) {
    const vs = $$('[data-send-v]:checked').map(b => b.dataset.sendV).filter(id => $('[data-of="' + id + '"]:checked')), weeks = +$('[data-send-weeks]').value, message = $('#send-msg').value;
    const recipients = vs.map(id => ({vendor: id, contacts: $$('[data-of="' + id + '"]:checked').map(c => c.dataset.sendC)}));
    return act(t, async () => {
      const rid = d.confirmSend === 'draft' ? (await saveDraftRequest()).id : d.confirmSend;
      const out = await W('request.send', {request: rid, recipients, message, weeks});
      closeDrawer(); go({view: 'requests', building: null, draft: null, reqId: null});
      return out;
    }, out => 'Sent to ' + plural(out.sent, 'vendor') + ', open until ' + dayY(C.iso(out.openUntil)));
  }
  if (d.message) { const [k, rid, vid] = d.message.split('|'); return messageDrawer(k, rid, vid); }
  if (d.sendMessage) {
    const [k, , vid] = d.sendMessage.split('|');
    return act(t, async () => { await W('recipient.' + k, {vendor: vid, message: $('#msg-body').value}); closeDrawer(); render(); }, {remind: 'Reminder sent', deactivate: 'Request deactivated and the vendor told', resend: 'Request resent'}[k] + ' to ' + V(p, vid).name);
  }
  if (d.openRequest) { closeDrawer(); return go({view: 'requests', reqId: d.openRequest, reqTab: 'overview', building: null, draft: null}); }
  if (d.reqTab) return go({reqTab: d.reqTab});
  if (d.backRequests != null) return go({reqId: null});
  if (d.newRequest != null) return newRequestDrawer();
  if (d.start) { if (d.start === 'assistant') return handoff('', 'request'); closeDrawer(); return go({view: 'requests', reqId: null, building: d.start, draft: null, showInstructions: false}); }
  if (d.duplicate) return go({view: 'requests', building: 'dup:' + d.duplicate, draft: null});
  if (d.build) return go({view: 'requests', building: 'edit:' + d.build, draft: null});
  if (d.removeRequest) { if (!await askFirst('Delete the draft “' + R(p, d.removeRequest).title + '”?', 'Delete draft')) return; return act(t, async () => { await W('request.remove', {request: d.removeRequest}); render(); }, 'Draft deleted'); }
  if (d.cancelBuild != null) return go({building: null, draft: null});
  if (d.saveDraft != null) return act(t, async () => { await saveDraftRequest(); go({building: null, draft: null, reqId: null}); }, 'Draft saved. It is not sent to anyone yet.');
  if (d.addInstructions != null) { S.showInstructions = true; return render(); }
  if (d.removeInstructions != null) { S.showInstructions = false; S.draft.instructions = ''; return render(); }
  if (d.secAdd != null) { S.draft.sections.push({id: 's' + Date.now(), name: 'New section', questions: [{id: 'n' + Date.now(), type: 'long_text', text: '', required: true}]}); return render(); }
  if (d.secDel) { S.draft.sections.splice(+d.secDel, 1); return render(); }
  if (d.qadd) { S.draft.sections[+d.qadd].questions.push({id: 'n' + Date.now(), type: 'long_text', text: '', required: true}); return render(); }
  if (d.qdel) { const [s, qi] = draftQ(d.qdel); s.questions.splice(qi, 1); return render(); }
  if (d.qmove) { const [si, qi, dir] = d.qmove.split(':').map(Number), qs = S.draft.sections[si].questions, j = qi + dir; if (j >= 0 && j < qs.length) [qs[qi], qs[j]] = [qs[j], qs[qi]]; return render(); }
  if (d.previewSupplier != null) { S.returnTo = {view: S.view, reqId: S.reqId, reqTab: S.reqTab, building: S.building, draft: S.draft}; S.surface = 'supplier'; S.preview = true; S.sup.tab = 'overview'; render(); $('#app').scrollTop = 0; return; }
  if (d.openResp) { closeDrawer(); go({view: 'responses', respId: d.openResp}); if (d.focus) requestAnimationFrame(() => $('#' + d.focus)?.scrollIntoView({block: 'start'})); return; }
  if (d.openAssess) { closeDrawer(); go({view: 'responses', respId: d.openAssess}); requestAnimationFrame(() => $('#assessment')?.scrollIntoView({block: 'start'})); return; }
  if (d.openAssessment) { closeDrawer(); return go({view: 'assessment', atab: 'Table', atRequest: recipientOf(p, d.openAssessment)?.r.id, atHighlight: d.openAssessment}); }
  if (d.answer) {
    const [vid, cid] = d.answer.split('|'), text = $('#ans-' + cid).value.trim(), input = t.closest('.composer-row')?.querySelector('input[type=file]');
    if (!text) return notify('Write an answer first');
    return act(t, async () => { await W('question.answer', {vendor: vid, question: cid, text, files: (await C.readFiles(input?.files || [])).map(f => ({name: f.name, url: f.url}))}); render(); }, 'Answer sent to ' + V(p, vid).name);
  }
  if (d.followup) {
    const text = $('#new-followup').value.trim(), input = t.closest('.composer-row')?.querySelector('input[type=file]');
    if (!text) return notify('Write a follow-up first');
    return act(t, async () => { await W('followup.send', {vendor: d.followup, text, files: (await C.readFiles(input?.files || [])).map(f => ({name: f.name, url: f.url}))}); render(); }, 'Follow-up sent to ' + V(p, d.followup).name);
  }
  if (d.atab) return go({atab: d.atab, viewId: null});
  if (d.award != null) return awardDrawer();
  if (d.sendNotice) return outcomeDrawer(d.sendNotice, p.award.notices[d.sendNotice][0] === 'Award' ? 'Selected' : 'Not selected', true);
  if (d.confirmOutcome) {
    const [vid, seg, only] = d.confirmOutcome.split('|'), v = V(p, vid), mail = $('[data-outcome-email]').checked, message = $('#msg-body')?.value || '';
    if (mail && p.example) return exampleGate(p);
    if (mail && !canSend()) return planGate('Award and outcome notices are sent', 'You can still change the segment without emailing.');
    return act(t, async () => {
      if (only) await W('award.notice', {vendor: vid, message});
      else await W('vendor.segment', {vendor: vid, segment: seg, ...(mail ? {notice: {message}} : {})});
      closeDrawer(); render();
    }, only ? (seg === 'Selected' ? 'Award' : 'Non-selection') + ' notice sent to ' + v.name : v.name + ' marked ' + seg + (mail ? '; email sent' : '; no email sent'));
  }
  if (d.confirmAward != null) {
    const vid = $('[data-award-vendor]').value, notices = $$('[data-notice-send]:checked').map(b => ({vendor: b.dataset.noticeSend, message: ''}));
    if (notices.length && p.example) return exampleGate(p);
    if (notices.length && !canSend()) return planGate('Award and outcome notices are sent', 'You can record the award without emailing.');
    return act(t, async () => { await W('award.save', {vendor: vid, rationale: $('#award-why').value, approver: $('#award-approver').value.trim(), notices}); closeDrawer(); render(); }, 'Award recorded');
  }
  if (d.openView) return go({viewId: d.openView});
  if (d.viewBack != null) return go({viewId: null});
  if (d.viewState) { const v = p.views.find(x => x.id === d.viewState); return act(t, async () => { await W('view.state', {view: v.id, version: v.version, state: viewValues()}); render(); }, 'Values saved', true); }
  if (d.viewRemove) { const v = p.views.find(x => x.id === d.viewRemove); if (!await askFirst('Delete the view “' + v.title + '”?', 'Delete view')) return; return act(t, async () => { await W('view.remove', {view: v.id}); go({viewId: null}); }, 'View deleted'); }
  if (d.clearServices != null) {
    for (const el of $$('#drawer [data-service-id]')) el.checked = false;
    refreshPicker(); return;
  }
  if (d.servicesDone != null) { $('.svc-picker details').open = false; return; }
  if (d.addVendor != null) return addVendorDrawer();
  if (d.addContactRow != null) { $('#av-contacts').insertAdjacentHTML('beforeend', contactRow()); return; }
  if (d.createVendor != null) {
    const name = $('#av-name').value.trim(); if (!name) return notify('Name the vendor');
    const contacts = readContacts($('#av-contacts')); if (!contacts) return;
    return act(t, async () => { await W('vendor.save', {vendor: {name, hq: $('#av-hq').value.trim(), services: $('#av-services').value.trim(), contacts}}); closeDrawer(); render(); }, name + ' added to the longlist');
  }
  if (d.addContact) return drawer('Add contact · ' + E(V(p, d.addContact).name), '<div id="ac-contacts">' + contactRow() + '</div>', '<button type="button" class="primary" data-save-contact="' + d.addContact + '">Save</button>');
  if (d.saveContact) {
    const v = V(p, d.saveContact), added = readContacts($('#ac-contacts')); if (!added) return; if (!added.length) return notify('Enter the contact first');
    return act(t, async () => { await W('vendor.save', {vendor: vendorBody(v, {contacts: [...v.raw.contacts, ...added]})}); render(); vendorDrawer(v.id); }, 'Contact added');
  }
  if (d.comment) { const text = $('#new-comment').value.trim(); if (!text) return; return act(t, async () => { await W('vendor.comment', {vendor: d.comment, text}); render(); vendorDrawer(d.comment); }); }
  if (d.log) {
    const text = $('#log-text').value.trim(); if (!text) return notify('Describe the entry first');
    return act(t, async () => { await W('vendor.log', {vendor: d.log, kind: $('#log-kind').value, text, date: $('#log-date').value || D.today}); render(); vendorDrawer(d.log); });
  }
}
function toggleComment(t, qid) { const box = $('#qc-' + qid), open = box.hidden; box.hidden = !open; t.setAttribute('aria-expanded', open); t.classList.toggle('on', open || !!box.querySelector('textarea').value); if (open) box.querySelector('textarea').focus(); }

// The vendor page. Answers are saved when the vendor saves, changes tab or submits.
async function vendorClick(t, d) {
  if (d.file) return C.download(d.file, TOKEN);
  if (d.supSignout != null) return C.signOut();
  if (d.qComment) return toggleComment(t, d.qComment);
  if (d.supTab) { if (await act(null, saveVendor) === FAIL) return; S.sup.tab = d.supTab; render(); $('#app').scrollTop = 0; return; }
  if (d.supSave != null) return act(t, async () => { await saveVendor(); render(); }, 'Draft saved');
  if (d.supSubmit != null) return act(t, async () => {
    await saveVendor();
    if (!confirm('Submit your response to ' + VX.org + '? You cannot change it afterwards.')) return render();
    await C.vendor('submit', TOKEN, {}, true); await reopen(); notify('Response submitted. A receipt is on its way to you.');
  });
  if (d.supDecline != null) {
    const reason = $('#decline-reason').value.trim(); if (!reason) return notify('Give a short reason');
    if (!confirm('Decline this request? ' + VX.org + ' will see your reason.')) return;
    return act(t, async () => { await C.vendor('decline', TOKEN, {reason}, true); await reopen(); }, VX.org + ' has been told.');
  }
  if (d.supAsk != null) {
    const text = $('#ask-text').value.trim(); if (!text) return notify('Write your question first');
    return act(t, async () => { await C.vendor('ask', TOKEN, {text, files: (await C.readFiles($('#ask-files').files)).map(f => ({name: f.name, url: f.url}))}, true); await reopen(); }, 'Question sent to ' + VX.org);
  }
  if (d.supReply) {
    const text = $('#reply-' + d.supReply).value.trim(), input = t.closest('.composer-row').querySelector('input[type=file]'); if (!text) return notify('Write your reply first');
    return act(t, async () => { await C.vendor('reply', TOKEN, {followup: d.supReply, text, files: (await C.readFiles(input.files)).map(f => ({name: f.name, url: f.url}))}, true); await reopen(); }, 'Reply sent to ' + VX.org);
  }
}

document.addEventListener('input', e => {
  if (e.target.matches('[data-filter-services]')) filterPicker(e.target.value);
});
document.addEventListener('change', e => {
  if (e.target.matches('[data-service-id]')) return refreshPicker();
  const t = e.target, d = t.dataset;
  if (S.surface === 'supplier') {
    if (d.qAttach && !S.preview) { S.sup.pending[d.qAttach] = [...(S.sup.pending[d.qAttach] || []), ...t.files]; $('#qf-' + d.qAttach).innerHTML = fileChips([...chips(VX.response?.files?.[d.qAttach]), ...S.sup.pending[d.qAttach].map(f => ({name: f.name, size: C.size(f.size)}))]); t.value = ''; }
    return;
  }
  const p = P();
  if (d.workspace) { if (HOST) return act(null, () => navigate({workspace: t.value, hash: 'projects'})); location.assign('/?workspace=' + encodeURIComponent(t.value)); return; }
  if (d.vf && t.tagName === 'SELECT') { S.vf[d.vf] = t.value; return render(); }
  if (d.segment) {
    const v = V(p, d.segment), target = t.value;
    if (['Selected', 'Not selected'].includes(target) && recipientOf(p, v.id)) { t.value = v.segment; return outcomeDrawer(v.id, target); }
    return act(null, async () => { await W('vendor.segment', {vendor: v.id, segment: target}); render(); if ($('#drawer').open) vendorDrawer(v.id); }, 'Segment updated', true);
  }
  if (d.outcomeEmail != null) { const on = t.checked, b = $('[data-confirm-outcome]'); $$('[data-outcome-part]').forEach(x => { x.hidden = !on; }); b.textContent = b.dataset.label + (on ? ' and email' : ''); return; }
  if (d.fit) {
    const [o, qid] = d.fit.split(':'), v = V(p, o), fit = {...v.raw.fit, [qid]: [t.value, D.user.name + ' · ' + day(D.today)]};
    return act(null, async () => { await W('vendor.qualify', {vendor: o, fit}); render(); vendorDrawer(o); }, '', true);
  }
  if (d.af) { if (d.af === 'request') S.atRequest = t.value; else S.af[d.af] = t.value; return render(); }
  if (d.draftFiles != null && S.draft) { C.readFiles(t.files).then(list => { S.draft.attachments.push(...list.map(f => ({name: f.name, url: f.url, size: C.size(f.bytes)}))); render(); }, err => notify(err.message)); return; }
  if (d.onboard) {
    const items = p.award.onboarding.map(([text, done, date], i) => i === +d.onboard ? {text, done: t.checked, date: t.checked ? D.today : null} : {text, done, date: date || null});
    return act(null, async () => { await W('award.onboarding', {items}); render(); }, '', true);
  }
  if (d.owner != null) {
    const m = member(t.value);
    return act(null, async () => { await W('project.save', {name: p.name, description: p.description, status: p.status, owner: t.value}, p.revision); render(); }, 'Owner set to ' + (m?.name || ''), true);
  }
  if (d.rate || d.rateNote) {
    const k = d.rate || d.rateNote, [vid, cid] = k.split('|'), rating = $('[data-rate="' + k + '"]').value, comment = $('[data-rate-note="' + k + '"]').value;
    if (!rating && d.rateNote) return notify('Choose a rating first; the comment is saved with it');
    return act(null, async () => { await W('rating.save', {vendor: vid, criterion: cid, rating: rating || null, comment: rating ? comment : ''}); render(); }, '', true);
  }
  if (d.verdict || d.verdictNote) {
    const vid = d.verdict || d.verdictNote, rating = $('[data-verdict="' + vid + '"]').value, comment = $('[data-verdict-note="' + vid + '"]').value;
    if (!rating && d.verdictNote) return notify('Choose a verdict first; the comment is saved with it');
    return act(null, async () => { await W('rating.save', {vendor: vid, criterion: 'overall', rating: rating || null, comment: rating ? comment : ''}); render(); }, '', true);
  }
  if (d.member) {
    if (t.value === 'remove') return askFirst('Remove this member from the workspace?', 'Remove member').then(yes => yes ? act(null, async () => { await C.write('team.member', {user: d.member, role: t.value}); await C.team(); render(); }, 'Access updated', true) : render());
    return act(null, async () => { await C.write('team.member', {user: d.member, role: t.value}); await C.team(); render(); }, 'Access updated', true);
  }
  if (d.qc && S.draft) { const [s, qi] = draftQ(d.qc), q = s.questions[qi], k = d.k; q[k] = k === 'required' || k === 'multiple' ? t.checked : k === 'options' ? t.value.split('\n').map(x => x.trim()).filter(Boolean) : k === 'min' || k === 'max' ? (t.value === '' ? null : +t.value) : t.value; if (k === 'type') { if (/choice/.test(q.type) && !q.options) q.options = ['Option 1', 'Option 2']; if (q.type === 'number' && q.min == null) Object.assign(q, {min: 0, max: 100}); if (q.type === 'scale') Object.assign(q, {min: 1, max: 5}); if (q.type === 'pricing') delete q.per; return render(); } return; }
  if (d.sec != null && S.draft) { S.draft.sections[+d.sec].name = t.value; return; }
  if (d.d && S.draft) { S.draft[d.d] = d.d === 'weeks' ? +t.value : t.value; return; }
  if (d.sendV || d.sendC) return updateSend();
  if (d.sendPick) { const btn = $('[data-confirm-send]'), r = R(p, d.sendPick), m = $('#send-msg'); btn.dataset.confirmSend = d.sendPick; $('[data-email-preview="vendorInvite"]').dataset.emailRequest = d.sendPick; m.value = m.value.replace(/our .+?\. It is open/, 'our ' + r.title + '. It is open'); return; }
  if (d.awardVendor != null) { const s = respById(p, t.value); $('#award-why').value = verdictOf(p, s)?.[1] || ''; $$('[data-notice]').forEach(c => { const win = c.dataset.notice === s.vendorId; c.innerHTML = (win ? tag('Award', 'good') : tag('Non-selection')) + ' ' + emailPreviewLink(win ? 'vendorAward' : 'vendorNonSelection', ' data-email-vendor="' + c.dataset.notice + '"', 'Preview'); }); return; }
});
document.addEventListener('input', e => { if (e.target.dataset.vf === 'q') { S.vf.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-vf="q"]'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('button:not([type=button])');
  if (f.matches('[data-invite]')) return act(btn, async () => { await C.write('team.invite', {email: f.email.value.trim(), role: f.role.value}); await C.team(); render(); }, 'Invitation sent to ' + f.email.value.trim());
  if (f.matches('[data-filter-logs]')) { S.logQ = f.query.value; S.logs = null; return render(); }
  if (f.matches('[data-save-settings]')) return act(btn, async () => { await C.write('settings.save', {settings: {currency: f.currency.value, dateFormat: f.dateFormat.value, weeks: +f.weeks.value, remindDays: +f.remindDays.value}}); await C.refreshWorkspace(); render(); }, 'Settings saved');
  if (f.matches('[data-save-prefs]')) { const prefs = Object.fromEntries($$('[data-pref]').map(x => [x.dataset.pref, x.checked])); return act(btn, async () => { await C.write('preferences.save', prefs); Object.assign(D.prefs, prefs); }, 'Preferences saved'); }
  if (f.matches('[data-save-account]')) return act(btn, async () => { S.account = await C.write('account.save', {firstName: f.firstName.value, lastName: f.lastName.value, organization: f.organization.value}); D.user.name = (S.account.firstName + ' ' + S.account.lastName).trim(); render(); }, 'Details saved');
  if (f.matches('[data-support]')) return act(btn, async () => { await C.write('support.send', {message: f.message.value}); S.supportSent = true; render(); }, 'Message sent to support');
  if (f.matches('[data-save-sender]')) return act(btn, async () => { await C.write('settings.save', {orgName: f.org.value.trim()}); await C.refreshWorkspace(); render(); }, 'Sender name saved');
});
$('#drawer').addEventListener('click', e => { if (e.target === $('#drawer')) closeDrawer(); });

// In-app links, e.g. #<project>/overview, #<project>/vendors/<vendor>, #<project>/requests/<request>,
// #<project>/responses/<vendor>, #<project>/assessment, #projects, #settings/Billing.
function fromHash(h = decodeURIComponent(location.hash.slice(1))) {
  const [a, b, c, x] = h.split('/');
  if (!a || S.surface === 'supplier') return;
  closeDrawer();
  if (a === 'projects') { S.view = a; return; }
  if (a === 'settings') { S.view = a; if (b) S.settingsTab = b; return; }
  if (!D.projects.some(p => p.id === a)) return;
  Object.assign(S, {projectId: a, view: b || 'overview', reqId: null, building: null, draft: null, respId: null, viewId: null, atab: 'Table', atRequest: null, atHighlight: null});
  if (S.view === 'requests' && c) { if (c.includes(':') || c === 'new') S.building = c; else { S.reqId = c; S.reqTab = x || 'overview'; } }
  if (S.view === 'responses') { if (c) S.respId = c; else S.view = 'vendors'; }
  if (S.view === 'assessment' && c === 'views') { S.atab = 'Custom views'; S.viewId = x || null; }
  if (S.view === 'vendors' && c) setTimeout(() => V(P(), c) && vendorDrawer(c));
}
window.addEventListener('hashchange', () => { fromHash(); render(); });

/* ---------- Account frame ---------- */
// Settings › Personal and Support show Intel's account page in a same-origin frame, sized to its content so the page
// scrolls once (as Pipeline's fitFrame). Load events do not bubble, so this listens in the capture phase.
document.addEventListener('load', e => {
  const frame = e.target;
  if (!frame.classList?.contains('account-frame')) return;
  const content = frame.contentDocument?.querySelector('.pipeline-account') || frame.contentDocument?.body;
  if (!content) return;
  const fit = () => { frame.style.height = Math.ceil(content.getBoundingClientRect().height) + 'px'; };
  const watch = new ResizeObserver(fit); watch.observe(content); fit();
  frame.contentWindow.addEventListener('pagehide', () => watch.disconnect(), {once: true});
}, true);

/* ---------- Assistant panel ---------- */
// Where a tool result points: another workspace, a screen (an in-app link, as fromHash reads) and a send drawer
// with the assistant's draft.
async function navigate(t) {
  if (!D) return;
  if (t.workspace && t.workspace !== D.workspace) { D = await C.load(t.workspace); Object.assign(S, {projectId: firstActive(), view: 'projects'}); }
  else if (t.refresh) await refresh(false);
  if (t.hash) fromHash(t.hash);
  render();
  if (t.drawer) openDraft(t.drawer);
}
// Reload the records after changes made in the chat, keeping the screen.
async function refresh(draw = true) {
  const previous = S.projectId && P()?.raw?.project?.scopeRevision;
  D = await C.load(D.workspace);
  // Changes from the assistant refresh the embedded panel. Ignore owner-only edits.
  const current = S.projectId && D.projects.find(p => p.id === S.projectId)?.raw?.project?.scopeRevision;
  if (HOST && draw && S.projectId && current != null && previous !== current &&
      ['scope','vendors','overview'].includes(S.view) && !$('#drawer').open && !S.busy) return vendorsAfterScope();
  if (S.projectId && !D.projects.some(p => p.id === S.projectId)) Object.assign(S, {projectId: firstActive(), view: 'projects'});
  if (draw) render();
}
function openDraft(x) {
  const p = P(); if (!p) return;
  const fill = (sel, text) => { const el = $(sel); if (el && text) { el.value = text; el.focus(); } };
  const rec = x.vendor && recipientOf(p, x.vendor);
  if (x.kind === 'send_request' && R(p, x.request)) { sendDrawer(x.request, x.vendors || []); fill('#send-msg', x.message); }
  else if ((x.kind === 'remind' || x.kind === 'resend') && rec) { messageDrawer(x.kind, rec.r.id, x.vendor); fill('#msg-body', x.message); }
  else if (x.kind === 'award_notice' && rec) { outcomeDrawer(x.vendor, p.award?.vendorId === x.vendor ? 'Selected' : 'Not selected', true); fill('#msg-body', x.message); }
  else if (x.kind === 'answer_question') fill('#ans-' + x.question, x.message);
  else if (x.kind === 'send_followup') fill('#new-followup', x.message);
}
// What the user is looking at, for the assistant: project, screen, selection, filters and an open drawer's draft.
function screen() {
  if (!D) return {loading: true};
  const p = P(), dr = $('#drawer'), fields = {};
  if (dr.open) for (const e of dr.querySelectorAll('textarea[id],input[id],select[id]')) fields[e.id] = e.type === 'checkbox' ? e.checked : e.value;
  if (dr.open && dr.querySelector('.svc-picker')) fields.serviceIds = pickedServices();
  for (const e of $$('#app textarea[id]')) if (e.value) fields[e.id] = e.value;
  return {workspace: D.workspace, project: p ? {id: p.id, name: p.name, example: p.example || undefined} : null, screen: S.view, link: currentHash(),
    request: S.view === 'requests' ? S.reqId || S.building || null : null, response_vendor: S.view === 'responses' ? S.respId : null,
    assessment: S.view === 'assessment' ? {tab: S.atab, view: S.viewId || null} : undefined, vendor_filters: S.view === 'vendors' ? S.vf : undefined,
    open_vendor: dr.open && dr.dataset.vendor || null,
    drawer: dr.open ? {title: dr.querySelector('h2')?.textContent || '', ticked_vendors: $$('[data-send-v]:checked').map(e => e.dataset.sendV), ticked_contacts: $$('[data-send-c]:checked').map(e => e.dataset.sendC)} : null,
    text: Object.keys(fields).length ? fields : undefined};
}

/* ---------- Start ---------- */
// Sponsors open https://outsource.trialagents.com/ (links in emails add ?workspace, ?project and
// ?vendor; Stripe returns with ?section=Billing; team invitations carry ?invite). Vendors open
// /r/<token>. Signed-out visitors are sent to sign in by client.js and come back here.
const params = new URLSearchParams(location.search), token = (location.pathname.match(/^\/r\/([\w-]{20,64})\/?$/) || [])[1];
if (token) {
  TOKEN = token; S.surface = 'supplier';
  try { VX = await C.vendor('open', TOKEN); }
  catch (e) { if (e.status !== 401) { renderHeader(); renderVendorError(e); } return; }
  render();
} else {
  try {
    let workspace = params.get('workspace');
    if (HOST) workspace = (await HOST.start)?.workspace || null;
    if (params.get('invite')) { workspace = (await C.accept(params.get('invite'))).workspace; notify('Welcome to the team'); }
    D = await C.load(workspace);
  } catch (e) {
    if (e.status !== 401) { renderHeader(); $('#app').innerHTML = '<section class="panel empty-panel"><div><h2>Outsource could not open</h2><p>' + E(e.message) + '</p></div><div class="example-actions"><a class="button primary" href="/">Try again</a></div></section>'; }
    return;
  }
  S.projectId = (params.get('project') && D.projects.some(p => p.id === params.get('project')) ? params.get('project') : firstActive()) || null;
  if (params.get('section')) Object.assign(S, {view: 'settings', settingsTab: params.get('section')});
  else if (!S.projectId) S.view = 'projects';
  const openVendor = params.get('project') && params.get('vendor');
  if (openVendor) S.view = 'vendors';
  if (HOST) { const first = await HOST.start; fromHash(first?.hash || ''); render(); if (first?.drawer) openDraft(first.drawer); }
  else {
    history.replaceState(null, '', '/' + (D.workspaces.length > 1 && params.get('workspace') ? '?workspace=' + encodeURIComponent(D.workspace) : '') + location.hash);
    fromHash();
    render();
    if (openVendor && V(P(), params.get('vendor'))) vendorDrawer(params.get('vendor'));
    live();
  }
}

// Live updates on the web (server/live.mjs): the server pushes the workspace's newest audit ID when any change commits
// (an assistant, a teammate, a vendor). A new ID reloads the data, at once or as soon as the user stops editing;
// this tab's own writes already show. Returning to the tab also checks, in case a push was missed. In an assistant
// panel the host's polling does this instead (claude.js, chatgpt.js).
function live() {
  let seen = null, pending = false, timer = null, source = null, ws = null;
  const editing = () => { const a = document.activeElement; return $('#drawer').open || $('#confirm-dialog')?.open || S.draft || S.building || S.busy || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('main, #drawer')); };
  const apply = async () => {
    if (!pending) return;
    if (editing()) { timer ??= setInterval(apply, 1500); return; }
    clearInterval(timer); timer = null; pending = false;
    try { await refresh(); } catch {}
  };
  const saw = id => {
    if (seen === null || id === seen) { seen = id; return; }
    seen = id;
    if (C.writing || Date.now() - C.wrote < 2500) return;
    pending = true; apply();
  };
  const connect = () => {
    if (ws === D.workspace && source) return;
    source?.close(); ws = D.workspace; seen = null;
    if (!window.EventSource) return;
    source = new EventSource('/api/outsource/events?workspace=' + encodeURIComponent(ws));
    source.addEventListener('latest', e => saw(e.data));
  };
  const check = async () => {
    if (document.hidden || !D) return;
    if (ws !== D.workspace) return connect();
    try { saw((await C.query('activity.latest')).latest); } catch {}
  };
  connect();
  document.addEventListener('visibilitychange', check);
  window.addEventListener('focus', check);
  window.addEventListener('hashchange', () => { if (ws !== D?.workspace) connect(); });
}
window.outsourcing = {S, get D() { return D; }, get VX() { return VX; }, render, navigate, screen, refresh, currentHash};
})();
