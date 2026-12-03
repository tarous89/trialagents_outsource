import type {OutsourceDb} from './types.mjs';
export function outsource(db:OutsourceDb,options:{origin?:string;billing?:Function}):(user:unknown,request:unknown,source?:string)=>Promise<unknown>;
