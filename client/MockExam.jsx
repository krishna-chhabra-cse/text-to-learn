import React,{useEffect,useState} from 'react'
import {Timer,GraduationCap} from 'lucide-react'
import {scoreHistory} from './Analytics'
import {activity} from './Game'
import {storageAPI} from './Account.jsx'

function report(attempt,course){
 const rows=attempt.questions.map((q,i)=>({...q,pick:attempt.answers[i],correct:attempt.answers[i]===q.answer}))
 const modules=course.modules.map((m,i)=>{
  const group=rows.slice(i*3,i*3+3)
  return {title:m.title,score:group.filter(q=>q.correct).length,missed:group.filter(q=>!q.correct)}
 }).sort((a,b)=>a.score-b.score)
 return {rows,modules,score:rows.filter(q=>q.correct).length}
}

function Results({attempt,course,revise}){
 const {score,modules,rows}=report(attempt,course)
 const missed=modules.flatMap(m=>m.missed)
 return <div>
 <div className="rounded-2xl bg-indigo-950 text-white p-5 my-4">
 <div>{attempt.expired?'Time up · Auto-submitted':'Exam complete'}</div>
 <h2>{score}/9 · {Math.round(score*100/9)}%</h2>
 <div>{rows.filter(q=>q.pick===null).length} unanswered · {attempt.minutes} min test</div>
 </div>
 <h3>Module breakdown</h3>
 {modules.map((m,i)=><div key={i} className="my-3">
 <div className="flex justify-between gap-4"><b>{m.title}</b><span>{m.score}/3</span></div>
 <progress aria-label={m.title} value={m.score} max={3}/></div>)}
 <h3>Revision plan</h3>
 {missed.length?<><p>Start with the lowest-scoring modules. Complete each task from memory, then check the lesson.</p>
 {missed.map(q=><div className="border-l-4 border-amber-400 pl-4 my-5" key={q.lesson}>
 <b>{q.concept}</b> · {q.pick===null?'Skipped':'Incorrect'}
 <p>{q.practice}</p>
 <button className="font-bold text-violet-700 text-left" onClick={()=>revise(q.lesson-1)}>Review lesson {q.lesson} · {course.modules.flatMap(m=>m.lessons)[q.lesson-1].title} →</button>
 </div>)}</>:<p>Full marks! Try a fresh exam tomorrow without notes to check retention.</p>}
 <details className="rounded-xl bg-slate-50 p-4 mb-5">
 <summary className="font-bold cursor-pointer">Review all answers</summary>
 {rows.map((q,i)=><div key={i} className="border-b py-4">
 <b>{i+1}. {q.question}</b>
 <p className={q.correct?'text-emerald-800':'text-rose-800'}>Your answer · {q.options[q.pick]??'Skipped'}</p>
 {!q.correct&&<b>Correct answer · {q.options[q.answer]}</b>}
 <p>{q.explanation}</p></div>)}
 </details></div>
}

