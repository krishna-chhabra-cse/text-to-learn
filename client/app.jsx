import MockExam from './MockExam'
import RichLesson from './RichLesson'
import Analytics from './Analytics'
import {Certificate,Verify} from './Certificate'
import {Library} from './Library'
import {Downloads,Videos} from './Resources'
import {Study,ImportPdf} from './Study.jsx'
import {Join,signedIn,storageAPI,Account,api,initialize} from './Account.jsx'
import {Profile,Tree,activity,wins,level} from './Game.jsx'
import Exam from './Exam.jsx'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Orbit,Sparkles,Compass,Printer,Check,Zap} from 'lucide-react'
import './style.css'
const lessons=c=>c.modules.flatMap(m=>m.lessons)
const done=c=>JSON.parse(storageAPI.getItem('done-'+c.id)||'[]')
const result=(c,n)=>JSON.parse(storageAPI.getItem('quiz-'+c.id+'-'+n))
async function post(url,body={}){
 const response=await api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Please retry.')
 return data
}
function App(){
 const [,update]=state(0)
 useEffect(()=>{
 const refresh=()=>update(v=>v+1)
 window.addEventListener('learnova-progress',refresh)
 return ()=>window.removeEventListener('learnova-progress',refresh)
 },[])
 const [list,set]=state([]),[c,select]=state(null),[n,jump]=state(0)
 const [topic,type]=state(''),[busy,wait]=state(true),[error,warn]=state(''),[status,configure]=state(null)
 useEffect(()=>{
 api('/courses').then(r=>{if(!r.ok)throw Error();return r.json()}).then(set).catch(()=>warn('Refresh to load courses.')).finally(()=>wait(false))
 const update=()=>api('/status').then(r=>r.json()).then(configure).catch(()=>configure(null))
 update();window.addEventListener('focus',update)
 return ()=>window.removeEventListener('focus',update)
 },[])
 function patch(course,change){
  const apply=x=>x?.id===course.id?change(x):x
  set(old=>old.map(apply));select(apply)
 }
 function open(course,i){
 select(course);jump(i??(course?Math.max(0,lessons(course).findIndex((_,j)=>!done(course).includes(j))):0));window.scrollTo(0,0)
 }
 async function build(e){
 e.preventDefault()
 if(!topic.trim()||busy)return
 wait(true);warn('')
 try{const course=await post('/courses',{topic});set([course,...list]);open(course);type('')}
 catch(e){warn(e.message)}finally{wait(false)}
 }
 function finish(){
 const doneBefore=done(c).includes(n)
 const completed=[...new Set([...done(c),n])]
 storageAPI.setItem('done-'+c.id,JSON.stringify(completed))
 if(!doneBefore)activity()
 const next=lessons(c).findIndex((_,i)=>i>n&&!completed.includes(i))
 open(completed.length===9?null:c,next<0?undefined:next)
 }
 const count=list.reduce((s,x)=>s+done(x).length,0)
 const review=list.flatMap(course=>lessons(course).map((lesson,i)=>({course,lesson,i,...result(course,i)}))).filter(x=>x.missed?.length).sort((a,b)=>a.score-b.score)
 return <div className="max-w-6xl mx-auto px-5 pb-16">
 <header className="flex justify-between items-center flex-wrap gap-2 py-6 mb-6 border-b border-slate-200">
 <button className="flex items-center gap-2 font-bold text-2xl tracking-tight" onClick={()=>open(null)}><Orbit size={32} color="#6745df"/>Learnova</button>
 <button onClick={()=>open(null)}>{signedIn()?"My courses":"Sample course"}</button>{signedIn()&&<strong className="flex items-center rounded-full bg-amber-100 px-3 py-1 text-amber-900"><Zap size={17}/>{count*20+wins(list)*60} XP</strong>}<Account/></header>
 {c?<><button className="text-violet-700 mb-6" onClick={()=>open(null)}>Dashboard</button>
 <small>{c.mode} · {done(c).length}/9 completed</small><h2>{c.topic}</h2><p>{c.description}</p>
 {signedIn()&&<Downloads course={c}/>}
 {signedIn()&&<Certificate key={"cert"+c.id} completed={done(c).length} course={c} update={certificate=>patch(c,x=>({...x,certificate}))}/>}
 {signedIn()&&<MockExam key={"mock"+c.id} course={c} post={post} revise={i=>{open(c,i);requestAnimationFrame(()=>document.getElementById("lesson-content")?.scrollIntoView())}}/>}
 {signedIn()&&<Study key={"study"+c.id} course={c} post={post}/>}
 {signedIn()&&<Tree key={c.id} c={c} n={n} open={open} post={post}/>}
 <div className="grid md:grid-cols-[1fr_2fr] gap-6 mt-7">
 <aside>{c.modules.map((m,k)=><div key={k} className="mb-5"><small>0{k+1} / {m.title}</small>{m.lessons.map((l,j)=>{
 const i=k*3+j
 return <button key={i} className={'flex gap-3 items-center w-full text-left p-3 rounded-xl '+(n===i?'bg-violet-100':'hover:bg-white')} onClick={()=>open(c,i)}>
 <span className="rounded-full bg-white size-8 shrink-0 grid place-items-center">{done(c).includes(i)?<Check color="green"/>:i+1}</span>{l.title}</button>
 })}</div>)}</aside>
 <div id="lesson-content" className="min-w-0"><Lesson key={c.id+'-'+n} c={c} n={n} finish={finish} replace={rich=>patch(c,x=>{
 const copy=structuredClone(x)
 copy.modules[Math.floor(n/3)].lessons[n%3].rich=rich
 return copy
 })}/></div></div></>:<>
 <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#302666] to-[#8170de] p-7 md:p-12 text-white">
 <svg className="absolute bottom-0 right-0 h-full opacity-25 md:opacity-100" viewBox="0 0 490 320" aria-hidden="true">
 <circle cx="315" cy="162" r="119" fill="#ffffff0d"/><circle cx="315" cy="162" r="93" fill="#ffffff10"/><circle cx="315" cy="162" r="70" fill="#ffce88"/>
 {[[98,91],[213,48],[434,98],[388,30],[147,152]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} fill="white" d="M0-9L2-2 8 0 2 2 0 9-2 2-8 0-2-2Z"/>)}
 <path fill="#ac99f5" d="M0 320L160 168 240 220 350 138 490 209V320Z"/><path fill="#7161c7" d="M53 320L200 219 265 260 356 208 490 128V320Z"/>
 <path fill="#322970" d="M65 320L188 274 272 189 315 171 360 218 490 272V320Z"/><path fill="#ffc78f" d="M315 171Q245 210 304 219T270 270Q203 286 257 320H335Q213 289 310 267T312 213Q266 206 315 171"/>
 <path stroke="white" strokeWidth="3" d="M315 172V109"/><path fill="#ff835f" d="M316 109l47 12-47 14Z"/><path fill="#211c51" d="M350 320L490 237V320ZM0 320L96 283 211 320Z"/></svg>
 <div className="relative max-w-xl"><div className="flex gap-2 text-violet-200 font-bold tracking-widest text-xs"><Sparkles size={17}/> STUDY STUDIO</div>
 <h1 className="text-4xl md:text-5xl font-bold tracking-tight my-5">What will you learn today?</h1>
 {!signedIn()?<Join/>:<><form onSubmit={build} className="flex flex-wrap sm:flex-nowrap bg-white p-2 rounded-2xl text-slate-900">
 <input className="p-3 min-w-0 grow" aria-label="Course topic" placeholder="Enter a topic, like React Hooks" maxLength={120} value={topic} onChange={e=>type(e.target.value)} required/>
 <button className="primary" disabled={busy}>{busy?'Loading…':'Build course →'}</button></form>
 <div className="flex flex-wrap gap-2 mt-4">{['React Hooks','Photography','Ocean currents'].map(t=><button className="rounded-full border border-white/40 px-3 py-1 text-sm hover:bg-white/20" key={t} onClick={()=>type(t)}>{t}</button>)}</div>
 <p className="text-sm">{status?.guest?'Explore React Hooks below or sign in to build an AI course.':!status?'Checking course generation…':status.configured?'Your topic will be sent to Google Gemini.':'Offline mode · Add GEMINI_API_KEY to .env and refresh'}</p>{error&&<p role="alert">{error}</p>}</>}</div></section>
 {signedIn()&&<><ImportPdf post={post} created={course=>{set(old=>[course,...old]);open(course)}}/><div className="grid sm:grid-cols-3 gap-4 my-6">{[[list.length,'Courses'],[count,'Lessons completed'],[list.filter(x=>done(x).length===9).length,'Paths finished']].map(([value,label])=><div key={label} className="panel flex gap-4 items-center"><b className="text-2xl text-violet-700">{value}</b>{label}</div>)}</div>
 <Analytics list={list} open={open}/>
 <Profile post={post} list={list} count={count} review={review} open={open}/>
 <Exam list={list} review={review}/>
 {!!review.length&&<section className="panel"><h2>Review next</h2>{review.map(({course,lesson,i,score,missed})=><button key={course.id+'-'+i} onClick={()=>open(course,i)} className="block text-left py-3"><b>{lesson.title} · {score}/4 →</b><p>{course.topic} · {missed.join(' · ')}</p></button>)}</section>}
 </>}<h2>{signedIn()?"My courses":"Free sample course"}</h2>
 {!busy&&!list.length&&<p>Try React Hooks for a guided example.</p>}
 <Library list={list} set={set} open={open} done={done}/></>}
 </div>
}
function Lesson({c,n,finish,replace}){
 const [quiz,setQuiz]=state([])
 const l=lessons(c)[n],query=encodeURIComponent(c.topic+' '+l.title)
 const [hidden,hide]=state(false),[answer,write]=state(''),[message,show]=state(''),[review,set]=state(null),[busy,wait]=state(false)
 function check(){
 const missed=l.keys.filter(k=>!answer.toLowerCase().includes(k.toLowerCase()))
 show(missed.length?'Try including '+missed.join(', '):'Both keywords found. Compare your explanation with the notes for accuracy.')
 hide(false)
 }
 async function evaluate(){
 wait(true);show('');set(null)
 try{set(await post('/teach/'+c.id+'/'+n,{answer}));hide(false)}
 catch(e){show(e.message)}finally{wait(false)}
 }
 return <article className="panel self-start">
 <small>Lesson {n+1} · {done(c).includes(n)?'Completed':'20 XP'}</small><h2>{l.title}</h2>
 <div className={hidden?'hidden print:block':''}><RichLesson course={c} index={n} post={post} replace={replace}/></div>
 {signedIn()&&<nav className="flex gap-5 my-6 text-violet-700 flex-wrap"><a href={'https://www.google.com/search?q='+query} target="_blank" rel="noreferrer">Reading ↗</a><Downloads course={c} index={n} quiz={quiz}/><button onClick={()=>window.print()} aria-label="Print or save PDF"><Printer size={20}/></button></nav>}
 {!signedIn()?<div className="bg-indigo-950 rounded-xl p-5 text-white"><b>Ready to practice?</b><Join/></div>:<><Videos course={c} index={n} post={post}/>
 <Listen c={c} n={n}/>
 <Quiz c={c} n={n} setQuiz={setQuiz}/>
 <h3>Teach it back</h3><p>Explain the idea from memory. Your notes hide as you type.</p>
 <textarea id="draft" className="bg-slate-50 border border-slate-200 w-full p-4 rounded-xl" maxLength={2000} readOnly={busy} rows={4} aria-label="Your explanation" value={answer} onChange={e=>{set(null);write(e.target.value);hide(true);show('')}}/>
 <p className="text-sm text-slate-600">AI feedback sends your explanation and lesson to Google Gemini. · {answer.length}/2000</p>
 <button className="primary" disabled={busy||!answer.trim()} onClick={evaluate}><Sparkles size={18}/>{busy?'Reviewing…':'Get AI feedback'}</button>
 <div aria-live="polite">{review&&<div className="bg-violet-50 rounded-2xl p-5 mt-4">
 <small>AI tutor · Check against your notes</small>
 {Object.entries({strength:'What you got right',correction:'Accuracy check',gap:'What you missed',challenge:'Try this next'}).map(([field,title])=><div key={field} className="mt-4"><b>{title}</b><p>{review[field]}</p></div>)}
 <button className="text-violet-700 font-semibold" onClick={()=>{hide(true);document.getElementById('draft').focus()}}>Revise my explanation ↑</button>
 </div>}<p>{message}</p></div>
 <div className="flex justify-between my-4 text-violet-700"><button disabled={busy} onClick={check}>Check keywords</button><button onClick={()=>hide(!hidden)}>{hidden?'Show':'Hide'} notes</button></div>
 <button className="primary" onClick={finish}>{done(c).includes(n)?'Continue':'Mark complete'}</button></>}</article>
}
function Quiz({c,n,setQuiz}){
 const [last,save]=state(()=>result(c,n)),[questions,set]=state([]),[answers,mark]=state([])
 const [busy,wait]=state(false),[error,warn]=state(''),[step,move]=state(0)
 async function start(){
 warn('');wait(true)
 try{const qs=(await post('/quiz/'+c.id+'/'+n)).questions;set(qs);setQuiz(qs)}
 catch(e){warn(e.message)}finally{wait(false)}
 }
 function choose(i){
 const next=[...answers,i]
 mark(next)
 if(next.length===4){
 const wrong=questions.filter((q,j)=>next[j]!==q.answer)
 const score={score:4-wrong.length,missed:[...new Set(wrong.map(q=>q.concept))]}
 storageAPI.setItem('quiz-'+c.id+'-'+n,JSON.stringify(score));save(score);activity()
 }
 }
 const q=questions[step],picked=answers[step]
 return <section className="bg-violet-50 rounded-2xl p-5 my-5 print:hidden">
 <small>Lesson quiz · 4 questions</small>
 {!q?<>{last&&<p>Last score {last.score}/4 · {last.missed.join(', ')||'All correct'}</p>}
 <button className="primary" disabled={busy} onClick={start}>{busy?'Preparing questions…':last?'Retry quiz':'Start quiz'}</button>
 {error&&<p role="alert">{error}</p>}</>:<>
 <h3>{step+1}. {q.question}</h3>
 {q.options.map((option,i)=><button key={i} disabled={picked!==undefined} onClick={()=>choose(i)}
 className={'block w-full text-left p-3 mb-2 rounded-xl '+(picked===undefined?'bg-white hover:bg-violet-100':i===q.answer?'bg-green-100':i===picked?'bg-red-100':'bg-white')}>
 {String.fromCharCode(65+i)}. {option}{picked!==undefined&&i===q.answer?' ✓ Correct':''}{picked===i?' · Your answer':''}</button>)}
 {picked!==undefined&&<div aria-live="polite"><p><b>{picked===q.answer?'Correct!':'Review '+q.concept+'.'}</b> {q.explanation}</p>
 {step<3?<button className="primary" onClick={()=>move(step+1)}>Next question</button>:<>
 <h3>Score {last.score}/4</h3><p>{last.missed.length?'Added to Review next: '+last.missed.join(', '):'All correct. This lesson is clear of review items.'}</p>
 <button className="primary" onClick={()=>{move(0);mark([])}}>Retry quiz</button></>}</div>}
 </>}</section>
}
const root=createRoot(document.getElementById('root'))
const verifyId=new URLSearchParams(location.search).get('verify')
if(verifyId)root.render(<Verify id={verifyId}/>)
else initialize().then(()=>root.render(<App/>)).catch(()=>root.render(<div className="panel">Account unavailable. Check your connection and refresh. <a href="/logout">Sign out</a></div>))

