# TrialAgents Outsourcing — scope and interface decisions

Status: interface prototype for review, revision 2 (1 Dec 2026). The product description this builds on is the "TrialAgents Outsourcing — proposed product scope" brief. This file records the decisions made while scoping and how the prototype implements them.

## Decisions

| Topic | Decision |
| --- | --- |
| Frame | Pipeline shell: dark header with *Open in ChatGPT / Claude*, left sidebar, right-side drawers. Intel's dark tab strip, ranked rows and expanding panels appear inside pages. |
| Sidebar | The **project switcher** sits at the top, using Pipeline's workspace selector. It lists every project, then *All projects* and *New project*. Below it is the project navigation: **Overview · Scope · Vendors · Requests · Responses**. Settings is at the bottom. Responses shows a count of items needing you. |
| Removed | Organizations page. Activity page, which now appears as a section of **Overview**. The Templates page: templates appear only when drafting a **scope** (*Start from a template* in the scope editor) or a **request** (template list in *New request*, template field and *Save as template* in the request editor). |
| Responses | Intel tab strip with **List · Table · Custom views**. |
| Term for vendors' replies | **Responses** is kept. It works for an RFI, an RFP and a quote alike, and it covers the vendor's clarifying questions and replies to follow-ups as well as the submitted answers. "Proposals" and "Bids" suit only an RFP or a quote. "Submissions" describes only the submitted versions. |
| Pricing | No fixed cost categories. Each pricing question asks for a **total plus a breakdown**. Responses compares totals and shows each breakdown beside its total. If the scope has several services, the sponsor chooses **one bundled total** or **a total for each service**, each with its own breakdown. A total that leaves out a service is flagged and excluded from "lowest". |
| Carried over from the CRO Selection template | Weighted scoring by section, blind review, qualification and bid-defence checklists for each finalist, and a post-award onboarding checklist. **Custom views** cover the rest, for example a CDA tracker, a bid-defence scorecard or a cost chart. The assistant generates them and saves them to the project. |
| AI in the browser | Handoff, as in Pipeline. AI buttons open ChatGPT or Claude with a prepared request, and drafts come back for review. There are no server-side model calls. A vendor suggested by an assistant shows *Suggested by …* until the sponsor keeps or removes it, and each assessment cites its source. |

## Data model

```
Project ─┬─ Scope (exactly one)
         ├─ Vendors ──── Contacts
         │     stage: Longlist → Shortlist → Finalist → Selected
         │     status: Active · On hold · Declined to bid · Excluded · Not selected
         ├─ Requests ─── one vendor, one or more of its contacts, at most one Response
         │     requests that share content share a "request set" (title, label, deadline, questions)
         ├─ Responses ── belongs to one Request
         │     versions (submitted answers, author, changed answers)
         │     clarifying questions (vendor → sponsor) with answers
         │     follow-up questions (sponsor → vendor) with answers
         │     assessments per version (answer marks, notes, overall, section scores)
         │     revision request
         ├─ Custom views
         ├─ Activity
         └─ Award ────── vendor, response, version, rationale, notices, onboarding
```

- A vendor can receive several requests, for example an RFI, then an RFP, then a final quote.
- Sending the same content to five vendors creates five requests. The Requests page groups them under the shared title, and the Table view compares their responses side by side.
- A follow-up asked of several vendors is stored on each response with a shared group key, so Table shows it once with the replies side by side. Vendors outside the group show *Not asked*.
- A clarifying answer can optionally be shared with every vendor on the request, with the asking vendor's name hidden.
- Templates are a separate library. Applying one copies its content into the scope or the request.

## Screen map

| Page | What it shows |
| --- | --- |
| Overview | Stat strip (responses to review, vendor questions to answer, next deadline). *Needs your attention*, with Answer, Review, Remind and Open request actions. Recent activity. Selection progress by stage. Requests with response progress. The award and onboarding checklist once a vendor is selected. |
| Scope | Work and deliverables, services and pricing structure, Required and Preferred qualifications, an internal-only panel for budget and assumptions, and an assistant panel. The *Edit scope* drawer opens with *Start from a template*. |
| Vendors | Filters (stage, status, qualifications), a bulk bar and Intel ranked rows. The **Assessment** panel shows Meets / Partly / Does not / Unknown with sources, status, dated comments and finalist checklists. The **Contacts** panel shows contacts and every request and response for that vendor. |
| Requests | Requests grouped by shared content, one row per vendor: contacts, sent date, status, and the response with any open questions. A request drawer shows one request's progress, recipients, a per-vendor deadline and a reminder action. The request-set page shows content, recipients, what vendors see and history. The editor offers template, questions, pricing mode, shared scope sections and attachments, then *Choose vendors and send*. The send drawer creates one request per vendor and previews contacts. |
| Responses · List | One row per response: status, version, overall assessment and open questions. **Answers** expands to a version selector, per-answer assessment, private note and follow-up, plus threads under each answer. **Questions** expands to the vendor's clarifying questions, with an answer box and a share option, and your follow-ups. |
| Responses · Table | Questions down the left and responses side by side. Rows for overall assessment, weighted score and total price. Section scores, a changed-answer flag, shared follow-up rows, blind review and vendor toggles. *Record award* is the page's primary action. |
| Responses · Custom views | Saved assistant-made views with their data date. *Create with assistant*. |
| Vendor page | First sign-in. Tabs: Request · Your response · Questions (ask the sponsor, answer follow-ups) · Versions. *Edit a copy* leads to *Submit version N*. Pricing fields follow the bundle or per-service choice. |

## Open items for review

1. Should *All projects* also get a sidebar entry, or is the switcher enough?
2. Should blind review also hide prices during technical scoring?
3. Should section weights come from the template by default?
4. Should a shared clarifying answer go to vendors who have not yet opened the request?
5. When content is edited after sending, should vendors who already received it get the update automatically, or only on confirmation (the current behaviour)?
