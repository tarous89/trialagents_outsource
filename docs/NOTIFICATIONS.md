# TrialAgents Outsource — emails and notifications

Status: designed and previewed in the prototype, revision 9 (3 Dec 2026). The prototype sends no email. Production sends through the same outbox pattern as Pipeline (below).

## Sender

Every email comes from one address, `outsource@trialagents.com`. The display name is the organization's name followed by "via TrialAgents":

```
From: "Example Bio via TrialAgents" <outsource@trialagents.com>
```

- The organization name is set in Settings › App › Sender name. When it is empty, the sending user's name is used instead ("Alex Example via TrialAgents").
- Emails to vendors carry `Reply-To` set to the person who acted, so a vendor's reply reaches a person, not the shared mailbox.
- Team notifications carry no Reply-To; they link back into the app.

## Layout

One layout for every email, matching the existing TrialAgents emails (`intel_agent_app/app/lib/email.ts`):

- page `#f3f6f4`, white card 620px wide with a 1px `#dfe7e2` border and 14px radius, Inter/Arial;
- the TrialAgents mark (34px) with "TrialAgents Outsource";
- a green eyebrow (`#2f8f63`, 12px capitals), a 26px heading and 16px body text (`#46564e`);
- a facts box (request, project, open until, and so on) and one green button (`#2fa66f`);
- a footer that says who sent it, why the reader received it and, for team emails, where to change preferences.

Each email has an HTML part and a text part built from the same template. Templates live in `prototype/src/emails.js`; `node build.mjs` writes every one to `prototype/dist/emails/` (HTML, text with headers, and `index.html` to review them side by side).

Messages the user edits in the app (invitation, reminder, resend, deactivation, award and outcome notices) are sent as written. A greeting is added only when the text has none, and the request details and button are always appended below it.

## Emails to vendors

Sent only when someone acts. The user sees and can edit the message before anything is sent. These cannot be switched off. Outcome notices (award and non-selection) are opt-in: nothing is emailed unless the user ticks it.

| Template | Sent when | To | Button |
| --- | --- | --- | --- |
| `vendorInvite` | A request is sent to a vendor (from Requests or from *Send request* on Vendors) | The vendor contacts chosen in the send panel | Open the request |
| `vendorReminder` | *Remind* on Vendors, or automatically at the lead time in Settings › App when the vendor has not submitted | The request's contacts | Open the request / Continue your response |
| `vendorResend` | *Resend* after a decline, expiry or deactivation | The request's contacts | Open the request |
| `vendorDeactivated` | *Deactivate* | The request's contacts | None; the link stops working |
| `vendorAnswer` | An answer to a vendor's question | The vendor who asked | Open the request |
| `vendorClarification` | An answer shared with every vendor on the request; the asker is not named | Every other vendor on the request | Open the request |
| `vendorFollowUp` | A follow-up after submission, to one vendor or to all who responded | The vendor(s) | Reply in TrialAgents |
| `vendorReceipt` | A vendor submits | The person who submitted | View your response |
| `vendorAward` | Opt-in: ticked in *Record award*, sent later with *Send notice* on Overview, or ticked when moving a vendor to Selected | The selected vendor | None |
| `vendorNonSelection` | Opt-in, as above, or ticked when moving a vendor to Not selected | Each vendor you tick | None |

## Emails to the team

| Template | Sent when | To | Preference |
| --- | --- | --- | --- |
| `teamInvite` | An owner invites someone (Business plan) | The invitee | Always sent |
| `teamOwner` | Someone makes you the owner of a project | The new owner | Project owner |
| `teamResponse` | A vendor submits | The project owner | Response received |
| `teamQuestion` | A vendor asks a question before submitting | The project owner | Vendor question |
| `teamFollowUpReply` | A vendor answers a follow-up | The person who sent the follow-up | Follow-up reply |
| `teamDeclined` | A vendor declines | The project owner | Vendor declined |
| `teamClosing` | At the lead time in Settings › App, for each vendor that has not submitted | The project owner | Request closing |
| `teamWeekly` | Mondays: responses to assess, open questions, requests closing that week | Each member, for the projects they own | Weekly summary (off by default) |

Preferences are per member, in Settings › Notifications. Each row there has a preview built from the open project.

## Confirming before sending

Based on how sourcing tools handle supplier email (SAP Ariba, Workday Strategic Sourcing, Coupa, Jaggaer, Bonfire):

- **One message to one vendor** (answer, follow-up, reminder, resend, deactivation): the composer is the confirmation. It shows the recipients, the sender line and a preview; *Send* sends. No extra "Are you sure?" step.
- **The first send of a request**: the send panel is a review step. It lists the vendors and contacts, the open-until date and the message, and the button names the count ("Send to 3 vendors").
- **Outcome notices**: optional, chosen per vendor, off by default.
- **Automatic emails** (scheduled reminders, receipts, team notifications): no confirmation; set in Settings.
- **One message to several vendors** (a follow-up sent to everyone who responded, or an answer shared with every other vendor on the request): the composer button names the count ("Send follow-up to 4 vendors"), then a confirmation lists every vendor and contact, what each receives (answer, or clarification without the asker's name), with a preview of each email. Sending to one vendor has no extra step.
- **Changing a sent request**: not allowed. If amendments are added later, every vendor holding the request must be told, with a review step before it goes out.

## Delivery (production)

Use the outbox from Pipeline (`products/pipeline/app/server/mail.mjs`):

- The action that causes an email writes a row to an `outsource.mail` outbox in the same transaction: template, recipient, context, `category` and `due_at`.
- A worker sends due rows through the Resend API with an `Idempotency-Key` tied to the outbox row, retrying with backoff `least(3600, 30 * (attempts + 1))` seconds.
- Before sending a team email, the worker checks `member.preferences[category] !== false`. Vendor emails have no category and are always sent.
- Team invitations need the Business plan and an unexpired invitation at send time. Vendor emails need Premium or Business at the time of the action.
- Reminders and closing notices are scheduled rows (`due_at` = close date minus the lead time) and are dropped if the vendor has submitted, declined or been deactivated by then.
- Every sent email is recorded in the vendor's communication log and in Settings › Logs.

## What the prototype does

- Previews every email, with From, Reply-To, To and when it is sent: from the send, remind, resend and deactivate panels, the follow-up and answer composers, the award notices, the team invitation form and Settings › Notifications.
- Keeps the notification preferences and the sender name for the session.
- Says in its status message which emails would go out when a vendor submits, declines or asks a question in the vendor preview.
- Sends nothing.
