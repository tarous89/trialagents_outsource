# TrialAgents Outsource — scope and interface decisions

Status: interface prototype for review, revision 8 (3 Dec 2026).

## Structure

**Sidebar:** Projects · Overview · Scope · Vendors · Requests · Assessment · Settings. The project name appears only in the main page. Responses have no page of their own: they are managed from Vendors.

| Object | Rules |
| --- | --- |
| Project | One vendor selection decision. Only a new project starts from a template; templates are not offered again afterwards. |
| Scope (one per project) | Work summary and geography. Timeline milestones, each with a date. Deliverables, each Required or Optional. Vendor qualifications, each Required or Preferred, checked before a request to decide the shortlist. Owner and contact, picked from the team or typed in. **Internal only:** assumptions, assessment criteria, and notes saved with name and date. |
| Vendor | Contacts. A **segment** set by you or an assistant: Longlist, Shortlist, Finalist, On hold, Selected, Not selected. A segment describes where the vendor stands; it is not an event and never appears as an update. Moving a vendor to Selected or Not selected asks first, and offers an email to the vendor that is off until you tick it. Request, response and assessment status are computed from records. Clicking a vendor name, anywhere, opens the vendor panel: progress, qualifications, contacts, comments and a communication log built from sent and received items, plus entries you add, such as scheduled meetings. |
| Request | Overview (built automatically from Scope and the contact), optional instructions, then sections of typed questions ([schema](REQUEST_SCHEMA.md)). A project can have several requests for different vendors, but **each vendor receives one request per project**. Requests stay open a set number of weeks after sending. **A sent request is not edited**; further questions go through follow-ups. |
| Response | One vendor's answers and files, submitted once. The vendor can add a comment and attach files to any answer. Vendor questions are asked before submitting and answered by you; you can share an answer with every vendor without the asker's name. **Follow-ups** go to the whole response after submitting, with files on both sides. |
| Assessment | A team member rates each criterion (Strong, Viable, Weak, Needs clarification) with a comment, and gives an **overall verdict** informed by the ratings and by how complete the response is (required questions answered). An assistant can draft ratings on request; drafts carry its name. There is no weighting and no blind review. |

## Pages

Each page lists one kind of item. A name always opens that item: a vendor name opens the vendor panel, a request name opens the request. Explicit links, such as *View response*, *Edit assessment* or *Sent 12 Nov*, go to the related item.

- **Vendors** is the one place to manage vendors and their responses. The table scrolls sideways; Rank and Vendor stay in view. Columns:
  - **Rank · Vendor · Segment.**
  - **Latest update:** the newest event that may need an action, with who and when. Events: request sent or resent, reminder sent, vendor declined, request deactivated, vendor question received or answered, response received, follow-up sent, follow-up reply received, assessment completed, qualifications checked, award notice sent. Opening a request and segment changes are not shown.
  - **Actions:** visible buttons and links for what can be done now, most useful first: *Answer question*, *Assess*, *Send follow-up*, *Remind*, *Deactivate*, *Resend*, *Check qualifications*, *Send request*. No ⋯ menus. *Send request* appears only for a vendor with no request in the project; it asks which request to send.
  - **Qualifications:** a stacked bar that works for any number of items, plus "Required 2 of 3 met · 1 unknown".
  - **Request:** the request name with a separate *View request* link, the sent and opened dates (not links), and any expired or deactivated state.
  - **Response:** the status and its date shown separately, with *View response*. A vendor's decline, with its reason, shows here.
  - **Assessment:** a stacked bar, then "4 of 5 rated · Viable" with *View assessment* beside it.
  - Hovering a row highlights the whole row, including the pinned Rank and Vendor columns.
  - Filters: segment, qualifications, request, response and assessment. A response page opens from here and returns here.
