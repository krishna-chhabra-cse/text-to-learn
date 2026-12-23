import test from 'node:test'
import assert from 'node:assert/strict'
process.env.VERCEL='1'
const {tutorFeedback,recheck}=await import('./server.mjs')
const course={topic:'Search',modules:[{lessons:[{title:'Binary search',text:'The list must be sorted.'}]}]}
const base={strength:'a',correction:'b',gap:'c',challenge:'d'}
const clue={verdict:'misunderstanding',concept:'Sorted input',mistake:'You left out sorting.',question:'What must be true of the list?'}
const run=(reply,input={answer:'x'})=>tutorFeedback(course,0,input,async(k,m,prompt)=>{run.prompt=prompt;return reply})
test('feedback carries a usable clue and passes known labels',async()=>{
 const r=await run({...base,clue},{answer:'x',known:['Sorted input',5,'  ']})
 assert.deepEqual(r,{...base,clue:{concept:clue.concept,mistake:clue.mistake,question:clue.question},clear:false})
 assert.match(run.prompt,/"known":\["Sorted input"\]/)
})
test('a missing or incomplete clue never loses the feedback',async()=>{
 assert.deepEqual(await run({...base,clue:{verdict:'understood',concept:'',mistake:'',question:''}}),{...base,clue:null,clear:true})
 for(const bad of [undefined,{...clue,question:' '},{...clue,concept:7},{...clue,verdict:'unclear'}]){
  assert.deepEqual(await run({...base,clue:bad}),{...base,clue:null,clear:false})
 }
 await assert.rejects(run({...base,gap:'',clue}))
})
test('recheck needs a clear verdict and an explanation',async()=>{
 const check={mistake:'m',question:'q'}
 assert.deepEqual(await recheck(course,0,{answer:'sorted',check},async()=>({fixed:true,feedback:' Yes '})),{fixed:true,feedback:'Yes'})
 for(const bad of [{fixed:'true',feedback:'x'},{fixed:true,feedback:''}])await assert.rejects(recheck(course,0,{answer:'a',check},async()=>bad))
})
