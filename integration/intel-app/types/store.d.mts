import type {OutsourceDb} from './types.mjs';
export function outsource(db:OutsourceDb,options:{origin?:string;billing?:Function;directory?:()=>Promise<unknown>;account?:{read:(user:any)=>Promise<unknown>;save:(user:any,input:any)=>Promise<unknown>;support:(user:any,message:string)=>Promise<void>}}):(user:unknown,request:unknown,source?:string)=>Promise<unknown>;
