# TrialAgents Outsourcing — scope and interface decisions

Status: interface prototype for review, revision 3 (2 Dec 2026).

## Structure

**Sidebar:** Projects · Overview · Scope · Vendors · Requests · Responses · Assessment · Settings. The current project's name sits above its pages.

| Object | Rules |
| --- | --- |
| Project | One vendor selection decision. Only a new project can start from a template (Blank, Clinical CRO, Central lab, CMC, Facility). The template fills in the scope, assessment criteria and a first request. After that, no template is offered again. |
| Scope (one per project) | Contains the work summary, geography and timeline, and deliverables added one at a time, each marked Required or Optional. Pricing is either a price for each deliverable or one price for everything. Vendor qualifications are each Required or Optional. The owner is chosen from team members or typed in. **Internal only:** assessment criteria, assumptions, and internal notes, each saved with the author's name and date. |
| Vendor | Has contacts and a **stage**, which you or an assistant set: Longlist, Shortlist, Finalist, On hold, Selected, Not selected. The **request status** is a single tag computed from the vendor's request and response: No request, Sent, Opened, In progress, Submitted, Declined, Expired, Deactivated. Clicking the vendor's name opens a side panel with the request, response and assessment summary, qualifications, contacts, comments and finalist checklists. |
| Request | A set of questions in sections, sent to a group of vendors. **A vendor receives at most one request per project.** A project can hold several requests for different groups, for example a duplicate edited for a bioanalysis-only vendor. Before a vendor submits, you can add, edit or remove questions. The vendor sees each change with its date ("Edited by Example Bio on 18 Nov", "Removed … — no answer needed"). A request stays open a set number of weeks after sending (default 4, set per request), then expires. You can remind a vendor or deactivate the request for one vendor at any time. Requests show questions and recipients only, never answers. |
| Response | One vendor's answers, submitted once, with no versions. Before submitting, the vendor can ask clarifying questions; you answer them and can share an answer with every vendor on the request without the asker's name. After submitting, you can ask follow-up questions, to one vendor or to all who submitted. The vendor can also decline the request with a reason. |
| Assessment | You or an assistant rate each submitted response against the scope's criteria: Strong, Viable, Weak or Needs clarification (otherwise Not assessed). Each rating records who made it and when, with an optional reason. A criterion can draw on any answers. Ratings are made on the Responses page, in a side panel beside the answers. The Assessment page compares them in a table (price from the pricing answers, each criterion, and a summary of counts) and holds custom views. *Record award* starts there. |
| Team | Settings › Team, on the Team plan at €249 per month. Unlimited editors and read-only members; owners and approvers are chosen from members. Without the plan, the tab shows Pipeline's upgrade offer. |

## Computed, not written by an assistant

Overview, the vendor request tags and the Assessment summary are all computed from records:

- Overview counts: responses to assess, vendor questions to answer, requests open.
- *Needs your attention*: unanswered vendor questions, responses with criteria not yet rated, follow-ups without a reply, open requests without a response, and shortlisted vendors without a request.
- *Recent activity*: an event list built from requests sent, opened, declined or deactivated; question changes; vendor questions and answers; submissions; follow-ups; ratings; internal notes; vendor suggestions; and the award.

An assistant can add records, such as a suggested vendor, a rating or a draft. These appear under its name like any other record. It never writes the summaries.

## Open for discussion

1. **Several requests per project.** Each vendor still gets only one. Is that right, or should a project have exactly one request?
2. **Assistant ratings.** Should they count in the summary right away, or only after a team member confirms them?
3. **Overall result.** The summary currently counts ratings. Do you want an explicit overall rating per vendor, or weights on criteria?
4. **Blind review** is kept on the Assessment table. Keep it?
5. **Expiry.** Can you extend or reopen a request for one vendor after it expires or is deactivated?
6. **Stage after a decline.** Should a declined request move the vendor to On hold automatically, or stay manual?
7. **Qualifications** now use Required/Optional, like deliverables. The original scope said Required/Preferred.
8. **Templates.** Can a finished project be saved as a template, and who maintains the starter set?
9. **Owners outside the team.** A typed name without an account has no access or notifications. Allow it, or require a member?
