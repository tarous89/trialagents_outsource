// MCP endpoint for ChatGPT: https://mcp.trialagents.com/outsource/chatgpt, forwarded here by the MCP service.
import {outsourceChatGPTMcp} from '@/app/lib/outsource/adapter';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const handle=(request:Request)=>process.env.OUTSOURCE_ENABLED!=='false'?outsourceChatGPTMcp(request):new Response(null,{status:404});
export const GET=handle,POST=handle,DELETE=handle;
