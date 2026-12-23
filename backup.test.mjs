import test from 'node:test'
import assert from 'node:assert/strict'
process.env.VERCEL='1'
const {ask,recommendVideos}=await import('./server.mjs')
const good=()=>Response.json({candidates:[{content:{parts:[{text:'{"ok":true}'}]}}]})
async function withFetch(fake,run){
 const real=globalThis.fetch
 globalThis.fetch=fake
 try{return await run()}finally{globalThis.fetch=real}
}
test('a busy, failing or slow first model hands over once to the backup',async()=>{
 for(const first of [()=>new Response('',{status:429}),()=>new Response('',{status:503}),()=>{throw new DOMException('slow','TimeoutError')}]){
  const models=[]
  const result=await withFetch(async url=>{models.push(url.split('/models/')[1].split(':')[0]);return models.length===1?first():good()},()=>ask('k','main','p',{},35000))
  assert.deepEqual(result,{ok:true})
  assert.deepEqual(models,['main','gemini-flash-latest'])
 }
})
test('a busy backup reports the limit, and a bad key is not retried',async()=>{
 for(const [status,calls] of [[429,2],[403,1]]){
  let count=0
  await assert.rejects(withFetch(async()=>{count++;return new Response('',{status})},()=>ask('k','main','p',{})),e=>e.apiStatus===status)
  assert.equal(count,calls)
 }
})
test('video search names the subject without file clutter',async()=>{
 const queries=[]
 const fake=async url=>{queries.push(new URL(url).searchParams.get('q'));return Response.json({items:[]})}
 await withFetch(fake,()=>recommendVideos({title:'The Sorted Constraint',keys:['sorted']},'Binary search','k'))
 await withFetch(fake,()=>recommendVideos({title:'Slack Variables',keys:['slack']},'20.1 Support Vector Machines (1) (1)','k'))
 assert.deepEqual(queries,['Binary search The Sorted Constraint explained','Support Vector Machines Slack Variables explained'])
})
