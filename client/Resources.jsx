import React,{useState} from 'react'
import {Download,Play} from 'lucide-react'
import {videoSearchEnabled} from './Account.jsx'
import {downloadNotes} from './notes'

export function Downloads({course,index=null,quiz,prepare}){
 const [error,warn]=useState(false),[saving,wait]=useState(false),[partial,notice]=useState(false)
 return <><button className="inline-flex gap-2 items-center font-semibold text-violet-700" onClick={async()=>{
  wait(true);warn(false);notice(false)
  try{
   let items=quiz
   if(index!==null&&!items?.length){
    try{items=await prepare()}catch{notice(true)}
   }
   await downloadNotes(course,index,items)
  }catch{warn(true)}finally{wait(false)}
 }} disabled={saving}><Download size={18}/>{saving?'Preparing PDF…':index===null?'Download course PDF':'Download lesson PDF'}</button>
 {partial&&!error&&<span role="status">Quiz unavailable. Downloaded the lesson notes only.</span>}
 {error&&<span role="alert">Download failed. Please try printing instead.</span>}</>
}
function videoID(input){
 try{
 const u=new URL(input)
 const host=u.hostname.replace(/^(www|m)\./,'')
 const id=host==='youtu.be'?u.pathname.slice(1):host==='youtube.com'?(u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]):''
 return /^[\w-]{11}$/.test(id)?id:null
 }catch{return null}
}
export function Videos({course,index,post}){
 const [videos,list]=useState([]),[video,select]=useState(null),[url,type]=useState(''),[busy,wait]=useState(false),[error,warn]=useState('')
 const lesson=course.modules.flatMap(m=>m.lessons)[index]
 async function find(){
  wait(true);warn('')
  try{
   const {items}=await post('/videos/'+course.id+'/'+index)
   list(items);select(items[0])
   if(!items.length)warn('No matching videos. Try a YouTube link below.')
  }catch{warn('Recommendations unavailable. Search YouTube or paste a link below.')}
  finally{wait(false)}
 }
 return <details className="my-5 p-4 bg-slate-50 rounded-2xl print:hidden">
 <summary className="font-bold cursor-pointer">Watch on YouTube</summary>
 <p className="text-sm">Find videos using this lesson’s title and key concepts. Playback loads YouTube’s embedded player.</p>
 <div className="flex flex-wrap gap-3 items-center">{videoSearchEnabled()&&<button className="primary" onClick={find} disabled={busy}>{busy?'Searching…':'Find lesson videos'}</button>}
 <a className="text-violet-700" target="_blank" rel="noreferrer" href={'https://www.youtube.com/results?search_query='+encodeURIComponent(lesson.title+' '+lesson.keys.join(' '))}>Search YouTube ↗</a></div>
 {video&&<><iframe className="w-full aspect-video min-h-[200px] rounded-xl my-4" title={video.title} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen src={'https://www.youtube-nocookie.com/embed/'+video.id}/>
 <a className="text-violet-700" href={'https://www.youtube.com/watch?v='+video.id} rel="noreferrer" target="_blank">Open video on YouTube ↗</a></>}
 {videos.map(v=><button key={v.id} className={'block text-left py-3 border-b w-full '+(v.id===video?.id?'text-violet-700':'')} onClick={()=>select(v)}><b>{v.title}</b><div className="text-sm">{v.channel}</div></button>)}
 <form className="mt-4 flex flex-wrap gap-2" onSubmit={e=>{
  e.preventDefault();const id=videoID(url.trim())
  if(!id)return warn('Enter a valid YouTube video URL.')
  select({id,title:'Your YouTube video'});warn('')
 }}><input className="min-w-0 grow p-3 bg-white rounded-xl border border-slate-200" placeholder="Paste a YouTube link" aria-label="YouTube link" value={url} onChange={e=>type(e.target.value)}/><button className="flex items-center gap-1 text-violet-700"><Play size={16}/>Play</button></form>
 {error&&<p role="alert">{error}</p>}</details>
}
