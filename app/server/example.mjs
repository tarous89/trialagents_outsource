// The example project every new workspace starts with: a fictional Phase 2 oncology study, part way
// through vendor selection, with real CROs. Trial counts come from the TrialAgents CRO directory
// (trialagents.com/cros, snapshot 9 Oct 2026); contacts, responses, prices and ratings are invented.
// The project is flagged `example`: it never emails anyone, and the user deletes it when ready.
import {randomBytes, randomUUID} from 'node:crypto'
import * as R from './rules.mjs'

const DIRECTORY = 'TrialAgents CRO directory (snapshot 9 Oct 2026)'
const SCOPE = {
  summary: 'Randomised, open-label Phase 2 study of EX-204 plus docetaxel versus docetaxel alone in adults with advanced non-small cell lung cancer (NSCLC) after one prior line of therapy. About 140 patients at 30 sites. We need a full-service CRO from feasibility to the clinical study report.',
  geography: 'EU: Spain, France, Italy, Germany and Poland',
  assumptions: 'EX-204 is a fictional compound. Prices are in EUR, exclude pass-through costs (investigator grants, patient travel) and cover 24 months of enrolment and 12 months of follow-up.',
  deliverables: [
    {id: 'd1', text: 'Feasibility and site selection', level: 'Required'},
    {id: 'd2', text: 'CTIS submission and regulatory support', level: 'Required'},
    {id: 'd3', text: 'Site management and risk-based monitoring', level: 'Required'},
    {id: 'd4', text: 'Data management and EDC', level: 'Required'},
    {id: 'd5', text: 'Biostatistics and clinical study report', level: 'Required'},
    {id: 'd6', text: 'Pharmacovigilance', level: 'Required'},
    {id: 'd7', text: 'Central imaging review (RECIST 1.1)', level: 'Optional'},
    {id: 'd8', text: 'Central laboratory and biomarker sample logistics', level: 'Optional'},
  ],
  qualifications: [
    {id: 'q1', text: 'Phase 2 solid-tumour experience in EU/EEA trials', level: 'Required'},
    {id: 'q2', text: 'Submits through CTIS as the sponsor’s delegate', level: 'Required'},
    {id: 'q3', text: 'Thoracic oncology sites in Spain, France and Italy', level: 'Required'},
    {id: 'q4', text: 'Central imaging partner for RECIST reads', level: 'Preferred'},
  ],
  criteria: [
    {id: 'c1', text: 'Approach and timeline credibility'},
    {id: 'c2', text: 'Oncology experience and site network'},
    {id: 'c3', text: 'Team and governance'},
    {id: 'c4', text: 'Price and payment terms'},
    {id: 'c5', text: 'Risk management'},
  ],
}
const REQUEST = {
  title: 'Phase 2 NSCLC proposal request', weeks: 4,
  instructions: 'Answer every required question and price each deliverable. Ask questions in the portal; we answer each vendor individually.',
  sections: [
    {id: 's1', name: 'Experience', questions: [
      {id: 'k1', type: 'long_text', text: 'Describe how your team would run a Phase 2 solid-tumour study in the EU, with examples of comparable work.', required: true},
      {id: 'k2', type: 'yes_no', text: 'Can you submit through CTIS as our delegate?', required: true},
      {id: 'k3', type: 'number', text: 'How many sites do you propose?', min: 1, max: 100, unit: 'sites', required: true},
    ]},
    {id: 's2', name: 'Approach and timeline', questions: [
      {id: 'k4', type: 'long_text', text: 'Outline your plan from contract to first patient in, with the main risks and how you would manage them.', required: true},
      {id: 'k5', type: 'date', text: 'Earliest first patient in you can commit to', required: true},
      {id: 'k6', type: 'single_choice', text: 'Proposed monitoring model', options: ['Mostly on-site', 'Risk-based, mixed on-site and remote', 'Mostly remote'], required: true},
    ]},
    {id: 's3', name: 'Pricing', questions: [
      {id: 'k7', type: 'pricing', text: 'Price per deliverable', per: 'deliverable', required: true},
      {id: 'k8', type: 'long_text', text: 'Payment schedule and pricing assumptions'},
    ]},
  ],
}
// Phase 2 solid-tumour trials on which each CRO is named in EU/EEA applications, and the countries
// where they are most frequent, from the directory.
const VENDORS = [
  {slug: 'icon', name: 'ICON', country: 'IE', hq: 'Dublin, Ireland', trials: 93, segment: 'Finalist', contact: ['Clara Weber', 'clara.weber@icon.example']},
  {slug: 'medpace', name: 'Medpace', country: 'US', hq: 'Cincinnati, Ohio, US', trials: 18, segment: 'Finalist', contact: ['Daniel Ortiz', 'daniel.ortiz@medpace.example']},
  {slug: 'parexel', name: 'Parexel', country: 'US', hq: 'Durham, North Carolina, US', trials: 64, segment: 'Shortlist', contact: ['Sofia Russo', 'sofia.russo@parexel.example']},
  {slug: 'psi-cro', name: 'PSI CRO', country: 'CH', hq: 'Zug, Switzerland', trials: 3, segment: 'Shortlist', contact: ['Jonas Keller', 'jonas.keller@psi.example']},
  {slug: 'iqvia', name: 'IQVIA', country: 'US', hq: 'Durham, North Carolina, US', trials: 78, segment: 'Longlist', contact: ['Marta Novak', 'marta.novak@iqvia.example']},
  {slug: 'syneos-health', name: 'Syneos Health', country: 'US', hq: 'Morrisville, North Carolina, US', trials: 32, segment: 'Longlist', contact: ['Hannah Brooks', 'hannah.brooks@syneos.example']},
  {slug: 'fortrea', name: 'Fortrea', country: 'US', hq: 'Durham, North Carolina, US', trials: 24, segment: 'Longlist', contact: ['Pierre Lambert', 'pierre.lambert@fortrea.example']},
]
const ANSWERS = {
  icon: {
    k1: 'A dedicated oncology project team led from our European hub, with medical monitors who specialise in thoracic oncology. We would reuse established investigator relationships in Spain, France and Italy and run start-up in parallel across all five countries.',
    k2: 'Yes', k3: 32, k5: 180, k6: 'Risk-based, mixed on-site and remote',
    k4: 'Weeks 0–6: feasibility with pre-qualified sites and protocol review. Weeks 6–14: CTIS dossier and Part II documents per country. Weeks 14–26: site contracts, activation and investigator meeting. Main risk: Part II timelines in Italy; mitigated by early ethics engagement and two back-up sites.',
    k7: {d1: [85000, 'Feasibility for 45 sites, selection of 32'], d2: [60000, 'Initial CTIS submission and two substantial modifications'], d3: [1450000, '32 sites, risk-based monitoring'], d4: [310000, 'EDC build, data management to database lock'], d5: [240000, 'SAP, analyses and CSR'], d6: [120000, 'Case processing and DSURs'], d7: [180000, 'Through our imaging partner'], d8: [95000, 'Kits, logistics and biomarker storage']},
    k8: '20% at contract signature, then monthly against milestones. Prices fixed for 24 months.',
  },
  medpace: {
    k1: 'A single integrated team: project management, monitoring, medical and regulatory staff work from one plan. Our oncology medical directors review eligibility and safety in real time.',
    k2: 'Yes', k3: 28, k5: 165, k6: 'Mostly on-site',
    k4: 'Contract to first patient in within 24 weeks: protocol and feasibility in 6 weeks, CTIS submission by week 12, activation of the first 10 sites by week 22. Main risk: enrolment in Poland; we propose two extra sites in Spain as a buffer.',
    k7: {d1: [70000, 'Feasibility and selection of 28 sites'], d2: [55000, 'CTIS submission and responses to requests for information'], d3: [1290000, '28 sites, on-site monitoring every 6 weeks'], d4: [280000, 'Our own EDC'], d5: [225000, 'SAP, analyses and CSR'], d6: [105000, 'Safety database and case processing'], d7: [null, 'Not offered; we would subcontract at cost plus 8%'], d8: [110000, 'Our central laboratory']},
    k8: 'Monthly invoicing on units completed; 10% retainer released at the CSR.',
  },
  parexel: {k2: 'Yes', k3: 30, k1: 'Draft in progress: our oncology unit would lead the study from Madrid and Paris.'},
}
const RATINGS = {
  c1: ['Strong', 'Realistic start-up plan with named back-up sites.'],
  c2: ['Strong', 'Broad Phase 2 solid-tumour footprint in our countries.'],
  c3: ['Viable', 'Project lead not yet named.'],
  c4: ['Viable', 'Highest total; fixed for 24 months.'],
  c5: ['Strong', 'Clear mitigation for Italian Part II timelines.'],
  overall: ['Strong', 'Leading proposal; confirm the project lead at the bid defence.'],
}

