import test from 'node:test'
import assert from 'node:assert/strict'
process.env.VERCEL='1'
const {mockExam}=await import('./server.mjs')
const course={modules:[{lessons:Array.from({length:9},(_,i)=>({title:String(i),text:'Evidence '+i}))}]}
const items=()=>course.modules[0].lessons.map((l,i)=>({lesson:i+1,question:l.title,concept:'Topic',options:['a','b','c'],answer:1,practice:'Task',explanation:'Reason'}))
const bundle=qs=>Object.fromEntries(qs.map(q=>['lesson'+q.lesson,q]))
test('exam covers every lesson and orders shuffled results',async()=>{
 const exam=await mockExam(course,async(k,m,prompt)=>{
  assert.match(prompt,/Evidence 8/)
  return bundle(items().reverse())
 })
 assert.deepEqual(exam.questions,items())
})
test('incomplete, ambiguous or malformed questions cannot start the timer',async()=>{
 for(const patch of [{lesson:2},{question:'1'},{options:['X','x ','z']},{practice:''},{answer:3},{explanation:null}]){
  const questions=items()
  Object.assign(questions[0],patch)
  await assert.rejects(mockExam(course,async()=>bundle(questions)))
 }
 await assert.rejects(mockExam(course,async()=>bundle(items().slice(1))))
})