function BrowserVoice({script}){
 const [speaking,play]=state(false),[error,warn]=state(false)
 useEffect(()=>()=>{if(speaking)window.speechSynthesis.cancel()},[speaking])
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return null
 function toggle(){
  if(speaking)return play(false)
  warn(false)
  const line=new SpeechSynthesisUtterance(script)
  line.lang='hi-IN'
  line.onend=()=>play(false)
  line.onerror=e=>{play(false);if(!['canceled','interrupted'].includes(e.error))warn(true)}
  play(true)
  window.speechSynthesis.speak(line)
 }
 return <><button className="underline font-semibold" onClick={toggle}>{speaking?'Stop reading':'Use browser voice'}</button>
 {error&&<p role="alert">Your browser could not read this text. Try a Hindi voice or use the transcript below.</p>}</>
}

function Listen({c,n}){
 const [clip,setClip]=state(null),[busy,wait]=state(false)
 async function load(){
  wait(true)
  try{setClip(await post('/listen/'+c.id+'/'+n))}
  catch(e){setClip({error:e.message})}
  finally{wait(false)}
 }
 return <section className="bg-indigo-950 text-white p-5 rounded-2xl print:hidden">
 <div className="flex gap-3 items-center mb-3">
 <svg width="38" height="32" aria-hidden="true">{[8,18,30,14,24,10].map((h,i)=><rect key={i} x={i*6} y={(32-h)/2} width="3" height={h} rx="2" fill="#c4b5fd"/>)}</svg>
 <b>Hinglish audio</b></div>
 {clip?.audio?<audio className="w-full" controls aria-label="Hinglish explanation" src={'data:audio/mpeg;base64,'+clip.audio}/>:<>
 <p className="text-sm text-indigo-100">Gemini explains this lesson in Hindi and English. ElevenLabs voices the script. Generate up to two new clips daily. Replay saved clips anytime.</p>
 <button className="primary" disabled={busy} onClick={load}>{busy?'Preparing audio…':clip?'Retry audio':'Listen in Hinglish'}</button></>}
 {clip?.error&&<p role="alert">{clip.error}</p>}
 {clip?.script&&!clip.audio&&<BrowserVoice script={clip.script}/>}
 {clip?.script&&<details className="mt-4" open={!clip.audio}><summary className="cursor-pointer">Transcript</summary><p lang="hi">{clip.script}</p></details>}
 </section>
}
