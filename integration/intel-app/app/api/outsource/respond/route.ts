import {NextRequest} from 'next/server';
import {authenticatedUser} from '@/app/lib/auth';
import {respondOutsource} from '@/app/lib/outsource/adapter';
import {reply,allowedOrigin,readJson} from '../body';
export const runtime='nodejs';
// Vendor operations (app/lib/outsource/server/respond.mjs): the link token plus a signed-in
// TrialAgents account whose email is one of the request's contacts.
export async function POST(request:NextRequest){
  if(process.env.OUTSOURCE_ENABLED==='false')return reply({error:'Outsource unavailable'},404);
  try{
    if(!allowedOrigin(request))return reply({error:'Unexpected request origin'},403);
    const user=await authenticatedUser(request);
    if(!user)return reply({error:'Sign in to respond'},401);
    const body=await readJson(request);if(!body.ok)return body.response;
    return reply(await respondOutsource(user,body.value));
  }catch(e){const error=e as {status?:number;message?:string};return reply({error:error.status?error.message:'Outsource could not complete the request'},error.status??500);}
}