- **Requests** lists the requests with status chips (vendors, received, in progress, declined), *Duplicate* and *Send to more vendors*. Unsent drafts can be edited. A request page has tabs for Overview · Instructions · each section.
- **A response page** shows the answers by section (with the vendor's comments), vendor questions, follow-ups and files, with the assessment panel beside them. The assessment panel has a tinted background and scrolls on its own, without a visible scrollbar.
- **Assessment** has a Table / Custom views toggle at the top, then filters: request, segment, fully or not fully assessed, and overall verdict. The table rows are completion, price, criteria and overall verdict. Each column has *Edit assessment*. *Record award* is here.
- **Settings** has Pipeline's sections, layout and icons: Personal, App, Team, Logs, Billing, Notifications, Support. Personal and Support use the shared TrialAgents account cards. App sets the sender name used in emails. Notifications lists every email: the ones you can switch off, the ones that are always sent when someone acts, and a preview of each ([notifications](NOTIFICATIONS.md)).

## Design rules

- **Bold** is only for item names (vendor, request, project, view). Everything else uses regular weight.
- Every name-and-date shows in one subtle label: a coloured initials dot, the name and the date. Notes, comments, ratings, verdicts, questions and log entries all use it.
- Labels (field names such as Summary, Assumptions, Request) use small capitals in the brand green; content uses dark regular text.
- Every event kind has one colour and icon, used on Overview, Vendors and the vendor panel: request (blue), response (green), vendor question (purple), follow-up (orange), assessment (teal), qualification (olive), decline (red).
- Actions are visible buttons or underlined links, never hidden in menus.
- The sidebar has no counters; Overview lists what needs attention.
- Scope's internal-only section has its own tinted frame so it never reads as vendor-facing.

## What a request contains (from industry guidance)

The sections most often recommended for CRO and other outsourcing RFPs and RFIs are:

- background or overview;
- scope, deliverables and assumptions;
- timelines and milestones;
- a protocol or synopsis;
- submission instructions and deadlines, often with a question window and an intent-to-respond step;
- a contact person;
- key questions for the vendor;
- a standard pricing template;
- references;
- sometimes the key selection criteria.

RFIs are shorter: company background, capabilities and experience, with a response date.

The prototype covers these as follows:
- **Automatic overview:** background, scope, deliverables, milestones, contact and files.
- **Optional instructions:** submission rules, question window and confidentiality.
- **Sections:** the questions, pricing and references.
- **Criteria:** kept internal by your decision. Templates could add a short "How responses are judged" instructions paragraph where the sponsor wants to share them.

Sources: [Rho, RFP tips for clinical trial services](https://www.rhoworld.com/5-tips-for-creating-a-request-for-proposal-rfp-for-clinical-trial-services/), [Vial, how to write an RFP for CRO services](https://vial.com/white-papers/how-to-write-an-rfp-for-cro-services/), [Applied Clinical Trials, top 5 RFP mistakes](https://www.appliedclinicaltrialsonline.com/view/top-5-mistakes-rfp-writing), [Clinical Trials Arena on RFIs](https://www.clinicaltrialsarena.com/news/writing-the-best-rfp-to-attract-the-relevant-service-providers-5881131-2/), [Biostat, preparing an RFP](https://www.biostat.com.pl/rfp_in_a_clinical_trial_how_to_prepare_it_to_choose_the_right_cro_partner.php), [Harvard GPL RFI template](https://gplpen.hks.harvard.edu/wp-content/uploads/2022/11/Request-for-Information-RFI-Template.pdf).

## Overview is computed

Everything on Overview (the indicators, *Needs your attention*, *Recent activity*, *Vendors by segment*, *Requests* and *Timeline*) is calculated, as are Latest update, Actions and the status columns on Vendors. They are calculated from records: requests sent, opened, reminded, declined, deactivated or resent; vendor questions and answers; submissions; follow-ups; ratings and verdicts; notes; and the award. No assistant writes them.

## Plans

Sending anything to a vendor needs a paid plan: requests, reminders, resends, deactivation notices, follow-ups and answers to vendor questions. On Free, those buttons open a short explanation with the plans.

| Plan | Price | Includes |
| --- | --- | --- |
| Free | €0 | Projects, scope, vendor lists, draft requests and vendor preview |
| Premium | €99 / month | Everything in Free, plus sending, responses, assessment and custom views |
| Business | €249 / month | Everything in Premium, plus unlimited team members and the team audit log |

## Open for discussion

1. Should an intent-to-respond step ("We plan to respond") come before the vendor starts?
2. Should there be a question deadline separate from the response deadline?
3. Should a shared answer to a vendor question also go to vendors who have not opened the request yet?
4. When a vendor is resent a request after a decline, should its earlier draft answers be kept?
