// Public application entries and an optional server-only provider export. Never ship this index to a panel.
import catalogue from './catalogue.json' with {type:'json'}
import {brotliDecompressSync} from 'node:zlib'
import fallback from './provider-index.json' with {type:'json'}
import trialTags from './service-tags.json' with {type:'json'}
import {createHash} from 'node:crypto'
import {OutsourceError} from './rules.mjs'

// The deployment owns its private index. Neither the plugin nor the source tree contains it.
function loadProviderIndex() {
  const snapshot = process.env.OUTSOURCE_PROVIDER_SNAPSHOT_BR
  if (!snapshot) return fallback
  try {
    const rows = JSON.parse(brotliDecompressSync(Buffer.from(snapshot,'base64'), {maxOutputLength: 4_000_000}))
    if (Array.isArray(rows) && rows.every(r=>Array.isArray(r) && r.length===7 && Array.isArray(r[2]) && r[3] && r[4])) return rows
  } catch { /* do not log the snapshot */ }
  console.error('Outsource provider snapshot invalid. Using the local fallback.')
  return fallback
}
const records = loadProviderIndex()

export const DIRECTORY_URL = 'https://trialagents.com/_snapshot/cros/index.json'
export const COVERAGE = 'CTIS records EU/EEA application roles since 2021. The provider catalogue includes other services and regions. It does not cover every provider. Trial countries are study locations. Listings and trial roles do not guarantee capacity or availability.'

// A cached loader: fetches the snapshot at most once a day, keeps the last good copy on failure, and
// drops the parsed copy (about 15 MB) after `idle` without a search, so the shared service does not hold it.
export function directoryLoader({fetch = globalThis.fetch, url = DIRECTORY_URL, ttl = 86400000, idle = 600000} = {}) {
  let cached = null, at = 0, pending = null, timer = null
  const touch = () => { clearTimeout(timer); timer = setTimeout(() => { cached = null }, idle); timer.unref?.() }
  return async () => {
    if (cached && Date.now() - at < ttl) { touch(); return cached }
    pending ??= (async () => {
      try {
        const res = await fetch(url, {signal: AbortSignal.timeout(20000)})
        if (!res.ok) throw new Error('Directory returned ' + res.status)
        cached = index(await res.json()); at = Date.now()
      } catch (e) { if (!cached) {
        if (!records.length) throw new OutsourceError(503, 'The TrialAgents CRO directory is unavailable; try again shortly')
        return index({companies:[],trials:[],updated:null,fields:{services:[],country_codes:[],phase:[],therapeutic_areas:[],modalities:[]}})
      } }
      finally { pending = null }
      touch()
      return cached
    })()
    return pending
  }
}

// Precomputes lowercase tag names once per snapshot.
export function index(snapshot) {
  const lower = list => list.map(x => String(x).toLowerCase())
  return {...snapshot, lower: Object.fromEntries(Object.entries(snapshot.fields).map(([k, v]) => [k, lower(v)]))}
}

const words = v => (Array.isArray(v) ? v : v ? [v] : []).map(x => String(x).trim().toLowerCase()).filter(Boolean)
// Indices of the tags that contain any of the terms ("monitoring" matches "Clinical monitoring").
const tagsFor = (tags, terms) => terms.length ? new Set(tags.flatMap((t, i) => terms.some(term => t.includes(term)) ? [i] : [])) : null
const any = (set, list) => !set || (list || []).some(i => set.has(i))

function trialResults(dir, input) {

  const services = words(input.services), name = words(input.name)[0]
  const filters = {
    services: tagsFor(dir.lower.services, services),
    countries: tagsFor(dir.lower.country_codes, words(input.countries).map(c => c.slice(0, 2))),
    therapeutic_areas: tagsFor(dir.lower.therapeutic_areas, words(input.therapeutic_areas)),
    modalities: tagsFor(dir.lower.modalities, words(input.modalities)),
    phases: tagsFor(dir.lower.phase, words(input.phases).map(p => p.replace(/^phase\s*/, ''))),
  }
  // An unknown term matches nothing, rather than silently widening the search.
  const unmatched = Object.entries(filters).filter(([, s]) => s && !s.size).map(([k]) => k)
  if (unmatched.length) return {results: [], total: 0, unmatched, coverage: COVERAGE, snapshot: dir.updated,
    options: {countries: dir.fields.country_codes, therapeutic_areas: dir.fields.therapeutic_areas, modalities: dir.fields.modalities, phases: dir.fields.phase}}
  const trialOk = t => {
    const tr = dir.trials[t]
    return any(filters.countries, tr.country_codes) && any(filters.therapeutic_areas, tr.therapeutic_areas) &&
      any(filters.modalities, tr.modalities) && any(filters.phases, tr.phase)
  }
  const results = []
  for (const c of dir.companies) {
    if (name && ![c.name, ...(c.aliases || [])].some(a => String(a).toLowerCase().includes(name))) continue
    const trials = new Set(), seen = new Map(), countries = new Map()
    for (const [t, svc] of c.entries) {
      if (filters.services && !svc.some(i => filters.services.has(i))) continue
      if (!trialOk(t)) continue
      trials.add(t)
      for (const i of svc) if (!filters.services || filters.services.has(i)) seen.set(i, (seen.get(i) || 0) + 1)
    }
    if (!trials.size) continue
    for (const t of trials) for (const i of dir.trials[t].country_codes || []) countries.set(i, (countries.get(i) || 0) + 1)
    const top = (m, tags, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([i]) => tags[i])
    results.push({slug: c.slug, name: c.name, matching_trials: trials.size, total_trials: new Set(c.entries.map(e => e[0])).size,
      services: top(seen, dir.fields.services, 5), countries: top(countries, dir.fields.country_codes, 6),
      url: 'https://trialagents.com/cros/' + c.slug})
  }
  results.sort((a, b) => b.matching_trials - a.matching_trials || a.name.localeCompare(b.name))
  return {results, total: results.length, coverage: COVERAGE, snapshot: dir.updated}
}

