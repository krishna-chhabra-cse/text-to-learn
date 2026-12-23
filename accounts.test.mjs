import test from 'node:test'
import assert from 'node:assert/strict'
import {repository} from './accounts.mjs'
test('account-scoped courses and progress',async()=>{
 const tables={courses:[],progress:[]}
 const database={collection(name){
  const rows=tables[name]
  const matches=query=>row=>Object.entries(query).every(([k,v])=>row[k]===v)
  return {
   insertOne:row=>rows.push(row),
   findOne:q=>rows.find(matches(q)),
   find:q=>({sort:()=>({toArray:()=>rows.filter(matches(q))})}),
   updateOne(q,op){
    const row=rows.find(matches(q))||{...q,values:{}}
    for(const [path,value] of Object.entries(op.$set))row.values[path.split('.')[1]]=value
    if(!rows.includes(row))rows.push(row)
   }
  }
 }}
 const a=repository(database,'A'),b=repository(database,'B')
 const id=await a.add({topic:'Example'})
 assert.equal((await a.get(id)).topic,'Example')
 assert.equal(await b.get(id),undefined)
 assert.deepEqual(await b.list(),[])
 await a.save('study-days','["today"]')
 assert.deepEqual(await b.load(),{})
 assert.equal((await a.load())['study-days'],'["today"]')
 await assert.rejects(a.save('bad.key','[]'))
})
import {DatabaseSync} from 'node:sqlite'
import {localRepository} from './accounts.mjs'
test('signed-in SQLite accounts stay separate',()=>{
 const db=new DatabaseSync(':memory:')
 const a=localRepository(db,'a'),b=localRepository(db,'b')
 const id=a.add({topic:'A'})
 assert.equal(a.get(id).topic,'A')
 assert.equal(b.get(id),null)
 assert.deepEqual(b.list(),[])
 a.save('study-days','[]')
 assert.deepEqual(b.load(),{})
 assert.equal(a.load()['study-days'],'[]')
 db.close()
})
test('course edits are owner scoped and remove only associated progress',()=>{
 const db=new DatabaseSync(':memory:')
 const a=localRepository(db,'A'),b=localRepository(db,'B')
 const id=a.add({topic:'Old',sourcePages:[{page:1,text:'private'}]})
 assert.equal(b.rename(id,'Wrong'),false)
 assert.equal(b.remove(id),false)
 assert.equal(a.rename(id,'New'),true)
 assert.equal(a.get(id).topic,'New')
 assert.equal(a.get(id).sourcePages.length,1)
 a.save('done-'+id,'[1]')
 a.save('mock-'+id,'{}')
 a.save('gaps-'+id,'{"clear":[],"items":[]}')
 assert.equal(b.load()['mock-'+id],undefined)
 a.save('quiz-'+id+'-0','{}')
 a.save('study-days','[]')
 assert.ok(a.remove(id))
 assert.deepEqual(a.load(),{'study-days':'[]'})
 assert.equal(a.get(id),null)
 db.close()
})

test('only completed owned courses issue public records and revocation invalidates the ID',async()=>{
 const {issue,lookup}=await import('./accounts.mjs')
 const db=new DatabaseSync(':memory:')
 const a=localRepository(db,'a'),b=localRepository(db,'b')
 const id=a.add({topic:'JavaScript',sourcePages:['private'],modules:[{lessons:[{}]}]})
 a.save('done-'+id,'[0,1,2,3,4,5,6,7,7]')
 assert.equal(await issue(a,id,'Learner'),null)
 for(const store of [a,b])store.save('done-'+id,'[0,1,2,3,4,5,6,7,8]')
 assert.equal(await issue(b,id,'Stranger'),null)
 assert.equal(await issue(a,id,' '),null)
 assert.equal(b.updateCourse(id,'modules.0.lessons.0.rich',{}),false)
 assert.ok(a.updateCourse(id,'modules.0.lessons.0.rich',{example:'Test'}))
 const cert=await issue(a,id,'Learner')
 assert.deepEqual(Object.keys(cert).sort(),['date','id','name','topic'])
 assert.deepEqual(await lookup(db,null,cert.id),cert)
 assert.deepEqual(await issue(a,id,'Other'),cert)
 assert.equal(b.updateCourse(id,'certificate',null),false)
 a.updateCourse(id,'certificate',null)
 assert.ok(!await lookup(db,null,cert.id))
 const renewed=await issue(a,id,'Learner')
 assert.notEqual(renewed.id,cert.id)
 a.remove(id)
 assert.ok(!await lookup(db,null,renewed.id))
 db.close()
})

