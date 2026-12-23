# TrialAgents Outsource for Claude

Search a database of over 2,500 CROs and specialist providers. Choose from 44 service categories and 178 individual services, from drug discovery to market access. For clinical work, filter by service, trial country, phase, therapeutic area and modality. Providers with relevant trial experience rank first. For other work, check published capabilities and source links before shortlisting providers.

TrialAgents Outsource is a vendor and CRO selection tool for biotech teams outsourcing research, preclinical, manufacturing and clinical work. Find CROs and other vendors for a study, send RFPs, RFIs and qualification questionnaires, collect and assess responses through the vendor portal, and choose with your team. Each selection project keeps its scope, vendor lists, requests, responses, ratings, custom views and award in one workspace, which opens beside the chat.

## How the plugin uses data

The skill tells Claude which tool to use. After you sign in, the tools ask TrialAgents for the records needed for your request. TrialAgents checks your workspace role. The plugin cannot run arbitrary database queries or download the database.

For example, `read_outsource` with `what: directory` searches the provider directory by service. Relevant clinical trial experience ranks first. For other work, results can rely on a provider’s published service information. Missing evidence stays unknown.

Start a project above Projects in the sidebar. Overview guides you through scope, vendor review, requests and responses. Vendor names show known office countries. Where available, Contacts includes a published business mailbox named General and links to the vendor site. Check recipients before approving any email.

Select services or categories in Scope and save. Vendors opens with every matching provider. When you change the services, the app adds new matches and removes outdated automatic matches. It keeps manually added vendors and anyone already contacted. Saving a scope never emails vendors.

In Projects, select anywhere on a project card to open it. Hover over the card or focus it with the keyboard to reveal Archive. On touchscreens the icon stays visible.

Searching leaves your vendor list unchanged. After you approve a vendor, `edit_outsource_project` can save it to your project. Sending a vendor email is a separate action through `send_outsource_email`. The EX-204 example never sends emails.

## What you can do

- **Find CROs and vendors.** Ask "Find CROs for this Phase 2 oncology study in Spain and France" and Claude proposes a longlist from the TrialAgents CRO directory (matching trial roles and provider service listings) and other sources, with the source of each suggestion, and checks vendors against your qualifications. Only the vendors you approve are added.
- **Draft and send RFPs, RFIs and qualification questionnaires.** Build requests with sections, questions of every kind (text, numbers, dates, scales, yes/no, choices, pricing and file uploads) and attachments, from the project's scope. Preview them as a vendor, then send them to the vendors and contacts you choose.
- **Vendor portal, follow-ups and notifications.** Vendors answer in their own portal, ask questions and upload files. You answer questions and send follow-ups; Outsource sends reminders and receipts, and notifies your team when a vendor responds, asks or declines. See [Emails to vendors](#emails-to-vendors).
- **Store and assess responses.** Answers, prices and files are kept with each project. Compare them, rate them against your criteria, and save scorecards, price comparisons and timelines as custom views, through to the award.
- **Work as a team.** Owners, editors and read-only members share projects, assign project owners, choose their own notifications and see every change in the activity log, including changes made through Claude.
- **Work from the screen.** Ask about "this vendor" or "this draft" and Claude reads what you have open in the panel. Open app opens the same screen on outsource.trialagents.com.

In Claude on the web, desktop and mobile, the workspace opens beside the conversation. In Claude Code, Claude answers in text and gives you a link to the workspace.

## Getting started

1. Install the plugin from the Claude directory, or in Claude Code run:

   ```
   /plugin install trialagents-outsource --marketplace tarous89/trialagents_outsource
   ```

   Then start a conversation about vendor selection.
2. When asked, sign in with your TrialAgents account (or create one) and approve the connection.
3. Your workspace starts with an example project, *Phase 2 CRO for EX-204 in NSCLC*, with real CROs and invented responses. Explore it, then delete or archive it and start your own. Archived projects are listed apart, read-only until you restore them; archiving a project closes its open requests, after you confirm. The example never emails anyone.

## Emails to vendors

- **Drafted emails.** Requests, manual reminders, answers to vendor questions, follow-ups, deactivation notices, and award and outcome notices are drafted for you. You see the recipients and the full text, and can edit them, before anything is sent. An email cannot be recalled once sent.
- **Automatic reminders.** When automatic reminders are on, Outsource emails each vendor that has not submitted a set number of days before its request closes, without showing you that reminder first. They are on by default, 2 days before closing; the workspace owner changes the lead time or turns them off (0) in Settings › App. Reminders stop once a vendor submits or declines, or the request is closed.
- **Receipts.** A vendor who submits a response gets a receipt.
- The example project never emails anyone. Sending email to vendors must be included in the workspace's plan.

## Permissions

Outsource checks your workspace role on every request:

- **Read only** members can open the workspace and read projects.
- **Editors** can also change projects, vendors, requests, ratings and custom views, and send vendor emails.
- **Owners** can also change workspace settings and the team.

Claude asks for your approval before any change, and drafted emails to vendors are shown to you before they are sent; automatic reminders are not (see above). Ratings Claude saves stay marked *Drafted by Claude* until a person changes them. Every change made through Claude is recorded as Claude in the project's log.

## Privacy and data

Outsource stores business records about your vendor selection. Do not enter patient-level health data. Your data stays in your TrialAgents workspace and is used only to provide the service. The [privacy policy](https://outsource.trialagents.com/privacy) lists what Outsource stores (including vendor contacts, responses, files and emails), who receives it, how long it is kept and your choices. See also the [terms](https://outsource.trialagents.com/terms).

## All 44 service categories

- **Drug discovery** — Target identification and validation, Computational drug discovery, Screening and assay development, Discovery chemistry, Biologics discovery, Discovery pharmacology
- **Preclinical and nonclinical development** — ADME and DMPK, Toxicology, Safety pharmacology, Preclinical efficacy, Bioanalysis, Pathology, Nonclinical development
- **Pharmaceutical development and CMC** — Formulation development, Process development, Analytical development, Manufacturing, Packaging and supply, CMC regulatory affairs
- **Clinical development** — Clinical strategy, Clinical operations, Study start-up, Early clinical development, Patient recruitment and engagement, Medical services, Clinical laboratories, Imaging and diagnostics, Clinical data management, Biostatistics, Clinical technology, Pharmacovigilance, Medical writing, Clinical supply, Financial operations
- **Regulatory affairs and quality** — Regulatory strategy, Regulatory submissions, Regulatory representation, Quality assurance, Quality management
- **Post-approval and market access** — Real-world evidence, Post-marketing research, Health economics, Market access, Medical affairs

## Help

- App: https://outsource.trialagents.com
- Support: https://outsource.trialagents.com/support (contact@trialagents.com)

Published by Atlas Consulting.
