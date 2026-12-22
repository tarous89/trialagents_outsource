import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {scope} from '../app/server/rules.mjs'
import {index,findVendors,directorySelection} from '../app/server/directory.mjs'
import {outsource} from '../app/server/store.mjs'

const dir = index({fields:{services:['Clinical monitoring'],country_codes:[],phase:[],therapeutic_areas:[],modalities:[]},
 trials:[{country_codes:[],phase:[]}],companies:Array.from({length:61},(_,i)=>({slug:'cro-'+i,name:'CRO '+i,entries:[[0,[0]]]}))})
const providers = [['Extra','extra.example',[],{drug_product:[2,'https://extra.example']},{},null,null]]
const filters = {services:['operations','drug_product']}
test('Multiple selections retain a legacy ID and support clearing',()=>{
  const value = scope({serviceIds:[...filters.services,'operations']})
  assert.deepEqual(value.serviceIds,filters.services)
  assert.equal(value.serviceId,'operations')
  assert.equal(scope({...value,serviceIds:[]}).serviceId,'')
  assert.throws(()=>scope({serviceIds:['operations','missing']}),/Unknown service/)
})
test('Any selected category or service, all pages, explicit subset and stale result handling',()=>{
  const {match_id,results,total}=findVendors(dir,filters,providers)
  assert.equal(total,62)
  assert.equal(results.length,20)
  const page=findVendors(dir,{...filters,offset:60},providers)
  assert.equal(page.match_id,match_id)
  assert.equal(page.results[1].position,62)
  const select = args=>directorySelection(dir,{filters,match_id,...args},providers)
  assert.equal(select({all:true}).length,total)
  assert.deepEqual(select({positions:[62,1,1]}).map(v=>v.name),['Extra',results[0].name])
  assert.equal(findVendors(dir,{...filters,name:'Extra'},providers).total,1)
  assert.throws(()=>select({positions:[0]}))
  assert.throws(()=>select({positions:[1],all:true}))
  assert.throws(()=>select({filters:{},all:true}))
  const full = findVendors(dir,{},providers)
  assert.equal(select({filters:{entire_directory:true},match_id:full.match_id,all:true}).length,full.total)
  assert.throws(()=>select({filters:{...filters,name:'Extra'},all:true}),/Results changed/)
})
for (const source of ['web','ChatGPT','Claude']) test(source+' adds all once, skips existing names and never queues mail',async()=>{
  const project=randomUUID(), workspace=randomUUID(), user={id:randomUUID(),email:'owner@example.org'}
  const inserted=[], receipts=new Map()
  let archived=false, role='owner'
  const q=async(sql,args)=>{
    if(sql.includes('JOIN outsource.member')) return [{role,plan:'business'}]
    if(sql.startsWith('SELECT * FROM outsource.project')) return [{id:project,archived_at:archived}]
    if(sql.startsWith('SELECT digest,result')) return [receipts.get(args[2])]
    if(sql.startsWith('SELECT body->>')) return [{name:' cro  0 '},...inserted.map(row=>row.body)]
    if(sql.startsWith('INSERT INTO outsource.vendor')) inserted.push(...JSON.parse(args[2]))
    else if(sql.startsWith('INSERT INTO outsource.receipt')) receipts.set(args[2],{digest:args[3],result:JSON.parse(args[4])})
    else assert.match(sql,/^INSERT INTO outsource.audit/)
    return []
  }
  const execute=outsource({transaction:fn=>fn(q)},{directory:async()=>dir})
  const filters={services:['monitoring'],name:'CRO '}
  const {match_id}=await execute(user,{op:'directory.search',workspace,input:filters},source)
  const add=(requestId=randomUUID())=>execute(user,{op:'vendor.addMatches',workspace,requestId,input:{project,filters,match_id,all:true}},source)
  const id=randomUUID()
  assert.deepEqual(await add(id),{added:60,skipped:1})
  assert.deepEqual(await add(id),{added:60,skipped:1})
  assert.deepEqual(await add(),{added:0,skipped:61})
  assert.equal(inserted.length,60)
  if(source!=='web') assert.equal(inserted[0].body.suggested.by,source)
  archived=true
  await assert.rejects(add(),/archived/)
  role='reader'
  await assert.rejects(add(),/access/)
})
