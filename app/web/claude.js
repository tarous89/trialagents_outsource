// Claude host: the whole Outsource web app is bundled into the MCP App view (scripts/build.mjs →
// dist/outsource-claude.html), so nothing is framed. Its data travels through the app-only
// outsource_workspace_request tool on the same MCP connection, as the signed-in person.
// The view: opens where each tool result points (screen, selection, a send drawer with Claude's draft); Open app opens
// outsource.trialagents.com at the same screen; Ask Claude sends the prepared request into the chat; the screen is
// saved for read_outsource (what: screen); changes Claude makes in the chat appear without a reload.
import {App} from '@modelcontextprotocol/ext-apps'

const app = new App({name: 'TrialAgents Outsource', version: '0.1.0'}, {tools: {}, availableDisplayModes: ['inline', 'fullscreen']}, {autoResize: false})
let instance = null, latest = null, watched = null, ownWrite = false, saved = ''
let resolveStart
const start = new Promise(r => { resolveStart = r })
// A view opened without a tool result (a reloaded conversation) shows the person's own workspace.
setTimeout(() => resolveStart(null), 6000)

const textOf = reply => reply.content?.find(c => c.type === 'text')?.text
window.outsourceTransport = async body => {
  const reply = await app.callServerTool({name: 'outsource_workspace_request', arguments: {request: body}})
  if (reply.isError) throw Object.assign(new Error(textOf(reply) || 'Outsource request failed'), {status: reply.structuredContent?.status})
  if (body.requestId) ownWrite = true
  return reply.structuredContent?.result
}

// The workspace opens beside the chat: once it has rendered, ask Claude once for its side panel (fullscreen display
// mode), as CTIS does. Hosts without it keep the inline view; a user who closes the panel is not asked again.
let mounted = false, asked = false, asking = false
async function besideChat(ctx) {
  if (ctx?.displayMode === 'fullscreen') { asked = true; return }
  if (!mounted || asked || asking || !ctx?.availableDisplayModes?.includes('fullscreen')) return
  asked = asking = true
  try { await app.requestDisplayMode({mode: 'fullscreen'}) } catch {} finally { asking = false }
}

window.outsourceHost = {
  assistant: 'Claude',
  start,
  mounted() { mounted = true; void besideChat(app.getHostContext()) },
  async openLink(url) {
    const r = await app.openLink({url})
    if (r?.isError) throw new Error('The link could not be opened.')
  },
  // The prepared request, with where the user is, so Claude can start at once (and read the screen if it needs more).
  async ask(prompt) {
    const sc = window.outsourcing?.screen?.() || {}
    const where = [sc.project && 'project “' + sc.project.name + '” (' + sc.project.id + ')', sc.screen && 'screen ' + sc.screen, sc.workspace && 'workspace ' + sc.workspace, instance && 'panel_instance ' + instance].filter(Boolean).join(', ')
    const r = await app.sendMessage({role: 'user', content: [{type: 'text', text: prompt + (where ? '\n\n[Outsource panel: ' + where + ']' : '')}]})
    if (r?.isError) throw new Error('Message declined')
  },
}

app.ontoolresult = result => {
  const t = result._meta?.outsource
  if (!t?.workspace) {
    // A tool that does not show the panel (an edit, an email): reload the records.
    if (result.structuredContent?.result?.workspace && window.outsourcing?.D) void window.outsourcing.refresh().catch(() => {})
    return
  }
  instance = t.panel_instance || instance
  // The baseline for chat changes: the workspace's newest log entry as the panel loads it.
  if (latest === null) void window.outsourceTransport({op: 'activity.latest', workspace: t.workspace}).then(r => { if (latest === null) { latest = r.latest; watched = t.workspace } }).catch(() => {})
  const target = {workspace: t.workspace, hash: t.hash, drawer: t.drawer, refresh: true}
  if (window.outsourcing?.D) void window.outsourcing.navigate(target).then(report).catch(() => {})
  else resolveStart(target)
}

// The screen, saved (debounced) whenever the page or a drawer changes, for read_outsource (what: screen).
let pending
function report() {
  clearTimeout(pending)
  pending = setTimeout(async () => {
    const o = window.outsourcing
    if (!instance || !o?.D) return
    const state = o.screen(), json = JSON.stringify(state)
    if (json === saved) return
    saved = json
    try { await app.callServerTool({name: 'outsource_workspace_request', arguments: {request: {op: 'screen.save', workspace: o.D.workspace, input: {instance, state}}}}) } catch { saved = '' }
  }, 700)
}
new MutationObserver(report).observe(document.getElementById('app'), {childList: true, subtree: true})
new MutationObserver(report).observe(document.getElementById('drawer'), {childList: true, attributes: true, attributeFilter: ['open']})
document.addEventListener('input', report, true)
document.getElementById('drawer').addEventListener('close', report)

// Changes made in the chat: refresh when the workspace's newest log entry moves, unless the user is mid-edit.
const busy = () => {
  const o = window.outsourcing, a = document.activeElement
  return document.getElementById('drawer').open || o.S.draft || o.S.building || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))
}
setInterval(async () => {
  const o = window.outsourcing
  if (document.hidden || !o?.D) return
  try {
    const {latest: now} = await window.outsourceTransport({op: 'activity.latest', workspace: o.D.workspace})
    if (latest === null || now === latest || o.D.workspace !== watched) { latest = now; watched = o.D.workspace; return }
    // The panel's own saves already show; anything else is reloaded once the user is not editing.
    if (ownWrite) { ownWrite = false; latest = now; return }
    if (!busy()) { await o.refresh(); latest = now }
  } catch {}
}, 5000)

function resize(ctx) {
  const d = ctx?.containerDimensions
  if (d?.height || ctx?.displayMode === 'fullscreen') return
  void app.sendSizeChanged({height: Math.min(d?.maxHeight || 760, 760)}).catch(() => {})
}
app.onhostcontextchanged = ctx => { resize(ctx); void besideChat(ctx) }
app.onteardown = async () => ({})
app.connect().then(() => { const ctx = app.getHostContext(); resize(ctx); void besideChat(ctx) }).catch(() => resolveStart(null))
