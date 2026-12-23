// ChatGPT tools (docs/CHATGPT.md): one tool per operation, each with narrow inputs and its own annotations, as Pipeline
// and CTIS give ChatGPT. Named like Pipeline (<verb>_outsource_<noun>); built like CTIS: a fixed map onto the shared
// handlers in tools.mjs, so permissions, plan limits, retries and the audit log stay one code path with Claude's four tools.
// Emailing vendors stays one tool of its own, send_outsource_email, never folded into an edit.
export const operations = new Map()
// read: read-only. add: a write that only adds. change: a write that replaces or deletes. world: may email someone.
function define(name, {handler, selector = {}, title, description, required = [], optional = [], effect = 'read', world = false, describe = {}}) {
  operations.set(name, {handler, selector, title, description, required, optional, effect, world, describe, files: optional.filter(k => fileParams.has(k))})
}
// Files the user attached in ChatGPT, declared as openai/fileParams: ChatGPT replaces the value with
// {download_url, file_id, mime_type, file_name}, and the server downloads it from ChatGPT's file store (tools.mjs).
export const fileParams = new Map([
  ['file', 'A file the user attached in this conversation: pass the attachment itself, never its name or text. One file per call.'],
])

const read = (name, what, title, description, required = [], optional = [], describe = {}) =>
  define(name, {handler: 'read_outsource', selector: {what}, title, description, required, optional: ['workspace', ...optional], describe})
read('list_outsource_projects', 'projects', 'List Outsource projects', 'Your projects and workspaces, with each project\'s status, vendors, requests sent and responses.')
read('read_outsource_project', 'project', 'Read an Outsource project', 'One project: scope, vendors with request status, requests, award and custom views.', ['project'])
read('read_outsource_vendor', 'vendor', 'Read a vendor', 'One vendor in a project: contacts, qualification checks, notes, request, answers, prices, ratings and questions.', ['project', 'vendor'], [], {vendor: 'The vendor ID.'})
read('read_outsource_responses', 'responses', 'Read responses', 'Every submitted answer, price, rating and vendor question in a project.', ['project'])
read('read_outsource_logs', 'logs', 'Read the activity log', 'The workspace activity log, optionally for one project or matching words.', [], ['project', 'search'], {search: 'Words to find.'})
read('read_outsource_screen', 'screen', 'Read what the user sees', 'What the user is looking at in the Outsource workspace: project, screen, selection, filters and any draft open in the send drawer.', ['workspace', 'panel_instance'], [],
  {workspace: 'The workspace ID from the latest open_outsource result.', panel_instance: 'The panel_instance from the latest open_outsource result.'})
read('search_outsource_directory', 'directory', 'Search the CRO directory', 'Vendors matching any selected category or service. Returns total, match_id, positions for add_outsource_vendors and available office countries, website and public business contacts. Matching CTIS experience ranks first. Listings are leads, not proof of capacity. Study filters restrict results to trials.',
  [], ['services', 'countries', 'therapeutic_areas', 'modalities', 'phases', 'name', 'limit', 'offset'],
  {services: 'Catalogue IDs or words in service names, e.g. ["monitoring", "data management"].', countries: 'ISO codes of trial countries, e.g. ["ES", "FR"]. EU/EEA only.', therapeutic_areas: 'E.g. ["oncology"].',
    modalities: 'E.g. ["small molecule", "cell therapy"].', phases: 'E.g. ["2"].', name: 'Look up one company by name or alias.', limit: 'Default 20.'})
read('list_outsource_views', 'views', 'List custom views', 'A project\'s custom views.', ['project'])
read('read_outsource_view', 'view', 'Read a custom view', 'One custom view with its content and current data.', ['project', 'view'], [], {view: 'The view ID.'})
read('read_outsource_view_guide', 'view_guide', 'Read the custom view guide', 'Before creating or revising a custom view: the project\'s datasets and fields with row counts, the view kinds, the theme and the save procedure.', ['project'], ['view'], {view: 'The view to revise, if any.'})

const edit = (name, action, title, description, required, optional = [], {effect = 'change', world = false, describe = {}} = {}) =>
  define(name, {handler: 'edit_outsource_project', selector: {action}, title, description, required: ['request_id', ...required], optional: ['workspace', ...optional], effect, world, describe})
edit('create_outsource_project', 'create_project', 'Create a project', 'Create a vendor selection project. Selected scope services automatically add all matching vendors without emailing them.', ['name'], ['description', 'template', 'scope'], {effect: 'add'})
edit('update_outsource_project', 'update_project', 'Update a project', 'Change a project\'s name, description, status, owner or scope. Saving scope adds all service matches and removes obsolete automatic matches. Manual and contacted vendors stay. Omit scope for unrelated edits. Changing the owner emails the new owner.', ['project', 'revision'], ['name', 'description', 'status', 'owner', 'scope'],
  {world: true, describe: {revision: 'The project revision you read.', owner: 'A member\'s user ID.'}})
edit('delete_outsource_project', 'delete_project', 'Delete a project', 'Delete a project and everything in it.', ['project'])
edit('archive_outsource_project', 'archive_project', 'Archive a project', 'Archive a project when the user asks: it is listed apart and read-only until restored. Requests still open for vendors are closed (vendors can no longer answer; nobody is emailed), only with close_open_requests once the user agreed.', ['project'], ['close_open_requests'],
  {describe: {close_open_requests: 'true only after the user agreed to close the project\'s open requests.'}})
