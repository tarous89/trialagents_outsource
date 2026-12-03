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
    {id: 'q1', text: 'At least 10 Phase 2 solid-tumour trials monitored in the EU/EEA', level: 'Required'},
    {id: 'q2', text: 'Phase 2 NSCLC experience in the last 5 years, with named reference studies', level: 'Required'},
    {id: 'q3', text: 'Submits and maintains the CTIS application as the sponsor’s delegate', level: 'Required'},
    {id: 'q4', text: 'Thoracic oncology sites in Spain, France, Italy, Germany and Poland', level: 'Required'},
    {id: 'q5', text: 'ICH E6(R3) quality system; no critical findings in GCP inspections in the last 3 years', level: 'Required'},
    {id: 'q6', text: 'Central imaging (RECIST 1.1) and biomarker sample logistics through qualified partners', level: 'Preferred'},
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
  instructions: 'Answer every required question and price each deliverable in EUR, excluding pass-through costs. Send questions through the portal by the end of week 2; we answer each vendor individually. Shortlisted CROs present at a bid defence in week 6. Everything in this request is confidential.',
  sections: [
    {id: 's1', name: 'Company and quality', questions: [
      {id: 'k1', type: 'long_text', text: 'Summarise your organisation: ownership, the size of your European clinical operations and of your oncology unit.', required: true},
      {id: 'k2', type: 'yes_no', text: 'Has any GCP inspection of your company had critical findings in the last 3 years?', required: true},
      {id: 'k3', type: 'file', text: 'Your quality manual summary and latest ISO 9001 (or equivalent) certificate', multiple: true},
    ]},
    {id: 's2', name: 'Oncology experience', questions: [
      {id: 'k4', type: 'long_text', text: 'Describe up to three Phase 2 NSCLC or thoracic oncology studies you ran in the EU in the last 5 years: sponsor type, countries, sites, patients and your role.', required: true},
      {id: 'k5', type: 'number', text: 'Phase 2 solid-tumour studies you monitored in the EU/EEA in the last 5 years', min: 0, max: 500, unit: 'studies', required: true},
      {id: 'k6', type: 'yes_no', text: 'Will you submit and maintain the CTIS application as our delegate?', required: true},
    ]},
    {id: 's3', name: 'Feasibility and recruitment', questions: [
      {id: 'k7', type: 'number', text: 'How many sites do you propose?', min: 10, max: 60, unit: 'sites', required: true},
      {id: 'k8', type: 'long_text', text: 'Site distribution across Spain, France, Italy, Germany and Poland, expected recruitment per site per month, and how you would rescue a slow country.', required: true},
      {id: 'k9', type: 'date', text: 'Earliest first patient in you can commit to', required: true},
    ]},
    {id: 's4', name: 'Team and approach', questions: [
      {id: 'k10', type: 'single_choice', text: 'Proposed monitoring model', options: ['Mostly on-site', 'Risk-based, mixed on-site and remote', 'Mostly remote'], required: true},
      {id: 'k11', type: 'long_text', text: 'Proposed project leadership and oncology medical monitoring. Attach CVs in Company and quality or here.', required: true},
      {id: 'k12', type: 'long_text', text: 'Your plan from contract to first patient in, with the main risks and how you would manage them.', required: true},
    ]},
    {id: 's5', name: 'Budget', questions: [
      {id: 'k13', type: 'pricing', text: 'Price per deliverable, excluding pass-through costs', per: 'deliverable', required: true},
      {id: 'k14', type: 'long_text', text: 'Pricing assumptions, payment schedule and your estimate of pass-through costs (investigator grants, patient travel).', required: true},
    ]},
    {id: 's6', name: 'Contract', questions: [
      {id: 'k15', type: 'yes_no', text: 'Do you accept our master services agreement as the basis for negotiation?', required: true},
      {id: 'k16', type: 'long_text', text: 'Subcontractors you would use (central laboratory, imaging, IRT, EDC) and how you oversee them.'},
    ]},
  ],
}
// Phase 2 solid-tumour trials on which each CRO is named for clinical monitoring in EU/EEA applications,
// from the directory (snapshot 9 Oct 2026).
const VENDORS = [
  {slug: 'icon', name: 'ICON', country: 'IE', hq: 'Dublin, Ireland', trials: 23, segment: 'Finalist', contact: ['Clara Weber', 'clara.weber@icon.example']},
  {slug: 'medpace', name: 'Medpace', country: 'US', hq: 'Cincinnati, Ohio, US', trials: 12, segment: 'Finalist', contact: ['Daniel Ortiz', 'daniel.ortiz@medpace.example']},
  {slug: 'parexel', name: 'Parexel', country: 'US', hq: 'Durham, North Carolina, US', trials: 17, segment: 'Shortlist', contact: ['Sofia Russo', 'sofia.russo@parexel.example']},
  {slug: 'psi-cro', name: 'PSI CRO', country: 'CH', hq: 'Zug, Switzerland', trials: 3, segment: 'Shortlist', contact: ['Jonas Keller', 'jonas.keller@psi.example']},
  {slug: 'iqvia', name: 'IQVIA', country: 'US', hq: 'Durham, North Carolina, US', trials: 37, segment: 'Longlist', contact: ['Marta Novak', 'marta.novak@iqvia.example']},
  {slug: 'syneos-health', name: 'Syneos Health', country: 'US', hq: 'Morrisville, North Carolina, US', trials: 17, segment: 'Longlist', contact: ['Hannah Brooks', 'hannah.brooks@syneos.example']},
  {slug: 'ppd', name: 'PPD (Thermo Fisher Scientific)', country: 'US', hq: 'Wilmington, North Carolina, US', trials: 13, segment: 'Longlist', contact: ['Lucas Martin', 'lucas.martin@ppd.example']},
  {slug: 'fortrea', name: 'Fortrea', country: 'US', hq: 'Durham, North Carolina, US', trials: 13, segment: 'Longlist', contact: ['Pierre Lambert', 'pierre.lambert@fortrea.example']},
  {slug: 'worldwide-clinical-trials', name: 'Worldwide Clinical Trials', country: 'US', hq: 'Research Triangle Park, North Carolina, US', trials: 4, segment: 'On hold', contact: ['Ewa Zielinska', 'ewa.zielinska@worldwide.example']},
]
// Qualifications confirmed in a response (example data).
const CONFIRMED = {
  icon: {q2: 'Meets', q3: 'Meets', q4: 'Meets', q5: 'Meets', q6: 'Meets'},
  medpace: {q2: 'Meets', q3: 'Meets', q4: 'Partly meets', q5: 'Meets', q6: 'Partly meets'},
  parexel: {q3: 'Meets'},
}
const ANSWERS = {
  icon: {
    k1: 'Publicly listed full-service CRO. About 9,000 clinical staff in Europe; our oncology unit has 1,100 people, including 40 oncology medical directors.',
    k2: 'No',
    k4: '1) Phase 2 EGFR-mutant NSCLC, mid-size biotech, ES/FR/IT/DE, 38 sites, 162 patients, full service. 2) Phase 2 KRAS G12C NSCLC combination, ES/FR/PL, 26 sites, 98 patients, full service including CTIS. 3) Phase 1b/2 mesothelioma, FR/IT/BE, 14 sites, 64 patients, monitoring and data management.',
    k5: 41, k6: 'Yes', k7: 32,
    k8: 'Spain 10 sites, France 8, Italy 7, Germany 4, Poland 3. We expect 0.25 patients per site per month after activation. Rescue plan: two pre-qualified back-up sites per country and a central pre-screening campaign with the lung cancer patient associations in Spain and Italy.',
    k9: 180, k10: 'Risk-based, mixed on-site and remote',
    k11: 'Project director based in Madrid with 12 years in thoracic oncology; medical monitor from our Paris oncology team; country leads in each country. CVs attached.',
    k12: 'Weeks 0–6: feasibility with pre-qualified sites and protocol review. Weeks 6–14: CTIS dossier and Part II documents per country. Weeks 14–26: contracts, activation and investigator meeting. Main risk: Part II timelines in Italy; mitigated by early ethics engagement and two back-up sites.',
    k13: {d1: [85000, 'Feasibility for 45 sites, selection of 32'], d2: [60000, 'Initial CTIS submission and two substantial modifications'], d3: [1450000, '32 sites, risk-based monitoring'], d4: [310000, 'EDC build, data management to database lock'], d5: [240000, 'SAP, analyses and CSR'], d6: [120000, 'Case processing, SUSARs and DSURs'], d7: [180000, 'Through our imaging partner'], d8: [95000, 'Kits, logistics and biomarker storage']},
    k14: '20% at contract signature, then monthly against milestones. Prices fixed for 24 months. Pass-through estimate: EUR 2.9 million, mainly investigator grants.',
    k15: 'Yes', k16: 'Central laboratory and imaging through our own subsidiaries; IRT and EDC from established vendors under our vendor qualification programme, audited every 2 years.',
  },
  medpace: {
    k1: 'Publicly listed full-service CRO with an integrated model: project management, monitoring, medical and regulatory staff work in one team. About 2,500 staff in Europe.',
    k2: 'No',
    k4: '1) Phase 2 ALK-positive NSCLC, biotech sponsor, FR/DE/ES, 24 sites, 86 patients. 2) Phase 2 small cell lung cancer, FR/IT/PL, 30 sites, 110 patients. Both full service, including CTIS.',
    k5: 18, k6: 'Yes', k7: 28,
    k8: 'Spain 9 sites, France 8, Italy 5, Germany 4, Poland 2, with 0.3 patients per site per month expected. Two extra Spanish sites as a buffer for Poland.',
    k9: 165, k10: 'Mostly on-site',
    k11: 'An oncology medical director reviews eligibility and safety in real time; a dedicated project manager in Lyon leads the study.',
    k12: 'Contract to first patient in within 24 weeks: protocol and feasibility in 6 weeks, CTIS submission by week 12, activation of the first 10 sites by week 22. Main risk: enrolment in Poland; we propose two extra sites in Spain as a buffer.',
    k13: {d1: [70000, 'Feasibility and selection of 28 sites'], d2: [55000, 'CTIS submission and responses to requests for information'], d3: [1290000, '28 sites, on-site monitoring every 6 weeks'], d4: [280000, 'Our own EDC'], d5: [225000, 'SAP, analyses and CSR'], d6: [105000, 'Safety database and case processing'], d7: [null, 'Not offered; we would subcontract at cost plus 8%'], d8: [110000, 'Our central laboratory']},
    k14: 'Monthly invoicing on units completed; 10% retainer released at the CSR. Pass-through estimate: EUR 2.6 million.',
    k15: 'Yes', k16: 'Our own central laboratory and EDC; imaging would be subcontracted.',
  },
  parexel: {k1: 'Full-service CRO; our oncology unit would lead the study from Madrid and Paris.', k2: 'No', k6: 'Yes', k7: 30},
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
    [w, project, 'Phase 2 CRO for EX-204 in NSCLC', 'Evaluating', u.id, name, '', JSON.stringify({
      description: 'A fictional Phase 2 study of EX-204 plus docetaxel in advanced non-small cell lung cancer, part way through CRO selection.',
      scope, notes: []})])
  const body = R.request(REQUEST, scope)
  await q('INSERT INTO outsource.request(workspace_id,project_id,id,body,created_at,sent_at) VALUES($1,$2,$3,$4,$5,$6)', [w, project, request, JSON.stringify(body), at(-18), sent])
  const ids = {}
  for (const [i, v] of VENDORS.entries()) {
    const id = ids[v.slug] = randomUUID()
    const record = R.vendor({name: v.name, country: v.country, hq: v.hq, rank: i + 1,
      services: 'Full-service CRO · trialagents.com/cros/' + v.slug,
      contacts: [{id: 'c1', name: v.contact[0], title: 'Business development (example contact)', email: v.contact[1]}],
      fit: {
        q1: [v.trials >= 10 ? 'Meets' : 'Does not meet', DIRECTORY + ': clinical monitoring on ' + v.trials + ' Phase 2 solid-tumour trials in EU/EEA applications.'],
        ...Object.fromEntries(['q2', 'q3', 'q4', 'q5', 'q6'].map(k => [k, CONFIRMED[v.slug]?.[k] ? [CONFIRMED[v.slug][k], 'Confirmed in its response (example data).'] : ['Unknown', 'Ask in the request.']])),
      }})
    await q('INSERT INTO outsource.vendor(workspace_id,project_id,id,body,segment) VALUES($1,$2,$3,$4,$5)', [w, project, id, JSON.stringify(record), v.segment])
  }
  // The request went to the four shortlisted CROs 16 days ago.
  const recipient = (slug, extra) => q('INSERT INTO outsource.recipient(workspace_id,project_id,vendor_id,request_id,contacts,token,sent_by,sent_by_name,sent_at,due_at,opened_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
    [w, project, ids[slug], request, JSON.stringify(['c1']), randomBytes(24).toString('base64url'), u.id, name, sent, due, extra])
  const response = (slug, answers, started, submitted) => q('INSERT INTO outsource.response(workspace_id,project_id,vendor_id,request_id,answers,started_at,updated_by,submitted_at,submitted_by,submitted_by_name) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
    [w, project, ids[slug], request, JSON.stringify(Object.fromEntries(Object.entries(answers).map(([k, a]) => [k, k === 'k9' ? date(a) : a]))), started, 'example', submitted, submitted && 'example', submitted && VENDORS.find(v => v.slug === slug).contact[0]])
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
