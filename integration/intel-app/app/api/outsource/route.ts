import {NextRequest} from 'next/server';
import {authenticatedUser} from '@/app/lib/auth';
import {runOutsource} from '@/app/lib/outsource/adapter';
import {reply,allowedOrigin,readJson} from './body';
export const runtime='nodejs';
// Sponsor operations (app/lib/outsource/server/store.mjs). Assistants connect in milestone 4.
export async function POST(request:NextRequest){
  if(process.env.OUTSOURCE_ENABLED==='false')return reply({error:'Outsource unavailable'},404);
  try{
    if(request.headers.get('authorization'))return reply({error:'Connect Outsource from the app'},401);
    if(!allowedOrigin(request))return reply({error:'Unexpected request origin'},403);
    const user=await authenticatedUser(request);
    if(!user)return reply({error:'Sign in to Outsource'},401);
    const body=await readJson(request);if(!body.ok)return body.response;
    return reply(await runOutsource(user,body.value,'web'));
  }catch(e){const error=e as {status?:number;message?:string};return reply({error:error.status?error.message:'Outsource could not complete the request'},error.status??500);}
}
