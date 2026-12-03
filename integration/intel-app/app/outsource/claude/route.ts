// MCP endpoint for Claude: https://mcp.trialagents.com/outsource/claude, forwarded here by the MCP service.
import {outsourceClaudeMcp} from '@/app/lib/outsource/adapter';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const handle=(request:Request)=>process.env.OUTSOURCE_ENABLED!=='false'?outsourceClaudeMcp(request):new Response(null,{status:404});
export const GET=handle,POST=handle,DELETE=handle;
