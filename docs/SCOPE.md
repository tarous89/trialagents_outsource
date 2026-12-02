# TrialAgents Outsourcing — scope and interface decisions

Status: interface prototype for review, revision 4 (2 Dec 2026).

## Structure

**Sidebar:** Projects · Overview · Scope · Vendors · Requests · Responses · Assessment · Settings. The project name appears only in the main page.

| Object | Rules |
| --- | --- |
| Project | One vendor selection decision. Only a new project starts from a template; templates are not offered again afterwards. |
| Scope (one per project) | Work summary and geography. Timeline milestones, each with a date. Deliverables, each Required or Optional, priced either one by one or as one total. Vendor qualifications, each Required or Preferred. Owner and contact, picked from the team or typed in. **Internal only:** assessment criteria, assumptions, and notes saved with name and date. |
| Vendor | Contacts. A **stage** set by you or an assistant: Longlist, Shortlist, Finalist, On hold, Selected, Not selected. One **request tag** computed from what happened: No request, Sent, Opened, In progress, Submitted, Vendor declined, Expired, Deactivated. Clicking the name opens a side panel. |
| Request | Overview (built automatically from Scope and the contact), optional instructions, then sections of typed questions ([schema](REQUEST_SCHEMA.md)). A project can have several requests for different vendors, but **each vendor receives one request per project**. Requests stay open a set number of weeks after sending. |
| Response | One vendor's answers and files, submitted once. Vendor questions are asked before submitting and answered by you; you can share an answer with every vendor without the asker's name. Follow-up questions are asked of the whole response after submitting, with files on both sides. |
| Assessment | A team member rates each criterion (Strong, Viable, Weak, Needs clarification) with a comment, and gives an **overall verdict** informed by the ratings and by how complete the response is (required questions answered). An assistant can draft ratings on request; drafts carry its name. There is no weighting and no blind review. |

## Pages

- **Requests (list):** one card per request with its section and question count. A collapsible status line, such as "6 vendors · 4 submitted · 1 in progress · 1 vendor declined", expands to the vendor rows. *Duplicate and edit* and *Send to more vendors* sit on the card.
- **Per-vendor actions** depend on the request tag, one or two buttons each:
  - Submitted: *View response*
  - Sent, Opened or In progress: *Remind*, *Deactivate*
  - Vendor declined, Expired or Deactivated: *Resend*

  Each opens a prefilled, editable email.
- **Request (view):** tabs for Overview · Instructions · each section, with *Edit request* and *Preview as vendor*.
- **Edit request:** a separate page with name, open period, the automatic overview with its files, optional instructions, and sections whose questions are edited by type. Changes are recorded with author and date.
- **Responses:** a list of vendors with status, required questions answered, overall verdict and open vendor questions. Each response page shows the answers by section, vendor questions, follow-up questions (with a composer and file upload) and all files. The assessment side panel holds the overall verdict and the criteria.
- **Assessment:** a Table / Custom views toggle. The table rows are completion, price (from the pricing answers), each criterion and the overall verdict. *Record award* starts here.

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

Overview counts, *Needs your attention* and *Recent activity* are calculated from records: requests sent, opened, reminded, declined, deactivated or resent; question changes; vendor questions and answers; submissions; follow-ups; ratings and verdicts; notes; and the award. No assistant writes them.

## Open for discussion

1. Should an intent-to-respond step ("We plan to respond") come before the vendor starts?
2. Should there be a question deadline separate from the response deadline?
3. Should a shared answer to a vendor question also go to vendors who have not opened the request yet?
4. When a vendor is resent a request after a decline, should its earlier draft answers be kept?
