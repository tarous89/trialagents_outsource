// TrialAgents Outsource in the Intel app: the database, Stripe and the public origin.
import {getSql} from '@/db';
import {stripeRequest,stripeMode} from '@/app/lib/stripe';
import {outsource} from './server/store.mjs';
import {respond} from './server/respond.mjs';
import {stripeBilling} from './server/billing.mjs';
import {directoryLoader} from './server/directory.mjs';
export const OUTSOURCE_ORIGIN='https://outsource.trialagents.com';
export const db={transaction:async <T>(fn:(q:(s:string,p:unknown[])=>Promise<unknown>)=>Promise<T>)=>getSql().begin(async t=>fn((s,p)=>t.unsafe(s,p as never[])))};
const env=(plan:string,mode:string)=>process.env['OUTSOURCE_'+plan.toUpperCase()+'_PRICE_'+(mode==='live'?'LIVE':'TEST')];
const billing=stripeBilling({stripeRequest,stripeMode,priceId:(mode:string,plan:string)=>env(plan,mode),origin:OUTSOURCE_ORIGIN});
// Vendor search reads the public CRO directory snapshot, cached for a day.
export const runOutsource=outsource(db,{origin:OUTSOURCE_ORIGIN,billing:billing.checkout,directory:directoryLoader()});
export const respondOutsource=respond(db,{origin:OUTSOURCE_ORIGIN});
export const outsourceWebhook=(event:unknown)=>billing.webhook(db,event);