test('audio failures release reservations and successful clips stay capped',async()=>{
 const {meteredAudio}=await import('./accounts.mjs')
 const counts=new Map()
 const usage={
  findOneAndUpdate({_id}){const count=(counts.get(_id)||0)+1;counts.set(_id,count);return {count}},
  updateMany({_id}){for(const k of _id.$in)counts.set(k,counts.get(k)-1)}
 }
 const run=fn=>meteredAudio(usage,'a',fn)
 await assert.rejects(run(async()=>{throw Error('timeout')}))
 await run(async()=>({script:'No audio'}))
 const generate=async()=>({audio:Buffer.from('mp3')})
 assert.ok((await run(generate)).audio)
 assert.ok((await run(generate)).audio)
 assert.equal((await run(generate)).limited,true)
 assert.equal([...counts].find(([id])=>id.endsWith(':clip:a'))[1],2)
})
test('owner replays a saved clip without another generation',async()=>{
 const data={_id:1,owner:'a',clips:{}}
 const db={collection:()=>({
  findOne:({owner})=>owner===data.owner?data:null,
  updateOne:(q,op)=>{data.clips[0]=op.$set['clips.0']}
 })}
 const repo=repository(db,'a')
 const first=await repo.narration(1,0,'voice',async()=>({script:'test',audio:Buffer.from('clip')}))
 assert.deepEqual(await repo.narration(1,0,'voice',()=>assert.fail()),first)
})

test('translated clips are scoped to learner, lesson and language',async()=>{
 const clips=new Map()
 const db={collection:()=>({
  findOne:({_id})=>clips.get(JSON.stringify(_id)),
  updateOne:({_id},op)=>clips.set(JSON.stringify(_id),op.$set)
 })}
 for(const language of ['hi','hinglish']){
  const repo=repository(db,'a')
  const generate=async()=>({script:language,audio:Buffer.from(language)})
  await repo.narration(1,0,'mike',generate,language)
  assert.deepEqual(await repo.narration(1,0,'mike',()=>assert.fail(),language),await generate())
 }
 assert.equal(clips.size,2)
 assert.equal((await repository(db,'b').narration(1,0,'mike',async()=>({error:'no clip'}),'hi')).error,'no clip')
})

test('a quiz is generated once and stays with its owner',async()=>{
 const data={_id:1,owner:'a'}
 const db={collection:()=>({
  findOne:({owner})=>owner===data.owner?data:null,
  updateOne:({owner},op)=>{if(owner===data.owner)data.quizzes={0:op.$set['quizzes.0']}}
 })}
 assert.equal(await repository(db,'a').quiz(1,0,async()=>'first'),'first')
 assert.equal(await repository(db,'a').quiz(1,0,()=>assert.fail()),'first')
 assert.equal(await repository(db,'b').quiz(1,0,async()=>'other'),'other')
 assert.equal(data.quizzes[0],'first')
})

test('daily limits come from the environment, and 0 switches audio off',async()=>{
 const {cap,meteredAudio}=await import('./accounts.mjs')
 assert.equal(cap('UNSET_LIMIT',800),800)
 process.env.AUDIO_CLIPS_TOTAL='0'
 const usage={findOneAndUpdate:()=>({count:1}),updateMany(){}}
 assert.equal((await meteredAudio(usage,'a',()=>assert.fail())).limited,true)
 delete process.env.AUDIO_CLIPS_TOTAL
})