export async function seedExample(q, w, u, name) {
  const at = days => new Date(Date.now() + days * 86400000)
  const date = days => at(days).toISOString().slice(0, 10)
  const scope = R.scope({...SCOPE, milestones: [
    {text: 'CRO selected', date: date(14)}, {text: 'Contract signed', date: date(40)}, {text: 'CTIS application submitted', date: date(90)},
    {text: 'First patient in', date: date(180)}, {text: 'Last patient in', date: date(540)}, {text: 'Topline results', date: date(760)},
  ]})
  const project = randomUUID(), request = randomUUID(), sent = at(-16), due = at(12)
  await q('INSERT INTO outsource.project(workspace_id,id,name,status,owner_id,owner_name,template,body,example) VALUES($1,$2,$3,$4,$5,$6,$7,$8,true)',
    [w, project, 'Phase 2 CRO for EX-204 in NSCLC', 'Evaluating', u.id, name, 'Clinical CRO services', JSON.stringify({
      description: 'A fictional Phase 2 study of EX-204 plus docetaxel in advanced non-small cell lung cancer, part way through CRO selection.',
      scope, notes: []})])
  const body = R.request(REQUEST, scope)
  await q('INSERT INTO outsource.request(workspace_id,project_id,id,body,created_at,sent_at) VALUES($1,$2,$3,$4,$5,$6)', [w, project, request, JSON.stringify(body), at(-18), sent])
  const ids = {}
  for (const [i, v] of VENDORS.entries()) {
    const id = ids[v.slug] = randomUUID()
    const sendsCtis = ['icon', 'medpace'].includes(v.slug)
    const record = R.vendor({name: v.name, country: v.country, hq: v.hq, rank: i + 1,
      services: 'Full-service CRO. Directory profile: trialagents.com/cros/' + v.slug,
      contacts: [{id: 'c1', name: v.contact[0], title: 'Business development (example contact)', email: v.contact[1]}],
      fit: {
        q1: [v.trials >= 10 ? 'Meets' : 'Partly meets', DIRECTORY + ': named on ' + v.trials + ' Phase 2 solid-tumour trials in EU/EEA applications.'],
        q2: sendsCtis ? ['Meets', 'Confirmed in its response (example data).'] : ['Unknown', 'Ask in the request.'],
        q3: ['Unknown', 'Ask in the request.'], q4: ['Unknown', 'Ask in the request.'],
      }})
    await q('INSERT INTO outsource.vendor(workspace_id,project_id,id,body,segment) VALUES($1,$2,$3,$4,$5)', [w, project, id, JSON.stringify(record), v.segment])
  }
  // The request went to the four shortlisted CROs 16 days ago.
  const recipient = (slug, extra) => q('INSERT INTO outsource.recipient(workspace_id,project_id,vendor_id,request_id,contacts,token,sent_by,sent_by_name,sent_at,due_at,opened_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
    [w, project, ids[slug], request, JSON.stringify(['c1']), randomBytes(24).toString('base64url'), u.id, name, sent, due, extra])
  const response = (slug, answers, started, submitted) => q('INSERT INTO outsource.response(workspace_id,project_id,vendor_id,request_id,answers,started_at,updated_by,submitted_at,submitted_by,submitted_by_name) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
    [w, project, ids[slug], request, JSON.stringify(Object.fromEntries(Object.entries(answers).map(([k, a]) => [k, k === 'k5' ? date(a) : a]))), started, 'example', submitted, submitted && 'example', submitted && VENDORS.find(v => v.slug === slug).contact[0]])
  for (const slug of ['icon', 'medpace', 'parexel', 'psi-cro']) await recipient(slug, at(slug === 'psi-cro' ? -9 : -15))
  await response('icon', ANSWERS.icon, at(-14), at(-8))
  await response('medpace', ANSWERS.medpace, at(-12), at(-3))
  await response('parexel', ANSWERS.parexel, at(-6), null)
  await q("INSERT INTO outsource.message(id,workspace_id,project_id,vendor_id,kind,body,by_user,by_name,by_email,at) VALUES($1,$2,$3,$4,'question',$5,'example',$6,$7,$8)",
    [randomUUID(), w, project, ids['psi-cro'], 'Can sites in Poland be added after the initial CTIS application, or must all five countries be in the first submission?', 'Jonas Keller', 'jonas.keller@psi.example', at(-2)])
  for (const [criterion, [rating, comment]] of Object.entries(RATINGS))
    await q("INSERT INTO outsource.rating(workspace_id,project_id,vendor_id,criterion,rating,comment,by_user,by_name,at) VALUES($1,$2,$3,$4,$5,$6,'example','Example reviewer',$7)", [w, project, ids.icon, criterion, rating, comment, at(-5)])
  return project
}
