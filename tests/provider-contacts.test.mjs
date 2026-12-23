import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {brotliCompressSync} from 'node:zlib'

const row=['Test CRO','test.example','info@test.example','https://test.example/about','https://test.example/contact',['DE','GB']]
process.env.OUTSOURCE_PROVIDER_CONTACTS_BR=brotliCompressSync(JSON.stringify([
  row,['Wrong','wrong.example','sales@elsewhere.example','https://wrong.example','',''],
  ['Personal','personal.example','alex@personal.example','https://personal.example','',''],
  ['No source','missing.example','info@missing.example','https://wrong.example','',''],
  ['Ambiguous','a.example','','','',''],['Ambiguous','b.example','','','','']
].map(r=>[...r.slice(0,5),r[5]||[]]))).toString('base64')
const {businessProfile,index,scopeMatches}=await import('../app/server/directory.mjs')
const {readProject,outsource}=await import('../app/server/store.mjs')
const {invoke}=await import('../mcp/tools.mjs')
const workspace=randomUUID(), project=randomUUID(), id=randomUUID()
const dir=index({updated:'2026-12-23',fields:{services:['Clinical monitoring'],country_codes:['FR'],phase:[],therapeutic_areas:[],modalities:[]},
 trials:[{country_codes:[0],phase:[]}],companies:[{slug:'test',name:'Test CRO',entries:[[0,[0]]]}]})
const read=(body={},example=false)=>readProject(async sql=>{
  assert.match(sql,/^SELECT /)
  if(sql.startsWith('SELECT * FROM outsource.project')) return [{id:project,body:{},example}]
  if(sql.includes('FROM outsource.vendor ')) return [{id,body:{name:row[0],contacts:[],...body}}]
  return []
},workspace,project)
test('only documented shared addresses on matching domains and unique names',()=>{
  for(const name of ['Wrong','Personal','No source']) assert.equal(businessProfile(name).business_email,null)
  assert.equal(businessProfile('Ambiguous'),null)
  assert.equal(businessProfile('Test CRO','https://other.example'),undefined)
  const [v]=scopeMatches(dir,{serviceIds:['monitoring']},[])
  assert.equal(v.business_email,row[2])
  assert.deepEqual(v.office_countries,['DE','GB'])
})
test('new scope matches persist a General contact without sending',async()=>{
  let projectRow,added
  const q=async(sql,a)=>{
    if(sql.includes('JOIN outsource.member'))return [{role:'owner'}]
    if(sql.startsWith('INSERT INTO outsource.project'))projectRow={id:a[1],name:a[2],body:JSON.parse(a[7]),revision:0}
    if(sql.startsWith('SELECT * FROM outsource.project'))return [projectRow]
    if(sql.startsWith('INSERT INTO outsource.vendor'))added=JSON.parse(a[2])
    assert.doesNotMatch(sql,/INSERT INTO outsource.(mail|recipient)/)
    return []
  }
  const run=outsource({transaction:fn=>fn(q)},{directory:async()=>dir})
  await run({id:randomUUID(),email:'owner@example.org'},{workspace,op:'project.create',requestId:randomUUID(),input:{name:'Example',status:'Scoping',scope:{serviceIds:['monitoring']}}},'web')
  const body=added.find(v=>v.body.name===row[0]).body
  assert.equal(body.contacts[0].name,'General')
  assert.equal(body.contacts[0].email,row[2])
  assert.equal(body.directory.website,'https://test.example')
})
test('legacy contacts are stable on read, preserve edits and respect deletion and examples',async()=>{
  const [v]=(await read()).vendors
  assert.equal(v.contacts[0].firstName,'General')
  assert.equal(v.contacts[0].id,(await read()).vendors[0].contacts[0].id)
  const contacts=[{id:'one',name:'Existing',email:'chosen@example.org'}]
  assert.deepEqual((await read({contacts})).vendors[0].contacts,contacts)
  assert.deepEqual((await read({directory:{skipContact:true}})).vendors[0].contacts,[])
  assert.deepEqual((await read({},true)).vendors[0].contacts,[])
  assert.equal(v.country,undefined)
})
for(const assistant of ['Claude','ChatGPT'])test(assistant+' returns contacts, source and offices through existing reads',async()=>{
  const claude=assistant==='Claude'
  const r=await invoke(claude?'read_outsource':'read_outsource_project',{workspace,project,...(claude?{what:'project'}:{})},async()=>read(),{assistant})
  assert.ok(!r.isError,r.content[0]?.text)
  const [v]=r.structuredContent.result.vendors
  assert.equal(v.contacts[0].email,row[2])
  assert.equal(v.business_email_source,row[3])
  assert.equal(v.contact_url,row[4])
  assert.deepEqual(v.office_countries,row[5])
})
