// OAuth protected resource metadata for the Outsource Claude endpoint (RFC 9728).
import {outsourceClaudeResourceMetadata} from '@/app/lib/outsource/adapter';
export const runtime='nodejs';
export async function GET(){return process.env.OUTSOURCE_ENABLED!=='false'?outsourceClaudeResourceMetadata():new Response(null,{status:404})}
