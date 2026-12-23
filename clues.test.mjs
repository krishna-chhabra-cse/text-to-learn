import test from 'node:test'
import assert from 'node:assert/strict'
import {record,grade,forget,score,fixed,after} from './client/clue-store.js'
const empty={clear:[],items:[]}
const clue={concept:'Sorted input',mistake:'You said order does not matter.',question:'Why does order matter?'}
const now=new Date(2026,11,24,21,0).getTime()
test('a misunderstanding returns after two days and is fixed after two passes',()=>{
 let s=record(empty,0,{clue,clear:false},now)
 assert.equal(s.items[0].due,new Date(2026,11,26).getTime())
 assert.deepEqual(score(s,0),{total:1,correct:0,concept:'Sorted input'})
 const id=s.items[0].id
 s=grade(s,id,true,now)
 assert.equal(s.items[0].due,after(7,now))
 assert.equal(score(s,0).correct,0)
 s=grade(s,id,true,now)
 assert.ok(fixed(s.items[0]))
 assert.equal(s.items[0].due,null)
 assert.deepEqual(score(s,0),{total:1,correct:1,concept:undefined})
})
test('a failed check starts over tomorrow',()=>{
 let s=record(empty,0,{clue},now)
 s=grade(grade(s,s.items[0].id,true,now),s.items[0].id,false,now)
 assert.equal(s.items[0].stage,0)
 assert.equal(s.items[0].due,after(1,now))
})
test('repeats replace the old clue, clear answers count, and unknown replies change nothing',()=>{
 let s=record(empty,0,{clue},now)
 s=record(s,0,{clue:{...clue,concept:' sorted INPUT '}},now+5)
 assert.equal(s.items.length,1)
 s=record(s,0,{clue:null,clear:true},now)
 s=record(s,0,{clue:null,clear:true},now)
 assert.deepEqual(s.clear,[0])
 assert.deepEqual(score(s,0),{total:2,correct:1,concept:' sorted INPUT '})
 assert.equal(record(s,0,{clue:null,clear:false},now),s)
 assert.deepEqual(score(s,1),{total:0,correct:0,concept:undefined})
 assert.equal(forget(s,s.items[0].id).items.length,0)
})
test('storage stays bounded and drops fixed clues first',()=>{
 let s=empty
 for(let i=0;i<30;i++)s=record(s,i%9,{clue:{...clue,concept:'C'+i}},now+i)
 const id=s.items[7].id
 s=grade(grade(s,id,true,now),id,true,now)
 s=record(s,0,{clue:{...clue,concept:'New'}},now+99)
 assert.equal(s.items.length,30)
 assert.ok(!s.items.some(x=>x.id===id))
 assert.equal(s.items.at(-1).concept,'New')
})
