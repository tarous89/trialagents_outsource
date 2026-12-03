import type {OutsourceDb} from './types.mjs';
export function stripeBilling(options:{stripeRequest:Function;stripeMode:Function;priceId:Function;origin?:string}):{checkout:Function;webhook:(db:OutsourceDb,event:unknown)=>Promise<boolean>};
