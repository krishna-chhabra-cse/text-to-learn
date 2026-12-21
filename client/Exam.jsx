import {storageAPI} from './Account.jsx'
import React,{useState} from 'react'
import {CalendarDays} from 'lucide-react'

const storage='learnova-exam-v1'
function dateKey(d=new Date()){
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const label=date=>new Date(date+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})
const normalize=s=>s.toLowerCase().trim().replace(/\s+/g,' ')
function schedule(input,review){
 const start=dateKey()
 const days=(Date.parse(input.exam)-Date.parse(start))/86400000
 if(!Number.isInteger(days)||days<1||days>366)throw Error('Choose an exam date within the next 366 days.')
 const topics=new Map()
 for(const line of input.syllabus.split(/[,;\n]/)){
 const title=line.trim()
 if(!title||topics.has(normalize(title)))continue
 const match=review.find(r=>[r.course.topic,r.lesson.title,...r.missed].some(t=>normalize(t)===normalize(title)))
 topics.set(normalize(title),{title,score:match?.score??5,focus:match?.missed.join(', ')})
 }
 if(!topics.size)throw Error('Enter at least one topic.')
 const ordered=[...topics.values()].sort((a,b)=>a.score-b.score)
 const slots=Math.floor(Number(input.hours)*4)
 const total=Math.min(slots*days,ordered.length*3)
 const byDay={}
 for(let i=0;i<total;i++){
 const day=total===1?0:Math.floor(i*(days-1)/(total-1))
 const date=new Date(Date.parse(start)+day*86400000).toISOString().slice(0,10)
 const task={...ordered[i%ordered.length],id:i,action:['Study','Practice','Recall'][Math.floor(i/ordered.length)]}
 ;(byDay[date]??=[]).push(task)
 }
 return {...input,byDay,total,missing:ordered.slice(total).map(t=>t.title),shortfall:ordered.length*3-total,done:[]}
}
export default function Exam({review,list}){
 const [plan,setPlan]=useState(()=>JSON.parse(storageAPI.getItem(storage)))
 const [editing,edit]=useState(false)
 const [input,set]=useState(plan||{syllabus:'',exam:'',hours:'1'})
 const [error,warn]=useState('')
 function save(value){
 storageAPI.setItem(storage,JSON.stringify(value));setPlan(value)
 }
 function build(e){
 e.preventDefault()
 try{save(schedule(input,review));edit(false);warn('')}catch(err){warn(err.message)}
 }
 function add(titles){
 set({...input,syllabus:[input.syllabus,...titles].filter(Boolean).join('\n')})
 }
 const field='block w-full mt-2 rounded-xl bg-white border border-violet-200 p-3'
 return <section className="panel mb-6">
 <div className="flex items-center justify-between flex-wrap gap-4">
 <div><small className="flex gap-2 items-center"><CalendarDays size={17}/> Exam Rescue Mode</small>
 <h3>{plan?label(plan.exam)+' · '+plan.done.length+'/'+plan.total+' sessions':'Make a study plan'}</h3></div>
 <button className="primary" onClick={()=>{set(plan||input);warn('');edit(!editing)}}>{editing?'Cancel':plan?'Edit plan':'Plan my exam'}</button></div>
 {editing?<form onSubmit={build}>
 <label>Syllabus · one topic per line<textarea className={field} required maxLength={5000} rows={4} value={input.syllabus} onChange={e=>set({...input,syllabus:e.target.value})}/></label>
 <div className="flex flex-wrap items-center gap-3 my-3 text-violet-700">
 {review.length>0&&<button type="button" onClick={()=>add(review.flatMap(r=>r.missed))}>+ Add missed concepts</button>}
 {list.length>0&&<select aria-label="Add course lessons" className="max-w-full" value="" onChange={e=>add(list[e.target.value].modules.flatMap(m=>m.lessons.map(l=>l.title)))}>
 <option disabled value="">+ Add course lessons</option>{list.map((c,i)=><option key={c.id} value={i}>{c.topic}</option>)}</select>}</div>
 <div className="grid sm:grid-cols-2 gap-4">
 <label>Exam date<input type="date" className={field} required value={input.exam} onChange={e=>set({...input,exam:e.target.value})}/></label>
 <label>Hours per day<input type="number" min="0.25" max="24" step="0.25" className={field} required value={input.hours} onChange={e=>set({...input,hours:e.target.value})}/></label></div>
 <p>Starts today and ends before exam day. Each topic gets up to three 15-minute sessions. Exact matches to missed concepts, lessons or courses come first.</p>
 {error&&<p role="alert">{error}</p>}
 <button className="primary">{plan?'Replace plan and reset checkmarks':'Create timetable'}</button></form>:plan&&<>
 <progress value={plan.done.length} max={plan.total}/>
 <p>{plan.total*15} minutes scheduled · {plan.hours} h/day available · 15 minutes per session</p>
 {plan.shortfall>0&&<p className="rounded-xl bg-amber-100 p-3 text-amber-950" role="alert">Short by {plan.shortfall*15} minutes for all three rounds. {plan.missing.length?'Unscheduled topics: '+plan.missing.join(', '):'Some practice or recall sessions won’t fit.'}</p>}
 <p className="text-sm">Study the idea, practice with an example, then recall it without notes. Highlighted topics come from missed quiz questions.</p>
 <div className="max-h-96 overflow-auto">
 {Object.entries(plan.byDay).map(([date,tasks])=><div key={date} className="border-t border-slate-200 py-3">
 <b>{date===dateKey()?'Today · ':''}{label(date)} · {tasks.length*15} min</b>
 {tasks.map(t=><label className="flex gap-3 items-start py-2 cursor-pointer" key={t.id}>
 <input type="checkbox" className="mt-1 size-5 shrink-0 accent-violet-700" checked={plan.done.includes(t.id)} onChange={e=>save({...plan,done:e.target.checked?[...plan.done,t.id]:plan.done.filter(id=>id!==t.id)})}/>
 <span className={plan.done.includes(t.id)?'line-through text-slate-500':t.focus?'text-violet-700 font-semibold':''}>{t.action} · {t.title}{t.focus&&' — Focus on '+t.focus}</span></label>)}</div>)}</div>
 </>}
 </section>
}
