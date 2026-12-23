import Studio from './Studio'
import {Features,Theme,Links,Brand} from './Design'
import MockExam from './MockExam'
import RichLesson from './RichLesson'
import Analytics from './Analytics'
import {Clues,SavedClue,openConcepts,remember} from './Clues'
import {Analytics as WebAnalytics} from '@vercel/analytics/react'
import {SpeedInsights} from '@vercel/speed-insights/react'
import {Certificate,Verify} from './Certificate'
import {Library} from './Library'
import {Downloads,Videos} from './Resources'
import {Study,ImportPdf} from './Study.jsx'
import {Join,signedIn,storageAPI,Account,api,initialize} from './Account.jsx'
import {Profile,Tree,activity,wins,level} from './Game.jsx'
import Exam from './Exam.jsx'
import React,{useState as state,useEffect,useRef} from 'react'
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
// Use anonymous page names for hash navigation. Never send course IDs or verification links.
function publicMetric(event){
 const url=new URL(event.url,location.origin)
 return {...event,url:url.origin+url.pathname}
}
function PageViews({path}){
 if(!import.meta.env.PROD || !['redmind.cv','www.redmind.cv'].includes(location.hostname))return null
 return <><WebAnalytics route={path} path={path}/>
 <SpeedInsights route={path||null} beforeSend={publicMetric}/></>
}
function App(){
 const [,update]=state(0)
 useEffect(()=>{
 const refresh=()=>update(v=>v+1)
 window.addEventListener('redmind-progress',refresh)
 return ()=>window.removeEventListener('redmind-progress',refresh)
 },[])
 const [list,set]=state([]),[c,select]=state(null),[n,jump]=state(0)
 const [topic,type]=state(''),[busy,wait]=state(true),[error,warn]=state(''),[status,configure]=state(null)
 const latest=useRef(list)
 latest.current=list
 useEffect(()=>{
 function restore(courses){
  const match=location.hash.match(/^#\/courses\/(\d+)(?:\/module\/([1-3])\/lesson\/([1-3]))?$/)
  const course=match&&courses.find(x=>String(x.id)===match[1])
  const index=match?.[2]?(Number(match[2])-1)*3+Number(match[3])-1:0
  select(course||null);jump(index)
  if(!course&&location.hash.startsWith('#/courses/'))warn('Course unavailable. Check the link and sign in with the account that created it.')
  else warn('')
  window.scrollTo(0,0)
 }
 const back=()=>restore(latest.current)
 window.addEventListener('popstate',back)
 api('/courses').then(r=>{if(!r.ok)throw Error();return r.json()}).then(courses=>{set(courses);restore(courses)}).catch(()=>warn('Refresh to load courses.')).finally(()=>wait(false))
 const update=()=>api('/status').then(r=>r.json()).then(configure).catch(()=>configure(null))
 update();window.addEventListener('focus',update)
 return ()=>{window.removeEventListener('focus',update);window.removeEventListener('popstate',back)}
 },[])
 function patch(course,change){
  const apply=x=>x?.id===course.id?change(x):x
  set(old=>old.map(apply));select(apply)
 }
 function open(course,i){
 const index=i??(course?Math.max(0,lessons(course).findIndex((_,j)=>!done(course).includes(j))):0)
 const hash=course?'#/courses/'+course.id+'/module/'+(Math.floor(index/3)+1)+'/lesson/'+(index%3+1):''
 if(location.hash!==hash)history.pushState(null,'',location.pathname+location.search+hash)
 warn('');select(course);jump(index);window.scrollTo(0,0)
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
 function go(id){document.getElementById(id)?.scrollIntoView({block:'start'})}
 return <div className="shell">
 <PageViews path={c?'/lesson/'+(n+1):busy&&location.hash.startsWith('#/courses/')?'':'/'}/>
 <header className={c?'mast reading':'mast'}>
 <Brand home={()=>open(null)}/>
 <Links member={signedIn()} course={c} go={go}/>
 <div className="actions"><Theme/>{signedIn()&&<strong className="xp"><Zap size={16}/>{count*20+wins(list)*60} XP</strong>}<Account/></div></header>
 {c?<><button className="back" onClick={()=>open(null)}>Dashboard</button>
 <div className="courseIntro">
 <select className="mobileOutline" aria-label="Jump to lesson" value={n} onChange={e=>open(c,Number(e.target.value))}>{lessons(c).map((l,i)=><option key={i} value={i}>{i+1}. {l.title}</option>)}</select>
 <small>{c.mode} · {done(c).length}/9 completed</small><h2>{c.topic}</h2>
 {c.tags?.length>0&&<div className="my-2 text-sm font-semibold text-violet-700">{c.tags.join(' · ')}</div>}<p>{c.description}</p>
 {signedIn()&&<Downloads course={c}/>}
 </div>
  <div className="reader">
 <aside><small className="outlineTitle">Course outline</small>{c.modules.map((m,k)=><div key={k} className="mb-5"><small>0{k+1} / {m.title}</small>{m.lessons.map((l,j)=>{
 const i=k*3+j
 return <button key={i} className={'flex gap-3 items-center w-full text-left p-3 rounded-xl '+(n===i?'bg-violet-100':'hover:bg-white')} onClick={()=>{open(c,i);requestAnimationFrame(()=>go("lesson-content"))}}>
 <span className="rounded-full bg-white size-8 shrink-0 grid place-items-center">{done(c).includes(i)?<Check color="green"/>:i+1}</span>{l.title}</button>
 })}</div>)}</aside>
 <div id="lesson-content"  className="min-w-0"><Lesson key={c.id+'-'+n} c={c} n={n} finish={finish} replace={rich=>patch(c,x=>{
 const copy=structuredClone(x)
 copy.modules[Math.floor(n/3)].lessons[n%3].rich=rich
 return copy
 })}/></div></div>
 <div id="practice"> {signedIn()&&<MockExam key={"mock"+c.id} course={c} post={post} revise={i=>{open(c,i);requestAnimationFrame(()=>document.getElementById("lesson-content")?.scrollIntoView())}}/>} {signedIn()&&<Study key={"study"+c.id} course={c} post={post}/>}</div>
 <div id="challenge"> {signedIn()&&<Tree key={c.id} c={c} n={n} open={open} post={post}/>}</div>
 <div id="award">{signedIn()&&<Certificate key={"cert"+c.id} completed={done(c).length} course={c} update={certificate=>patch(c,x=>({...x,certificate}))}/>}</div></>:<>
 <section className={'hero '+(signedIn()?'member':'guest')}>
 <Studio member={signedIn()} list={list} open={open} done={done}/>
 <div className="relative max-w-xl"><div className="flex gap-2 text-violet-200 font-bold tracking-widest text-xs"><span className="signal"/> STUDY STUDIO</div>
 <h1 className="text-4xl md:text-5xl font-bold tracking-tight my-5"> {signedIn()?'What will you learn today?':<>Spot the gap.<br/><em>Master it.</em></>}</h1>
 {!signedIn()?<Join/>:<><form onSubmit={build} className="flex flex-wrap sm:flex-nowrap bg-white p-2 rounded-2xl text-slate-900">
 <input className="p-3 min-w-0 grow" aria-label="Course topic" placeholder="Enter a topic, like React Hooks" maxLength={120} value={topic} onChange={e=>type(e.target.value)} required/>
 <button className="primary" disabled={busy}>{busy?'Loading…':'Build course →'}</button></form>
 <div className="flex flex-wrap gap-2 mt-4">{['React Hooks','Photography','Ocean currents'].map(t=><button className="rounded-full border border-white/40 px-3 py-1 text-sm hover:bg-white/20" key={t} onClick={()=>type(t)}>{t}</button>)}</div>
 <p className="text-sm">{status?.guest?'Explore React Hooks below or sign in to build an AI course.':!status?'Checking course generation…':status.configured?'Your topic will be sent to Google Gemini.':'Offline mode · Add GEMINI_API_KEY to .env and refresh'}</p>{error&&<p role="alert">{error}</p>}</>}</div></section>
 {signedIn()&&<><ImportPdf post={post} created={course=>{set(old=>[course,...old]);open(course)}}/><div className="stats">{[[list.length,'Courses'],[count,'Lessons completed'],[list.filter(x=>done(x).length===9).length,'Paths finished']].map(([value,label])=><div key={label} className="panel flex gap-4 items-center"><b className="text-2xl text-violet-700">{value}</b>{label}</div>)}</div>
 </>}
 <div id="library"><div className="sectionTitle"><h2>{signedIn()?'My courses':'Try a sample course'}</h2></div>

 {!busy&&!list.length&&<p>Try React Hooks for a guided example.</p>}
 <Library list={list} set={set} open={open} done={done}/></div>
 {!signedIn()?<Features/>:<><div id="progress"> <Clues list={list} open={open} post={post}/><Analytics list={list} open={open}/>
 <Profile post={post} list={list} count={count} review={review} open={open}/>
 </div><div id="plan"><Exam list={list} review={review}/>
 {!!review.length&&<section className="panel"><h2>Review next</h2>{review.map(({course,lesson,i,score,missed})=><button key={course.id+'-'+i} onClick={()=>open(course,i)} className="block text-left py-3"><b>{lesson.title} · {score}/4 →</b><p>{course.topic} · {missed.join(' · ')}</p></button>)}</section>}
</div></>}
 <footer>Red Mind <button onClick={()=>window.scrollTo(0,0)}>Back to top ↑</button></footer></>}
 </div>
}
function Lesson({c,n,finish,replace}){
 const [quiz,setQuiz]=state([])
 const l=lessons(c)[n],query=encodeURIComponent(c.topic+' '+l.title)
 const [clue,saveClue]=state(null)
 const [hidden,hide]=state(false),[answer,write]=state(''),[message,show]=state(''),[review,set]=state(null),[busy,wait]=state(false)
 function keywordHint(){
 const missed=l.keys.filter(k=>!answer.toLowerCase().includes(k.toLowerCase()))
 return missed.length?'Try including '+missed.join(', '):'Both keywords found. Compare your explanation with the notes for accuracy.'
 }
 function check(){
 show(keywordHint())
 hide(false)
 }
 async function evaluate(){
 wait(true);show('');set(null);saveClue(null)
 try{
  const reply=await post('/teach/'+c.id+'/'+n,{answer,known:openConcepts(c,n)})
  set(reply);saveClue(remember(c,n,reply));hide(false)
 }
 catch(e){
  hide(false)
  show(e.message+' Local keyword check only. '+keywordHint())
 }finally{wait(false)}
 }
 return <article className="panel self-start">
 <small>Lesson {n+1} · {done(c).includes(n)?'Completed':'20 XP'}</small><h2>{l.title}</h2>
 <div className={hidden?'hidden print:block':''}><RichLesson course={c} index={n} post={post} replace={replace}/></div>
 {signedIn()&&<nav className="flex gap-5 my-6 text-violet-700 flex-wrap"><a href={'https://www.google.com/search?q='+query} target="_blank" rel="noreferrer">Reading ↗</a><Downloads course={c} index={n} quiz={quiz} prepare={async()=>{const {questions}=await post("/quiz/"+c.id+"/"+n);setQuiz(questions);return questions}}/><button onClick={()=>window.print()} aria-label="Print or save PDF"><Printer size={20}/></button></nav>}
 {!signedIn()?<div className="bg-indigo-950 rounded-xl p-5 text-white"><b>Ready to practice?</b><Join/></div>:<><Videos course={c} index={n} post={post}/>
 <Listen c={c} n={n}/>
 <Quiz c={c} n={n} cached={quiz} setQuiz={setQuiz}/>
 <h3>Teach it back</h3><p>Explain the idea from memory. Your notes hide as you type.</p>
 <textarea id="draft" className="bg-slate-50 border border-slate-200 w-full p-4 rounded-xl" maxLength={2000} readOnly={busy} rows={4} aria-label="Your explanation" value={answer} onChange={e=>{set(null);write(e.target.value);hide(true);show('')}}/>
 <p className="text-sm text-slate-600">AI feedback sends your explanation and lesson to Google Gemini. If it spots a misunderstanding, Red Mind saves a note of it to ask you again later. · {answer.length}/2000</p>
 <button className="primary" disabled={busy||!answer.trim()} onClick={evaluate}><Sparkles size={18}/>{busy?'Reviewing…':'Get AI feedback'}</button>
 <div aria-live="polite">{review&&<div className="bg-violet-50 rounded-2xl p-5 mt-4">
 <small>AI tutor · Check against your notes</small>
 {Object.entries({strength:'What you got right',correction:'Accuracy check',gap:'What you missed',challenge:'Try this next'}).map(([field,title])=><div key={field} className="mt-4"><b>{title}</b><p>{review[field]}</p></div>)}
 {clue&&<SavedClue key={clue.id} course={c} clue={clue}/>}
 <button className="text-violet-700 font-semibold" onClick={()=>{hide(true);document.getElementById('draft').focus()}}>Revise my explanation ↑</button>
 </div>}<p>{message}</p></div>
 <div className="flex justify-between my-4 text-violet-700"><button disabled={busy} onClick={check}>Check keywords</button><button onClick={()=>hide(!hidden)}>{hidden?'Show':'Hide'} notes</button></div>
 <button className="primary" onClick={finish}>{done(c).includes(n)?'Continue':'Mark complete'}</button></>}</article>
}
function Quiz({c,n,cached,setQuiz}){
 const [last,save]=state(()=>result(c,n)),[questions,set]=state([]),[answers,mark]=state([])
 const [busy,wait]=state(false),[error,warn]=state(''),[step,move]=state(0)
 async function start(){
 warn('');wait(true)
 try{const qs=cached.length?cached:(await post('/quiz/'+c.id+'/'+n)).questions;set(qs);setQuiz(qs)}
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
if(verifyId)root.render(<><PageViews path="/certificate"/><Verify id={verifyId}/></>)
else initialize().then(()=>root.render(<App/>)).catch(()=>root.render(<div className="panel">Account unavailable. Check your connection and refresh. <a href="/logout">Sign out</a></div>))

function BrowserVoice({script,locale}){
 const [speaking,play]=state(false),[error,warn]=state(false)
 useEffect(()=>()=>{if(speaking)window.speechSynthesis.cancel()},[speaking])
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return null
 function toggle(){
  if(speaking)return play(false)
  warn(false)
  const line=new SpeechSynthesisUtterance(script)
  line.lang=locale
  line.onend=()=>play(false)
  line.onerror=e=>{play(false);if(!['canceled','interrupted'].includes(e.error))warn(true)}
  play(true)
  window.speechSynthesis.speak(line)
 }
 return <><button className="underline font-semibold" onClick={toggle}>{speaking?'Stop reading':'Use browser voice'}</button>
 {error&&<p role="alert">Your browser could not read this text. Try a compatible voice or use the transcript below.</p>}</>
}

const languages={en:'English',hi:'Hindi',hinglish:'Hinglish'}
function Listen({c,n}){
 const [language,choose]=state(()=>{
  try{
   const saved=sessionStorage.getItem('narrationLanguage')
   if(Object.hasOwn(languages,saved))return saved
  }catch{}
  return 'en'
 })
 return <section className="narrator bg-indigo-950 text-white p-5 rounded-2xl print:hidden">
 <div className="audioHeading"><b>Lesson audio</b>
 <select aria-label="Narration language" value={language} onChange={e=>{
  choose(e.target.value)
  try{sessionStorage.setItem('narrationLanguage',e.target.value)}catch{}
 }}>{Object.entries(languages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></div>
 <Narration key={language} c={c} n={n} language={language}/>
 </section>
}
function Narration({c,n,language}){
 const locale=language==='en'?'en-US':'hi-IN'
 const label=languages[language]
 const [clip,setClip]=state(null),[busy,wait]=state(false)
 async function load(){
  wait(true)
  try{setClip(await post('/listen/'+c.id+'/'+n,{language}))}
  catch(e){setClip({error:e.message})}
  finally{wait(false)}
 }
 return <>
 <div className="flex gap-3 items-center mb-3">
 <svg width="38" height="32" aria-hidden="true">{[8,18,30,14,24,10].map((h,i)=><rect key={i} x={i*6} y={(32-h)/2} width="3" height={h} rx="2" fill="#ff6673"/>)}</svg>
 <b>{label} · Mike</b></div>
 {clip?.audio?<audio className="w-full" controls aria-label={label+' explanation'} src={'data:audio/mpeg;base64,'+clip.audio}/>:<>
 <p className="text-sm text-indigo-100">Up to two new clips daily across all languages. Replay saved clips anytime.</p>
 <button className="primary" disabled={busy} onClick={load}>{busy?'Preparing audio…':clip?'Retry audio':'Listen in '+label}</button></>}
 {clip?.error&&<p role="alert">{clip.error}</p>}
 {clip?.script&&!clip.audio&&<BrowserVoice script={clip.script} locale={locale}/>}
 {clip?.script&&<details className="mt-4" open={!clip.audio}><summary className="cursor-pointer">Transcript</summary><p lang={locale}>{clip.script}</p></details>}
 </>
}
import './studio.css'
import './redmind.css'