edit('restore_outsource_project', 'restore_project', 'Restore a project', 'Restore an archived project so it can be changed again. Requests that archiving closed stay closed until resent.', ['project'])
edit('add_outsource_note', 'add_note', 'Add a project note', 'Add an internal note to a project.', ['project', 'text'], [], {effect: 'add'})
edit('add_outsource_vendors', 'add_directory_vendors', 'Add directory vendors', 'Add approved search results to a project longlist. Use the same filters and match_id from search_outsource_directory. Pass positions for a subset or all=true only if the user requests all matches across all pages. Skips existing vendors and sends no email.',
  ['project', 'filters', 'match_id'], ['positions', 'all'], {effect: 'add'})
edit('add_outsource_vendor', 'save_vendor', 'Add a vendor', 'Add a vendor the user approved to a project, saved at once with the source of each claim. New vendors start on the Longlist unless a segment is given. No email is sent.', ['project', 'details'], ['segment'],
  {effect: 'add', describe: {segment: 'Where the vendor starts. Default Longlist.'}})
edit('update_outsource_vendor', 'save_vendor', 'Update a vendor', 'Change a vendor\'s details; what is not given is kept. A supplied contact list replaces the existing list. Keep existing contacts and IDs when adding an official shared mailbox as General.', ['project', 'vendor', 'details'], [], {describe: {vendor: 'The vendor ID.'}})
edit('remove_outsource_vendor', 'remove_vendor', 'Remove a vendor', 'Remove an uncontacted vendor with no communication log.', ['project', 'vendor'], [], {describe: {vendor: 'The vendor ID.'}})
edit('move_outsource_vendor', 'move_vendor', 'Move a vendor', 'Move a vendor to another segment. Nobody is emailed; notices go through send_outsource_email.', ['project', 'vendor', 'segment'], [], {describe: {vendor: 'The vendor ID.'}})
edit('comment_outsource_vendor', 'comment_vendor', 'Comment on a vendor', 'Add an internal comment to a vendor.', ['project', 'vendor', 'text'], [], {effect: 'add', describe: {vendor: 'The vendor ID.'}})
edit('log_outsource_vendor_activity', 'log_vendor', 'Log vendor activity', 'Log a meeting, call, note or other activity with a vendor.', ['project', 'vendor', 'kind', 'text', 'date'], [], {effect: 'add', describe: {vendor: 'The vendor ID.', date: 'YYYY-MM-DD.'}})
edit('check_outsource_qualifications', 'check_qualifications', 'Record qualification checks', 'Record how a vendor meets the scope\'s qualifications, with the evidence and its source. Leave what you cannot verify as Unknown.', ['project', 'vendor', 'fit'], [], {describe: {vendor: 'The vendor ID.', fit: 'By qualification ID.'}})
edit('save_outsource_request', 'save_request', 'Save a draft request', 'Save a draft proposal request (not sent). To revise a draft, give request and its revision. A file the user attached is added to the files vendors receive with the request.', ['project', 'request_body'], ['request', 'revision', 'file'],
  {describe: {request: 'The draft request ID, to revise it.', revision: 'The draft\'s revision, when revising.'}})
edit('delete_outsource_request', 'delete_request', 'Delete a draft request', 'Delete a draft request that has not been sent.', ['project', 'request'], [], {describe: {request: 'The draft request ID.'}})
edit('rate_outsource_response', 'rate', 'Draft a rating', 'Draft a rating of a submitted response, by criterion or overall, with a comment. It stays a draft until a person changes it.', ['project', 'vendor', 'criterion', 'rating'], ['comment'], {describe: {vendor: 'The vendor ID.', criterion: 'A scope criterion ID, or overall.'}})
edit('record_outsource_award', 'record_award', 'Record the award', 'Record the selected vendor, rationale and approver. Vendors that responded move to Not selected. Nobody is emailed.', ['project', 'vendor'], ['rationale', 'approver'], {describe: {vendor: 'The selected vendor ID.'}})
edit('update_outsource_onboarding', 'update_onboarding', 'Update onboarding', 'Replace the awarded vendor\'s onboarding checklist.', ['project', 'items'])
edit('save_outsource_settings', 'save_settings', 'Save workspace settings', 'Workspace owner: the sender name vendors see and request defaults.', [], ['org_name', 'settings'])
const viewFields = ['summary', 'view_kind', 'query', 'presentation']
const viewDescribe = {title: 'The view title.', summary: 'One line on what it shows.', view: 'The view ID.', version: 'The version you read.'}
edit('create_outsource_view', 'create_view', 'Create a custom view', 'Save a custom view in Assessment > Custom views (read_outsource_view_guide first). Checked: no scripts, frames, forms, event handlers or external resources; up to 200 KB. The save is verified.', ['project', 'title', 'renderer'], viewFields, {effect: 'add', describe: viewDescribe})
edit('update_outsource_view', 'update_view', 'Revise a custom view', 'Revise a custom view at the version you read. The save is verified.', ['project', 'view', 'version', 'title', 'renderer'], viewFields, {describe: viewDescribe})
edit('save_outsource_view_values', 'save_view_values', 'Save view values', 'Save an interactive view\'s control values.', ['project', 'view', 'version', 'values'], [], {describe: viewDescribe})
edit('delete_outsource_view', 'delete_view', 'Delete a custom view', 'Delete a custom view.', ['project', 'view'], [], {describe: viewDescribe})

export const chatgptOperations = operations
