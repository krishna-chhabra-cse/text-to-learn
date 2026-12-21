import React,{useState} from 'react'
import {FileText,Layers,MessagesSquare} from 'lucide-react'
import {storageAPI} from './Account.jsx'

export function ImportPdf({post,created}){
 const [file,choose]=useState(null),[title,name]=useState(''),[busy,wait]=useState(false),[error,warn]=useState('')
 async function submit(e){
  e.preventDefault()
  if(!file||busy)return
  if(file.size>2097152)return warn('Choose a PDF up to 2 MB.')
  warn('');wait(true)
  try{
   const pdf=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=()=>reject(Error('Could not read that file.'))
    reader.readAsDataURL(file)
   })
   created(await post('/pdf',{topic:title,pdf}))
  }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <details className="panel mt-5">
 <summary className="cursor-pointer font-bold text-violet-800"><FileText className="inline mx-2"/> Build a course from a PDF</summary>
 <p>Use a text PDF up to 2 MB, 150 pages and 180,000 characters. Scans need OCR. Learnova saves the extracted text in your account and sends it to Gemini. Upload only notes you can share.</p>
 <form onSubmit={submit} className="grid gap-4">
 <input aria-label="Choose PDF" required type="file" accept="application/pdf,.pdf" disabled={busy} className="max-w-full file:bg-violet-100 file:p-3 file:rounded-xl file:mr-3" onChange={e=>{
 const f=e.target.files[0];choose(f);name(f?.name.replace(/\.pdf$/i,'').slice(0,120)||'');warn('')
 }}/>
 <label>Course title<input className="block w-full border border-slate-300 rounded-xl p-3" value={title} onChange={e=>name(e.target.value)} maxLength={120} required/></label>
 <button disabled={busy||!file||!title.trim()} className="primary justify-self-start">{busy?'Reading and building lessons…':'Generate from PDF'}</button>
 {error&&<div role="alert">{error}</div>}</form></details>
}

function Deck({course,post}){
 const key='deck-'+course.id
 const [cards,set]=useState(()=>JSON.parse(storageAPI.getItem(key)||'[]'))
 const [busy,wait]=useState(false),[error,warn]=useState(''),[flip,reveal]=useState(false)
 const card=cards.find(x=>x.due<=Date.now())
 function save(next){storageAPI.setItem(key,JSON.stringify(next));set(next);reveal(false)}
 async function generate(){
  wait(true);warn('')
  try{const data=await post('/study/'+course.id,{action:'cards'});save(data.cards.map(x=>({...x,due:0,stage:0})))}
  catch(e){warn(e.message)}finally{wait(false)}
 }
 function rate(known){
  const stage=known?Math.min(4,card.stage+1):0
  const due=Date.now()+(known?[0,1,3,7,14][stage]*86400000:600000)
  save([...cards.filter(x=>x!==card),{...card,stage,due}])
 }
 if(!cards.length)return <><p>Generate one question per lesson with Gemini. Review intervals grow from one day to two weeks.</p>
 <button className="primary" disabled={busy} onClick={generate}>{busy?'Writing questions…':'Generate 9 flashcards'}</button><div role="status">{error}</div></>
 if(!card)return <p>Review complete. Next card due {new Date(Math.min(...cards.map(c=>c.due))).toLocaleString()}. Reopen Flashcards then to continue.</p>
 return <div className="rounded-2xl bg-violet-50 p-6 mt-4" aria-live="polite">
 <small>{cards.filter(c=>c.due<=Date.now()).length} due · {cards.length} cards</small>
 <h3>{card.front}</h3>
 {!flip?<button className="primary" onClick={()=>reveal(true)}>Reveal answer</button>:<>
 <p>{card.back}</p><div className="flex gap-4 items-center flex-wrap"><button onClick={()=>rate(false)}>Again · 10 min</button>
 <button className="primary" onClick={()=>rate(true)}>Got it · {[1,3,7,14,14][card.stage]}d</button></div></>}
 </div>
}

export function Study({course,post}){
 const [tab,select]=useState(''),[messages,update]=useState([]),[question,type]=useState(''),[busy,wait]=useState(false),[error,warn]=useState('')
 async function submit(e){
  e.preventDefault()
  if(!question.trim()||busy)return
  wait(true);warn('')
  try{
   const previous=messages.slice(-2).map(x=>x.question+' '+x.answer).join('\n')
   const reply=await post('/study/'+course.id,{question,previous})
   update([...messages,{question,...reply}]);type('')
  }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <section className="panel print:hidden">
 <div className="flex gap-3 flex-wrap">{[['cards','Flashcards',Layers],...(course.pageCount?[['chat','Chat with PDF',MessagesSquare]]:[])].map(([id,title,Icon])=>
 <button key={id} aria-expanded={tab===id} className={tab===id?'primary':'flex items-center gap-2 px-3 py-2 text-violet-800 font-semibold'} onClick={()=>select(tab===id?'':id)}><Icon size={19}/>{title}</button>)}</div>
 {tab==='cards'&&<Deck course={course} post={post}/>}
 {tab==='chat'&&<>
 <p>{course.readable} of {course.pageCount} pages have text. Gemini uses this text and recent messages. Chat clears when you leave this course.</p>
 <div aria-live="polite">{messages.map((m,i)=><div key={i} className="my-4 bg-violet-50 rounded-2xl p-5">
 <b>{m.question}</b><p className="whitespace-pre-wrap">{m.answer}</p>
 {m.sources.map((x,j)=><blockquote key={j} className="border-l-4 pl-3 my-2 border-violet-300"><strong>Page {x.page}</strong> · “{x.quote}”</blockquote>)}</div>)}</div>
 <form onSubmit={submit} className="flex flex-wrap gap-2"><input className="grow min-w-0 border border-slate-300 rounded-xl p-3" aria-label="Ask about your PDF" placeholder="Ask about your PDF…" value={question} onChange={e=>type(e.target.value)} maxLength={700} disabled={busy}/><button className="primary" disabled={busy||!question.trim()}>{busy?'Finding evidence…':'Ask'}</button></form>
 {error&&<p role="alert">{error}</p>}</>}
 </section>
}