export default function MockExam({course,post,revise}){
 const key='mock-'+course.id
 const [attempt,set]=useState(()=>JSON.parse(storageAPI.getItem(key)))
 const [minutes,duration]=useState(10),[busy,wait]=useState(false),[error,warn]=useState('')
 const [now,tick]=useState(Date.now),[confirm,ask]=useState(false)
 const active=attempt&&!attempt.finished
 const deadline=active?attempt.deadline:0
 function save(next){
  next.history=scoreHistory(attempt)
  if(next.finished){
   const {score,rows}=report(next,course)
   next.history=[...next.history,{score,correct:rows.map(r=>r.correct),date:Math.min(Date.now(),next.deadline)}].slice(-30)
   activity()
  }
  storageAPI.setItem(key,JSON.stringify(next))
  set(next)
 }
 useEffect(()=>{
  if(!deadline)return
  const id=setInterval(()=>tick(Date.now()),250)
  return ()=>clearInterval(id)
 },[deadline])
 useEffect(()=>{
  if(active&&now>=deadline)save({...attempt,finished:true,expired:true})
 },[now,attempt,deadline])
 async function start(){
  wait(true);warn('')
  try{
   const {questions}=await post('/study/'+course.id,{action:'mock'})
   const startTime=Date.now()
   tick(startTime);ask(false)
   save({minutes,questions,deadline:startTime+minutes*60000,answers:Array(9).fill(null),index:0})
  }catch(e){warn(e.message)}finally{wait(false)}
 }
 function update(patch){
  if(Date.now()>=deadline)return tick(Date.now())
  ask(false);save({...attempt,...patch})
 }
 const left=Math.max(0,Math.ceil((deadline-now)/1000))
 const index=attempt?.index,q=attempt?.questions[index]
 const count=attempt?.answers.filter(a=>a!==null).length
 return <section aria-label="AI mock exam" className="panel my-5 print:hidden">
 <div className="flex gap-2 flex-wrap items-center justify-between">
 <h3 className="flex gap-2 items-center"><GraduationCap color="#6544db"/>AI mock exam</h3>
 {active&&<strong role="timer" className={'flex items-center gap-2 rounded-xl p-3 tabular-nums '+(left<=60?'bg-rose-100 text-rose-800':'bg-indigo-50 text-indigo-900')}>
 <Timer size={18}/>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</strong>}</div>
 {active?<div>
 <small>Question {index+1} of 9 · {count} answered</small>
 <div className="flex flex-wrap gap-1 my-4">{attempt.answers.map((a,i)=>
 <button key={i} aria-label={'Question '+(i+1)+(a===null?' unanswered':' answered')} aria-current={index===i?'step':undefined}
 className={'size-9 rounded-lg font-bold '+(index===i?'bg-indigo-950 text-white':a===null?'bg-slate-100':'bg-violet-200')} onClick={()=>update({index:i})}>{i+1}</button>)}</div>
 <fieldset><legend className="font-semibold text-lg mb-3">{q.question}</legend>
 {q.options.map((o,i)=><label key={i} className={'flex items-center gap-3 border p-4 mb-2 cursor-pointer rounded-xl '+(attempt.answers[index]===i?'bg-violet-50 border-violet-500':'border-slate-200')}>
 <input type="radio" name="exam-answer" checked={attempt.answers[index]===i} onChange={()=>update({answers:attempt.answers.map((a,j)=>j===index?i:a)})}/>{o}</label>)}</fieldset>
 <div className="flex gap-4 flex-wrap items-center my-4">
 <button disabled={!index} onClick={()=>update({index:index-1})}>Previous</button>
 {index<8&&<button className="primary" onClick={()=>update({index:index+1})}>Next question</button>}
 <button className="text-violet-700 font-bold" onClick={()=>ask(true)}>Submit exam</button></div>
 {confirm&&<div className="bg-amber-50 rounded-xl p-4"><b>{9-count} unanswered. Submit now?</b>
 <div className="flex gap-4 mt-3 flex-wrap"><button className="primary" onClick={()=>update({finished:true})}>Confirm submission</button><button onClick={()=>ask(false)}>Keep working</button></div></div>}
 <p className="text-sm">The timer continues if you leave. Unanswered questions count as incorrect.</p>
 </div>:<>
 {attempt&&<Results attempt={attempt} course={course} revise={revise}/>}
 <p>Nine questions, one per lesson. The timer starts when your questions are ready and submits automatically at zero.{attempt?' A new test replaces the answer review. Your score stays in analytics.':''}</p>
 <div className="flex gap-3 flex-wrap items-center">
 <select className="rounded-xl border p-3" aria-label="Exam duration" disabled={busy} value={minutes} onChange={e=>duration(Number(e.target.value))}>
 {[5,10,15].map(n=><option key={n} value={n}>{n} minutes</option>)}</select>
 <button disabled={busy} className="primary" onClick={start}>{busy?'Preparing questions…':attempt?'Start new exam':'Start mock exam'}</button>
 </div>{error&&<p role="alert">{error}</p>}</>}
 </section>
}
