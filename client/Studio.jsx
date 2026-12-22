import React,{useState} from 'react'
import {ArrowUpRight, RotateCcw} from 'lucide-react'

export default function Studio({member,list,open,done}){
 const [pick,set]=useState(null)
 const course=list.find(c=>done(c).length<9)
 if(member&&course){
  const history=done(course)
  const lessons=course.modules.flatMap(m=>m.lessons)
  const next=lessons.findIndex((_,i)=>!history.includes(i))
  return <section className="paper">
   <div className="rubric">CONTINUE LEARNING <span>{history.length} / 9</span></div>
   <div className="currentTitle">Up next in {course.topic}</div>
   <div className="steps">{lessons.map((l,i)=><button key={i} title={l.title} aria-label={'Jump to '+l.title} className={history.includes(i)?'past':i===next?'now':''} onClick={()=>open(course,i)}>{i+1}</button>)}</div>
   <button className="resume" onClick={()=>open(course,next)}>Resume · {lessons[next].title}<ArrowUpRight size={20}/></button>
  </section>
 }
 return <section className="paper">
  <div className="rubric">QUICK CHALLENGE <button aria-label="Reset challenge" onClick={()=>set(null)}><RotateCcw size={17}/></button></div>
  <h3>Which list can you search with binary search?</h3>
  {[[7,1,9,4,6],[1,4,6,7,9]].map((values,i)=><button key={i} aria-pressed={pick===i} className={'sequence '+(pick===i?i?'right':'wrong':'')} onClick={()=>set(i)}><b>{i?'B':'A'}</b>{values.map(n=><span key={n}>{n}</span>)}</button>)}
  <div className="tip" aria-live="polite">{pick===null?'Choose a row to check your reasoning.':pick?'Exactly. Sorted values let you rule out half the list.':'Look again. A smaller number could be on either side of 9.'}</div>
 </section>
}

