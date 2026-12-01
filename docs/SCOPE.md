# TrialAgents Outsourcing — scope and interface decisions

Status: interface prototype for review (1 Dec 2026). The product description this builds on is the "TrialAgents Outsourcing — proposed product scope" brief; this file records the decisions made while scoping and how the prototype implements them.

## Decisions

| Topic | Decision |
| --- | --- |
| Frame | Pipeline shell (dark header with *Open in ChatGPT / Claude*, left rail, right-side drawers). Inside a project, Intel's dark tab strip with count pills and Intel's table rows with expandable panels. |
| Rail | Projects · Organizations · Templates · Activity · Settings. |
| Project tabs | Brief · Vendors · Requests · Compare · Custom views. |
| Pricing | No fixed cost categories. Each pricing question asks for a **total plus a breakdown**. Compare compares totals and shows the breakdown next to them. When the brief has several services, the sponsor chooses **one bundled total** or **a total for each service** (each with its own breakdown). Totals missing a service are flagged and excluded from "lowest". |
| Carryover from the CRO Selection template | **In v1:** weighted scoring (section weights, 1–5 scores, weighted total) and blind review (vendor names masked in Compare); qualification and bid-defence checklists per finalist; post-award onboarding checklist. **Custom views** cover the rest, such as a CDA tracker, a bid-defence scorecard or cost charts. The assistant generates them and saves them to the project. CDA handling is not a built-in feature. |
| AI in the browser | Handoff, as in Pipeline. AI buttons open ChatGPT or Claude with a prepared request, and drafts come back for review. No server-side model calls. Assistant-suggested vendors carry a *Suggested by …* tag until the sponsor keeps or removes them, and each assessment cites its source. |

## Screen map

| Area | Screen | Main components reused |
| --- | --- | --- |
| Projects | List, stat strip, example onboarding card, *New project* drawer | Pipeline `.title`, `.strip/.card`, `.panel` table, `.empty-panel`, drawer |
| Brief | Scope and deliverables; services and pricing structure; qualifications (Required / Preferred); internal-only budget and assumptions; assistant panel; *Edit brief* drawer | Pipeline `.split`, `.panel`, `.details`, `.tabs`-style segmented buttons |
| Vendors | Filters; bulk bar (stage, outreach group, invite); Intel ranked rows with **Assessment** panel (Meets / Partly / Does not / Unknown with source, dated comments, finalist checklists) and **Contacts** panel (departments, contacts, requests and responses by round) | Pipeline `.filters.adaptive-bar`; Intel `resultRow`, `detailButton`, `evidencePanel` |
| Requests | Request list with recipients by batch and statuses; request detail (stats, recipients by batch, correspondence, questions, what vendors see, revision history); request editor (details, questions with type/weight/order, pricing mode, shared-from-brief checklist, attachments); *New request* (brief / template / blank / assistant); *Invite vendors* drawer (recipient preview with organization, contact, email; copy share link) | Pipeline panels, `.plan-group`, `.entry`, `.save`, drawer |
| Compare | Request, show-filter (all / needs attention / changed), table or cards, weighted scoring, blind review, vendor toggles; response rows (overall Strong / Viable / Weak with dated comment, weighted score, total price); per-answer Acceptable / Needs clarification / Unacceptable, private note, follow-up; private threads under answers, shared follow-ups once with replies side by side and *Not asked*; version selector with *Changed in v2 · re-review*; *Ask follow-up*, *Request revision* and *Record award* drawers; award panel with onboarding checklist | Pipeline `table`, `.sig`, `.tag`, drawer; Intel tab strip |
| Custom views | Saved views list and a rendered view with its data date; create with assistant | Pipeline custom views pattern |
| Organizations, Templates, Activity, Settings | Directory across projects; template list and editor; notifications digest; notification, assistant and team settings | Intel rows, Pipeline digest and settings |
| Supplier page | First sign-in (email/password, name, title, organization); request, response, follow-ups and versions tabs; *Edit a copy* → submit new version; per-service total + breakdown fields; docked submit bar | Pipeline header; Intel tab strip, `workspace-access-docked` bar |

## Data model (as used by the prototype fixture)

- **Organization**: name, country, HQ, services, departments → contacts (name, title, email). Shared across projects.
- **Project**: name, description, owner, status, brief (scope, deliverables, geography, timeline, services, pricing mode, internal budget and assumptions, qualifications with level), project vendors, requests, custom views, award.
- **Project vendor**: organization, stage (Candidate → Shortlisted → Finalist → Selected / Declined), rank, outreach group, assessment per qualification (value, source, note), dated comments, finalist checklists.
- **Request**: name, optional label (RFI / RFP / Quote), status, deadline, instructions, shared brief sections, attachments, questions (section, text, type, weight), invitation batches (date, sender, contacts), responses (versions with date, author, changed answers), answers by version, follow-ups (linked question, private or shared, recipients, replies), revision requests, evaluations by response version (answer marks and notes, overall assessment, section scores), history.
- **Award**: organization, request, response version, rationale, approver, date, notices, onboarding checklist.

## Open items for review

1. Should the Activity rail item stay, or should notifications live only in the header?
2. Should blind review also hide pricing during technical scoring?
3. Should the default section weights come from the template?
4. Should the general share link always require the sponsor to confirm the organization match?
5. Should Organizations allow edits outside a project, or stay read-only there?
