import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {scopeMatches,index} from '../app/server/directory.mjs'
import {outsource} from '../app/server/store.mjs'
import {invoke} from '../mcp/tools.mjs'

const snapshot = {updated:'2026-12-23', fields:{services:['Clinical monitoring'],country_codes:[],phase:[],therapeutic_areas:[],modalities:[]},
 trials:[{country_codes:[],phase:[]}],companies:Array.from({length:64},(_,i)=>({slug:'cro-'+i,name:'CRO '+i,entries:[[0,[0]]]}))}
const full = index(snapshot)
test('automatic discovery never treats an empty scope as an unfiltered search',()=>{
  assert.deepEqual(scopeMatches(null,{}),[])
  assert.deepEqual(scopeMatches(full,{serviceIds:[],serviceId:'monitoring'}),[])
  assert.equal(scopeMatches(full,{serviceId:'monitoring'},[]).length,64)
  assert.equal(scopeMatches(full,{serviceIds:['operations','monitoring']},[]).length,64)
})

for (const source of ['web','ChatGPT','Claude']) test(source+' synchronizes on scope saves and retains contacted and explicit vendors', async()=>{
  const workspace=randomUUID(), user={id:randomUUID(),email:'owner@example.org'}
  let project, directory=full, reads=0
  const vendors=[], recipients=new Set(), receipts=new Map()
  const q=async(sql,a)=>{
    if(sql.includes('JOIN outsource.member')) return [{role:'owner'}]
    if(sql.startsWith('SELECT digest,result')) return [receipts.get(a[2])]
    if(sql.startsWith('INSERT INTO outsource.receipt')) receipts.set(a[2],{digest:a[3],result:JSON.parse(a[4])})
    else if(sql.startsWith('INSERT INTO outsource.project')) project={id:a[1],name:a[2],status:a[3],body:JSON.parse(a[7]),revision:0}
    else if(sql.startsWith('UPDATE outsource.project SET name')) { project.body=JSON.parse(a[6]);project.revision++ }
    else if(sql.startsWith('SELECT * FROM outsource.project')) return [project]
    else if(sql.startsWith('SELECT id,body,log,notice FROM outsource.vendor')) return [...vendors]
    else if(sql.startsWith('INSERT INTO outsource.vendor')) vendors.push(...JSON.parse(a[2]))
    else if(sql.startsWith('DELETE FROM outsource.vendor')) {
      assert.match(sql,/NOT EXISTS \(SELECT 1 FROM outsource.recipient/)
      assert.match(sql,/NOT EXISTS \(SELECT 1 FROM outsource.award/)
      const ids=new Set(JSON.parse(a[2]))
      const removed=vendors.filter(v=>ids.has(v.id)&&!recipients.has(v.id))
      for(const row of removed) vendors.splice(vendors.indexOf(row),1)
      return removed
    } else if(sql.startsWith('SELECT id,body,segment,comments')) return vendors
    else if(sql.startsWith('SELECT ')) return []
    else assert.match(sql,/^INSERT INTO outsource.audit/)
    return []
  }
  const store=outsource({transaction:fn=>fn(q)},{directory:async()=>{reads++;return directory}})
  const run=request=>store(user,request,source)
  async function save(scope,requestId=randomUUID()){
    const create=!project
    const input={name:'Trial',...(scope ? {scope}:{}),...(!create ? {project:project.id}:{})}
    if(source==='web')return run({workspace,op:create?'project.create':'project.save',requestId,...(!create?{revision:project.revision}:{}),input:{...input,status:'Scoping'}})
    const action=create?'create_project':'update_project'
    const result=await invoke(source==='Claude'?'edit_outsource_project':create?'create_outsource_project':'update_outsource_project',
      {workspace,request_id:requestId,...input,...(!create?{revision:project.revision}:{}),...(source==='Claude'?{action}:{})},run,{assistant:source})
    assert.ok(!result.isError,result.content[0]?.text)
    if(scope) assert.match(result.structuredContent.result.url,/\/vendors$/)
    return result.structuredContent.result
  }
  assert.equal((await save({serviceIds:['operations','monitoring']})).vendorChanges.added,64)
  assert.equal(vendors.length,64)
  const [sent,logged,notice]=vendors
  recipients.add(sent.id)
  logged.log=[{kind:'Call'}]
  notice.notice={kind:'award'}
  vendors.push({id:randomUUID(),body:{name:'Explicit addition'}})
  assert.equal((await save({summary:'New dates'})).vendorChanges.added,0)
  assert.equal(vendors.length,65)
  const before=reads
  assert.equal((await save()).vendorChanges,undefined)
  assert.equal(reads,before)
  directory=index({...snapshot,updated:null,companies:[]})
  assert.equal((await save({serviceIds:['monitoring']})).vendorChanges.partial,true)
  assert.equal(vendors.length,65)
  assert.equal((await save({serviceIds:[]})).vendorChanges.removed,61)
  assert.deepEqual(vendors.map(v=>v.body.name),[sent.body.name,logged.body.name,notice.body.name,'Explicit addition'])
  directory=full
  assert.equal((await save({serviceIds:['monitoring']})).vendorChanges.added,61)
  assert.equal(vendors.length,65)
})