const items = catalogue.stages.flatMap(stage => stage.categories.flatMap(c =>
  [{id:c.id, label:c.label}, ...c.services.map(s => ({id:s.id, label:s.label, parent:c.id}))]))
const byId = new Map(items.map(item => [item.id,item]))
const normal = value => value.toLowerCase().replace(/[-_]/g,' ').trim()
function resolve(terms) {
  const targets = new Set(), tags = new Set(), matches = new Map()
  for (const raw of terms) {
    const term = normal(raw)
    const exact = items.filter(x => normal(x.label) === term || x.id === raw)
    const choices = exact.length ? exact : items.filter(x => normal(x.label).includes(term))
    if (!byId.has(raw)) tags.add(raw)
    for (const item of choices) {
      matches.set(item.id,item)
      targets.add(item.id)
      if (item.id === 'monitoring') {
        targets.add('onsite_monitoring')
        targets.add('remote_monitoring')
      }
      if (!item.parent) for (const child of items) if (child.parent === item.id) targets.add(child.id)
    }
  }
  for (const id of targets) if (trialTags[id]) tags.add(trialTags[id].toLowerCase())
  return {targets, tags:[...tags], matches:[...matches.values()].slice(0,20)}
}

// Tuple layout is documented in docs/PROVIDER_SEARCH.md. Missing trial evidence stays null.
function matchVendors(dir, input, providers) {
  const services = words(input.services), name = words(input.name)[0]
  const {targets,tags,matches} = resolve(services)
  const trialOnly = ['countries','therapeutic_areas','modalities','phases'].some(k => words(input[k]).length)
  const base = trialResults(dir,{...input,services:tags.length ? tags : services})
  if (dir.updated === null) base.coverage += ' Public trial snapshot unavailable. Only stored provider records are available.'
  const baseNames = new Map(base.results.map(r=>[normal(r.name),r]))
  const found = new Map(base.results.map(r => [r.slug,r]))
  const extra = []
  for (const [company,host,slugs,offers,roles,contact,email] of providers) {
    const linked = slugs.map(s => found.get(s)).filter(Boolean)
    if (!linked.length && baseNames.has(normal(company))) linked.push(baseNames.get(normal(company)))
    const website = 'https://'+host
    const info = businessProfile(company,website) || {website,contact_url:contact,business_email:email}
    if (linked.length) {
      for (const r of linked) if (normal(r.name)===normal(company) || slugs.length===1) Object.assign(r,info)
      continue
    }
    // Never use an office or separate studies to satisfy trial filters.
    if (trialOnly || (name && !company.toLowerCase().includes(name) && !host.includes(name))) continue
    const relevant = id => !services.length || targets.has(id)
    const evidence = Object.keys(roles).filter(relevant).sort((a,b)=>roles[b][0]-roles[a][0])
    const listed = Object.keys(offers).filter(relevant).sort((a,b)=>offers[b][0]-offers[a][0])
    if (services.length && !evidence.length && !listed.length) continue
    const role = roles[evidence[0]], offer = offers[listed[0]]
    extra.push({...info,name:company,services:[...new Set([...evidence,...listed])].slice(0,6).map(id=>byId.get(id).label),
      matching_trials:role?.[0] ?? null,trial_service:role ? byId.get(evidence[0]).label : null,
      example_trial:role?.[1] ?? null, url:offer?.[1] || info.website,
      evidence:role ? 'CTIS recorded role' : offer ? (offer[0]===2 ? 'Specific offer' : 'Listed capability') : null})
  }
  const results = [...base.results.map(({slug,...r}) => ({...r,evidence:'CTIS application'})),...extra]
  const priority = r => r.evidence==='Specific offer' ? 2 : r.evidence==='Listed capability' ? 1 : 0
  results.sort((a,b)=>(b.matching_trials||0)-(a.matching_trials||0) || priority(b)-priority(a) || a.name.localeCompare(b.name))
  if (targets.size && !trialOnly && base.unmatched?.includes('services')) delete base.unmatched
  const unique = new Map()
  for (const row of results) {
    const key = vendorKey(row.name)
    if (key && !unique.has(key)) {
      const info = businessProfile(row.name,row.website)
      unique.set(key, info ? {...row,...info} : row)
    }
  }
  return {...base,service_options:matches,results:[...unique.values()]}
}

