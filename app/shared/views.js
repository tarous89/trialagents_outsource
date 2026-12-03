// TrialAgents Outsource custom views, shared by the server (validation, live data for assistants)
// and the web app (rendering). A view belongs to one project and shows in Assessment › Custom views.
//
// Renderers, as in TrialAgents Pipeline:
//   live         a saved query over one dataset of the project; always current
//   static       authored HTML/SVG, dated: shows the data as of its save
//   interactive  authored HTML with labelled inputs, selects and textareas whose values are saved
// Authored markup has no scripts, frames, forms, event handlers or external resources; the browser
// sanitises it again and renders it inside a shadow root, so it cannot touch the app.
(function () {
const MAX_PRESENTATION = 200000;
const KINDS = ['Table', 'Chart', 'Tracker', 'Scorecard', 'Form', 'Report'];
const OPS = ['eq', 'ne', 'contains', 'gte', 'lte', 'empty', 'in'];

const day = v => v ? new Date(v).toISOString().slice(0, 10) : '';
const STATE = {open: 'Open', submitted: 'Response received', declined: 'Declined', expired: 'Expired', deactivated: 'Deactivated', none: 'Not sent'};
const show = (q, a) => {
  if (a === undefined || a === null || a === '') return '';
  if (Array.isArray(a)) return q.type === 'file' ? a.length + ' file' + (a.length === 1 ? '' : 's') : a.join(', ');
  if (q.type === 'pricing') return Object.values(a).map(([n, t]) => [n, t].filter(x => x !== null && x !== '').join(' ')).join('; ');
  return String(a);
};

// Each dataset turns a project snapshot (the server's project.read) into flat rows.
const DATASETS = {
  vendors: {label: 'One row per vendor: segment, request status and qualification checks',
    fields: ['vendor', 'segment', 'rank', 'country', 'hq', 'services', 'request', 'status', 'sent', 'due', 'responded', 'qualifications_met', 'qualifications_unknown', 'suggested_by'],
    rows(s) {
      return s.vendors.map(v => {
        const rec = s.recipients.find(r => r.vendor_id === v.id), resp = s.responses.find(r => r.vendor_id === v.id), fit = Object.values(v.fit || {});
        return {vendor: v.name, segment: v.segment, rank: v.rank ?? null, country: v.country || '', hq: v.hq || '', services: v.services || '',
          request: rec ? (s.requests.find(r => r.id === rec.request_id) || {}).title || '' : '', status: STATE[rec ? rec.state : 'none'],
          sent: day(rec && rec.sent_at), due: day(rec && rec.due_at), responded: day(resp && resp.submitted_at),
          qualifications_met: fit.filter(f => f[0] === 'Meets').length, qualifications_unknown: fit.filter(f => f[0] === 'Unknown').length, suggested_by: v.suggested ? v.suggested.by : ''};
      });
    }},
  prices: {label: 'One row per vendor and priced deliverable, from submitted pricing answers',
    fields: ['vendor', 'segment', 'question', 'deliverable', 'amount', 'note'],
    rows(s) {
      const out = [], scopeItems = (s.project.scope && s.project.scope.deliverables) || [];
      for (const resp of submitted(s)) for (const q of questions(s, resp)) if (q.type === 'pricing')
        for (const [k, [n, t]] of Object.entries((resp.answers || {})[q.id] || {}))
          out.push({...who(s, resp), question: q.text, deliverable: k === 'all' ? 'Total' : (scopeItems.find(d => d.id === k) || {}).text || k, amount: n, note: t || ''});
      return out;
    }},
  answers: {label: 'One row per vendor and question, from submitted responses',
    fields: ['vendor', 'segment', 'section', 'question', 'type', 'answer'],
    rows(s) {
      const out = [];
      for (const resp of submitted(s)) {
        const r = s.requests.find(x => x.id === resp.request_id);
        for (const sec of (r && r.sections) || []) for (const q of sec.questions)
          out.push({...who(s, resp), section: sec.name, question: q.text, type: q.type, answer: show(q, (resp.answers || {})[q.id])});
      }
      return out;
    }},
  ratings: {label: 'One row per vendor and criterion, with the overall verdict',
    fields: ['vendor', 'segment', 'criterion', 'rating', 'comment', 'by', 'drafted_by', 'date'],
    rows(s) {
      const crit = id => id === 'overall' ? 'Overall verdict' : ((s.project.scope.criteria || []).find(c => c.id === id) || {}).text || id;
      return s.ratings.map(r => ({vendor: name(s, r.vendor_id), segment: seg(s, r.vendor_id), criterion: crit(r.criterion), rating: r.rating, comment: r.comment || '', by: r.by_name, drafted_by: r.draft_by || '', date: day(r.at)}));
    }},
  qualifications: {label: 'One row per vendor and qualification check',
    fields: ['vendor', 'segment', 'qualification', 'level', 'result', 'note'],
    rows(s) {
      const out = [];
      for (const v of s.vendors) for (const q of s.project.scope.qualifications || []) {
        const f = (v.fit || {})[q.id] || ['Unknown', ''];
        out.push({vendor: v.name, segment: v.segment, qualification: q.text, level: q.level, result: f[0], note: f[1] || ''});
      }
      return out;
    }},
  questions: {label: 'Vendor questions and follow-ups, with their answers',
    fields: ['vendor', 'kind', 'text', 'asked', 'by', 'answer', 'answered'],
    rows(s) {
      return s.messages.map(m => ({vendor: name(s, m.vendor_id), kind: m.kind === 'question' ? 'Vendor question' : 'Follow-up', text: m.body, asked: day(m.at), by: m.by_name, answer: m.answer || '', answered: day(m.answer_at)}));
    }},
  milestones: {label: 'Project milestones from the scope',
    fields: ['milestone', 'date'],
    rows(s) { return (s.project.scope.milestones || []).map(m => ({milestone: m.text, date: m.date || ''})); }},
};
function submitted(s) { return s.responses.filter(r => r.submitted_at); }
function questions(s, resp) { const r = s.requests.find(x => x.id === resp.request_id); return r ? r.sections.flatMap(x => x.questions) : []; }
function name(s, id) { return (s.vendors.find(v => v.id === id) || {}).name || ''; }
function seg(s, id) { return (s.vendors.find(v => v.id === id) || {}).segment || ''; }
function who(s, resp) { return {vendor: name(s, resp.vendor_id), segment: seg(s, resp.vendor_id)}; }

// Throws an Error with a message an assistant can act on.
function checkQuery(q) {
  const fail = m => { throw Object.assign(new Error(m), {status: 400}); };
  if (!q || typeof q !== 'object' || Array.isArray(q)) fail('A live view needs a query');
  const known = ['dataset', 'fields', 'where', 'sort', 'descending', 'group', 'sum', 'limit'];
  if (Object.keys(q).some(k => !known.includes(k))) fail('Unknown query field; use ' + known.join(', '));
  const d = DATASETS[q.dataset];
  if (!d) fail('Unknown dataset; use one of ' + Object.keys(DATASETS).join(', '));
  const field = f => { if (!d.fields.includes(f)) fail('Unknown field "' + f + '" in ' + q.dataset + '; use ' + d.fields.join(', ')); };
  if (q.fields !== undefined) { if (!Array.isArray(q.fields) || !q.fields.length || q.fields.length > 20) fail('List 1 to 20 fields'); q.fields.forEach(field); }
  if (q.where !== undefined) {
    if (!Array.isArray(q.where) || q.where.length > 10) fail('Use at most 10 conditions');
    for (const c of q.where) { if (!c || typeof c !== 'object') fail('Invalid condition'); field(c.field); if (!OPS.includes(c.op)) fail('Condition op is one of ' + OPS.join(', ')); }
  }
  for (const k of ['sort', 'group', 'sum']) if (q[k] !== undefined) field(q[k]);
  if (q.limit !== undefined && !(Number.isInteger(q.limit) && q.limit > 0 && q.limit <= 500)) fail('Limit is 1 to 500');
  return q;
}
function matches(row, c) {
  const v = row[c.field], x = c.value;
  switch (c.op) {
    case 'eq': return String(v) === String(x);
    case 'ne': return String(v) !== String(x);
    case 'contains': return String(v).toLowerCase().includes(String(x).toLowerCase());
    case 'gte': return v !== '' && v !== null && v >= x;
    case 'lte': return v !== '' && v !== null && v <= x;
    case 'empty': return v === '' || v === null || v === undefined;
    case 'in': return Array.isArray(x) && x.map(String).includes(String(v));
  }
  return false;
}
// Rows for a live view, or groups when the query groups by a field.
function run(snapshot, query) {
  const q = checkQuery(query), d = DATASETS[q.dataset];
  let rows = d.rows(snapshot).filter(r => (q.where || []).every(c => matches(r, c)));
  if (q.sort) rows.sort((a, b) => (a[q.sort] > b[q.sort] ? 1 : a[q.sort] < b[q.sort] ? -1 : 0) * (q.descending ? -1 : 1));
  if (q.group) {
    const groups = new Map();
    for (const r of rows) { const g = groups.get(r[q.group]) || {key: r[q.group], count: 0, sum: 0}; g.count++; if (q.sum) g.sum += Number(r[q.sum]) || 0; groups.set(r[q.group], g); }
    return {dataset: q.dataset, group: q.group, sum: q.sum || null, groups: [...groups.values()].slice(0, q.limit || 500)};
  }
  const fields = q.fields || d.fields;
  return {dataset: q.dataset, fields, rows: rows.slice(0, q.limit || 500).map(r => Object.fromEntries(fields.map(f => [f, r[f]])))};
}

// Server-side check of authored markup. The browser sanitises again before rendering.
const BANNED = [/<\s*\/?\s*(script|iframe|frame|object|embed|link|meta|base|form|style|template|portal)\b/i, /\son[a-z]+\s*=/i, /javascript\s*:/i, /url\s*\(\s*['"]?\s*(https?:|\/\/)/i, /\s(src|href|action|formaction|xlink:href)\s*=\s*['"]?\s*(https?:|\/\/|javascript)/i];
function checkMarkup(html) {
  if (typeof html !== 'string' || !html.trim()) return 'Add the view’s HTML or SVG';
  if (new TextEncoder().encode(html).length > MAX_PRESENTATION) return 'A view is at most 200 KB';
  return BANNED.some(r => r.test(html)) ? 'Views cannot contain scripts, frames, forms, style elements, event handlers or external resources. Use inline style attributes and data: images.' : null;
}

// Browser sanitiser: keeps an allow-list of HTML and SVG elements and attributes.
const TAGS = new Set('a abbr b blockquote br caption code col colgroup dd del details div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img input label legend li mark meter ol option optgroup p pre progress q s section select small span strong sub summary sup table tbody td textarea tfoot th thead time tr u ul fieldset button svg g path rect circle ellipse line polyline polygon text tspan title desc defs lineargradient radialgradient stop clippath mask pattern marker symbol use'.split(' '));
const ATTRS = new Set('class id style title role colspan rowspan scope headers align valign width height alt src type name value checked selected disabled readonly placeholder min max step rows cols multiple for open datetime lang dir tabindex viewbox xmlns d fill fill-opacity fill-rule stroke stroke-width stroke-dasharray stroke-linecap stroke-linejoin stroke-opacity opacity transform x y x1 y1 x2 y2 cx cy r rx ry points font-size font-weight font-family text-anchor dominant-baseline offset stop-color stop-opacity gradientunits gradienttransform clip-path mask marker-end marker-start preserveaspectratio href'.split(' '));
function sanitize(html, doc) {
  const tpl = doc.createElement('template'); tpl.innerHTML = String(html);
  const walk = node => {
    for (const el of [...node.children]) {
      const tag = el.tagName.toLowerCase();
      if (!TAGS.has(tag)) { el.remove(); continue; }
      for (const a of [...el.attributes]) {
        const n = a.name.toLowerCase(), v = a.value.trim();
        const ok = ATTRS.has(n) || n.startsWith('data-') || n.startsWith('aria-');
        const url = ['src', 'href'].includes(n);
        if (!ok || (url && !(v.startsWith('#') || (n === 'src' && /^data:image\/(png|jpeg|gif|webp);/i.test(v)))) || (n === 'style' && /url\s*\(|expression\s*\(|@import/i.test(v))) el.removeAttribute(a.name);
      }
      if (tag === 'button') el.setAttribute('type', 'button');
      walk(el.content || el);
    }
  };
  walk(tpl.content);
  return tpl.content;
}

const THEME = 'Match the Outsource app: Inter with a system sans-serif fallback; text #172638, secondary text #536478; white panels with a 1px #dde3ea border and 10px radius on a #f4f6fa background; accent #1b6b4a; good #1d4d33 on #eaf6ef, warning #5d4300 on #fff6dc, risk #8a1c1c on #fdecec. 14px body, 20px headings, 24px between sections, 16px inside panels, 8px between labels and controls. Tables: left-aligned text, right-aligned numbers, 1px #e6ebf0 row borders. Fill the width; no fixed widths over 1200px.';
const PROCEDURE = 'Pick the renderer. live: save a query (dataset, fields, where, sort, descending, group, sum, limit) and the app renders a current table, or bars when grouped. static: read the data you need (read the project or a dataset), then save HTML/SVG; it shows the data as of the save, so state the date in it. interactive: HTML with labelled input, select and textarea elements, each with a stable id (for a tracker or scorecard); the app saves their values for the team. Use inline style attributes only; no scripts, style elements, frames, forms, event handlers or external URLs; images only as data: URIs. Give a short title, a one-line summary and a kind (' + KINDS.join(', ') + '). To revise, pass the view id and its version. Show the saved view to the user.';

const api = {DATASETS, KINDS, MAX_PRESENTATION, THEME, PROCEDURE, checkQuery, checkMarkup, run, sanitize,
  datasets: () => Object.fromEntries(Object.entries(DATASETS).map(([k, d]) => [k, {label: d.label, fields: d.fields}]))};
if (typeof window !== 'undefined') window.OUTSOURCE_VIEWS = api;
if (typeof globalThis !== 'undefined') globalThis.OUTSOURCE_VIEWS = api;
})();
