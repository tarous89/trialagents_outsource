export const DIRECTORY_URL:string;
export const COVERAGE:string;
export function directoryLoader(options?:{fetch?:typeof fetch;url?:string;ttl?:number}):()=>Promise<unknown>;
export function index(snapshot:unknown):unknown;
export function findVendors(dir:unknown,input?:unknown):unknown;
