import type {OutsourceDb} from './types.mjs';
export function respond(db:OutsourceDb,options:{origin?:string}):(user:unknown,request:unknown)=>Promise<unknown>;
