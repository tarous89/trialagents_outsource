// OAuth protected resource metadata for the Outsource ChatGPT endpoint (RFC 9728).
import {outsourceChatGPTResourceMetadata} from '@/app/lib/outsource/adapter';
export const runtime='nodejs';
export async function GET(){return process.env.OUTSOURCE_ENABLED!=='false'?outsourceChatGPTResourceMetadata():new Response(null,{status:404})}
