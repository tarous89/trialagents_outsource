# TrialAgents Outsource for Claude

Run vendor selection for clinical trials from Claude. TrialAgents Outsource keeps each selection project in one workspace: the scope, vendor lists, proposal requests, vendor responses, ratings, custom views and the award. This plugin lets you read and run it in plain language, with the workspace open beside the chat.

## What you can do

- **Build a vendor list.** Ask "Suggest CROs for this Phase 2 oncology study" and Claude proposes a longlist from the TrialAgents CRO directory (EU/EEA clinical-trial applications) and other sources, with the source of each suggestion. Only the vendors you approve are added.
- **Shape the scope and requests.** Draft deliverables, milestones, qualifications and criteria, and prepare the proposal request.
- **Send and follow up.** Claude drafts requests, reminders, answers to vendor questions and award notices. You see and can edit every email, in the chat or in the panel's send drawer, before it goes.
- **Compare responses.** Ask for a scorecard, price comparison or timeline to award, saved as a custom view in Assessment.
- **Work from the screen.** Ask about "this vendor" or "this draft" and Claude reads what you have open. Ask Claude in the panel sends your request into the chat; Open app opens the same screen on outsource.trialagents.com.

In Claude on the web, desktop and mobile, the workspace opens beside the conversation. In Claude Code, Claude answers in text and gives you a link to the workspace.

## Getting started

1. Install the plugin from the Claude directory, or in Claude Code run:

   ```
   /plugin install trialagents-outsource --marketplace tarous89/trialagents_outsource
   ```

   Then start a conversation about vendor selection.
2. When asked, sign in with your TrialAgents account (or create one) and approve the connection.
3. Your workspace starts with an example project, *Phase 2 CRO for EX-204 in NSCLC*, with real CROs and invented responses. Explore it, then delete or archive it and start your own. Archived projects are listed apart, read-only until you restore them; archiving a project closes its open requests, after you confirm. The example never emails anyone.

## Permissions

Outsource checks your workspace role on every request:

- **Read only** members can open the workspace and read projects.
- **Editors** can also change projects, vendors, requests, ratings and custom views, and send vendor emails.
- **Owners** can also change workspace settings, the team and billing.

Claude asks for your approval before any change, and every email to a vendor is shown to you before it is sent; an email cannot be recalled once sent. Ratings Claude saves stay marked *Drafted by Claude* until a person changes them. Every change made through Claude is recorded as Claude in the project's log.

## Privacy and data

Outsource stores business records about your vendor selection. Do not enter patient-level health data. Your data stays in your TrialAgents workspace and is used only to provide the service. See the [privacy policy](https://intel.trialagents.com/privacy-policy) and [terms](https://intel.trialagents.com/terms-of-service).

## Help

- App: https://outsource.trialagents.com
- Support: contact@trialagents.com

Published by Atlas Consulting.
