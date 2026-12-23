import React,{useState} from 'react'
import {Check,RotateCcw} from 'lucide-react'
import {storageAPI} from './Account.jsx'
import {record,grade,forget,score,fixed,PASSES} from './clue-store.js'

const empty={clear:[],items:[]}
const read=c=>JSON.parse(storageAPI.getItem('gaps-'+c.id)||'null')||empty
function write(c,value){
 storageAPI.setItem('gaps-'+c.id,JSON.stringify(value))
 window.dispatchEvent(new Event('redmind-progress'))
}
const date=t=>new Date(t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})
const lesson=(c,i)=>c.modules.flatMap(m=>m.lessons)[i]
export const teachScore=(c,i)=>score(read(c),i)
export const openConcepts=(c,i)=>read(c).items.filter(x=>x.lesson===i&&!fixed(x)).map(x=>x.concept)
export function remember(c,i,reply){
 const next=record(read(c),i,reply)
 write(c,next)
 return reply.clue?next.items.at(-1):null
}
export function SavedClue({course,clue}){
 const [removed,remove]=useState(false)
 return <div className="rounded-xl bg-amber-100 text-amber-950 p-4 my-4">
 {removed?<p className="m-0">Removed. It won’t affect your mastery.</p>:<>
 <b>Clue saved · {clue.concept}</b><p>{clue.mistake}</p>
 <p>Red Mind will ask you about this again on {date(clue.due)}.</p>
 <button className="underline font-semibold" onClick={()=>{write(course,forget(read(course),clue.id));remove(true)}}>That’s not right, remove it</button></>}
 </div>
}
function Recheck({course,clue,post,open,next}){
 const [answer,type]=useState(''),[busy,wait]=useState(false),[error,warn]=useState(''),[reply,show]=useState(null)
 async function submit(e){
  e.preventDefault()
  if(!answer.trim()||busy)return
  wait(true);warn('')
  try{
   const result=await post('/teach/'+course.id+'/'+clue.lesson,{answer,check:{mistake:clue.mistake,question:clue.question}})
   const saved=grade(read(course),clue.id,result.fixed)
   write(course,saved)
   show({...result,item:saved.items.find(x=>x.id===clue.id)})
  }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <div className="rounded-2xl bg-violet-50 p-5 mt-4">
 <small>{course.topic} · {lesson(course,clue.lesson).title}</small>
 <h3>{clue.question}</h3>
 {!reply?<form onSubmit={submit}>
 <textarea className="bg-white border border-slate-200 w-full p-4 rounded-xl" aria-label="Your answer from memory" placeholder="Answer from memory, without your notes" rows={3} maxLength={2000} value={answer} readOnly={busy} onChange={e=>type(e.target.value)}/>
 <p className="text-sm text-slate-600">Your answer, the earlier mistake and the lesson are sent to Google Gemini.</p>
 <button className="primary" disabled={busy||!answer.trim()}>{busy?'Checking…':'Check my answer'}</button>
 {error&&<p role="alert">{error}</p>}</form>:<div aria-live="polite">
 <b className="flex gap-2 items-center">{reply.fixed?<Check size={19}/>:<RotateCcw size={18}/>}{!reply.fixed?'Not fixed yet':!reply.item||fixed(reply.item)?'Fixed · You got this right twice':'You’ve got it now'}</b>
 <p>{reply.feedback}</p>
 <p><b>Earlier</b> · {clue.mistake}</p>
 {reply.item?.due&&<p>{reply.fixed?'One more check on ':'We’ll ask again on '}{date(reply.item.due)}.</p>}
 <div className="flex gap-4 items-center flex-wrap"><button className="primary" onClick={next}>Done</button>
 {!reply.fixed&&<button className="text-violet-700 font-semibold" onClick={()=>open(course,clue.lesson)}>Review lesson →</button>}</div></div>}
 </div>
}
export function Clues({list,open,post}){
 const [active,choose]=useState(null)
 const all=list.flatMap(course=>read(course).items.map(clue=>({course,clue})))
 if(!all.length)return null
 const waiting=all.filter(x=>!fixed(x.clue)).sort((a,b)=>a.clue.due-b.clue.due)
 const due=waiting.filter(x=>x.clue.due<=Date.now()),later=waiting.filter(x=>x.clue.due>Date.now())
 // Keep the answered clue on screen until the student has read the feedback.
 const current=active||due[0]
 return <section aria-label="Clues to fix" className="panel my-6">
 <small>Clues to fix · {due.length} ready · {all.length-waiting.length} fixed</small>
 <h3>{current?'Have you fixed this one?':later.length?'Nothing to check today':'Every misunderstanding fixed'}</h3>
 <p>These come from mistakes in your teach-back answers. Get one right {PASSES} times, days apart, to fix it.</p>
 {current&&<div onFocus={()=>{if(!active)choose(current)}}><Recheck key={current.clue.id} {...current} post={post} open={open} next={()=>choose(null)}/></div>}
 {!!later.length&&<div className="mt-4"><b>Coming up</b>{later.slice(0,5).map(({course,clue})=><p key={clue.id} className="text-sm my-1">{date(clue.due)} · {clue.concept} · {course.topic}</p>)}
 {later.length>5&&<p className="text-sm">and {later.length-5} more</p>}</div>}
 </section>
}
