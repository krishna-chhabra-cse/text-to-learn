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
 assert.equal(b.load()['mock-'+id],undefined)
 a.save('quiz-'+id+'-0','{}')
 a.save('study-days','[]')
 assert.ok(a.remove(id))
 assert.deepEqual(a.load(),{'study-days':'[]'})
 assert.equal(a.get(id),null)
 db.close()
})
