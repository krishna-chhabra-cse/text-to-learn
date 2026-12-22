import React,{useState,useEffect} from 'react'
import {Moon,Sun,Layers,Headphones,ChartNoAxesCombined,Orbit,BookOpen,CalendarDays,ChartSpline} from 'lucide-react'

export function Theme(){
 const [dark,set]=useState(document.documentElement.dataset.theme==='dark')
 useEffect(()=>{
  const mq=matchMedia('(prefers-color-scheme: dark)')
  const follow=()=>{try{if(!localStorage.getItem('appearance'))set(mq.matches)}catch{}}
  mq.addEventListener('change',follow)
  return ()=>mq.removeEventListener('change',follow)
 },[])
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark])
 return <button className="theme" aria-label={dark?'Switch to light mode':'Switch to dark mode'} title={dark?'Light mode':'Dark mode'} onClick={()=>{
  set(!dark)
  try{localStorage.setItem('appearance',dark?'light':'dark')}catch{}
 }}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
}
export function Brand({home}){
 return <button className="brand" onClick={home}><span><Orbit size={24}/></span>Learnova</button>
}
export function Links({course,member,go}){
 const items=course?[['lesson-content','Lesson',BookOpen],...(member?[['practice','Practice',Layers],['challenge','Challenges',ChartSpline],['award','Certificate',Orbit]]:[])]:member?[['library','My courses',BookOpen],['progress','Progress',ChartSpline],['plan','Planner',CalendarDays]]:[['library','Sample course',BookOpen]]
 return <nav className="jump">{items.map(([id,label,Icon])=><button onClick={()=>go(id)} key={id}><Icon size={16}/>{label}</button>)}</nav>
}
export function Features(){
 return <div className="benefits">{[
 [Layers,'One topic, nine lessons','Start with a question or a PDF. Get a guided course with examples and downloadable notes.'],
 [Headphones,'Listen in Hinglish','Hear a lesson in Hindi and English, then explain it in your own words for feedback.'],
 [ChartNoAxesCombined,'Know what to revisit','Take a timed exam, see where you struggled and jump back into the right lesson.']
 ].map(([Icon,title,text])=><div key={title}><span className="tile"><Icon size={22}/></span><h3>{title}</h3><p>{text}</p></div>)}</div>
}

export function Sky(){
 return <svg className="sky" viewBox="0 0 620 400" aria-hidden="true">
 <defs>
 <radialGradient id="glow"><stop stopColor="#73e8ff" stopOpacity=".8"/><stop offset=".55" stopColor="#997aff" stopOpacity=".54"/><stop offset="1" stopColor="#6963fe" stopOpacity="0"/></radialGradient>
 <linearGradient id="world" x2=".6" y2="1"><stop stopColor="#fff8cd"/><stop offset=".3" stopColor="#ffbd99"/><stop offset=".68" stopColor="#f193b9"/><stop offset="1" stopColor="#9368c6"/></linearGradient>
 <linearGradient id="hill" x2=".4" y2="1"><stop stopColor="#8275e9"/><stop offset="1" stopColor="#32327b"/></linearGradient>
 <linearGradient id="paper" x2=".96" y2=".2"><stop stopColor="#fff"/><stop offset=".75" stopColor="#e7e2ff"/><stop offset="1" stopColor="#aaa4ef"/></linearGradient>
 <linearGradient id="light" x2="0" y2="1"><stop stopColor="#a9fff9" stopOpacity="0"/><stop offset="1" stopColor="#cbffff" stopOpacity=".95"/></linearGradient>
 <path id="spark" d="M0-10 Q1-1 8 0 Q1 1 0 10 Q-1 1-8 0 Q-1-1 0-10"/>
 <g id="pages"><path fill="#302572" stroke="#a196ff" strokeWidth="4" d="M0 2Q-58-37-151-23L-117-101Q-25-96 0-64Z"/>
 <path fill="#b7b4ff" d="M0-4Q-62-40-144-31L-112-104Q-40-106 0-64Z"/>
 {[0,1,2].map(i=><path key={i} fill="url(#paper)" stroke="#b2b0ea" strokeWidth=".8" d={'M0-6 Q-68-'+(52+i*10)+' -'+(141-i*6)+' -'+(38+i*11)+' L-'+(110-i*4)+' -'+(111+i*9)+' Q-27 -120 0 -68Z'}/>)}
 {[0,1,2,3,4].map(i=><path key={i} d={'M-22 '+(-73+i*8)+' q-24 -24 -'+(62+i*3)+' -31'} fill="none" stroke="#918adc" strokeWidth="2" opacity=".55"/>)}
 </g>
 </defs>
 <ellipse cx="370" cy="192" rx="340" ry="192" fill="url(#glow)"/>
 {Array.from({length:76},(_,i)=><circle key={i} cx={35+(i*157%587)} cy={8+i*i*19%298} r={i%3*.44+.45} fill="white" opacity={.22+i%6*.12}/>)}
 <g transform="rotate(-19 416 136)"><ellipse cx="416" cy="136" rx="166" ry="34" fill="none" stroke="#ffe0d4" opacity=".65"/>
 <circle cx="416" cy="136" r="86" fill="url(#world)"/>
 <path d="M250 136a166 34 0 0 0 332 0" stroke="#fff0de" strokeWidth="4" fill="none"/>
 <path d="M264 139a152 28 0 0 0 304 0" stroke="white" opacity=".6" fill="none"/></g>
 <path d="M0 400L146 314 202 323 302 254 351 284 514 197 545 221 620 167V400Z" fill="url(#hill)"/>
 <path d="M0 400L180 352 280 310 393 333 535 234 563 252 620 209V400Z" fill="#302d72"/>
 <path d="M89 400L344 364 460 330 555 310 620 260V400Z" fill="#1a1a49"/>
 <g transform="translate(320 338) rotate(-7)"><use href="#pages"/><use href="#pages" transform="scale(-1 1)"/></g>
 <path d="M320 272L152 77H434Z" fill="url(#light)"/>
 <g fill="#fff8cc">{[[196,140,1],[318,208,1.5],[251,176,.65],[520,71,.9],[472,284,1],[353,60,.5],[131,233,.64],[303,116,.7],[261,68,1.1],[567,168,.6]].map(([x,y,r])=><use key={x} href="#spark" transform={'translate('+x+' '+y+') scale('+r+')'}/>)}</g>
 <path d="M110 133l89-52M498 214l82-43M195 209l43-28" stroke="#fff" opacity=".6" strokeLinecap="round"/>
 </svg>
}
