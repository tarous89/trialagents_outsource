// TrialAgents Outsource in the Intel app: the database, Stripe and the public origin.
import {getSql} from '@/db';
import {stripeRequest,stripeMode} from '@/app/lib/stripe';
import {outsource} from './server/store.mjs';
import {respond} from './server/respond.mjs';
import {stripeBilling} from './server/billing.mjs';
import {directoryLoader} from './server/directory.mjs';
import {portable} from './server/params.mjs';
export const OUTSOURCE_ORIGIN='https://outsource.trialagents.com';
// getSql() is the client drizzle also wraps (db/index.ts), with pass-through date and JSON serializers: portable() sends
// Outsource's dates and objects as text (server/params.mjs).
export const db=portable({transaction:async <T>(fn:(q:(s:string,p:unknown[])=>Promise<unknown>)=>Promise<T>)=>getSql().begin(async t=>fn((s,p)=>t.unsafe(s,p as never[])))});
const env=(plan:string,mode:string)=>process.env['OUTSOURCE_'+plan.toUpperCase()+'_PRICE_'+(mode==='live'?'LIVE':'TEST')];
const billing=stripeBilling({stripeRequest,stripeMode,priceId:(mode:string,plan:string)=>env(plan,mode),origin:OUTSOURCE_ORIGIN});
// Personal and Support in the assistants' panels: the person's Intel account record and the support inbox.
import {sendContactNotification} from '@/app/lib/email';
type Person={id:string;email:string;firstName?:string;lastName?:string};
const account={
  async read(user:Person){
    const [row]=await getSql()`SELECT email,first_name AS "firstName",last_name AS "lastName",organization FROM users WHERE id=${user.id}`;
    return row??{email:user.email,firstName:user.firstName??'',lastName:user.lastName??'',organization:''};
  },
  async save(user:Person,input:{firstName:string;lastName:string;organization:string}){
    const [row]=await getSql()`UPDATE users SET first_name=${input.firstName},last_name=${input.lastName},organization=${input.organization},updated_at=now() WHERE id=${user.id}
      RETURNING email,first_name AS "firstName",last_name AS "lastName",organization`;
    return row;
  },
  async support(user:Person,message:string){
    const name=[user.firstName,user.lastName].filter(Boolean).join(' ')||user.email;
    await sendContactNotification({name,email:user.email,message:'[TrialAgents Outsource] '+message,interest:'general',formType:'support',source:'outsource_app_support',page:OUTSOURCE_ORIGIN+'/#settings/Support'});
  },
};
// Vendor search reads the public CRO directory snapshot, cached for a day.
export const runOutsource=outsource(db,{origin:OUTSOURCE_ORIGIN,billing:billing.checkout,directory:directoryLoader(),account});
// Live updates (server/live.mjs): one LISTEN connection per process, opened with the first web tab. Set
// OUTSOURCE_LISTEN_DATABASE_URL to a direct connection if DATABASE_URL goes through a transaction pooler.
import postgres from 'postgres';
import {liveHub} from './server/live.mjs';
const listener=()=>process.env.OUTSOURCE_LISTEN_DATABASE_URL?.trim()?postgres(process.env.OUTSOURCE_LISTEN_DATABASE_URL.trim(),{max:1,idle_timeout:0}):getSql();
export const outsourceLive=liveHub((channel:string,fn:(payload:string)=>void)=>listener().listen(channel,fn));
export const respondOutsource=respond(db,{origin:OUTSOURCE_ORIGIN});
export const outsourceWebhook=(event:unknown)=>billing.webhook(db,event);

// Claude and ChatGPT: MCP endpoints at https://mcp.trialagents.com/outsource/claude and /outsource/chatgpt, forwarded here
// by the MCP service (intel_mcp outsource_ingress.py). An access token issued for that resource with the MCP scope signs
// the person in; every tool runs through runOutsource as them, recorded as that assistant.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {introspectAccessToken} from '@/app/lib/oauth-server';
import {outsourceResource,oauthIssuer,OAUTH_SCOPE} from '@/app/lib/oauth-config';
import {outsourceHttp,protectedResource} from './mcp/http.mjs';
async function authorize(token:string,audience:string){
  const info=await introspectAccessToken(token);
  if(!info.active||!info.sub||!String(info.scope).split(' ').includes(OAUTH_SCOPE)||info.resource!==audience)return null;
  const [row]=await getSql()`SELECT id,email,first_name AS "firstName",last_name AS "lastName" FROM users WHERE id=${info.sub}`;
  return row??null;
}
const view=(name:string)=>()=>readFile(path.join(process.cwd(),'public/outsource-assets/'+name),'utf8');
// The key behind workspace_context and panel instances, as in CTIS. They only make the panel come first and tie a panel to
// its conversation; the store limits every read to the person. Changing it asks open conversations to show the panel again.
const contextKey=process.env.OUTSOURCE_CONTEXT_KEY||'trialagents-outsource-workspace';
export const outsourceClaudeMcp=outsourceHttp({authorize,run:runOutsource,readWidget:view('outsource-claude.html'),audience:outsourceResource(),contextKey});
// ChatGPT downloads the files a user attaches (openai/fileParams) from its own file store with the server's fetch.
export const outsourceChatGPTMcp=outsourceHttp({authorize,run:runOutsource,readWidget:view('outsource-chatgpt.html'),audience:outsourceResource(true),contextKey});
// The authorization server is the shared service's MCP OAuth issuer (<issuer>/oauth/intel), as for CTIS.
export const outsourceClaudeResourceMetadata=()=>protectedResource(oauthIssuer()+'/oauth/intel',outsourceResource());
export const outsourceChatGPTResourceMetadata=()=>protectedResource(oauthIssuer()+'/oauth/intel',outsourceResource(true));
