import {storageAPI} from './Account.jsx'
import React,{useState} from 'react'
import {Flame,Medal,LockKeyhole,Swords,Star,Trophy,Check} from 'lucide-react'

const read=key=>JSON.parse(storageAPI.getItem(key)||'[]')
const cleared=(c,k)=>read('wins-'+c.id).includes(k)
const day=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
export function activity(){
 const dates=new Set(read('study-days'))
 dates.add(day(new Date()))
 storageAPI.setItem('study-days',JSON.stringify([...dates]))
 window.dispatchEvent(new Event('learnova-progress'))
}
function streak(){
 const dates=new Set(read('study-days')),d=new Date()
 if(!dates.has(day(d)))d.setDate(d.getDate()-1)
 let total=0
 while(dates.has(day(d))){total++;d.setDate(d.getDate()-1)}
 return total
}
export function wins(list){
 return list.reduce((s,c)=>s+read('wins-'+c.id).length,0)
}
export function level(c){
 const scores=c.modules.flatMap(m=>m.lessons).map((_,i)=>read('quiz-'+c.id+'-'+i).score||0)
 const good=scores.filter(x=>x>=3).length
 return good===scores.length&&read('wins-'+c.id).length===c.modules.length?'Master':good>=6?'Expert':good?'Explorer':'Beginner'
}
function Nova({happy}){
 return <svg className="nova shrink-0" width="76" height="80" viewBox="0 0 80 80" aria-hidden="true">
 <ellipse cx="40" cy="73" rx="22" ry="4" fill="#b4a3f4"/>
 <g className="float"><path d="M40 22V10" stroke="#392877" strokeWidth="3"/><circle cx="40" cy="9" r="6" fill="#ffac35"/>
 <rect x="7" y="20" width="66" height="47" rx="22" fill="white" stroke="#6643db" strokeWidth="3"/>
 <rect x="14" y="27" width="52" height="31" rx="15" fill="#282051"/>
 <path d={happy?'M22 43q5-10 10 0M48 43q5-10 10 0':'M27 37v6M53 37v6'} stroke="#8ffbe3" strokeWidth="4" strokeLinecap="round" fill="none"/>
 <path d="M35 47q5 6 10 0" stroke="white" strokeWidth="2" fill="none"/></g></svg>
}
export function Profile({list,count,review,open,post}){
 const [tip,show]=useState(''),[loading,wait]=useState(false)
 const days=streak(),victories=wins(list),weak=review[0]
 const perfect=list.some(c=>c.modules.flatMap(m=>m.lessons).some((_,i)=>read('quiz-'+c.id+'-'+i).score===4))
 const badges=[[Star,'First lesson',count>0],[Medal,'Perfect quiz',perfect],[Flame,'3-day streak',days>=3],[Swords,'Boss winner',victories>0],[Trophy,'Course master',list.some(c=>level(c)==='Master')]]
 const ready=list.find(c=>c.modules.some((m,k)=>!cleared(c,k)&&m.lessons.every((_,j)=>read('done-'+c.id).includes(3*k+j))))
 const next=list.find(c=>read('done-'+c.id).length<9)
 async function coach(){
 wait(true)
 try{show((await post('/coach',{topic:(weak?.course||ready||next||list[0]).topic,missed:weak?.missed||[]})).tip)}catch(e){show(e.message)}finally{wait(false)}
 }
 return <section className="panel my-6">
 <div className="flex gap-4 items-center flex-wrap"><Nova happy={!!days}/><div className="flex-1 min-w-36">
 <small>Nova · Study companion</small>
 <b>{weak?'Let’s revisit '+weak.missed.join(', '):ready?'You unlocked a module challenge!':next?'Ready for your next lesson?':count?'All lessons complete! Try a perfect quiz.':'Pick a topic to earn your first star.'}</b>
 {(weak||ready||next)&&<button className="block text-violet-700 mt-2" onClick={()=>weak?open(weak.course,weak.i):open(ready||next)}>{weak?'Review lesson':ready?'View skill tree':'Continue learning'} →</button>}</div>
 <div className="flex gap-2 items-center font-bold"><Flame color="#ec6925"/>{days} day{days===1?'':'s'} in a row</div></div>
 {!!list.length&&<div className="mt-4"><button className="text-violet-700 font-semibold" disabled={loading} onClick={coach}>{loading?'Thinking…':'Ask Nova for a drill'}</button><div className="text-xs">Shares the course topic and missed concepts with Gemini.</div><p aria-live="polite">{tip}</p></div>}
 <div className="flex gap-2 flex-wrap mt-5">{badges.map(([Icon,title,earned])=><span key={title} className={'inline-flex gap-2 items-center rounded-full text-sm px-3 py-2 '+(earned?'bg-amber-100 text-amber-950':'bg-slate-100 text-slate-600')}><Icon size={17}/>{title}{earned?<Check size={14}/>:<LockKeyhole size={13}/>}</span>)}</div>
 </section>
}
export function Tree({c,n,open,post}){
 const [round,set]=useState(null),[busy,wait]=useState(false),[error,warn]=useState('')
 const complete=read('done-'+c.id)
 async function battle(k){
 wait(true);warn('')
 try{
 const sets=await Promise.all([0,1,2].map(j=>post('/quiz/'+c.id+'/'+(3*k+j))))
 const questions=sets.map(s=>s.questions[Math.floor(Math.random()*s.questions.length)])
 set({k,questions,i:0,score:0})
 }catch{warn('Could not load the module quizzes. Retry when Gemini is available.')}
 finally{wait(false)}
 }
 function answer(a){
 const {questions,i,k}=round
 const score=round.score+Number(questions[i].answer===a)
 set({...round,score,picked:a})
 if(i===2){
 if(score===3&&!cleared(c,k))storageAPI.setItem('wins-'+c.id,JSON.stringify([...read('wins-'+c.id),k]))
 activity()
 }
 }
 const q=round?.questions[round.i]
 return <section className="panel mt-5 print:hidden">
 <small>Skill tree · {level(c)}</small>
 {round?<div>
 <b>{c.modules[round.k].title} · {round.i+1}/3</b><h3>{q.question}</h3>
 {q.options.map((o,i)=><button key={i} disabled={round.picked!==undefined} onClick={()=>answer(i)} className="block text-left w-full mb-2 bg-violet-50 rounded-xl p-3 hover:bg-violet-100">{o}{round.picked!==undefined&&i===q.answer?' ✓ Correct':''}{round.picked===i?' · Your choice':''}</button>)}
 {round.picked!==undefined&&<><p>{q.explanation}</p>{round.i<2?<button className="primary" onClick={()=>set({...round,i:round.i+1,picked:undefined})}>Next challenge</button>:<h3>{round.score}/3 · {round.score===3?'Boss defeated!':'Review and retry'}</h3>}</>}
 <button className="mt-3 text-violet-700" onClick={()=>set(null)}>Back to skill tree</button></div>:<>
 <div className="grid md:grid-cols-3 gap-4">{c.modules.map((m,k)=>{
 const ready=m.lessons.every((_,j)=>complete.includes(3*k+j))
 return <div key={k} className="rounded-2xl bg-violet-50 p-4">
 <b>{k+1}. {m.title}</b>
 <div className="flex items-center my-4 relative justify-between"><div className="absolute h-1 bg-violet-200 inset-x-3"/>
 {m.lessons.map((l,j)=>{
 const i=3*k+j
 return <button key={i} aria-label={'Open '+l.title} title={l.title} onClick={()=>open(c,i)} className={'relative rounded-full size-10 grid place-items-center '+(complete.includes(i)?'bg-violet-700 text-white':'bg-white')+(n===i?' ring-2 ring-offset-2 ring-violet-500':'')}>{complete.includes(i)?<Check size={18}/>:i+1}</button>
 })}
 </div><button disabled={!ready||busy} onClick={()=>battle(k)} className="flex items-center gap-2 text-violet-900 font-semibold">{ready?<Swords size={18}/>:<LockKeyhole size={16}/>}{cleared(c,k)?'Replay boss':ready?'Boss battle · +60 XP':'Complete 3 lessons'}</button></div>
 })}</div>
 <p className="text-sm">Score 3/3 to win each boss once. Battles draw one question per lesson and use Gemini for uncached quizzes. Score at least 3/4 on 1 quiz for Explorer, 6 for Expert, and all 9 plus three boss wins for Master.</p>
 {busy&&<p role="status">Preparing the challenge…</p>}{error&&<p role="alert">{error}</p>}</>}
 </section>
}
