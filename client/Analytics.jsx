import React,{useState} from 'react'
import {storageAPI} from './Account'
import {teachScore} from './Clues'
const read=k=>JSON.parse(storageAPI.getItem(k)||'null')
const day=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
export function scoreHistory(exam){
 if(exam?.history)return exam.history
 if(!exam?.finished)return []
 const score=exam.questions.filter((q,i)=>q.answer===exam.answers[i]).length
 return [{score,date:null}]
}
export default function Analytics({list,open}){
 const [choice,choose]=useState('')
 const course=list.find(c=>String(c.id)===choice)||list[0]
 if(!course)return null
 const days=new Set(read('study-days')||[])
 const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);return d})
 const exam=read('mock-'+course.id)
 const history=scoreHistory(exam)
 const rows=course.modules.flatMap(m=>m.lessons).map((l,i)=>{
  const quiz=read('quiz-'+course.id+'-'+i)
  const q=exam?.finished&&exam.questions[i]
  const last=history.at(-1)?.correct?.[i]
  const teach=teachScore(course,i)
  const total=(quiz?4:0)+(q||last!==undefined?1:0)+teach.total
  const correct=(quiz?.score||0)+Number(q?q.answer===exam.answers[i]:!!last)+teach.correct
  return {i,title:l.title,concept:teach.concept||quiz?.missed?.[0]||q?.concept||l.keys[0],pct:total?Math.round(100*correct/total):null}
 })
 const ranked=rows.filter(r=>r.pct!==null).sort((a,b)=>a.pct-b.pct)
 const next=ranked.find(r=>r.pct<100)||rows.find(r=>r.pct===null)||ranked[0]
 return <section className="panel my-6">
 <small>Learning analytics</small>
 <div className="grid md:grid-cols-2 gap-6">
 <div><h3>Study activity · {week.filter(d=>days.has(day(d))).length}/7 days</h3>
 <div className="grid grid-cols-7 gap-1">{week.map(d=><div key={day(d)} className="text-center text-xs">
 <div className={'mb-2 rounded-lg py-3 '+(days.has(day(d))?'bg-violet-700 text-white':'bg-slate-100')} title={d.toDateString()}>{days.has(day(d))?'✓':'–'}</div>{d.toLocaleDateString('en',{weekday:'short'})}</div>)}</div>
 <p className="text-sm">Last seven days across all courses</p>
 <select className="w-full border rounded-xl p-3" aria-label="Analytics course" value={course.id} onChange={e=>choose(e.target.value)}>{list.map(c=><option key={c.id} value={c.id}>Course · {c.topic}</option>)}</select>
 <h3>Mock exam history</h3>
 {history.length?<div className="flex gap-2 overflow-x-auto">{history.slice(-6).map((h,i)=><div className="text-center text-xs flex-1" key={i}>
 <b>{h.score}/9</b><div className="h-16 flex items-end bg-indigo-50 my-2 rounded"><div className="bg-indigo-600 w-full rounded" style={{height:h.score/9*100+'%'}}/></div>{h.date?new Date(h.date).toLocaleDateString('en',{month:'short',day:'numeric'}):'Earlier'}</div>)}</div>:<p>Finish a mock exam to start your score history.</p>}</div>
 <div><h3>Lesson mastery</h3>
 <p className="text-sm">Accuracy on your latest quiz, completed mock exam and teach-back. A misunderstanding counts against you until you fix it. A dash means untested.</p>
 {rows.map(r=><button key={r.i} onClick={()=>open(course,r.i)} className="w-full grid grid-cols-[1fr_26%_3rem] items-center gap-2 text-left text-sm py-1">
 <span className="truncate">{r.i+1}. {r.title}</span><progress max="100" value={r.pct||0}/><b>{r.pct===null?'–':r.pct+'%'}</b></button>)}
 {!!ranked.length&&<p className="text-sm">{ranked.at(-1).pct>=75&&<>Strongest · {ranked.at(-1).title} </>}{ranked[0].pct<100&&<> · Review {ranked[0].concept}</>}</p>}
 <button className="block text-left w-full rounded-xl bg-indigo-950 p-4 text-white mt-4" onClick={()=>open(course,next.i)}>
 <b>Today’s target</b><div>{next.pct===null?'Take the first quiz for ':next.pct===100?'Keep practicing ':'Review and retry '}{next.title} →</div></button></div>
 </div></section>
}
