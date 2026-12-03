// Finds candidate vendors in the TrialAgents CRO directory (https://trialagents.com/cros). The
// directory is one public snapshot file: every company with the EU/EEA clinical-trial applications
// (CTIS, since 2021) that name it, and for each trial its services, countries, therapeutic areas,
// modalities and phases. As on the website, filters must all match within the same trial, and
// companies rank by the number of matching trials.
//
// It covers EU/EEA clinical-trial work only: not the US, APAC or other regions on their own,
// non-trial services (CMC, manufacturing, non-clinical), devices, or providers never named in an
// application. A trial count is recorded experience, not capability, quality or capacity.
import {OutsourceError} from './rules.mjs'

export const DIRECTORY_URL = 'https://trialagents.com/_snapshot/cros/index.json'
export const COVERAGE = 'TrialAgents CRO directory: providers named on EU/EEA clinical-trial applications in CTIS since 2021. It does not cover other regions on their own, non-trial services (CMC, manufacturing, non-clinical), devices, or providers never named in an application. Trial counts are recorded experience, not capability, quality or capacity. Use other sources for the rest.'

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
      } catch (e) { if (!cached) throw new OutsourceError(503, 'The TrialAgents CRO directory is unavailable; try again shortly') }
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

export function findVendors(dir, input = {}) {
  const limit = Number.isInteger(input.limit) ? Math.min(Math.max(input.limit, 1), 50) : 20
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
    results.push({name: c.name, matching_trials: trials.size, total_trials: new Set(c.entries.map(e => e[0])).size,
      services: top(seen, dir.fields.services, 5), countries: top(countries, dir.fields.country_codes, 6),
      url: 'https://trialagents.com/cros/' + c.slug})
  }
  results.sort((a, b) => b.matching_trials - a.matching_trials || a.name.localeCompare(b.name))
  return {results: results.slice(0, limit), total: results.length, coverage: COVERAGE, snapshot: dir.updated}
}
