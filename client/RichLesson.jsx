import React,{useState} from 'react'
import {signedIn} from './Account'

const references=[
 [/\bbinary search\b/i,'Binary search and loop invariants · CP-Algorithms','https://cp-algorithms.com/num_methods/binary_search.html'],
 [/\b(sorting|mergesort|quicksort)\b/i,'Sorting algorithms · Princeton','https://algs4.cs.princeton.edu/20sorting/'],
 [/\bSQL\b/i,'SQL tutorial · PostgreSQL','https://www.postgresql.org/docs/current/tutorial-sql.html'],
 [/\bCSS\b/i,'CSS guides · MDN','https://developer.mozilla.org/en-US/docs/Web/CSS'],
 [/\bcalculus\b/i,'Calculus · OpenStax','https://openstax.org/details/books/calculus-volume-1'],
 [/\breact\b/i,'React Hooks reference','https://react.dev/reference/react/hooks'],
 [/\bjavascript\b/i,'MDN JavaScript guide','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'],
 [/\bpython\b/i,'Python tutorial','https://docs.python.org/3/tutorial/'],
 [/machine learning/i,'Google Machine Learning Crash Course','https://developers.google.com/machine-learning/crash-course'],

]
function Code({code,language}){
 const [label,set]=useState('Copy code')
 async function copy(){
  try{await navigator.clipboard.writeText(code);set('Copied')}catch{set('Select text to copy')}
 }
 const parts=code.split(/(\/\/[^\n]*|#[^\n]*|"[^"\n]*"|'[^'\n]*'|\b(?:import|return|from|def|const|let|var|for|if|else|class|function|print|true|false|while|in|async|await|\d+)\b)/g)
 return <div className="bg-slate-950 rounded-2xl my-4 text-white p-4">
 <div className="flex justify-between text-sm mb-3 text-violet-200"><b>{language||'Example'}</b><button onClick={copy}>{label}</button></div>
 <pre className="overflow-auto text-sm leading-6"><code>{parts.map((p,i)=><span key={i} className={i%2===0?'':/^["']/.test(p)?'text-amber-200':/^(#|\/\/)/.test(p)?'text-slate-400':'text-cyan-300'}>{p}</span>)}</code></pre></div>
}
export default function RichLesson({course,index,post,replace}){
 const lesson=course.modules.flatMap(m=>m.lessons)[index]
 const [busy,wait]=useState(false),[error,warn]=useState('')
 const rich=lesson.rich
 const terms=[lesson.title,...lesson.keys].join(' ')
 const match=text=>references.find(([re])=>re.test(text))
 const [,label,url]=match(terms)||match(course.topic)||[null,'Find reading on '+lesson.title+' · Google Scholar','https://scholar.google.com/scholar?q='+encodeURIComponent(course.topic+' '+terms)]
 async function enrich(){
  wait(true);warn('')
  try{replace(await post('/study/'+course.id,{action:'enrich',index}))}
  catch{warn('Could not expand this lesson. Try again later.')}finally{wait(false)}
 }
 return <>
 <div className="rounded-xl bg-violet-50 p-4 mt-4"><small>Learning objective</small>{rich?.objective||'Explain how '+lesson.keys.join(' and ')+' relate to this lesson and give an example.'}</div>
 <p className="whitespace-pre-wrap">{lesson.text}</p>
 <div className="flex flex-wrap gap-2">{lesson.keys.map((k,i)=><span key={i} className="rounded-full px-3 py-1 bg-indigo-50 text-indigo-900 text-sm">{k}</span>)}</div>
 {rich?<><h3>Worked example</h3><p className="whitespace-pre-wrap">{rich.example}</p>
 {rich.code&&<Code code={rich.code} language={rich.language}/>}
 <details className="rounded-xl bg-teal-50 p-4 my-4"><summary className="cursor-pointer font-bold text-teal-900">Recall the main idea, then reveal it</summary><p>{rich.takeaway}</p></details></>:
 signedIn()&&<button className="text-violet-700 font-semibold my-4" disabled={busy} onClick={enrich}>{busy?'Preparing example…':'Add AI example and takeaway'}</button>}
 {error&&<p role="alert">{error}</p>}
 <a className="block mt-3 text-violet-700 underline" href={url} target="_blank" rel="noreferrer">{label} ↗</a></>
}
