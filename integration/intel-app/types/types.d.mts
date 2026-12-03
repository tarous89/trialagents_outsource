export type OutsourceDb={transaction:<T>(fn:(q:(sql:string,params:unknown[])=>Promise<unknown>)=>Promise<T>)=>Promise<unknown>};
