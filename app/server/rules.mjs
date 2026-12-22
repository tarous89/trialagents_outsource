// Validation for TrialAgents Outsource. Every write goes through these checks, whoever sends it:
// the web app, ChatGPT, Claude or a vendor. Errors carry an HTTP status for the API route.
import catalogue from './catalogue.json' with {type: 'json'}
const scopeTargets = new Set(catalogue.stages.flatMap(stage =>
  stage.categories.flatMap(category => [category.id, ...category.services.map(service => service.id)])))

export class OutsourceError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
export function check(condition, message, status = 400) {
  if (!condition) throw new OutsourceError(status, message)
}
export const uuid = v => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export const key = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v)
export const title = (v, max = 240) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
export const text = (v, max = 20000) => v === undefined || v === null || (typeof v === 'string' && v.length <= max)
export const email = v => typeof v === 'string' && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
export const isoDate = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false
  const ms = Date.parse(v)
  return Number.isFinite(ms) && new Date(ms).toISOString().startsWith(v)
}

export const SEGMENTS = ['Longlist', 'Shortlist', 'Finalist', 'On hold', 'Selected', 'Not selected']
export const OUTCOMES = ['Selected', 'Not selected']
export const RATINGS = ['Strong', 'Viable', 'Weak', 'Needs clarification']
export const STATUSES = ['Scoping', 'Requesting', 'Evaluating', 'Awarded', 'Closed']
export const FIT = ['Meets', 'Partly meets', 'Does not meet', 'Unknown']
export const LOG_KINDS = ['Meeting', 'Scheduled', 'Received', 'Call', 'Note']
export const NOTICE_KEYS = ['response', 'question', 'followup', 'declined', 'closing', 'weekly', 'owner']
export const DEFAULT_PREFERENCES = {response: true, question: true, followup: true, declined: true, closing: true, weekly: false, owner: true}
export const DEFAULT_SETTINGS = {currency: 'EUR', dateFormat: 'short', weeks: 4, remindDays: 2}
export const QUESTION_TYPES = ['short_text', 'long_text', 'number', 'scale', 'date', 'single_choice', 'multi_choice', 'yes_no', 'file', 'pricing']
export const MAX_FILE_BYTES = 8 * 1024 * 1024

const plain = v => v && typeof v === 'object' && !Array.isArray(v)
const list = (v, max) => Array.isArray(v) && v.length <= max
const only = (o, keys) => Object.keys(o).every(k => keys.includes(k))