// Scope is deliberately narrower than a directory search. No selection means no
// automatic vendors, and the complete match set is independent of page size.
export function scopeMatches(dir, scope, providers = records) {
  const services = scope.serviceIds ?? (scope.serviceId ? [scope.serviceId] : [])
  return services.length ? matchVendors(dir, {services}, providers).results : []
}

export const vendorKey = name => String(name).normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
// Server-only, matched by exact provider name or the directory's own domain.
// Never derive an office from a trial location, or an address from a domain.
function loadBusinessProfiles() {
  const snapshot = process.env.OUTSOURCE_PROVIDER_CONTACTS_BR
  if (!snapshot) return []
  try {
    const rows = JSON.parse(brotliDecompressSync(Buffer.from(snapshot,'base64'), {maxOutputLength: 4_000_000}))
    if (Array.isArray(rows) && rows.every(r => Array.isArray(r) && r.length === 6 && typeof r[0] === 'string' &&
        /^[a-z0-9.-]+$/.test(r[1]) && Array.isArray(r[5]) && r[5].every(code => /^[A-Z]{2}$/.test(code)))) return rows
  } catch { /* do not log contact details */ }
  console.error('Outsource business contact snapshot invalid')
  return []
}

function related(host, domain) {
  return domain === host || domain.endsWith('.'+host) || host.endsWith('.'+domain)
}
function businessPage(link, host) {
  try {
    const u = new URL(link)
    return u.protocol === 'https:' && !u.username && !u.password && related(host,u.hostname) ? u.origin + u.pathname : ''
  } catch { return '' }
}
const businessProfiles = new Map(), businessNames = new Map()
for (const [name,host,email,source,contact,offices] of loadBusinessProfiles()) {
  const key = vendorKey(name), website = 'https://'+host
  const proof = businessPage(source,host)
  const valid = proof && /^(rfp|rfq|quotes|requests|businessdevelopment|bd|bizdev|commercial|sales|business|inquiries|enquiries|enquiry|inquiry|contact|contactus|info|hello|office|partnerships|solutions|ask)@[a-z0-9.-]+\.[a-z]+$/.test(email) &&
    related(host,email.split('@')[1]) && !email.includes('remove-this')
  const profile = {website, office_countries:offices, contact_url:businessPage(contact,host) || null,
    business_email:valid ? email : null, business_email_source:valid ? proof : null}
  businessProfiles.set(website,profile)
  businessNames.set(key, businessNames.has(key) ? null : profile)
}
export function businessProfile(name, website) {
  return website ? businessProfiles.get(website) : businessNames.get(vendorKey(name))
}

const matchId = results => createHash('sha256').update(JSON.stringify(results)).digest('hex')

export function findVendors(dir, input = {}, providers = records) {
  const {results,...data} = matchVendors(dir, input, providers)
  const offset = Number.isInteger(input.offset) ? Math.max(input.offset,0) : 0
  const limit = Number.isInteger(input.limit) ? Math.min(Math.max(input.limit,1),50) : 20
  return {...data, total:results.length, match_id:matchId(results), offset,
    results:results.slice(offset,offset+limit).map((r,i)=>({...r,position:offset+i+1}))}
}

// Recompute under the project write lock. Never trust names or source links supplied by a client.
export function directorySelection(dir, {filters,match_id,all,positions}, providers = records) {
  const filtered = filters && ['services','name','countries','therapeutic_areas','phases','modalities'].some(k=>words(filters[k]).length)
  if (!filters || typeof filters !== 'object' || (!filtered && all === true && filters.entire_directory !== true))
    throw new OutsourceError(400,'Choose a filter or explicitly request the entire directory')
  const {results} = matchVendors(dir, filters, providers)
  if (match_id !== matchId(results)) throw new OutsourceError(409,'Results changed. Search again before adding vendors.')
  if (all === true && positions === undefined) return results
  if (all !== true && Array.isArray(positions) && positions.length && positions.every(n=>Number.isInteger(n) && n>0 && n<=results.length))
    return [...new Set(positions)].map(n=>results[n-1])
  throw new OutsourceError(400,'Choose vendors or explicitly select all matches')
}
