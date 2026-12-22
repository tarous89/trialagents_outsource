import test from 'node:test'
import assert from 'node:assert/strict'
import {index,findVendors} from '../app/server/directory.mjs'
const dir=index({fields:{services:['Clinical monitoring'],country_codes:['DE','ES'],phase:['2','3'],therapeutic_areas:[],modalities:[]},
 trials:[{country_codes:[0],phase:[0]},{country_codes:[1],phase:[1]}],companies:[{slug:'example',name:'Example',entries:[[0,[0]],[1,[0]]]}]})
const rows=[
 ['Example','example.org',['example'],{monitoring:[2,'https://example.org']},{},null,null],
 ['Alpha','a.example',[],{monitoring:[2,'https://a.example'],drug_product:[1,'https://a.example']},{},null,null],
 ['Beta','b.example',[],{drug_product:[2,'https://b.example']},{monitoring:[1,'trial-a']},null,null]]
const find=(term,extra={})=>findVendors(dir,{services:[term],...extra},rows)
test('recorded roles outrank listings, same provider appears once',()=>{
 const r=find('monitoring')
 assert.deepEqual(r.results.map(v=>[v.name,v.matching_trials]),[['Example',2],['Beta',1],['Alpha',null]])
 assert.equal(r.results[0].website,'https://example.org')
 assert.equal(find('operations').results.length,3)
})
test('unrelated trial history cannot improve manufacturing rank',()=>{
 const r=find('drug_product')
 assert.deepEqual(r.results.map(v=>v.name),['Beta','Alpha'])
 assert.ok(r.results.every(v=>v.matching_trials===null))
 assert.equal(r.service_options[0].id,'drug_product')
 assert.equal(find('manufacturing').total,2)
 assert.equal(find('zzz').total,0)
})
test('country and phase must be on the same clinical record',()=>{
 assert.equal(find('monitoring',{countries:['DE'],phases:['3']}).total,0)
 assert.equal(find('monitoring',{countries:['DE'],phases:['2']}).total,1)
})