export function settings(input) {
  check(plain(input), 'Invalid settings')
  const value = {...DEFAULT_SETTINGS, ...input}
  check(only(value, Object.keys(DEFAULT_SETTINGS)), 'Unknown setting')
  check(['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'AUD', 'JPY'].includes(value.currency), 'Unknown currency')
  check(['short', 'dmy', 'mdy', 'iso'].includes(value.dateFormat), 'Unknown date format')
  check(Number.isInteger(value.weeks) && value.weeks >= 1 && value.weeks <= 26, 'Requests stay open 1 to 26 weeks')
  check(Number.isInteger(value.remindDays) && value.remindDays >= 0 && value.remindDays <= 30, 'Reminders go 0 to 30 days before closing')
  return value
}
export function preferences(input) {
  check(plain(input) && Object.entries(input).every(([k, v]) => NOTICE_KEYS.includes(k) && typeof v === 'boolean'), 'Invalid notification preference')
  return input
}

// Scope: the vendor-facing part (summary, geography, milestones, deliverables, qualifications)
// and the internal part (assumptions, criteria, notes). Notes are appended with project.note.
export function scope(input) {
  check(plain(input), 'Invalid scope')
  check(only(input, ['serviceIds', 'serviceId', 'summary', 'geography', 'milestones', 'deliverables', 'qualifications', 'criteria', 'assumptions', 'contact']), 'Unknown scope field')
  const s = {summary: '', geography: '', milestones: [], deliverables: [], qualifications: [], criteria: [], assumptions: '', ...input}
  check(s.serviceId === undefined || s.serviceId === '' || scopeTargets.has(s.serviceId), 'Unknown service or category')
  if (s.serviceIds !== undefined) {
    check(list(s.serviceIds, scopeTargets.size) && s.serviceIds.every(id => scopeTargets.has(id)), 'Unknown service or category')
    s.serviceIds = [...new Set(s.serviceIds)]
    s.serviceId = s.serviceIds[0] || ''
  }
  check(text(s.summary) && text(s.geography, 1000) && text(s.assumptions), 'Scope text is too long')
  check(list(s.milestones, 50) && s.milestones.every(m => plain(m) && title(m.text) && (!m.date || isoDate(m.date))), 'Each milestone needs a name and a valid date')
  const ids = new Set()
  const items = (arr, levels, label) => {
    check(list(arr, 100), 'Too many ' + label)
    for (const x of arr) {
      check(plain(x) && key(x.id) && title(x.text, 1000) && (!levels || levels.includes(x.level)), 'Invalid ' + label.replace(/s$/, ''))
      check(!ids.has(x.id), 'Duplicate scope item ID'); ids.add(x.id)
    }
  }
  items(s.deliverables, ['Required', 'Optional'], 'deliverables')
  items(s.qualifications, ['Required', 'Preferred'], 'qualifications')
  items(s.criteria, null, 'criteria')
  if (s.contact !== undefined) check(s.contact === null || (plain(s.contact) && title(s.contact.name) && email(s.contact.email)), 'The contact needs a name and an email')
  return s
}

export function contacts(arr) {
  check(list(arr, 20), 'Too many contacts')
  const ids = new Set()
  // A contact has a first and a last name; name is the two joined (what emails and lists show). Contacts saved
  // before the split, or sent with name only, keep name as given and split it at the first space.
  const out = arr.map(c => {
    check(plain(c), 'Each contact needs a name and a valid email')
    const firstName = String(c.firstName ?? '').trim(), lastName = String(c.lastName ?? '').trim()
    const name = firstName || lastName ? [firstName, lastName].filter(Boolean).join(' ') : String(c.name ?? '').trim()
    const [f = '', ...l] = name.split(/\s+/)
    return {id: c.id, firstName: firstName || lastName ? firstName : f, lastName: firstName || lastName ? lastName : l.join(' '), name, title: c.title || '', email: typeof c.email === 'string' ? c.email.trim().toLowerCase() : c.email}
  })
  for (const c of out) {
    check(key(c.id) && title(c.name) && text(c.firstName, 120) && text(c.lastName, 120) && email(c.email) && text(c.title, 240), 'Each contact needs a name and a valid email')
    check(!ids.has(c.id), 'Duplicate contact'); ids.add(c.id)
  }
  return out
}
export function vendor(input) {
  check(plain(input), 'Invalid vendor')
  check(only(input, ['id', 'name', 'country', 'hq', 'services', 'contacts', 'fit', 'rank', 'suggested', 'segment']), 'Unknown vendor field')
  check(title(input.name), 'Name the vendor')
  check(text(input.country, 2) && text(input.hq, 240) && text(input.services, 1000), 'Invalid vendor details')
  check(input.rank === undefined || input.rank === null || (Number.isInteger(input.rank) && input.rank > 0 && input.rank < 10000), 'Invalid rank')
  const fit = input.fit ?? {}
  check(plain(fit) && Object.entries(fit).every(([k, v]) => key(k) && Array.isArray(v) && FIT.includes(v[0]) && text(v[1], 1000)), 'Invalid qualification check')
  const suggested = input.suggested ?? null
  check(suggested === null || (plain(suggested) && ['ChatGPT', 'Claude'].includes(suggested.by) && (!suggested.date || isoDate(suggested.date)) &&
    (suggested.sources === undefined || (list(suggested.sources, 10) && suggested.sources.every(x => title(x, 300))))), 'A suggestion has the assistant, a date and up to 10 sources')
  return {name: input.name.trim(), country: input.country || '', hq: input.hq || '', services: input.services || '', contacts: contacts(input.contacts ?? []), fit, rank: input.rank ?? null, suggested}
}

// Requests follow docs/REQUEST_SCHEMA.md. Unknown types are rejected so every page can render
// what it receives.
export function request(input, scopeValue) {
  check(plain(input), 'Invalid request')
  check(only(input, ['id', 'title', 'weeks', 'instructions', 'attachments', 'sections']), 'Unknown request field')
  check(title(input.title), 'Name the request')
  check(input.weeks === undefined || (Number.isInteger(input.weeks) && input.weeks >= 1 && input.weeks <= 26), 'Requests stay open 1 to 26 weeks')
  check(text(input.instructions), 'Instructions are too long')
  const attachments = input.attachments ?? []
  check(list(attachments, 20) && attachments.every(plain), 'Invalid attachment')
  const sections = input.sections ?? []
  check(list(sections, 30), 'Too many sections')
  const deliverables = new Set((scopeValue?.deliverables ?? []).map(d => d.id)), ids = new Set()
  for (const s of sections) {
    check(plain(s) && key(s.id) && title(s.name) && list(s.questions, 100), 'Each section needs an ID, a name and its questions')
    check(!ids.has(s.id), 'Duplicate section ID'); ids.add(s.id)
    for (const q of s.questions) {
      check(plain(q) && key(q.id) && QUESTION_TYPES.includes(q.type) && title(q.text, 2000) && text(q.help, 1000), 'Invalid question')
      check(!ids.has(q.id), 'Duplicate question ID'); ids.add(q.id)
      if (['single_choice', 'multi_choice'].includes(q.type)) check(list(q.options, 100) && q.options.length >= 2 && q.options.every(o => title(o, 500)), 'Choice questions need at least two options')
      if (q.type === 'single_choice') check(!q.display || ['dropdown', 'radio'].includes(q.display), 'Invalid display')
      if (['number', 'scale'].includes(q.type)) check([q.min, q.max].every(v => v === undefined || Number.isFinite(v)) && !(q.min > q.max), 'Minimum must not exceed maximum')
      if (q.type === 'scale') check(Number.isFinite(q.min) && Number.isFinite(q.max), 'Scales need a minimum and maximum')
      if (q.type === 'date') check([q.min, q.max].every(v => v === undefined || isoDate(v)) && !(q.min > q.max), 'Invalid date range')
      if (q.type === 'pricing') {
        check(!q.per || ['deliverable', 'total'].includes(q.per), 'Pricing is per deliverable or total')
        check((q.deliverables ?? []).every(d => deliverables.has(d)), 'Pricing refers to a deliverable that is not in the scope')
      }
    }
  }
  return {title: input.title.trim(), weeks: input.weeks ?? null, instructions: input.instructions || '', attachments, sections}
}
export const questions = req => req.sections.flatMap(s => s.questions)

// A vendor's answer to one question. Drafts may be partial; submission checks required answers.
export function answer(q, v) {
  if (v === undefined || v === null || v === '') return true
  switch (q.type) {
    case 'short_text': return typeof v === 'string' && v.length <= 2000
    case 'long_text': return typeof v === 'string' && v.length <= 50000
    case 'number': return typeof v === 'number' && Number.isFinite(v) && !(v < q.min) && !(v > q.max)
    case 'scale': return Number.isInteger(v) && v >= q.min && v <= q.max
    case 'date': return isoDate(v) && !(q.min && v < q.min) && !(q.max && v > q.max)
    case 'single_choice': return q.options.includes(v)
    case 'multi_choice': return Array.isArray(v) && new Set(v).size === v.length && v.every(x => q.options.includes(x)) && !(v.length > q.max_selected)
    case 'yes_no': return v === 'Yes' || v === 'No'
    case 'file': return Array.isArray(v) && v.every(uuid) && (q.multiple || v.length <= 1)
    // {deliverableId | 'all': [amount or null, breakdown text]}
    case 'pricing': return plain(v) && Object.entries(v).every(([k, n]) => key(k) && Array.isArray(n) && n.length === 2 && (n[0] === null || (typeof n[0] === 'number' && Number.isFinite(n[0]) && n[0] >= 0)) && typeof n[1] === 'string' && n[1].length <= 2000)
  }
  return false
}
// As the interface counts it: a pricing answer needs at least one amount.
export const answered = (q, v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length) &&
  !(q.type === 'pricing' && !Object.values(v).some(([n]) => n !== null))

// Files arrive as data URLs. Stored separately and referenced by ID.
export function upload(f) {
  check(plain(f) && title(f.name) && typeof f.url === 'string' && /^data:[\w.+-]+\/[\w.+-]+;base64,[A-Za-z0-9+/]*={0,2}$/.test(f.url), 'Invalid file')
  const size = Math.floor((f.url.length - f.url.indexOf(',') - 1) * 3 / 4)
  check(size <= MAX_FILE_BYTES, 'Files are limited to 8 MB each', 413)
  return {name: f.name.trim(), url: f.url, size}
}
