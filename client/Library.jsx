import React,{useState} from 'react'
import {Compass,Pencil,Trash2} from 'lucide-react'
import {api,signedIn} from './Account.jsx'
import {level} from './Game.jsx'

export function Library({list,set,open,done}){
 const [search,filter]=useState(''),[action,edit]=useState(null),[title,type]=useState('')
 const [busy,wait]=useState(false),[error,warn]=useState('')
 const visible=list.filter(c=>[c.topic,c.originalTopic,...(c.tags||[])].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
 function start(c,method){
  warn('');type(c.topic);edit({id:c.id,method})
 }
 async function submit(e){
  e.preventDefault()
  const {id,method}=action
  wait(true);warn('')
  try{
   const r=await api('/courses/'+id,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify({topic:title.trim()})})
   if(!r.ok)throw Error()
   set(old=>method==='DELETE'?old.filter(c=>c.id!==id):old.map(c=>c.id===id?{...c,topic:title.trim()}:c))
   edit(null);filter('')
  }catch{warn('Could not update this course. Refresh your library and try again.')}
  finally{wait(false)}
 }
 return <>
 {signedIn()&&list.length>0&&<input className="w-full p-3 border border-slate-200 bg-white rounded-xl mb-4" type="search" aria-label="Search courses" placeholder="Search your courses" value={search} onChange={e=>{filter(e.target.value);edit(null)}} disabled={busy}/>}
 {!visible.length&&search&&<p>No courses match your search.</p>}
 <div className="shelves">{visible.map(c=>{
 const k=done(c).length
 return <div key={c.id} className="panel bookCard min-w-0 flex flex-col justify-between">
 <button className="text-left hover:text-violet-700 transition" onClick={()=>open(c)} disabled={busy}>
 <span className="tile"><Compass size={23}/></span><small>{c.mode} · {level(c)}</small><h3>{c.topic}</h3>
 {c.tags?.length>0&&<div className="flex flex-wrap gap-2 my-3 text-xs text-violet-700">{c.tags.map(tag=><span className="rounded-full bg-violet-50 px-3 py-1" key={tag}>{tag}</span>)}</div>}
 {signedIn()&&<progress max="9" value={k}/>}<div className="flex justify-between mt-3">{signedIn()?k+'/9 lessons':'9 lessons'} <b className="text-violet-700">{k===9?'Review & certificate':k?'Resume':'Start'} →</b></div></button>
 {signedIn()&&(action?.id===c.id?<form className="mt-4 border-t border-slate-200 pt-3" onSubmit={submit}>
 {action.method==='PATCH'?<label>Course title<input autoFocus value={title} maxLength={120} required onChange={e=>type(e.target.value)} className="block w-full border p-2 rounded-lg"/></label>:<p>Permanently delete this course, its notes, flashcards, quiz results, public certificate and earned XP? Your exam plan stays unchanged.</p>}
 <div className="flex gap-4 mt-3 flex-wrap"><button disabled={busy||!title.trim()} className={action.method==='DELETE'?'text-red-700 font-bold':'primary'}>{action.method==='DELETE'?'Delete permanently':'Save title'}</button><button type="button" disabled={busy} onClick={()=>edit(null)}>Cancel</button></div>
 {error&&<p role="alert">{error}</p>}</form>:<div className="flex justify-between border-t border-slate-200 pt-3 mt-4 text-sm">
 <button className="inline-flex gap-2 items-center" disabled={busy} onClick={()=>start(c,'PATCH')}><Pencil size={15}/>Rename</button>
 <button className="inline-flex gap-2 items-center text-red-700" disabled={busy} onClick={()=>start(c,'DELETE')}><Trash2 size={15}/>Delete</button></div>)}
 </div>})}</div></>
}
