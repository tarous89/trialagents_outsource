// Streamable HTTP MCP endpoint, as in CTIS and Pipeline: one handler per assistant audience, the same tools and store.
// Served by the Intel web service at /outsource/claude and /outsource/chatgpt, forwarded from mcp.trialagents.com.
import {createHash, createHmac, randomUUID} from 'node:crypto'
import {Server, createMcpHandler} from '@modelcontextprotocol/server'
import {toolList, invoke, invokeWorkspaceRequest, describe, instructions, origin, claudeWidgetUri, panelUri, isPanelUri, workspaceRequestTool} from './tools.mjs'

export const claudeResource = 'https://mcp.trialagents.com/outsource/claude'
export const chatgptResource = 'https://mcp.trialagents.com/outsource/chatgpt'
const mime = 'text/html;profile=mcp-app'
// Claude shows the bundled workspace and frames nothing, so it declares no connect or frame origins. Its domain is
// Claude's own sandbox host for this server URL, <first 32 hex of sha256(server URL)>.claudemcpcontent.com, as CTIS
// and Pipeline send; with any other value Claude does not display the view.
export const claudeDomain = audience => createHash('sha256').update(audience).digest('hex').slice(0, 32) + '.claudemcpcontent.com'
const assistantFor = audience => new URL(audience).pathname === '/outsource/chatgpt' ? 'ChatGPT' : 'Claude'
export const metadataPath = audience => '/.well-known/oauth-protected-resource' + new URL(audience).pathname

export function protectedResource(issuer = 'https://intel.trialagents.com/oauth/intel', audience = claudeResource) {
  return Response.json({
    resource: audience, authorization_servers: [issuer], scopes_supported: ['mcp:tools'], bearer_methods_supported: ['header'],
    resource_documentation: origin + '/', resource_policy_uri: 'https://intel.trialagents.com/privacy-policy', resource_tos_uri: 'https://intel.trialagents.com/terms-of-service',
  }, {headers: {'Cache-Control': 'no-store'}})
}

// authorize(token, audience) -> user {id, email, firstName, lastName} or null
// run(user, request, source) -> the store's execute; readWidget() -> the bundled panel (dist/outsource-claude.html)
// contextKey: a server secret for workspace_context and panel instances.
export function outsourceHttp({authorize, run, readWidget, audience = claudeResource, version = '0.1.0', contextKey = 'trialagents-outsource-workspace'}) {
  const assistant = assistantFor(audience)
  // preferredDisplayMode (a Claude extension to _meta.ui, read from the resources/read item): Claude moves the view to the
  // side panel by itself once the tool call returns. A request from the view without a click is refused.
  const view = {meta: {ui: {domain: claudeDomain(audience), csp: {connectDomains: [], resourceDomains: []}, preferredDisplayMode: 'fullscreen'}}}
  // The panel's address comes from its content, read once per process (it changes only with a deploy).
  let panel = null
  const current = () => panel ??= Promise.resolve(readWidget ? readWidget() : '').then(html => ({html, uri: panelUri(createHash('sha256').update(html).digest('hex').slice(0, 12))}), e => { panel = null; throw e })
  const tools = async () => { const {uri} = await current(); return toolList.map(t => t._meta?.ui?.resourceUri === claudeWidgetUri ? {...t, _meta: {...t._meta, ui: {...t._meta.ui, resourceUri: uri}}} : t) }
  return async request => {
    if (new URL(request.url).pathname !== new URL(audience).pathname) return new Response(null, {status: 404})
    const token = /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
    let user
    try { if (token) user = await authorize(token, audience) } catch { return Response.json({error: 'Authorization temporarily unavailable'}, {status: 503}) }
    if (!user) return Response.json({error: 'Connect TrialAgents Outsource'}, {status: 401, headers: {
      'WWW-Authenticate': 'Bearer resource_metadata="' + new URL(metadataPath(audience), audience).href + '", scope="mcp:tools"', 'Cache-Control': 'no-store'}})
    const handler = createMcpHandler(() => {
      const server = new Server({name: 'TrialAgents Outsource', version}, {capabilities: {tools: {}, resources: {}}, instructions})
      server.setRequestHandler('tools/list', async () => ({tools: await tools()}))
      server.setRequestHandler('tools/call', async ({params}) => {
        if (params.name === workspaceRequestTool) return invokeWorkspaceRequest(params.arguments, r => run(user, r, assistant + ' workspace'))
        // As in CTIS: workspace_context ties later calls to a workspace shown in this conversation. It is made from the
        // person and the host's conversation, never from the access token, which is refreshed mid-conversation.
        const session = params._meta?.['openai/session']
        const context = createHmac('sha256', contextKey).update(JSON.stringify(['outsource-presentation-v1', user.id, typeof session === 'string' ? session : null])).digest('base64url').slice(0, 24)
        // A panel instance names one shown panel; the signature ties it to this conversation, so a model cannot read
        // another conversation's screen (the store already limits it to the person).
        const sign = (w, id) => createHmac('sha256', contextKey).update(JSON.stringify(['outsource-panel-v1', context, w, id])).digest('base64url').slice(0, 22)
        if (params.name === 'read_outsource' && params.arguments?.what === 'screen') {
          const [id, signature] = String(params.arguments?.panel_instance ?? '').split('.')
          if (!id || signature !== sign(params.arguments?.workspace, id))
            return {isError: true, content: [{type: 'text', text: 'This panel is not from this conversation. Use the panel_instance from the latest open_outsource result here.'}]}
        }
        const reply = await invoke(params.name, params.arguments, r => run(user, r, assistant), {context, assistant})
        const shown = reply._meta?.outsource
        if (shown?.workspace) {
          const id = randomUUID(), instance = id + '.' + sign(shown.workspace, id)
          shown.panel_instance = instance; reply.structuredContent.result.panel_instance = instance; describe(reply)
        }
        return reply
      })
      server.setRequestHandler('resources/list', async () => ({resources: [{uri: (await current()).uri, name: 'TrialAgents Outsource workspace', mimeType: mime, _meta: view.meta}]}))
      server.setRequestHandler('resources/read', async ({params}) => {
        if (!isPanelUri(params.uri) || !readWidget) throw new Error('Unknown TrialAgents Outsource resource')
        return {contents: [{uri: params.uri, mimeType: mime, text: (await current()).html, _meta: view.meta}]}
      })
      return server
    }, {legacy: 'stateless', maxRequestBodySize: 32_000_000}) // panel uploads: up to 24 MB of files per call, as on the web
    const response = await handler.fetch(request)
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  }
}
export {origin}
