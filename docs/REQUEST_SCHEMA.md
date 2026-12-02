# Request and template schema

Requests and templates share one JSON structure. The sponsor's editor and the assistants (ChatGPT, Claude) both write it. The vendor page and the Responses page render every type listed here, so anything valid under this schema displays and can be answered and assessed without new code.

## Request

```json
{
  "title": "Proposal request",
  "weeks": 4,
  "instructions": "Optional free text: how to respond, question deadline, format, confidentiality.",
  "attachments": [{"name": "Protocol synopsis.pdf"}],
  "sections": [
    {"name": "Approach", "questions": [ /* questions, see below */ ]}
  ]
}
```

- **Overview** is not stored on the request. It is built when shown from the project's scope and contact: project name and description, sponsor and contact, scope summary, deliverables (Required/Optional), geography, timeline milestones, and vendor qualifications (Required/Preferred). The request adds its own files.
- **Instructions** are optional.
- **Sections** are user-defined; each holds one or more questions.
- `weeks` is how long the request stays open for each vendor after it is sent to them.

## Question

Every question has `id`, `type`, `text` and `required` (true by default). It may also have `help` (short guidance shown under the question). The types below add their own fields.

| `type` | Extra fields | Vendor input | Shown on Responses |
| --- | --- | --- | --- |
| `short_text` | — | One-line text | Text |
| `long_text` | — | Multi-line text | Text |
| `number` | `min`, `max`, `unit`, `step` | Number field with unit and range check | Number with unit |
| `scale` | `min`, `max`, `labels` (array, optional) | One choice from min to max | Value |
| `date` | `min`, `max` (ISO dates, optional) | Date picker | Date |
| `single_choice` | `options` (array), `display`: `"dropdown"` or `"radio"` | Drop-down or list | Chosen option |
| `multi_choice` | `options` (array), `min_selected`, `max_selected` (optional) | Checkboxes | Chosen options as tags |
| `yes_no` | — | Yes / No | Yes or No |
| `file` | `multiple` (boolean), `accept` (file types, optional) | File upload | File links |
| `pricing` | `per`: `"deliverable"` or `"total"`, `deliverables` (ids, optional), `currency` (default EUR) | A total and a cost breakdown for each deliverable, or one total | Price table with total; flags a required deliverable left unpriced |

A vendor can attach files to any answer, and can add further files with their response.

Example:

```json
{"id": "k4", "type": "number", "text": "How many beds can you dedicate while SAD and MAD cohorts overlap?",
 "min": 0, "max": 200, "unit": "beds", "required": true}
```

## Changes after sending

Until a vendor submits, the sponsor can add, edit or remove questions. Each change records `change: [kind, date, author]`, where kind is `Added`, `Edited` or `Removed`. The vendor sees the change with its author and date. Removed questions stay visible, struck through, with "no answer needed". A vendor who has already submitted keeps the questions they answered; the sponsor asks follow-up questions instead.

## Templates

The app ships with a template repository (Clinical CRO services, Central laboratory services, Biotech manufacturing/CMC, Laboratory or facility real estate). A template is a scope (deliverables, milestones, qualifications, assessment criteria) plus one or more requests in this schema. Assistants can create new templates and requests in this format. There is no template page in the app yet; templates are offered only when creating a project.

## Validation the app applies

- `options` must have at least two entries for `single_choice` and `multi_choice`.
- `number` and `scale` need `min` ≤ `max`.
- `pricing.deliverables` must refer to deliverables in the project's scope.
- Unknown `type` values are rejected, so the vendor page and Responses never meet a type they cannot render.
